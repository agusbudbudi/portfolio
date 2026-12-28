import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CircleCheck, Loader2 } from 'lucide-react';
import Checkbox from '../../components/common/Checkbox';
import GoogleSignInButton from '../../components/common/GoogleSignInButton';
import RatingStar from '../../components/illustration/RatingStar';
import StatusState, { STATUS_PRIMARY, STATUS_SECONDARY } from '../../components/common/StatusState';
import PersonAvatar from '../portfolio-review/components/PersonAvatar';
import { track } from '../../lib/analytics';
import { ACCOUNT_NAME_MAX } from '../../lib/accountName';
import { validateTestimonial, type TestimonialErrors, type TestimonialField } from '../../lib/testimonialValidation';
import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import { TESTIMONIAL_LIMITS } from '../../types/testimonial';
import { EMPTY_DRAFT, readDraft, writeDraft, type TestimonialDraft } from './testimonialDraft';
import { submitTestimonial } from './testimonialApi';

// /testimoni: the page behind "tulis testimoni" links in emails and banners.
// Works with or without an account; an account's name and email are taken from
// the server. Add ?utm_source=... to a link to see where answers came from
// (broadcast emails add it by themselves).

const RATING_LABELS = ['', 'Kurang', 'Cukup', 'Baik', 'Sangat baik', 'Luar biasa'];
const FIELD_ORDER: TestimonialField[] = ['rating', 'text', 'name', 'role'];
const INPUT =
  'w-full box-border scroll-mt-24 scroll-mb-32 px-4 py-3 rounded-xl sm:px-3.5 sm:py-2.5 sm:rounded-lg border bg-white text-base sm:text-sm text-ld-onyx placeholder:text-ld-steel font-[inherit] focus:outline-2 focus:outline-ld-violet';
const inputClass = (error?: string) => `${INPUT} ${error ? 'border-red-400' : 'border-ld-ash'}`;
const LABEL = 'block mb-2 text-sm font-semibold text-ld-onyx';

const FieldError: React.FC<{ id: string; children?: string }> = ({ id, children }) =>
  children ? <p id={id} className="m-0 mt-1.5 text-xs text-red-600">{children}</p> : null;

/** Native radios behind the stars: arrow keys and screen readers work as usual. */
const StarPicker: React.FC<{ value: number; error?: string; onChange: (n: number) => void }> = ({ value, error, onChange }) => {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <fieldset className="m-0 p-0 sm:px-4 sm:py-8 border-none min-w-0 sm:rounded-t-2xl sm:bg-ld-cream text-center" aria-describedby={error ? 'rating-error' : undefined}>
      {/* The page title already asks this; only screen readers need the group name. */}
      <legend className="sr-only">Seberapa puas kamu dengan Mentor.QA?</legend>
      <div className="flex flex-col items-center gap-2">
        <div className="flex" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} onMouseEnter={() => setHover(n)} className="p-1 sm:p-1.5 cursor-pointer">
              <input
                type="radio" name="rating" id={n === 1 ? 'field-rating' : undefined} value={n}
                checked={value === n} onChange={() => { setHover(0); onChange(n); }} className="peer sr-only"
              />
              <span className="sr-only">{n} bintang, {RATING_LABELS[n]}</span>
              <span className="block rounded-lg transition-transform duration-150 ease-out hover:scale-110 active:scale-95 motion-reduce:transition-none motion-reduce:transform-none peer-focus-visible:outline-2 peer-focus-visible:outline-ld-violet">
                <RatingStar size={52} on={n <= shown} mood={shown || 1} className="block w-[clamp(38px,13vw,52px)] h-auto" />
              </span>
            </label>
          ))}
        </div>
        <span aria-hidden="true" className="text-sm font-semibold text-ld-onyx">{RATING_LABELS[shown]}</span>
      </div>
      <FieldError id="rating-error">{error}</FieldError>
    </fieldset>
  );
};

