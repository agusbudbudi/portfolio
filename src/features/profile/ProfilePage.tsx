import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Check, Download, ExternalLink, Loader2, LogOut, Pencil } from 'lucide-react';
import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../store/useSnackbarStore';
import { confirmAction } from '../../store/useConfirmStore';
import { usePortfolioProfileStore } from '../../store/usePortfolioProfileStore';
import { useMentorProfileStore } from '../../store/useMentorProfileStore';
import { useConfig } from '../../hooks/useConfig';
import { UnauthorizedError } from '../../lib/adminApi';
import { track } from '../../lib/analytics';
import { certificateFileUrl, credentialId } from '../../lib/certificate';
import type { Certificate } from '../../types/certificate';
import type { AccountProfile } from '../../types/profile';
import CertificateSearchIllustration from '../../components/illustration/CertificateSearchIllustration';
import GoogleLogo from '../../components/illustration/GoogleLogo';
import MentorMark from '../../components/illustration/MentorMark';
import { GlassMentoringIcon } from '../../components/illustration/GlassProgramIcons';
import { fetchMyCertificates } from '../certificate/lib/certificateApi';
import { linkedInAddToProfileUrl } from '../certificate/lib/share';
import { useFileDownload } from '../certificate/lib/useFileDownload';
import { myReviewsCache } from '../portfolio-review/lib/reviewCache';
import { fetchMyReviews } from '../portfolio-review/lib/portfolioReviewApi';
import { EDITOR_BASE_PATH } from '../admin/components/mentee/portfolio-editor/sections';
import { fetchProfile, resetProfileName, saveProfileCv, saveProfileName } from './lib/profileApi';
import { buildAchievements, formatMonthYear, initials, profileChecklist, sharpGoogleAvatar, type ProfileStepId } from './lib/achievements';
import VerifiedAchievements from './components/VerifiedAchievements';
import EditNameModal from './components/EditNameModal';
import CvUploadField from '../admin/components/mentee/CvUploadField';

// /dashboard/profil: the signed-in account's own page (every dashboard view).
// Identity + editable name on the left, verified achievements on the right.
// Phase 1 is private; VerifiedAchievements is built to be reused on a public
// talent page later (PRD tab "Profile").

type View = 'admin' | 'mentor' | 'user';

const CARD = 'rounded-2xl border border-ld-frost bg-white';
const BTN = 'whitespace-nowrap inline-flex items-center justify-center gap-2 min-h-10 max-sm:min-h-11 px-3.5 rounded-lg text-[13px] max-sm:text-sm font-medium font-ld-sans no-underline cursor-pointer transition-colors disabled:cursor-wait disabled:opacity-70';
const BTN_PRIMARY = `${BTN} border-none bg-ld-violet hover:bg-[#1f87e6] text-white`;
const BTN_SECONDARY = `${BTN} border border-ld-ash bg-white hover:bg-ld-cloud text-ld-graphite`;
const LINKEDIN_ORGANIZATION_ID = (import.meta.env.VITE_LINKEDIN_ORGANIZATION_ID as string | undefined) || undefined;

// Chips only for staff roles; every account is a mentee, so that one says nothing.
const ROLE_LABELS: Record<string, string> = { admin: 'Admin', mentor: 'Mentor' };

