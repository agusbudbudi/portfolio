// BookingWizard – the public mentoring booking (/mentoring/booking) as three
// steps: 1 materi & mentor, 2 jadwal, 3 konfirmasi. Submitting creates the
// booking in the dashboard (same API and store as the member form), so it
// needs an account: a guest gets a login popup and stays on the confirmation
// step. The step lives in the URL (?langkah=2) so the browser Back button
// walks back through the steps; a step can't be reached before the ones
// before it are valid.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Stepper from '../../../../components/common/Stepper';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar, CalendarCheck, Check, Clock, Loader2, Package, Pencil, User as UserIcon } from 'lucide-react';
import { track } from '../../../../lib/analytics';
import type { MentoringConfig, MentorConfig } from '../../../../hooks/useConfig';
import { useDraft } from '../../../../hooks/useDraft';
import { formatDateLabel, getAvailableDates, getNextAvailableDate, getTimeSlotsForMentorAndDate, parseDateId } from '../../../../lib/dates';
import { apiCheckBookingAvailability } from '../../../../lib/adminApi';
import { generateBookingId } from '../../../../lib/bookingId';
import { useAdminAuthStore } from '../../../../store/useAdminAuthStore';
import { useBookingProfileStore } from '../../../../store/useBookingProfileStore';
import { useSnackbarStore } from '../../../../store/useSnackbarStore';
import { validateForm, type ValidationErrors } from '../../../../lib/validation';
import { useBookingStore } from '../../../../store/useBookingStore';
import { MENTORING_PLANS, planDiscount, planFromProduct } from '../../data/pricingPlans';
import { useActiveProducts } from '../../../orders/hooks/useActiveProducts';
import PlanField from './PlanField';
import DiscountBadge from '../../../../components/common/DiscountBadge';
import { mergePrefillTopic, PREFILL_PARAMS, readBookingPrefill } from '../../lib/bookingPrefill';
import DateField from './DateField';
import TopicsField from './TopicsField';
import MentorField from './MentorField';
import TimeField from './TimeField';
import IntroField from './IntroField';
import BookingLoginModal from './BookingLoginModal';
import SupportMentorIllustration from './SupportMentorIllustration';
import BookingSuccessModal from './BookingSuccessModal';

type Step = 1 | 2 | 3;

const STEPS: { step: Step; label: string; short: string }[] = [
  { step: 1, label: 'Materi & mentor', short: 'Materi' },
  { step: 2, label: 'Jadwal', short: 'Jadwal' },
  { step: 3, label: 'Konfirmasi', short: 'Konfirmasi' },
];

const NO_ERRORS: ValidationErrors = { date: null, topics: null, mentorId: null, time: null, introduction: null };
const STEP_FIELDS: Record<1 | 2, (keyof ValidationErrors)[]> = {
  1: ['mentorId', 'topics', 'introduction'],
  2: ['date', 'time'],
};


const BTN_PRIMARY = 'inline-flex items-center justify-center gap-2 min-h-11 max-sm:min-h-12 px-5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium font-ld-sans border-none cursor-pointer transition-colors no-underline';
const BTN_SECONDARY = 'inline-flex items-center justify-center gap-2 min-h-11 max-sm:min-h-12 px-4 rounded-lg border border-ld-ash bg-white hover:bg-ld-cloud text-ld-graphite text-sm font-medium font-ld-sans cursor-pointer transition-colors no-underline';

// Toast names for the fields of a step, in form order.
const FIELD_LABELS: Record<keyof ValidationErrors, string> = {
  mentorId: 'mentor',
  topics: 'topik',
  introduction: 'materi & pendekatan diskusi',
  date: 'tanggal',
  time: 'jam sesi',
};

/** One error: its own message. Several: which fields still need input. */
function stepToast(found: ValidationErrors): string {
  const failed = (Object.keys(FIELD_LABELS) as (keyof ValidationErrors)[]).filter((f) => found[f]);
  if (failed.length === 1) return found[failed[0]] as string;
  const names = failed.map((f) => FIELD_LABELS[f]);
  return `Lengkapi dulu ${names.slice(0, -1).join(', ')} dan ${names[names.length - 1]}.`;
}

/** Messages of the step toasts the wizard showed, so a new one replaces only
 *  those (other toasts on screen stay). */
const STEP_TOAST_MESSAGES = new Set<string>();

const WHATSAPP_RE = /^\d{8,15}$/;
/** The learner's WhatsApp number, remembered on this browser per account (so
 *  two people sharing a browser never see each other's number). */
