// BookingWizard – the public mentoring booking (/mentoring/booking) as three
// steps: 1 materi & mentor, 2 jadwal, 3 konfirmasi, then WhatsApp. The step
// lives in the URL (?langkah=2) so the browser Back button walks back through
// the steps; a step can't be reached before the ones before it are valid.
import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar, Check, CheckCircle2, Clock, ExternalLink, MessageCircle, Pencil, Send, User as UserIcon, Wallet } from 'lucide-react';
import { track } from '../../../../lib/analytics';
import type { MentoringConfig, MentorConfig } from '../../../../hooks/useConfig';
import { useDraft } from '../../../../hooks/useDraft';
import { formatDateLabel, getAvailableDates, getNextAvailableDate, getTimeSlotsForMentorAndDate, parseDateId } from '../../../../lib/dates';
import { generateWhatsAppLink } from '../../../../lib/whatsapp';
import { validateForm, type ValidationErrors } from '../../../../lib/validation';
import { useBookingStore } from '../../../../store/useBookingStore';
import { MENTORING_PLANS } from '../../data/pricingPlans';
import DateField from './DateField';
import TopicsField from './TopicsField';
import MentorField from './MentorField';
import TimeField from './TimeField';
import IntroField from './IntroField';

type Step = 1 | 2 | 3;

const STEPS: { step: Step; label: string; short: string }[] = [
  { step: 1, label: 'Materi & mentor', short: 'Materi' },
  { step: 2, label: 'Jadwal', short: 'Jadwal' },
  { step: 3, label: 'Konfirmasi', short: 'Konfirmasi' },
];

const NO_ERRORS: ValidationErrors = { date: null, topics: null, mentorId: null, time: null, introduction: null };
const STEP_FIELDS: Record<1 | 2, (keyof ValidationErrors)[]> = {
  1: ['topics', 'introduction', 'mentorId'],
  2: ['date', 'time'],
};

/** Single session = the price a booking from this page starts at. */
const SESSION_PLAN = MENTORING_PLANS[0];

const BTN_PRIMARY = 'inline-flex items-center justify-center gap-2 min-h-11 max-sm:min-h-12 px-5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium font-ld-sans border-none cursor-pointer transition-colors no-underline';
const BTN_SECONDARY = 'inline-flex items-center justify-center gap-2 min-h-11 max-sm:min-h-12 px-4 rounded-lg border border-ld-ash bg-white hover:bg-ld-cloud text-ld-graphite text-sm font-medium font-ld-sans cursor-pointer transition-colors no-underline';
const CARD = 'rounded-xl border border-ld-ash bg-white';

function parseStep(value: string | null): Step {
  return value === '2' ? 2 : value === '3' ? 3 : 1;
}