const ProfilePage: React.FC<{ view: View }> = ({ view }) => {
  const token = useAdminAuthStore((s) => s.token) ?? '';
  const user = useAdminAuthStore((s) => s.user);
  const logout = useAdminAuthStore((s) => s.logout);
  const setUserName = useAdminAuthStore((s) => s.setUserName);
  const showSnackbar = useSnackbarStore((s) => s.show);

  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [profileError, setProfileError] = useState(false);
  const [certificates, setCertificates] = useState<Certificate[] | null>(null);
  const [certificatesError, setCertificatesError] = useState(false);
  const [editing, setEditing] = useState(false);
  const [cvSaving, setCvSaving] = useState(false);
  const [cvError, setCvError] = useState<string | null>(null);
  const reviews = myReviewsCache.useEntry(token, () => (token ? fetchMyReviews(token) : Promise.resolve([])), 'Gagal memuat review.');

  const { portfolio, loaded: portfolioLoaded, load: loadPortfolio } = usePortfolioProfileStore();
  const { mentor, load: loadMentor } = useMentorProfileStore();
  const { config } = useConfig();

  const loadAll = useCallback(() => {
    if (!token) return;
    fetchProfile(token)
      .then((p) => { setProfile(p); setProfileError(false); setUserName(p.name); })
      .catch((err) => { if (!(err instanceof UnauthorizedError)) setProfileError(true); });
    fetchMyCertificates(token)
      .then((items) => { setCertificates(items); setCertificatesError(false); })
      .catch((err) => { if (!(err instanceof UnauthorizedError)) setCertificatesError(true); });
  }, [token, setUserName]);

  useEffect(() => { loadAll(); }, [loadAll]);
  // The admin view doesn't load these member stores on its own.
  useEffect(() => { if (!portfolioLoaded) void loadPortfolio(); }, [portfolioLoaded, loadPortfolio]);
  useEffect(() => { if (!mentor) void loadMentor(); }, [mentor, loadMentor]);

  const achievements = buildAchievements(certificates ?? [], reviews.value ?? []);
  const dataReady = certificates !== null && reviews.value !== undefined;

  const viewed = useRef(false);
  useEffect(() => {
    if (viewed.current || !dataReady || !portfolioLoaded) return;
    viewed.current = true;
    track('profile_viewed', { view, certificates: achievements.certificates.length, has_portfolio: !!portfolio });
  }, [dataReady, portfolioLoaded, view, achievements.certificates.length, portfolio]);

  if (!user) return null;

  const name = profile?.name ?? user.name;
  const email = profile?.email ?? user.email;
  const rawAvatar = profile?.avatarUrl ?? user.avatarUrl;
  const avatarUrl = rawAvatar ? sharpGoogleAvatar(rawAvatar) : null;
  const roles = (profile?.roles ?? user.roles).filter((r) => ROLE_LABELS[r]);
  const verifiedMentor = mentor?.verificationStatus === 'verified';
  const topicLabels = new Map((config?.topics ?? []).map((t) => [t.id, t.label]));
  const mentorTopics = (mentor?.expertise ?? []).map((id) => topicLabels.get(id)).filter((l): l is string => !!l);

  const cta = (target: string) => track('profile_cta_clicked', { target });

  const saveName = async (next: string): Promise<string | null> => {
    try {
      const updated = await saveProfileName(next, token);
      setProfile(updated);
      setUserName(updated.name);
      setEditing(false);
      track('profile_name_changed', { action: 'edit' });
      showSnackbar('Nama disimpan.', 'success');
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'Gagal menyimpan nama.';
    }
  };

  const resetName = async (): Promise<string | null> => {
    try {
      const updated = await resetProfileName(token);
      setProfile(updated);
      setUserName(updated.name);
      setEditing(false);
      track('profile_name_changed', { action: 'reset_google' });
      showSnackbar('Nama kembali mengikuti akun Google.', 'success');
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'Gagal mengubah nama.';
    }
  };

  // One CV per account: saved on the account, and the portfolio reads the same
  // file (portfolioStore). Mirror it into the loaded portfolio so the editor
  // shows it without a reload.
  const saveCv = async (url: string | undefined) => {
    if (!token) return;
    if (!url && !(await confirmAction({
      title: 'Hapus CV?',
      description: 'CV ini juga hilang dari portfolio kamu. Kamu bisa mengunggahnya lagi kapan saja.',
      confirmLabel: 'Hapus CV',
    }))) return;
    setCvSaving(true);
    setCvError(null);
    try {
      const updated = await saveProfileCv(url ?? null, token);
      setProfile(updated);
      const current = usePortfolioProfileStore.getState().portfolio;
      if (current) {
        usePortfolioProfileStore.setState({
          portfolio: { ...current, data: { ...current.data, profile: { ...current.data.profile, cvUrl: updated.cvUrl ?? undefined } } },
        });
      }
      track('profile_cv_changed', { action: url ? 'upload' : 'remove', has_portfolio: !!current });
      showSnackbar(url ? 'CV disimpan. Portfolio kamu ikut memakai CV ini.' : 'CV dihapus.', 'success');
    } catch (err) {
      setCvError(err instanceof Error ? err.message : 'Gagal menyimpan CV.');
    } finally {
      setCvSaving(false);
    }
  };

  const portfolioUrl = portfolio ? `/portfolio/${portfolio.slug}` : null;

  return (
    <div className="max-w-[1180px] grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-4 lg:gap-5 items-start font-ld-sans">
      {/* Not sticky: with CV, mentor and account cards it is taller than a laptop screen. */}
      <div className="flex flex-col gap-4">
        <section aria-label="Identitas" className={`${CARD} overflow-hidden`}>
          {/* Banner: the Mentor.QA "M" tilted 10° (same treatment as the course
              detail hero), on the right so the avatar overlapping the left stays clear,
              cropped by the banner and faded toward the bottom. */}
          <div className="relative h-14 md:h-[72px] overflow-hidden bg-[linear-gradient(135deg,#e3f2ff,#cfe7ff)]" aria-hidden="true">
            <MentorMark className="pointer-events-none absolute right-3 md:right-5 -top-3 md:-top-4 w-[120px] md:w-[140px] h-auto rotate-[10deg] origin-center text-ld-violet opacity-[0.3] [mask-image:linear-gradient(180deg,#000_0%,rgba(0,0,0,0.55)_45%,rgba(0,0,0,0.15)_85%,transparent_100%)]" />
          </div>
          <div className="relative z-[1] px-4 md:px-5 pb-5 -mt-8 md:-mt-9 flex flex-col gap-3.5">
            {avatarUrl ? (
              <img src={avatarUrl} alt="" width={72} height={72} referrerPolicy="no-referrer" className="w-16 h-16 md:w-[72px] md:h-[72px] rounded-full object-cover border-4 border-white bg-ld-lilac" />
            ) : (
              <span aria-hidden="true" className="w-16 h-16 md:w-[72px] md:h-[72px] rounded-full border-4 border-white bg-[#cfe7ff] text-ld-violet flex items-center justify-center text-xl md:text-2xl font-semibold">
                {initials(name)}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="m-0 text-xl md:text-[22px] font-semibold text-ld-onyx leading-tight break-words min-w-0">{name}</p>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  disabled={!profile}
                  aria-label="Ubah nama"
                  title="Ubah nama"
                  className="shrink-0 w-10 h-10 md:w-8 md:h-8 flex items-center justify-center rounded-lg border border-ld-frost bg-white text-ld-slate hover:bg-ld-cloud hover:text-ld-onyx cursor-pointer disabled:cursor-wait disabled:opacity-60"
                >
                  <Pencil size={15} aria-hidden="true" />
                </button>
              </div>
              <p className="m-0 mt-1 text-[13px] text-ld-slate break-all">{email}</p>
              <p className="m-0 mt-0.5 text-xs text-ld-fog">Email dari akun Google, tidak bisa diubah</p>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {roles.map((r) => (
                <span key={r} className="px-2 py-0.5 rounded-full bg-ld-lilac text-[#1a6fc0] text-xs font-semibold">{ROLE_LABELS[r]}</span>
              ))}
              {profile ? (
                <span className="px-2 py-0.5 rounded-full bg-ld-cloud text-ld-slate text-xs font-medium">Bergabung sejak {formatMonthYear(profile.createdAt)}</span>
              ) : !profileError && (
                <span className="w-40 h-[22px] rounded-full bg-ld-frost/70 motion-safe:animate-pulse" aria-hidden="true" />
              )}
            </div>
            {profileError && (
              <p className="m-0 text-xs text-red-600" role="alert">
                Gagal memuat profil. <button type="button" onClick={loadAll} className="p-0 border-none bg-transparent text-xs font-semibold text-ld-violet underline cursor-pointer">Coba lagi</button>
              </p>
            )}
          </div>

          <div className="border-t border-ld-frost px-4 md:px-5 py-4 bg-ld-cloud/50 flex flex-col gap-2.5">
            {!portfolioLoaded ? (
              <div className="h-[72px] rounded-lg bg-ld-frost/50 motion-safe:animate-pulse" aria-hidden="true" />
            ) : portfolio?.status === 'published' && portfolioUrl ? (
              <>
                <p className="m-0 flex items-center gap-2 text-[13px] text-ld-graphite">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                  Portfolio kamu sudah <strong className="font-semibold text-ld-onyx">publish</strong>
                </p>
                <div className="flex gap-2 flex-wrap">
                  <a href={portfolioUrl} target="_blank" rel="noopener noreferrer" onClick={() => cta('portfolio_public')} className={BTN_PRIMARY}>
                    <ExternalLink size={15} aria-hidden="true" /> Lihat portfolio publik
                  </a>
                  <Link to={EDITOR_BASE_PATH} onClick={() => cta('portfolio_edit')} className={BTN_SECONDARY}>Edit</Link>
                </div>
              </>
            ) : portfolio ? (
              <>
                <p className="m-0 flex items-center gap-2 text-[13px] text-ld-graphite">
                  <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
                  Portfolio masih <strong className="font-semibold text-ld-onyx">draft</strong>
                </p>
                <Link to={EDITOR_BASE_PATH} onClick={() => cta('portfolio_edit')} className={`${BTN_SECONDARY} self-start`}>Lanjutkan portfolio</Link>
              </>
            ) : (
              <>
                <p className="m-0 text-[13px] leading-relaxed text-ld-graphite">Belum punya portfolio. Buat sekarang, pencapaianmu di Mentor.QA bisa ikut ditampilkan.</p>
                <Link to="/dashboard/portfolios" onClick={() => cta('portfolio_create')} className={`${BTN_PRIMARY} self-start`}>Buat portfolio</Link>
              </>
            )}
          </div>
        </section>

        <section id="cv" aria-labelledby="pf-cv" className={`${CARD} p-4 md:p-5 flex flex-col gap-3 scroll-mt-24`}>
          <div>
            <h2 id="pf-cv" className="m-0 text-[15px] font-semibold text-ld-onyx">CV</h2>
            <p className="m-0 mt-0.5 text-[13px] leading-relaxed text-ld-slate">
              Dipakai juga di portfolio kamu.
            </p>
          </div>
          {profile ? (
            <CvUploadField label="CV (PDF)" value={profile.cvUrl ?? undefined} onChange={saveCv} saving={cvSaving} />
          ) : (
            <div className="h-[94px] rounded-xl bg-ld-frost/50 motion-safe:animate-pulse" aria-hidden="true" />
          )}
          {cvError && <p className="m-0 text-xs text-red-600" role="alert">{cvError}</p>}
        </section>

        {verifiedMentor && (
          <section aria-labelledby="pf-mentor" className={`${CARD} p-4 md:p-5 flex flex-col gap-3`}>
            <div className="flex items-center gap-2.5 flex-wrap">
              <GlassMentoringIcon size={32} className="shrink-0" />
              <h2 id="pf-mentor" className="m-0 text-[15px] font-semibold text-ld-onyx">Profil mentor</h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">Terverifikasi</span>
            </div>
            {mentorTopics.length > 0 && <p className="m-0 text-[13px] text-ld-slate leading-relaxed">{mentorTopics.join(' · ')}</p>}
            <Link to="/dashboard/mentor" onClick={() => cta('mentor_profile')} className={`${BTN_SECONDARY} self-start`}>Kelola profil mentor</Link>
          </section>
        )}

        <section aria-labelledby="pf-account" className={`${CARD} p-4 md:p-5 flex flex-col gap-3`}>
          <h2 id="pf-account" className="m-0 text-[11px] font-semibold uppercase tracking-widest text-ld-fog">Akun</h2>
          <div className="flex items-center gap-2.5">
            <GoogleLogo size={24} className="shrink-0" />
            <span className="min-w-0">
              <span className="block text-[13px] font-medium text-ld-onyx">Masuk dengan Google</span>
              <span className="block text-xs text-ld-fog">Foto dan email ikut akun Google</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => { logout(); showSnackbar('Kamu telah berhasil keluar.', 'info'); }}
            className={`${BTN} w-full border border-red-200 bg-white text-red-600 hover:bg-red-50 hover:border-red-300 focus-visible:outline-2 focus-visible:outline-red-400 focus-visible:outline-offset-2`}
          >
            <LogOut size={15} aria-hidden="true" /> Logout
          </button>
        </section>
      </div>

      <div className="flex flex-col gap-4 min-w-0">
        {!dataReady && !certificatesError && !reviews.error ? (
          <div className="flex flex-col gap-4" aria-busy="true" aria-label="Memuat pencapaian">
            <div className={`${CARD} h-[188px] motion-safe:animate-pulse`} />
            <div className={`${CARD} h-[160px] motion-safe:animate-pulse`} />
          </div>
        ) : (
          <>
            {portfolioLoaded && profile && (
              <ProfileChecklist
                steps={profileChecklist({ hasCv: !!profile.cvUrl, portfolioStatus: portfolio?.status ?? null, certificates: achievements.certificates.length })}
                onStepClick={(id) => cta(`checklist_${id}`)}
              />
            )}
            {(certificatesError || (reviews.error && reviews.value === undefined)) && (
              <p className="m-0 px-4 py-3 rounded-xl border border-red-200 bg-red-50 text-[13px] text-red-700" role="alert">
                Sebagian pencapaian gagal dimuat.{' '}
                <button type="button" onClick={loadAll} className="p-0 border-none bg-transparent text-[13px] font-semibold text-red-700 underline cursor-pointer">Coba lagi</button>
              </p>
            )}
            <VerifiedAchievements
              achievements={achievements}
              headerAction={
                <Link to="/c" className="min-h-10 inline-flex items-center text-[13px] font-medium text-ld-violet no-underline hover:text-[#1f87e6]">
                  Verifikasi sertifikat
                </Link>
              }
              renderCertificateActions={(c) => <CertificateActions certificate={c} />}
              renderReviewAction={(badge) => (
                <Link to={`/dashboard/reviews/${badge.reviewId}`} className={`${BTN_SECONDARY} self-start sm:self-auto`}>Lihat hasil review</Link>
              )}
              empty={
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 p-4 sm:p-5 rounded-xl border border-dashed border-ld-ash bg-ld-cloud/40">
                  <CertificateSearchIllustration className="w-24 h-auto shrink-0 self-center sm:self-auto" />
                  <div className="flex-1 min-w-0">
                    <p className="m-0 text-[15px] font-semibold text-ld-onyx">Belum ada pencapaian</p>
                    <p className="m-0 mt-1 text-[13px] leading-relaxed text-ld-slate">
                      Selesaikan course atau project QA Simulator untuk dapat sertifikat yang bisa dicek recruiter.
                    </p>
                    <div className="flex gap-2 mt-3 flex-wrap">
                      <Link to="/dashboard/courses" onClick={() => cta('first_course')} className={BTN_PRIMARY}>Mulai QA Course</Link>
                      <Link to="/dashboard/simulator" onClick={() => cta('qa_simulator')} className={BTN_SECONDARY}>Lihat QA Simulator</Link>
                    </div>
                  </div>
                </div>
              }
            />
            {achievements.total > 0 && (
              <section aria-labelledby="pf-next" className={`${CARD} bg-ld-cloud/40 px-5 md:px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4`}>
                <div className="flex-1 min-w-0">
                  <h2 id="pf-next" className="m-0 text-[15px] font-semibold text-ld-onyx">Tambah pencapaian berikutnya</h2>
                  <p className="m-0 mt-0.5 text-[13px] text-ld-slate">Setiap course dan project simulator yang selesai menambah sertifikat baru.</p>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Link to="/dashboard/courses" onClick={() => cta('first_course')} className={BTN_PRIMARY}>QA Course</Link>
                  <Link to="/dashboard/simulator" onClick={() => cta('qa_simulator')} className={BTN_SECONDARY}>QA Simulator</Link>
                </div>
              </section>
            )}
          </>
        )}
      </div>

      <AnimatePresence>
        {editing && profile && (
          <EditNameModal
            currentName={profile.name}
            googleName={profile.googleName}
            nameEdited={profile.nameEdited}
            onSave={saveName}
            onReset={resetName}
            onClose={() => setEditing(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

const STEP_LINKS: Record<ProfileStepId, { to: string; label: string }> = {
  cv: { to: '#cv', label: 'Unggah' },
  portfolio: { to: '/dashboard/portfolios', label: 'Buat' },
  publish: { to: '/dashboard/portfolios', label: 'Publish' },
  certificate: { to: '/dashboard/courses', label: 'Mulai belajar' },
};

/** "Lengkapi profil": what still makes the profile ready for recruiters. Hidden once all done. */
const ProfileChecklist: React.FC<{ steps: ReturnType<typeof profileChecklist>; onStepClick: (id: ProfileStepId) => void }> = ({ steps, onStepClick }) => {
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  const percent = Math.round((done / steps.length) * 100);
  return (
    <section aria-labelledby="pf-checklist" className={`${CARD} p-5 md:p-6 flex flex-col gap-4`}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="pf-checklist" className="m-0 text-[15px] font-semibold text-ld-onyx">Lengkapi profil</h2>
          <p className="m-0 mt-0.5 text-[13px] text-ld-slate">Profil yang lengkap lebih siap dilihat recruiter.</p>
        </div>
        <span className="text-[13px] font-semibold text-ld-onyx tabular-nums whitespace-nowrap">{done} dari {steps.length}</span>
      </div>
      <div className="h-2 rounded-full bg-ld-frost overflow-hidden" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Kelengkapan profil">
        <div className="h-full rounded-full bg-ld-violet transition-[width] duration-500" style={{ width: `${percent}%` }} />
      </div>
      <ul className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-2 gap-2">
        {steps.map((step) => {
          const link = STEP_LINKS[step.id];
          return (
            <li key={step.id} className={`flex items-center gap-3 min-h-12 px-3 py-2 rounded-xl border ${step.done ? 'border-ld-frost bg-ld-cloud/40' : 'border-ld-frost bg-white'}`}>
              <span
                aria-hidden="true"
                className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center ${step.done ? 'bg-emerald-500 text-white' : 'border-2 border-ld-ash'}`}
              >
                {step.done && <Check size={14} strokeWidth={3} />}
              </span>
              <span className={`flex-1 min-w-0 text-[13px] ${step.done ? 'text-ld-fog line-through' : 'font-medium text-ld-onyx'}`}>
                {step.label}<span className="sr-only">{step.done ? ' (selesai)' : ' (belum)'}</span>
              </span>
              {!step.done && (
                link.to.startsWith('#')
                  ? <a href={link.to} onClick={() => onStepClick(step.id)} className="text-[13px] font-semibold text-ld-violet no-underline hover:text-[#1f87e6] min-h-10 inline-flex items-center">{link.label}</a>
                  : <Link to={link.to} onClick={() => onStepClick(step.id)} className="text-[13px] font-semibold text-ld-violet no-underline hover:text-[#1f87e6] min-h-10 inline-flex items-center">{link.label}</Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

/** Owner actions on one certificate row: verify page, PDF, LinkedIn. */
const CertificateActions: React.FC<{ certificate: Certificate }> = ({ certificate }) => {
  const { busy, error, download } = useFileDownload();
  const meta = { kind: certificate.kind, code: certificate.code, program_id: certificate.programId, source: 'profile' as const };
  return (
    <>
      <Link
        to={`/c/${certificate.code}`}
        onClick={() => track('profile_cta_clicked', { target: 'certificate' })}
        className={BTN_SECONDARY}
      >
        Lihat
      </Link>
      <button
        type="button"
        disabled={busy !== null}
        aria-busy={busy === 'pdf'}
        onClick={async () => {
          const file = `Sertifikat-${credentialId(certificate.kind, certificate.code)}.pdf`;
          if (await download('pdf', certificateFileUrl(certificate.code, 'certificate.pdf', certificate.updatedAt, { download: true }), file)) {
            track('certificate_downloaded', { ...meta, format: 'pdf' });
          }
        }}
        className={BTN_SECONDARY}
      >
        {busy === 'pdf' ? <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden="true" /> : <Download size={15} aria-hidden="true" />}
        Unduh PDF
      </button>
      <a
        href={linkedInAddToProfileUrl(certificate, LINKEDIN_ORGANIZATION_ID)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track('certificate_shared', { ...meta, target: 'linkedin_profile' })}
        className={`${BTN_SECONDARY} text-[#0a66c2]`}
      >
        + LinkedIn
      </a>
      {error && <p className="basis-full m-0 text-xs text-red-600" role="alert">{error}</p>}
    </>
  );
};

export default ProfilePage;