const WHATSAPP_KEY_PREFIX = 'mentoring-booking-whatsapp:';
/** Pre-fix key shared by every account on the browser; removed on sight. */
const LEGACY_WHATSAPP_KEY = 'mentoring-booking-whatsapp';
function storedWhatsapp(userId: string | undefined): string {
  if (!userId) return '';
  try { return localStorage.getItem(WHATSAPP_KEY_PREFIX + userId) ?? ''; } catch { return ''; }
}
function rememberWhatsapp(userId: string, value: string) {
  try { localStorage.setItem(WHATSAPP_KEY_PREFIX + userId, value); } catch { /* not remembered */ }
}

/** White card around each form section (the page canvas is ld-cloud). */
const CARD_SURFACE = 'rounded-xl bg-white shadow-[0_1px_4px_rgba(16,24,40,0.03),0_6px_20px_rgba(16,24,40,0.04)]';
const CARD = `${CARD_SURFACE} p-4 sm:p-5`;

const INPUT = 'w-full min-h-11 px-3 rounded-lg border bg-white text-[15px] sm:text-sm text-ld-onyx focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-violet/15 font-ld-sans';

function parseStep(value: string | null): Step {
  return value === '2' ? 2 : value === '3' ? 3 : 1;
}

const DEFAULT_AVATAR = '/admin/img/default-avatar-mentor.webp';

/** Same source and fallback as MentorField's cards. */
const MentorAvatar: React.FC<{ mentor: MentorConfig; size?: number }> = ({ mentor, size = 36 }) => (
  <img
    src={mentor.avatar || DEFAULT_AVATAR}
    alt=""
    width={size}
    height={size}
    onError={(e) => { if (!e.currentTarget.src.endsWith(DEFAULT_AVATAR)) e.currentTarget.src = DEFAULT_AVATAR; }}
    className="rounded-full object-cover shrink-0 bg-ld-cloud"
    style={{ width: size, height: size }}
  />
);

interface BookingWizardProps {
  config: MentoringConfig;
}