const TestimonialPage: React.FC = () => {
  const [params] = useSearchParams();
  const token = useAdminAuthStore((s) => s.token);
  const user = useAdminAuthStore((s) => s.user);
  const logout = useAdminAuthStore((s) => s.logout);

  const [draft, setDraft] = useState<TestimonialDraft>(readDraft);
  const [errors, setErrors] = useState<TestimonialErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const trap = useRef<HTMLInputElement>(null);

  const source = params.get('utm_source') ?? undefined;
  const loggedIn = !!token && !!user;

  useEffect(() => { if (!sent) writeDraft(draft); }, [draft, sent]);

  const change = <K extends keyof TestimonialDraft>(key: K, value: TestimonialDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const showErrors = (fields: TestimonialErrors) => {
    setErrors(fields);
    const first = FIELD_ORDER.find((f) => fields[f]);
    if (first) document.getElementById(`field-${first}`)?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setNotice(null);
    const input = {
      rating: draft.rating, text: draft.text, role: draft.role, consent: draft.consent, source,
      ...(loggedIn ? {} : { name: draft.name }),
    };
    const check = validateTestimonial(input, { guest: !loggedIn });
    if (!check.ok) return showErrors(check.errors);

    setBusy(true);
    const result = await submitTestimonial({ ...input, trap: trap.current?.value ?? '' }, loggedIn ? token : null);
    setBusy(false);
    if (result.ok) {
      track('testimonial_submitted', { rating: draft.rating, guest: !loggedIn, consent: draft.consent, source: check.value.source });
      writeDraft(null);
      setSent(true);
      setDraft(EMPTY_DRAFT);
      window.scrollTo(0, 0);
    } else if (result.reason === 'session') {
      logout();
      setNotice('Sesi loginmu sudah berakhir. Masuk lagi, atau isi nama untuk mengirim tanpa akun. Tulisanmu masih tersimpan.');
    } else if (result.reason === 'fields') {
      showErrors(result.fields);
    } else {
      setNotice(result.message);
    }
  };

  if (sent) {
    return (
      <section className="max-w-[560px] mx-auto px-4 sm:px-6 pt-28 sm:pt-36 pb-20">
        <StatusState
          role="status"
          illustration={<CircleCheck size={56} strokeWidth={1.5} className="mx-auto block text-emerald-500" aria-hidden="true" />}
          title="Terima kasih, testimonimu terkirim"
          message="Ceritamu membantu kami memperbaiki Mentor.QA, dan membantu calon QA lain yang masih ragu untuk mulai."
          actions={
            <>
              {loggedIn && <Link to="/dashboard" className={STATUS_PRIMARY}>Lanjut belajar</Link>}
              <Link to="/courses" className={loggedIn ? STATUS_SECONDARY : STATUS_PRIMARY}>Lihat QA Course</Link>
            </>
          }
        />
      </section>
    );
  }

  const length = [...draft.text.trim()].length;

  return (
    // same soft brand-blue glow as "Belajar, praktik, buktikan" on the home page (HomeVideoSection)
    <div className="relative bg-white bg-[radial-gradient(ellipse_75%_45%_at_50%_0%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)] font-ld-sans min-h-screen">
      <section className="relative max-w-[600px] mx-auto px-4 sm:px-6 pt-24 sm:pt-32 pb-32 sm:pb-24">
        <h1 className="m-0 text-center font-ld-display font-semibold text-[28px] sm:text-4xl leading-tight tracking-[-0.02em] text-ld-onyx text-balance">
          Gimana pengalamanmu di Mentor.QA?
        </h1>
        <p className="m-0 mt-3 text-center text-base leading-relaxed text-ld-slate text-balance">
          Beri rating dan ceritakan singkat. Sekitar 1 menit, bisa tanpa login.
        </p>

        <form noValidate onSubmit={handleSubmit} className="mt-6 sm:mt-9 sm:rounded-2xl sm:border sm:border-ld-frost sm:bg-white">
          <StarPicker value={draft.rating} error={errors.rating} onChange={(n) => change('rating', n)} />

          <div className="flex flex-col gap-6 pt-8 sm:gap-7 sm:p-8">
          <div>
            <label htmlFor="field-text" className={LABEL}>Ceritakan pengalamanmu</label>
            <textarea
              id="field-text" rows={5} value={draft.text} onChange={(e) => change('text', e.target.value)}
              placeholder="Misalnya: apa yang kamu pelajari, bagian yang paling membantu, atau perubahan yang kamu rasakan."
              aria-invalid={!!errors.text} aria-describedby={errors.text ? 'text-error text-count' : 'text-count'}
              className={`${inputClass(errors.text)} resize-y leading-relaxed`}
            />
            <div className="flex items-start justify-between gap-4">
              <FieldError id="text-error">{errors.text}</FieldError>
              <p id="text-count" className={`m-0 mt-1.5 ml-auto shrink-0 text-xs tabular-nums ${length > TESTIMONIAL_LIMITS.textMax ? 'text-red-600' : 'text-ld-slate'}`}>
                {length}/{TESTIMONIAL_LIMITS.textMax}
              </p>
            </div>
          </div>

          {loggedIn ? (
            <div>
              <p className={LABEL}>Dikirim sebagai</p>
              <div className="flex items-center gap-3 rounded-lg bg-ld-cloud px-3.5 py-3">
                <PersonAvatar name={user.name} src={user.avatarUrl ?? undefined} size={40} />
                <div className="min-w-0">
                  <p className="m-0 text-sm font-medium text-ld-onyx truncate">{user.name}</p>
                  <p className="m-0 text-xs text-ld-slate truncate">{user.email}</p>
                </div>
              </div>
              <p className="m-0 mt-1.5 text-xs leading-relaxed text-ld-slate">Emailmu tidak akan ditampilkan. Kalau kamu pernah mengirim testimoni, kiriman ini menggantikannya.</p>
            </div>
          ) : (
            <div>
              <label htmlFor="field-name" className={LABEL}>Nama</label>
              <input
                id="field-name" type="text" autoComplete="name" maxLength={ACCOUNT_NAME_MAX} value={draft.name} placeholder="Misalnya: Rina Pratama"
                onChange={(e) => change('name', e.target.value)}
                aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined} className={inputClass(errors.name)}
              />
              <FieldError id="name-error">{errors.name}</FieldError>
              <p className="m-0 my-3.5 flex items-center gap-3 text-xs text-ld-slate before:h-px before:flex-1 before:bg-ld-frost after:h-px after:flex-1 after:bg-ld-frost">
                atau isi otomatis dari akunmu
              </p>
              <GoogleSignInButton onSuccess={() => setNotice(null)} onError={setNotice} />
            </div>
          )}

          <div>
            <label htmlFor="field-role" className={LABEL}>Pekerjaan atau posisi <span className="font-normal text-ld-slate">(opsional)</span></label>
            <input
              id="field-role" type="text" maxLength={TESTIMONIAL_LIMITS.roleMax} value={draft.role} placeholder="Misalnya: Manual QA, fresh graduate"
              onChange={(e) => change('role', e.target.value)}
              aria-invalid={!!errors.role} aria-describedby={errors.role ? 'role-error' : undefined} className={inputClass(errors.role)}
            />
            <FieldError id="role-error">{errors.role}</FieldError>
          </div>

          <Checkbox
            boxed checked={draft.consent} onChange={(v) => change('consent', v)}
            description="Kalau tidak dicentang, hanya tim kami yang membacanya."
          >
            Boleh tampilkan nama, {loggedIn && 'foto profil, '}pekerjaan, rating, dan testimoni ini di Mentor.QA
          </Checkbox>

          <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
            {/* Bot trap: a neutral name and the ignore flags keep autofill and password managers out. */}
            <input ref={trap} type="text" name="tst_trap" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" data-bwignore="true" data-form-type="other" />
          </div>

          {/* Phones: pinned to the bottom so sending is always one tap away. */}
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ld-frost bg-white px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:static sm:border-none sm:p-0">
            {notice && <p role="alert" className="m-0 mb-3 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{notice}</p>}
            <button type="submit" disabled={busy} className={`${STATUS_PRIMARY} w-full max-sm:h-12 max-sm:rounded-xl max-sm:text-base disabled:opacity-60 disabled:cursor-not-allowed`}>
              {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
              {busy ? 'Mengirim…' : 'Kirim testimoni'}
            </button>
          </div>
          <p className="m-0 -mt-2 text-center text-xs text-ld-slate sm:-mt-4">
              Cara kami mengelola datamu ada di <Link to="/kebijakan-privasi" className="text-ld-violet">Kebijakan Privasi</Link>.
          </p>
          </div>
        </form>
      </section>
    </div>
  );
};

export default TestimonialPage;