const Stepper: React.FC<{ current: Step; reachable: (s: Step) => boolean; onGo: (s: Step) => void }> = ({ current, reachable, onGo }) => (
  <ol className="m-0 p-0 list-none flex items-center gap-2 sm:gap-3" aria-label="Langkah booking">
    {STEPS.map(({ step, label, short }, i) => {
      const done = step < current;
      const active = step === current;
      const canGo = !active && reachable(step);
      return (
        <li key={step} className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 last:flex-none">
          <button
            type="button"
            onClick={() => canGo && onGo(step)}
            disabled={!canGo}
            aria-current={active ? 'step' : undefined}
            className={`flex items-center gap-2 min-w-0 p-0 border-none bg-transparent font-ld-sans ${canGo ? 'cursor-pointer' : 'cursor-default'}`}
          >
            <span
              className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                active ? 'bg-ld-violet text-white' : done ? 'bg-[#e3f2ff] text-[#1a74d4]' : 'bg-ld-cloud text-ld-steel border border-ld-ash'
              }`}
            >
              {done ? <Check size={14} strokeWidth={3} /> : step}
            </span>
            <span className={`text-[13px] sm:text-sm font-medium truncate ${active ? 'text-ld-onyx' : done ? 'text-ld-graphite' : 'text-ld-steel'}`}>
              <span className="sm:hidden">{short}</span>
              <span className="hidden sm:inline">{label}</span>
            </span>
          </button>
          {i < STEPS.length - 1 && <span aria-hidden="true" className={`flex-1 h-px min-w-3 ${done ? 'bg-ld-violet/50' : 'bg-ld-ash'}`} />}
        </li>
      );
    })}
  </ol>
);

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
  const requestedStep = parseStep(searchParams.get('langkah'));

  const defaultDate = getNextAvailableDate(availableDays, mentors, bookingRules.daysInAdvanceMin, bookingRules.daysInAdvanceMax) ?? '';

  const {
    date, selectedTopics, mentorId, time, introduction,
    setDate, setSelectedTopics, setMentorId, setTime, setIntroduction, restoreDraft, resetForm,
  } = useBookingStore();

  const [errors, setErrors] = useState<ValidationErrors>(NO_ERRORS);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { save, restore, clear } = useDraft();
  const hasMounted = useRef(false);

  // Restore a saved draft once, on mount.
  useEffect(() => {
    const savedData = restore();
    if (savedData) restoreDraft(savedData);
    else if (!date) setDate(defaultDate);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-save every change (skip the first render: that's the restore).
  useEffect(() => {
    if (!hasMounted.current) { hasMounted.current = true; return; }
    save({ date, topics: selectedTopics, mentorId, time, introduction });
  }, [date, selectedTopics, mentorId, time, introduction]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const formData = { date, topics: selectedTopics, mentorId, time, introduction };
  const stepErrors = (s: 1 | 2): ValidationErrors => {
    const all = validateForm(formData, bookingRules.maxTopicsSelectable);
    const only = { ...NO_ERRORS };
    for (const f of STEP_FIELDS[s]) only[f] = all[f];
    if (s === 2 && date && !mentorDates.includes(date)) only.date = 'Mentor tidak tersedia di tanggal ini. Pilih tanggal lain.';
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
  useEffect(() => {
    if (requestedStep === step) return;
    const fixed = new URLSearchParams(searchParams);
    if (step === 1) fixed.delete('langkah'); else fixed.set('langkah', String(step));
    setSearchParams(fixed, { replace: true });
  }, [requestedStep, step, searchParams, setSearchParams]);

  const goTo = (s: Step) => {
    setErrors(NO_ERRORS);
    const next = new URLSearchParams(searchParams);
    if (s === 1) next.delete('langkah'); else next.set('langkah', String(s));
    setSearchParams(next);
  };

  const next = (from: 1 | 2) => {
    const found = stepErrors(from);
    if (Object.values(found).some((v) => v !== null)) {
      setErrors(found);
      return;
    }
    // Entering the schedule: keep the date only if the chosen mentor works that day.
    if (from === 1 && mentor && !mentorDates.includes(date)) setDate(mentorDates[0] ?? '');
    track('mentoring_booking_step_completed', { step: from });
    goTo((from + 1) as Step);
  };

  const send = () => {
    if (!mentor || !reachable(3)) return;
    const link = generateWhatsAppLink({
      mentorPhone: mentor.whatsapp,
      mentorName: mentor.name,
      dateId: date,
      time,
      topics: topicLabels,
      introduction: introduction.trim(),
      sessionDurationMinutes: bookingRules.sessionDurationMinutes,
    });
    track('mentoring_booking_sent', { channel: 'public_whatsapp', mentor_id: mentor.id, topics_count: selectedTopics.length });
    window.open(link, '_blank', 'noopener,noreferrer');
    clear();
    setSentTo(mentor.name);
    resetForm(defaultDate);
    goTo(1);
  };

  if (sentTo) {
    return (
      <div className={`${CARD} max-w-xl mx-auto p-6 sm:p-8 text-center flex flex-col items-center gap-3`} role="status" aria-live="polite">
        <span className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 size={28} /></span>
        <h2 className="m-0 text-xl font-semibold text-ld-onyx">Pesan WhatsApp siap dikirim</h2>
        <p className="m-0 text-sm text-ld-slate leading-relaxed max-w-sm">
          WhatsApp terbuka dengan pesan untuk <strong className="text-ld-graphite">{sentTo}</strong>. Kirim pesannya, lalu mentor akan mengonfirmasi jadwal dan info pembayaran.
        </p>
        <p className="m-0 text-xs text-ld-steel">WhatsApp tidak terbuka? Cek pop-up blocker browser kamu.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setSentTo(null)} className={BTN_SECONDARY}>Booking sesi lain</button>
          <Link to="/mentoring" className={BTN_PRIMARY}>Kembali ke Mentoring</Link>
        </div>
      </div>
    );
  }

  const summary = (
    <div className={`${CARD} p-4 flex flex-col gap-3.5`}>
      <p className="m-0 text-[10px] font-medium tracking-widest uppercase text-ld-violet">Ringkasan booking</p>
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
      <div className="pt-3 border-t border-ld-frost flex items-baseline justify-between gap-2">
        <span className="text-[13px] text-ld-slate">Biaya</span>
        <span className="text-sm font-semibold text-ld-onyx">
          {SESSION_PLAN.originalPrice && <span className="mr-1.5 text-xs font-normal text-ld-fog line-through">{SESSION_PLAN.originalPrice}</span>}
          {SESSION_PLAN.price} <span className="text-xs font-normal text-ld-slate">{SESSION_PLAN.unit}</span>
        </span>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <Stepper current={step} reachable={reachable} onGo={goTo} />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        <div className="min-w-0">
          {step === 1 && (
            <section className={`${CARD} p-4 sm:p-6 flex flex-col gap-5`} aria-labelledby="step-1-title">
              <div>
                <h2 id="step-1-title" className="m-0 text-lg font-semibold text-ld-onyx">Apa yang ingin kamu bahas?</h2>
                <p className="m-0 mt-1 text-sm text-ld-slate">Pilih topik, ceritakan kebutuhanmu, lalu pilih mentor yang cocok.</p>
              </div>
              <TopicsField
                topics={topics}
                selected={selectedTopics}
                maxSelectable={bookingRules.maxTopicsSelectable}
                onChange={(t) => { setSelectedTopics(t); setErrors((e) => ({ ...e, topics: null, mentorId: null })); }}
                error={errors.topics}
              />
              <div className="h-px bg-ld-frost" />
              <IntroField
                value={introduction}
                onChange={(v) => { setIntroduction(v); setErrors((e) => ({ ...e, introduction: null })); }}
                error={errors.introduction}
                minLength={bookingRules.minIntroductionLength}
              />
              <div className="h-px bg-ld-frost" />
              <MentorField
                mentors={mentors}
                selectedTopics={selectedTopics}
                selectedDate=""
                value={mentorId}
                onChange={(id) => { setMentorId(id); setErrors((e) => ({ ...e, mentorId: null })); }}
                error={errors.mentorId}
              />
              <div className="pt-4 border-t border-ld-frost flex justify-end">
                <button type="button" onClick={() => next(1)} className={`${BTN_PRIMARY} w-full sm:w-auto`}>
                  Lanjut: Pilih jadwal <ArrowRight size={16} />
                </button>
              </div>
            </section>
          )}

          {step === 2 && mentor && (
            <section className={`${CARD} p-4 sm:p-6 flex flex-col gap-5`} aria-labelledby="step-2-title">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="step-2-title" className="m-0 text-lg font-semibold text-ld-onyx">Kapan kamu ingin sesi?</h2>
                  <p className="m-0 mt-1 text-sm text-ld-slate">Kalender hanya menampilkan hari {mentor.name} tersedia.</p>
                </div>
                <button type="button" onClick={() => goTo(1)} className="inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full border border-ld-ash bg-white hover:bg-ld-cloud text-[13px] text-ld-graphite cursor-pointer font-ld-sans">
                  <MentorAvatar mentor={mentor} size={24} /> {mentor.name} <Pencil size={12} className="text-ld-steel" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <DateField
                  availableDateIds={mentorDates}
                  value={date}
                  onChange={(d) => { setDate(d); setErrors((e) => ({ ...e, date: null, time: null })); }}
                  error={errors.date}
                />
                <TimeField
                  mentor={mentor}
                  selectedDate={date}
                  sessionDurationMinutes={bookingRules.sessionDurationMinutes}
                  value={time}
                  onChange={(t) => { setTime(t); setErrors((e) => ({ ...e, time: null })); }}
                  error={errors.time}
                />
              </div>
              <div className="pt-4 border-t border-ld-frost flex flex-col-reverse sm:flex-row sm:justify-between gap-2">
                <button type="button" onClick={() => goTo(1)} className={BTN_SECONDARY}><ArrowLeft size={16} /> Kembali</button>
                <button type="button" onClick={() => next(2)} className={BTN_PRIMARY}>Lanjut: Konfirmasi <ArrowRight size={16} /></button>
              </div>
            </section>
          )}

          {step === 3 && mentor && (
            <section className={`${CARD} p-4 sm:p-6 flex flex-col gap-5`} aria-labelledby="step-3-title">
              <div>
                <h2 id="step-3-title" className="m-0 text-lg font-semibold text-ld-onyx">Cek lagi sebelum dikirim</h2>
                <p className="m-0 mt-1 text-sm text-ld-slate">Detail ini akan dikirim ke mentor lewat WhatsApp.</p>
              </div>

              <dl className="m-0 rounded-lg border border-ld-frost divide-y divide-ld-frost">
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

              <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 border border-amber-200">
                <Wallet size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <p className="m-0 text-[13px] text-amber-800 leading-relaxed">
                  <strong>Biaya {SESSION_PLAN.price} {SESSION_PLAN.unit}.</strong> Pembayaran langsung ke rekening mentor setelah jadwal dikonfirmasi.
                </p>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-lg bg-emerald-50 border border-emerald-200">
                <MessageCircle size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                <p className="m-0 text-[13px] text-emerald-800 leading-relaxed">
                  WhatsApp akan terbuka dengan pesan yang sudah terisi. Cukup kirim, lalu mentor mengonfirmasi ketersediaan dan info pembayaran.
                </p>
              </div>

              <div className="pt-4 border-t border-ld-frost flex flex-col-reverse sm:flex-row sm:justify-between gap-2">
                <button type="button" onClick={() => goTo(2)} className={BTN_SECONDARY}><ArrowLeft size={16} /> Kembali</button>
                <button type="button" onClick={send} className={BTN_PRIMARY} aria-label="Kirim permintaan booking via WhatsApp">
                  <Send size={16} /> Kirim via WhatsApp
                </button>
              </div>
            </section>
          )}
        </div>

        <aside className="hidden lg:flex flex-col gap-4 lg:sticky lg:top-24" aria-label="Ringkasan booking">
          {summary}
          <a
            href="https://dealls.com/mentoring/agus-budiman-765"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-4 py-3 rounded-xl border border-ld-lilac bg-ld-cloud hover:bg-ld-frost hover:border-ld-lavender transition-all duration-200 group no-underline"
          >
            <img src="https://i.imgur.com/uRMmt6z.jpeg" alt="Dealls" loading="lazy" decoding="async" className="w-10 h-10 rounded-lg object-cover shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="inline-block px-1.5 py-0.5 rounded bg-ld-lilac text-ld-violet text-[9px] font-medium uppercase tracking-widest mb-0.5">Also available on</span>
              <p className="m-0 text-[13px] font-medium text-ld-graphite leading-snug">Dealls Mentoring</p>
            </div>
            <ExternalLink size={14} className="shrink-0 text-ld-fog group-hover:text-ld-violet transition-colors" />
          </a>
        </aside>
      </div>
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