const BookingWizard: React.FC<BookingWizardProps> = ({ config }) => {
  const { bookingRules, topics, mentors, availableDays } = config;
  const [searchParams, setSearchParams] = useSearchParams();
  const activeProducts = useActiveProducts();
  // ?paket=<slug|id> from a product page or pricing card; applied once the catalog answers.
  const [planKey] = useState(() => searchParams.get('paket'));
  const requestedStep = parseStep(searchParams.get('langkah'));

  const defaultDate = getNextAvailableDate(availableDays, mentors, bookingRules.daysInAdvanceMin, bookingRules.daysInAdvanceMax) ?? '';

  const { save, restore, clear } = useDraft();
  // Restore the saved draft BEFORE the first render reads the store: after a
  // login redirect or a reload on ?langkah=3, the step must be judged on the
  // restored answers, or the URL would be rewritten back to step 1.
  const [prefilled] = useState(() => {
    const store = useBookingStore.getState();
    const savedData = restore();
    if (savedData) store.restoreDraft(savedData);
    else if (!store.date) store.setDate(defaultDate);
    // Deep link (e.g. the promo on a results page): pick its topic and start
    // the description, without overwriting what the learner already wrote.
    const prefill = readBookingPrefill(searchParams, topics.map((t) => t.id), mentors.map((m) => m.id));
    const restored = useBookingStore.getState(); // fresh: `store` predates the restore
    const addTopic = !!prefill.topicId && !restored.selectedTopics.includes(prefill.topicId);
    const addIntro = !!prefill.introduction && !restored.introduction.trim();
    if (addTopic) {
      store.setSelectedTopics(mergePrefillTopic(restored.selectedTopics, prefill.topicId!, bookingRules.maxTopicsSelectable));
      // Topics follow the mentor's expertise: a saved mentor without this topic is dropped.
      const saved = mentors.find((m) => m.id === restored.mentorId);
      if (saved && !saved.expertise.includes(prefill.topicId!)) store.setMentorId('');
    }
    if (addIntro) store.setIntroduction(prefill.introduction!);
    // A link that names a mentor (e.g. the landing pricing CTA) selects them; the
    // topics they don't cover are dropped, as when picking a mentor by hand.
    const current = useBookingStore.getState();
    const linked = prefill.mentorId ? mentors.find((m) => m.id === prefill.mentorId) : undefined;
    const pickMentor = !!linked && current.mentorId !== linked.id;
    if (pickMentor) {
      store.setMentorId(linked!.id);
      const kept = current.selectedTopics.filter((t) => linked!.expertise.includes(t));
      if (kept.length !== current.selectedTopics.length) store.setSelectedTopics(kept);
    }
    return addTopic || addIntro || pickMentor;
  });

  const {
    date, selectedTopics, mentorId, time, introduction, productId,
    setDate, setSelectedTopics, setMentorId, setTime, setIntroduction, setProductId, resetForm,
  } = useBookingStore();

  // Plan = the chosen mentoring product (preselected from ?paket, changeable in step 1);
  // the first active plan when none is chosen; the code price list until the catalog answers.
  const mentoringProducts = useMemo(() => (activeProducts ?? []).filter((p) => p.fulfillment === 'mentoring_booking'), [activeProducts]);
  const appliedPlanKey = useRef(false);
  useEffect(() => {
    if (appliedPlanKey.current || !planKey || mentoringProducts.length === 0) return;
    appliedPlanKey.current = true;
    const match = mentoringProducts.find((p) => p.slug === planKey || p.id === planKey);
    if (match) setProductId(match.id);
  }, [planKey, mentoringProducts, setProductId]);
  const planProduct = mentoringProducts.find((p) => p.id === productId) ?? mentoringProducts[0] ?? null;
  const SESSION_PLAN = planProduct ? planFromProduct(planProduct) : MENTORING_PLANS[0];
  const SESSION_DISCOUNT = planDiscount(SESSION_PLAN);

  const [errors, setErrors] = useState<ValidationErrors>(NO_ERRORS);
  const navigate = useNavigate();
  const token = useAdminAuthStore((s) => s.token);
  const user = useAdminAuthStore((s) => s.user);
  const myBookings = useBookingProfileStore((s) => s.bookings);
  const loadMyBookings = useBookingProfileStore((s) => s.load);
  const createBooking = useBookingProfileStore((s) => s.create);
  const showSnackbar = useSnackbarStore((s) => s.show);
  // WhatsApp: null = not edited yet, so this browser / the last booking fills it.
  const [whatsappInput, setWhatsappInput] = useState<string | null>(null);
  const [contactErrors, setContactErrors] = useState<{ whatsapp?: string }>({});
  const [loginOpen, setLoginOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<{ message: string; code?: string } | null>(null);
  // Bumped to re-run the availability check (e.g. after a slot_taken on submit).
  const [availabilityTick, setAvailabilityTick] = useState(0);
  // Booking created, on the way to the dashboard: freeze the wizard (no URL
  // fix, no stale form) and reset the form only once this page is gone; the
  // dashboard route is lazy, so the wizard can stay mounted for a moment.
  const [done, setDone] = useState(false);
  // The booking just created, shown in the success modal over step 3.
  const [created, setCreated] = useState<{ mentorName: string; mentorAvatar: string; dateLabel: string; timeLabel: string } | null>(null);
  // Slots other learners already booked, per mentor + date.
  const [occupied, setOccupied] = useState<{ key: string; times: Set<string> } | null>(null);
  // A prefill counts as a change: saved right away, so a reload keeps it.
  const hasMounted = useRef(prefilled);

  // Auto-save every change (skip the first render: that's the restore).
  useEffect(() => {
    if (!hasMounted.current) { hasMounted.current = true; return; }
    save({ date, topics: selectedTopics, mentorId, time, introduction, productId });
  }, [date, selectedTopics, mentorId, time, introduction, productId]); // eslint-disable-line react-hooks/exhaustive-deps

  const mentor = mentors.find((m) => m.id === mentorId) ?? null;
  const topicLabels = selectedTopics.map((id) => topics.find((t) => t.id === id)?.label ?? id);
  // Step 2 offers only the dates the chosen mentor actually works.
  const mentorDates = mentor
    ? getAvailableDates(availableDays, [mentor], bookingRules.daysInAdvanceMin, bookingRules.daysInAdvanceMax)
    : [];
  const timeLabel = mentor && date && time
    ? getTimeSlotsForMentorAndDate(mentor, date, bookingRules.sessionDurationMinutes).find((s) => s.value === time)?.label ?? time
    : '';
  const dateLabel = date ? formatDateLabel(parseDateId(date)) : '';

  const slotKey = mentorId && date ? `${mentorId}|${date}` : '';
  const takenTimes = occupied && occupied.key === slotKey ? occupied.times : null;

  // Live check of already-booked slots (the database rejects a double booking).
  useEffect(() => {
    if (!slotKey) return;
    let cancelled = false;
    const [m, d] = slotKey.split('|');
    const timer = window.setTimeout(() => {
      apiCheckBookingAvailability(m, d)
        .then(({ occupiedTimes }) => { if (!cancelled) setOccupied({ key: slotKey, times: new Set(occupiedTimes) }); })
        .catch(() => { /* unknown: let the server decide on submit */ });
    }, 250);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [slotKey, availabilityTick]);

  // Signed in: their bookings give the WhatsApp number used last time.
  useEffect(() => { if (token) void loadMyBookings(); }, [token, loadMyBookings]);
  useEffect(() => { try { localStorage.removeItem(LEGACY_WHATSAPP_KEY); } catch { /* ignore */ } }, []);
  const lastWhatsapp = [...myBookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).find((b) => b.menteeWhatsapp)?.menteeWhatsapp ?? '';
  // Name and email come from the Google account (view only).
  const menteeName = user?.name?.trim() || 'QA Engineer';
  const menteeWhatsapp = whatsappInput ?? (lastWhatsapp || storedWhatsapp(user?.id));

  const formData = { date, topics: selectedTopics, mentorId, time, introduction };
  const stepErrors = (s: 1 | 2): ValidationErrors => {
    const all = validateForm(formData, bookingRules.maxTopicsSelectable);
    const only = { ...NO_ERRORS };
    for (const f of STEP_FIELDS[s]) only[f] = all[f];
    // A restored draft or a schedule edited in /dashboard can leave choices the
    // mentor no longer offers; the server doesn't check these, so the wizard does.
    if (s === 1 && !only.topics && mentor && selectedTopics.some((t) => !mentor.expertise.includes(t))) {
      only.topics = 'Ada topik yang tidak ditangani mentor ini. Hapus atau ganti topiknya.';
    }
    if (s === 2 && !only.time && mentor && date && time
      && !getTimeSlotsForMentorAndDate(mentor, date, bookingRules.sessionDurationMinutes).some((sl) => sl.value === time)) {
      only.time = 'Jam ini tidak tersedia lagi. Pilih jam lain.';
    }
    if (s === 2 && date && !mentorDates.includes(date)) only.date = 'Mentor tidak tersedia di tanggal ini. Pilih tanggal lain.';
    if (s === 2 && time && takenTimes?.has(time)) only.time = 'Slot ini baru saja dibooking orang lain. Pilih jam lain.';
    return only;
  };
  const stepValid = (s: 1 | 2) => Object.values(stepErrors(s)).every((v) => v === null);
  const reachable = (s: Step) => s === 1 || (s === 2 && stepValid(1)) || (s === 3 && stepValid(1) && stepValid(2));
  // A step from the URL that isn't reachable yet falls back to the first open one.
  const step: Step = reachable(requestedStep) ? requestedStep : reachable(2) ? 2 : 1;

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [step]);

  // Keep the URL on the step actually shown: a deep link to a step that isn't
  // open yet is rewritten once, so filling in the form later never jumps ahead
  // on its own.
  // The prefill keys are dropped here too (applied once, on mount).
  useEffect(() => {
    const hasPrefill = PREFILL_PARAMS.some((k) => searchParams.has(k));
    if (done || (requestedStep === step && !hasPrefill)) return;
    const fixed = new URLSearchParams(searchParams);
    for (const k of PREFILL_PARAMS) fixed.delete(k);
    if (step === 1) fixed.delete('langkah'); else fixed.set('langkah', String(step));
    setSearchParams(fixed, { replace: true });
  }, [done, requestedStep, step, searchParams, setSearchParams]);

  useEffect(() => {
    if (!done) return;
    return () => resetForm(defaultDate);
  }, [done, resetForm, defaultDate]);

  // Topics are limited to the mentor's expertise: switching mentor drops the
  // topics the new one doesn't cover.
  const selectMentor = (id: string) => {
    // Same mentor again (e.g. tapped after "Ubah"): nothing changes, keep the time.
    if (id === mentorId) { setErrors((e) => ({ ...e, mentorId: null })); return; }
    setMentorId(id);
    const picked = mentors.find((m) => m.id === id);
    if (picked) {
      const kept = selectedTopics.filter((t) => picked.expertise.includes(t));
      if (kept.length !== selectedTopics.length) setSelectedTopics(kept);
    }
    setErrors((e) => ({ ...e, mentorId: null }));
  };

  const goTo = (s: Step) => {
    setErrors(NO_ERRORS);
    setSubmitError(null);
    // Entering the schedule (Lanjut or the stepper): keep the date only if the
    // chosen mentor works that day.
    if (s >= 2 && mentor && !mentorDates.includes(date)) setDate(mentorDates[0] ?? '');
    const next = new URLSearchParams(searchParams);
    if (s === 1) next.delete('langkah'); else next.set('langkah', String(s));
    setSearchParams(next);
  };

  const next = (from: 1 | 2) => {
    const found = stepErrors(from);
    if (Object.values(found).some((v) => v !== null)) {
      setErrors(found);
      // Replace this wizard's earlier step toast instead of stacking them;
      // other toasts on screen are left alone.
      const { toasts, dismiss } = useSnackbarStore.getState();
      toasts.filter((t) => STEP_TOAST_MESSAGES.has(t.message)).forEach((t) => dismiss(t.id));
      const message = stepToast(found);
      STEP_TOAST_MESSAGES.add(message);
      showSnackbar(message, 'error', 4000);
      return;
    }
    track('mentoring_booking_step_completed', { step: from });
    goTo((from + 1) as Step);
  };

  const submit = async () => {
    if (!mentor || !reachable(3)) return;
    if (!token || !user) {
      track('mentoring_booking_login_prompted', {});
      setLoginOpen(true);
      return;
    }
    if (!WHATSAPP_RE.test(menteeWhatsapp)) {
      setContactErrors({ whatsapp: 'Nomor WhatsApp 8-15 digit angka, tanpa + (contoh: 6281234567890).' });
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    const now = new Date().toISOString();
    const result = await createBooking({
      id: generateBookingId(),
      menteeName,
      menteeEmail: user.email,
      menteeWhatsapp,
      topics: selectedTopics,
      mentorId: mentor.id,
      date,
      time,
      notes: introduction.trim(),
      status: 'booked',
      createdAt: now,
      updatedAt: now,
      productId: planProduct?.id,
    });
    setSubmitting(false);
    if (!result.ok) {
      setSubmitError({ message: result.reason ?? 'Gagal membuat booking. Coba lagi.', code: result.code });
      if (result.code === 'slot_taken') {
        // Mark it taken right away (step 2 shows it as booked) and re-check the rest.
        setOccupied((o) => ({ key: slotKey, times: new Set([...(o && o.key === slotKey ? o.times : []), time]) }));
        setAvailabilityTick((n) => n + 1);
      }
      return;
    }
    rememberWhatsapp(user.id, menteeWhatsapp);
    track('mentoring_booking_sent', { channel: 'public_booking', mentor_id: mentor.id, topics_count: selectedTopics.length });
    clear();
    setCreated({
      mentorName: mentor.name,
      mentorAvatar: mentor.avatar || DEFAULT_AVATAR,
      dateLabel,
      timeLabel: `${timeLabel} · ${bookingRules.sessionDurationMinutes} menit`,
    });
  };

  const openDashboard = () => {
    setDone(true);
    navigate('/dashboard/booking');
  };

  // Closing the modal starts a fresh booking (the draft is already cleared).
  const closeSuccess = () => {
    setCreated(null);
    setWhatsappInput(null);
    resetForm(defaultDate);
    goTo(1);
  };

  if (done) {
    return (
      <div className="py-24 flex items-center justify-center gap-2 text-sm text-ld-slate" role="status" aria-live="polite">
        <Loader2 size={16} className="motion-safe:animate-spin" /> Booking terkirim. Mengalihkan ke dashboard…
      </div>
    );
  }

  // Step actions: under the summary card on desktop, under the step on phones
  // (the summary column is desktop-only).
  const actions = step === 1
    ? { primary: { label: <>Lanjut: Pilih jadwal <ArrowRight size={16} /></>, onClick: () => next(1) }, back: null }
    : step === 2
      ? { primary: { label: <>Lanjut: Konfirmasi <ArrowRight size={16} /></>, onClick: () => next(2) }, back: () => goTo(1) }
      : {
        primary: {
          label: submitting ? <><Loader2 size={16} className="motion-safe:animate-spin" /> Membuat booking…</> : <><CalendarCheck size={16} /> Booking sekarang</>,
          onClick: () => { void submit(); },
          ariaLabel: 'Booking sekarang',
        },
        back: () => goTo(2),
      };
  const primaryButton = (cls: string) => (
    <button type="button" onClick={actions.primary.onClick} disabled={submitting} aria-busy={submitting} aria-label={'ariaLabel' in actions.primary ? actions.primary.ariaLabel : undefined} className={`${BTN_PRIMARY} ${cls} disabled:opacity-70 disabled:cursor-wait`}>
      {actions.primary.label}
    </button>
  );
  const backButton = (cls: string) => actions.back && (
    <button type="button" onClick={actions.back} className={`${BTN_SECONDARY} ${cls}`}><ArrowLeft size={16} /> Kembali</button>
  );
  const mobileActions = (
    <div className="lg:hidden flex flex-col gap-2">
      {primaryButton('w-full')}
      {backButton('w-full')}
    </div>
  );
  const desktopActions = (
    <div className="flex flex-col gap-2">
      {primaryButton('w-full')}
      {backButton('w-full')}
    </div>
  );

  // Step 3's right column: who the booking is for (the left column already
  // shows what is booked).
  const contactCard = (
    <div className={`${CARD_SURFACE} p-4 flex flex-col gap-3.5`}>
      <p className="m-0 text-[10px] font-medium tracking-widest uppercase text-ld-violet">Informasi kamu</p>
      {user ? (
        <>
          <div className="flex items-center gap-2.5 min-w-0">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt="" width={32} height={32} referrerPolicy="no-referrer" className="w-8 h-8 rounded-full object-cover shrink-0" />
            ) : (
              <span className="w-8 h-8 rounded-full bg-[#e3f2ff] text-[#1a74d4] text-xs font-semibold flex items-center justify-center shrink-0">
                {menteeName.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="m-0 text-[13px] font-semibold text-ld-onyx truncate">{menteeName}</p>
              <p className="m-0 text-xs text-ld-slate truncate">{user.email}</p>
            </div>
          </div>
          <div className="h-px bg-ld-frost" />
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ld-graphite">Nomor WhatsApp <span className="text-red-500">*</span></span>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="6281234567890"
              value={menteeWhatsapp}
              onChange={(e) => { setWhatsappInput(e.target.value.replace(/\D/g, '')); setContactErrors((c) => ({ ...c, whatsapp: undefined })); }}
              aria-invalid={contactErrors.whatsapp ? true : undefined}
              className={`${INPUT} ${contactErrors.whatsapp ? 'border-red-500' : 'border-ld-ash'}`}
            />
            {contactErrors.whatsapp
              ? <span className="text-xs text-red-500" role="alert">{contactErrors.whatsapp}</span>
              : <span className="text-[11px] text-ld-fog">Untuk dihubungi mentor soal jadwal dan pembayaran.</span>}
          </label>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="m-0 text-[13px] text-ld-slate leading-relaxed">
            Booking butuh akun supaya tersimpan di dashboard. Nama dan email diambil dari akun Google kamu.
          </p>
          <button type="button" onClick={() => setLoginOpen(true)} className={`${BTN_SECONDARY} w-full`}>Login dengan Google</button>
        </div>
      )}
    </div>
  );

  // Short booking terms, beside the submit button (step 3).
  const terms = (
    <section aria-labelledby="booking-terms">
      <h3 id="booking-terms" className="m-0 text-[12px] font-semibold text-ld-graphite">Syarat &amp; ketentuan</h3>
      <ul className="m-0 mt-1.5 pl-4 flex flex-col gap-1 text-[12px] text-ld-slate leading-relaxed list-disc marker:text-ld-fog">
        <li>Mentor mengonfirmasi jadwal dan menghubungi kamu lewat WhatsApp di nomor yang kamu isi.</li>
        <li>Status booking bisa dipantau di dashboard. Booking bisa dibatalkan dari dashboard sebelum sesi berlangsung.</li>
        <li>
          Dengan booking, kamu menyetujui{' '}
          <Link to="/syarat-ketentuan#mentoring" target="_blank" rel="noopener noreferrer" className="text-ld-violet">Syarat &amp; Ketentuan</Link>,
          termasuk aturan pembatalan.
        </li>
      </ul>
    </section>
  );

  const summary = (
    <div className={`${CARD_SURFACE} p-4 flex flex-col gap-3.5`}>
      <p className="m-0 text-[10px] font-medium tracking-widest uppercase text-ld-violet">Ringkasan booking</p>
      <SummaryRow icon={<Package size={15} />} label="Paket">{SESSION_PLAN.name}</SummaryRow>
      <SummaryRow icon={<UserIcon size={15} />} label="Mentor">
        {mentor ? (
          <span className="flex items-center gap-2"><MentorAvatar mentor={mentor} size={24} /> {mentor.name}</span>
        ) : <Empty />}
      </SummaryRow>
      <SummaryRow icon={<Check size={15} />} label="Topik">
        {topicLabels.length > 0 ? topicLabels.join(', ') : <Empty />}
      </SummaryRow>
      <SummaryRow icon={<Calendar size={15} />} label="Jadwal">
        {step >= 2 && dateLabel ? <>{dateLabel}{timeLabel ? <><br />{timeLabel}</> : null}</> : <Empty />}
      </SummaryRow>
      <SummaryRow icon={<Clock size={15} />} label="Durasi">{bookingRules.sessionDurationMinutes} menit, 1-on-1</SummaryRow>
      <div className="pt-3.5 border-t border-dashed border-ld-ash flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-ld-steel">Biaya</span>
          {SESSION_DISCOUNT ? (
            <DiscountBadge percent={SESSION_DISCOUNT} />
          ) : null}
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="flex items-baseline gap-1">
            <span className="text-xl font-semibold tracking-[-0.02em] text-ld-onyx">{SESSION_PLAN.price}</span>
            <span className="text-xs text-ld-slate">{SESSION_PLAN.unit}</span>
          </span>
          {SESSION_PLAN.originalPrice && (
            <span className="text-xs text-ld-fog line-through decoration-red-400/70">{SESSION_PLAN.originalPrice}</span>
          )}
        </div>
      </div>
    </div>
  );

  const HEADING = 'm-0 text-xl sm:text-2xl font-semibold tracking-[-0.015em] text-ld-onyx';
  const heading = step === 1 ? (
    <div>
      <h2 id="step-1-title" className={HEADING}>Apa yang ingin kamu bahas?</h2>
      <p className="m-0 mt-1 text-sm text-ld-slate">Pilih mentor dan topik, lalu ceritakan kebutuhanmu.</p>
    </div>
  ) : step === 2 && mentor ? (
    <div>
      <h2 id="step-2-title" className={HEADING}>Kapan kamu ingin sesi?</h2>
      <p className="m-0 mt-1 text-sm text-ld-slate">Kalender hanya menampilkan hari {mentor.name} tersedia.</p>
    </div>
  ) : step === 3 && mentor ? (
    <div>
      <h2 id="step-3-title" className={HEADING}>Cek lagi sebelum booking</h2>
      <p className="m-0 mt-1 text-sm text-ld-slate">Booking masuk ke dashboard kamu dan dashboard mentor.</p>
    </div>
  ) : null;

  return (
    <div>
      {/* Compact stepper band, sticking right under the fixed site header (h-16). */}
      <div className="sticky top-16 z-30 bg-white/95 backdrop-blur-md border-b border-ld-frost">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-12 flex items-center">
          <Stepper steps={STEPS} current={step} reachable={(n) => reachable(n as Step)} onGo={(n) => goTo(n as Step)} ariaLabel="Langkah booking" />
        </div>
      </div>

      {/* Heading in its own row, so the summary column starts level with the first card. */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 md:pt-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-x-8 gap-y-6 items-start">
        <div className="min-w-0 lg:col-start-1">{heading}</div>
        <div className="min-w-0 lg:col-start-1">
          {step === 1 && (
            <section className="flex flex-col gap-6" aria-labelledby="step-1-title">
              {mentoringProducts.length > 0 && (
                <div className={CARD}>
                  <PlanField plans={mentoringProducts} value={planProduct?.id ?? ''} onChange={setProductId} />
                </div>
              )}
              <div className={CARD}>
                <MentorField
                  mentors={mentors}
                  selectedTopics={selectedTopics}
                  selectedDate=""
                  value={mentorId}
                  onChange={selectMentor}
                  error={errors.mentorId}
                />
              </div>
              <div className={CARD}>
                <TopicsField
                  topics={topics}
                  selected={selectedTopics}
                  maxSelectable={bookingRules.maxTopicsSelectable}
                  onChange={(t) => { setSelectedTopics(t); setErrors((e) => ({ ...e, topics: null })); }}
                  error={errors.topics}
                  availableIds={mentor?.expertise}
                  mentorName={mentor?.name}
                />
              </div>
              <div className={CARD}>
                <IntroField
                  value={introduction}
                  onChange={(v) => { setIntroduction(v); setErrors((e) => ({ ...e, introduction: null })); }}
                  error={errors.introduction}
                  minLength={bookingRules.minIntroductionLength}
                />
              </div>
              {mobileActions}
            </section>
          )}

          {step === 2 && mentor && (
            <section className="flex flex-col gap-6" aria-labelledby="step-2-title">
              <div className={`${CARD} grid grid-cols-1 md:grid-cols-2 gap-6`}>
                <DateField
                  availableDateIds={mentorDates}
                  value={date}
                  onChange={(d) => { setDate(d); setErrors((e) => ({ ...e, date: null, time: null })); }}
                  error={errors.date}
                  showSelected={false}
                />
                <TimeField
                  mentor={mentor}
                  selectedDate={date}
                  sessionDurationMinutes={bookingRules.sessionDurationMinutes}
                  value={time}
                  onChange={(t) => { setTime(t); setErrors((e) => ({ ...e, time: null })); }}
                  error={errors.time}
                  excludeSlotValues={takenTimes ?? undefined}
                />
              </div>
              {mobileActions}
            </section>
          )}

          {step === 3 && mentor && (
            <section className="flex flex-col gap-6" aria-labelledby="step-3-title">
              <dl className={`m-0 ${CARD_SURFACE} divide-y divide-ld-frost`}>
                <ConfirmRow label="Paket" onEdit={() => goTo(1)}>
                  <span className="font-medium text-ld-onyx">{SESSION_PLAN.name}</span>
                  <span className="block text-ld-slate">{SESSION_PLAN.price} {SESSION_PLAN.unit}</span>
                </ConfirmRow>
                <ConfirmRow label="Mentor" onEdit={() => goTo(1)}>
                  <span className="flex items-center gap-2.5"><MentorAvatar mentor={mentor} size={32} /><span className="font-medium text-ld-onyx">{mentor.name}</span></span>
                </ConfirmRow>
                <ConfirmRow label="Topik" onEdit={() => goTo(1)}>
                  <span className="flex flex-wrap gap-1.5">
                    {topicLabels.map((t) => <span key={t} className="px-2 py-0.5 rounded-md bg-[#e3f2ff] text-[#0b4f9c] text-xs font-medium">{t}</span>)}
                  </span>
                </ConfirmRow>
                <ConfirmRow label="Jadwal" onEdit={() => goTo(2)}>
                  <span className="text-ld-onyx font-medium">{dateLabel}</span>
                  <span className="block text-ld-slate">{timeLabel} · {bookingRules.sessionDurationMinutes} menit</span>
                </ConfirmRow>
                <ConfirmRow label="Materi & pendekatan" onEdit={() => goTo(1)}>
                  <span className="block whitespace-pre-line text-ld-graphite leading-relaxed">{introduction.trim()}</span>
                </ConfirmRow>
              </dl>

              <div className="flex items-center gap-4 px-4 sm:px-5 py-4 rounded-xl border border-ld-butter/60 bg-gradient-to-r from-ld-butter/45 via-ld-cream/80 to-ld-cream/40">
                <SupportMentorIllustration />
                <div className="min-w-0">
                  <p className="m-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-lg font-semibold text-ld-onyx tracking-[-0.01em]">{SESSION_PLAN.price}</span>
                    <span className="text-[13px] text-ld-slate">{SESSION_PLAN.unit} · {bookingRules.sessionDurationMinutes} menit</span>
                    {SESSION_PLAN.originalPrice && <span className="text-xs text-ld-fog line-through">{SESSION_PLAN.originalPrice}</span>}
                  </p>
                  <p className="m-0 mt-1 text-[13px] text-ld-graphite leading-relaxed">
                    Pembayaran dilakukan langsung ke rekening mentor setelah jadwal dikonfirmasi, sebagai bentuk support nyata atas waktu dan ilmu yang dibagikan.
                  </p>
                </div>
              </div>

              <div className="lg:hidden flex flex-col gap-4">{contactCard}{terms}</div>

              {submitError && (
                <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-lg bg-red-50 border border-red-200" role="alert">
                  <p className="m-0 text-[13px] text-red-700">{submitError.message}</p>
                  {submitError.code === 'slot_taken' && (
                    <button type="button" onClick={() => goTo(2)} className="text-[13px] font-medium text-red-700 underline bg-transparent border-none cursor-pointer font-ld-sans">Ganti jadwal</button>
                  )}
                  {submitError.code === 'unauthorized' && (
                    <button type="button" onClick={() => { setSubmitError(null); setLoginOpen(true); }} className="text-[13px] font-medium text-red-700 underline bg-transparent border-none cursor-pointer font-ld-sans">Login ulang</button>
                  )}
                </div>
              )}

              {mobileActions}
            </section>
          )}
        </div>

        <aside className="hidden lg:flex lg:col-start-2 lg:row-start-2 flex-col gap-4 lg:sticky lg:top-32" aria-label={step === 3 ? 'Informasi kamu' : 'Ringkasan booking'}>
          {step === 3 ? contactCard : summary}
          {step === 3 && terms}
          {desktopActions}
        </aside>
      </div>
      {loginOpen && (
        <BookingLoginModal
          onLoggedIn={() => { setLoginOpen(false); track('mentoring_booking_logged_in', {}); }}
          onClose={() => setLoginOpen(false)}
        />
      )}
      {created && (
        <BookingSuccessModal
          {...created}
          onOpenDashboard={openDashboard}
          onClose={closeSuccess}
        />
      )}
    </div>
  );
};

const Empty: React.FC = () => <span className="text-ld-fog">Belum dipilih</span>;

const SummaryRow: React.FC<{ icon: React.ReactNode; label: string; children: React.ReactNode }> = ({ icon, label, children }) => (
  <div className="flex items-start gap-2.5">
    <span className="shrink-0 mt-0.5 text-ld-violet">{icon}</span>
    <div className="min-w-0">
      <p className="m-0 text-[11px] text-ld-steel">{label}</p>
      <div className="text-[13px] text-ld-graphite leading-snug break-words">{children}</div>
    </div>
  </div>
);

const ConfirmRow: React.FC<{ label: string; onEdit: () => void; children: React.ReactNode }> = ({ label, onEdit, children }) => (
  <div className="px-4 py-3.5 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 sm:grid-cols-[150px_1fr_auto] items-start">
    <dt className="text-[13px] text-ld-steel sm:pt-0.5">{label}</dt>
    <dd className="m-0 text-sm min-w-0 col-span-2 sm:col-span-1 row-start-2 sm:row-start-auto">{children}</dd>
    <button
      type="button"
      onClick={onEdit}
      aria-label={`Ubah ${label.toLowerCase()}`}
      className="col-start-2 row-start-1 sm:col-start-auto sm:row-start-auto justify-self-end inline-flex items-center gap-1 px-2 py-1 rounded-md border-none bg-transparent hover:bg-ld-cloud text-[13px] font-medium text-ld-violet cursor-pointer font-ld-sans"
    >
      <Pencil size={12} /> Ubah
    </button>
  </div>
);

export default BookingWizard;
