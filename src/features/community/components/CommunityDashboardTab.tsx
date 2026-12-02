import React, { useEffect, useState } from 'react';
import { Ban, Clock, Info } from 'lucide-react';
import LoadingState from '../../../components/common/LoadingState';
import { ADMIN_CARD } from '../../admin/components/shared/adminCard';
import { useCommunityStore } from '../../../store/useCommunityStore';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import { track } from '../../../lib/analytics';
import { formatDateLabel } from '../../../lib/dates';
import { COMMUNITY_NAME, GUIDELINES_INTRO, JOIN_ANSWER_MAX, JOIN_ANSWER_MIN, validateJoinAnswer } from '../../../lib/community';
import type { CommunityInfo } from '../../../types/community';
import ChatRoom from './ChatRoom';
import CommunityGuidelines from './CommunityGuidelines';
import CommunityIllustration from './CommunityIllustration';
import PixelMosaic from '../../../components/illustration/PixelMosaic';

type VisibleInfo = Extract<CommunityInfo, { visible: true }>;

const PRIMARY = 'inline-flex items-center justify-center min-h-11 px-5 rounded-lg border-none bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed';
const SECONDARY = 'inline-flex items-center justify-center min-h-11 px-4 rounded-lg border border-ld-frost bg-white text-sm font-medium text-ld-graphite cursor-pointer hover:bg-ld-cloud disabled:opacity-60';

const JoinForm: React.FC = () => {
  const join = useCommunityStore((s) => s.join);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [answer, setAnswer] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = validateJoinAnswer(answer);
    if (!parsed.ok) return setError(parsed.message);
    if (!agreed) return setError('Setujui guidelines dulu untuk melanjutkan.');
    setSending(true);
    const result = await join(parsed.answer);
    setSending(false);
    if (!result.ok) return showSnackbar(result.reason, 'error');
    track('community_join_requested');
  };

  return (
    <form onSubmit={submit} className={`${ADMIN_CARD} p-5 md:p-6 flex flex-col gap-3`} noValidate>
      <label htmlFor="community-answer" className="text-sm font-semibold text-ld-onyx">
        Ceritakan singkat background kamu dan apa yang ingin didiskusikan
      </label>
      <textarea
        id="community-answer"
        rows={4}
        maxLength={JOIN_ANSWER_MAX}
        value={answer}
        onChange={(e) => { setAnswer(e.target.value); setError(''); }}
        placeholder="Contoh: Junior QA, ingin diskusi soal API testing."
        className="ph-no-capture w-full resize-none rounded-lg border border-ld-ash px-3.5 py-2.5 text-sm max-sm:text-base text-ld-onyx bg-white focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-lilac"
      />
      <p className="m-0 text-xs text-ld-slate">{answer.length}/{JOIN_ANSWER_MAX} karakter, minimal {JOIN_ANSWER_MIN}</p>
      <label className="flex items-center gap-2.5 min-h-10 text-sm text-ld-graphite cursor-pointer">
        <input type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setError(''); }} className="w-[18px] h-[18px] accent-ld-violet" />
        Saya setuju dengan guidelines community
      </label>
      {error && <p role="alert" className="m-0 text-[13px] text-red-600">{error}</p>}
      <button type="submit" disabled={sending} className={`${PRIMARY} self-start`}>{sending ? 'Mengirim…' : 'Minta bergabung'}</button>
    </form>
  );
};

const Notice: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
  <section role="status" className={`${ADMIN_CARD} p-5 md:p-6 flex items-start gap-3.5`}>
    <span className="shrink-0" aria-hidden="true">{icon}</span>
    <div className="flex flex-col items-start gap-2">
      <h3 className="m-0 text-base font-semibold text-ld-onyx">{title}</h3>
      {children}
    </div>
  </section>
);

const RejectionReason: React.FC<{ reason: string }> = ({ reason }) => (
  <p className="m-0 text-sm text-ld-graphite [overflow-wrap:anywhere]">
    <strong className="font-semibold">Alasan dari admin:</strong> {reason}
  </p>
);

const StatusPanel: React.FC<{ info: VisibleInfo }> = ({ info }) => {
  const cancel = useCommunityStore((s) => s.cancel);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [cancelling, setCancelling] = useState(false);
  // Read once per mount; the minute refresh re-renders with a new canRequestAt anyway.
  const [now] = useState(() => Date.now());
  const waiting = info.canRequestAt !== null && new Date(info.canRequestAt).getTime() > now;

  if (info.status === 'pending') {
    return (
      <Notice icon={<Clock size={28} className="text-amber-600" />} title="Permintaanmu sedang ditinjau">
        <p className="m-0 text-sm text-ld-slate">Cek status di menu Community. Menu akan menandai begitu kamu disetujui.</p>
        <button
          type="button"
          disabled={cancelling}
          className={SECONDARY}
          onClick={async () => {
            setCancelling(true);
            const result = await cancel();
            setCancelling(false);
            if (!result.ok) showSnackbar(result.reason, 'error');
          }}
        >
          Batalkan permintaan
        </button>
      </Notice>
    );
  }
  if (info.status === 'banned') {
    return (
      <Notice icon={<Ban size={28} className="text-red-600" />} title="Kamu tidak bisa bergabung">
        <p className="m-0 text-sm text-ld-slate">Akses community untuk akun ini ditutup admin.</p>
      </Notice>
    );
  }
  if (waiting) {
    return (
      <Notice
        icon={<Info size={28} className="text-amber-600" />}
        title={info.status === 'removed' ? 'Kamu dikeluarkan dari community' : 'Permintaanmu belum bisa disetujui'}
      >
        {info.rejectionReason && <RejectionReason reason={info.rejectionReason} />}
        <p className="m-0 text-sm text-ld-slate">Kamu bisa mengajukan lagi mulai {formatDateLabel(new Date(info.canRequestAt!))}.</p>
      </Notice>
    );
  }
  return (
    <>
      {info.rejectionReason && (
        <Notice icon={<Info size={28} className="text-amber-600" />} title="Request sebelumnya belum disetujui">
          <RejectionReason reason={info.rejectionReason} />
        </Notice>
      )}
      <JoinForm />
    </>
  );
};

const Room: React.FC<{ info: VisibleInfo }> = ({ info }) => {
  const markSeen = useCommunityStore((s) => s.markSeen);

  useEffect(() => { track('community_opened'); }, []);
  // Clears the "Disetujui" marker even while the chat is still empty.
  useEffect(() => { if (!info.seen) markSeen(); }, [info.seen, markSeen]);

  // The group title lives in the dashboard top bar (CommunityHeaderTitle).
  // ph-no-capture: other members' messages must stay out of session recordings.
  return (
    // 4rem = the dashboard top bar, so only the message list scrolls.
    <section aria-label={info.name} className="ph-no-capture h-[calc(100dvh-4rem)] min-h-[420px] pb-[env(safe-area-inset-bottom)]">
      <ChatRoom viewerIsAdmin={info.isAdmin} joinedAt={info.joinedAt} />
    </section>
  );
};

const CommunityDashboardTab: React.FC = () => {
  const { info, loadError, load } = useCommunityStore();

  if (!info?.visible) {
    if (loadError) {
      return (
        <div className="flex flex-col items-center gap-3 py-16">
          <p role="alert" className="m-0 text-sm text-red-600">{loadError}</p>
          <button type="button" onClick={load} className={SECONDARY}>Coba lagi</button>
        </div>
      );
    }
    return <LoadingState label="Memuat community…" />;
  }

  if (info.status === 'approved') return <Room info={info} />;

  return (
    <div className="flex flex-col gap-4">
      {/* Copy on the left, art on the right over the dashboard banner's white-to-blue fade. */}
      <section className={`${ADMIN_CARD} grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(300px,38%)]`}>
        <div className="p-5 md:p-7 flex flex-col gap-3.5">
          <div className="flex items-center gap-3">
            <img src="/shared/img/mentor-logo-96.webp" alt="" width={48} height={48} className="w-12 h-12 rounded-xl object-contain" />
            <h2 className="m-0 text-xl font-semibold tracking-[-0.02em] text-ld-onyx">{COMMUNITY_NAME}</h2>
          </div>
          <p className="m-0 text-sm leading-relaxed text-ld-graphite">{GUIDELINES_INTRO}</p>
          <CommunityGuidelines />
        </div>
        {/* On small screens the art becomes a band above the copy. */}
        <div aria-hidden="true" className="relative order-first lg:order-none overflow-hidden flex items-center justify-center px-6 py-5 lg:py-7 bg-[linear-gradient(160deg,var(--color-ld-lilac)_0%,var(--color-ld-violet)_100%)] lg:bg-[linear-gradient(100deg,#ffffff_0%,var(--color-ld-lilac)_32%,var(--color-ld-violet)_100%)]">
          <PixelMosaic variant="white" className="absolute -top-2 right-4 opacity-80" style={{ width: 'min(40%, 180px)' }} />
          <CommunityIllustration className="relative w-full max-w-[220px] lg:max-w-[380px] h-auto" />
        </div>
      </section>
      <StatusPanel info={info} />
    </div>
  );
};

export default CommunityDashboardTab;
