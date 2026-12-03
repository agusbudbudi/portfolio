import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Users, X } from 'lucide-react';
import { useFocusTrap } from '../../../hooks/useFocusTrap';
import { useSheetMotion } from '../../../hooks/useSheetMotion';
import { formatDateLabel } from '../../../lib/dates';
import type { CommunityMemberPreview } from '../../../types/community';
import CommunityAvatar from './CommunityAvatar';
import CommunityGuidelines from './CommunityGuidelines';

type View = 'info' | 'rules' | 'leave';

interface Props {
  name: string;
  memberCount: number | null;
  /** Newest first; shown as an avatar stack. */
  recentMembers: CommunityMemberPreview[];
  joinedAt: string | null;
  /** Admins are members by role, so there is nothing to leave. */
  canLeave: boolean;
  onLeave: () => Promise<void>;
  onClose: () => void;
}

const ICON_BUTTON = 'w-10 h-10 shrink-0 flex items-center justify-center rounded-lg bg-transparent border-none cursor-pointer text-ld-graphite hover:bg-ld-cloud';
const ROW = 'w-full flex items-center justify-between gap-3 min-h-[52px] px-3.5 rounded-lg border border-ld-frost bg-white text-sm font-medium text-left cursor-pointer hover:bg-ld-cloud';
const TITLES: Record<View, string> = { info: 'Info group', rules: 'Guidelines community', leave: 'Keluar dari group?' };

// Group info: centred modal from sm up, bottom sheet below it.
const CommunityInfoModal: React.FC<Props> = ({ name, memberCount, recentMembers, joinedAt, canLeave, onLeave, onClose }) => {
  const [view, setView] = useState<View>('info');
  const [leaving, setLeaving] = useState(false);
  const { close, overlay, panel } = useSheetMotion(onClose);
  const trapRef = useFocusTrap<HTMLDivElement>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  return (
    <motion.div
      {...overlay}
      className="fixed inset-0 z-[1100] flex items-end sm:items-center justify-center sm:p-4 bg-ld-onyx/50 font-ld-sans"
      onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}
    >
      <motion.div
        {...panel}
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="community-info-title"
        className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-xl p-5 pb-[max(20px,env(safe-area-inset-bottom))] flex flex-col gap-4"
      >
        <div className="flex items-center gap-1.5">
          {view !== 'info' && (
            <button type="button" onClick={() => setView('info')} className={ICON_BUTTON} aria-label="Kembali ke info group">
              <ChevronLeft size={18} />
            </button>
          )}
          <h2 id="community-info-title" className="m-0 flex-1 text-base font-semibold text-ld-onyx">{TITLES[view]}</h2>
          <button type="button" onClick={close} className={ICON_BUTTON} aria-label="Tutup"><X size={16} /></button>
        </div>

        {view === 'info' && (
          <>
            <div className="flex flex-col items-center gap-2 text-center">
              <img src="/shared/img/mentor-logo-96.webp" alt="" width={72} height={72} className="w-[72px] h-[72px] rounded-2xl object-contain" />
              <p className="m-0 text-lg font-semibold text-ld-onyx">{name}</p>
              <p className="m-0 text-xs text-ld-slate">
                Group chat · Gratis{joinedAt ? ` · Kamu bergabung ${formatDateLabel(new Date(joinedAt))}` : ''}
              </p>
            </div>
            <p className="m-0 text-sm leading-relaxed text-center text-ld-graphite">
              Tempat diskusi seputar QA dan karier. Setiap member dikurasi admin Mentor.QA untuk menjaga diskusi tetap nyaman, relevan, dan bebas spam.
            </p>
            <div className="flex items-center justify-between gap-3 min-h-[52px] px-3.5 rounded-lg bg-ld-cloud text-sm text-ld-graphite">
              <span className="flex items-center gap-2.5">
                {recentMembers.length > 0 ? (
                  <span className="flex -space-x-1.5" aria-hidden="true">
                    {recentMembers.map((member, i) => (
                      <span key={i} title={member.name} className="flex rounded-lg ring-2 ring-ld-cloud">
                        <CommunityAvatar name={member.name} src={member.avatarUrl} size={26} />
                      </span>
                    ))}
                  </span>
                ) : <Users size={18} aria-hidden="true" />}
                Total member
              </span>
              <strong className="font-semibold text-ld-onyx">{memberCount ?? '-'}</strong>
            </div>
            <div className="flex flex-col gap-2">
              <button type="button" onClick={() => setView('rules')} className={`${ROW} text-ld-onyx`}>Guidelines community<ChevronRight size={16} aria-hidden="true" /></button>
              {canLeave && (
                <button type="button" onClick={() => setView('leave')} className={`${ROW} text-red-600`}>Keluar group<ChevronRight size={16} aria-hidden="true" /></button>
              )}
            </div>
          </>
        )}

        {view === 'rules' && <CommunityGuidelines />}

        {view === 'leave' && (
          <>
            <p className="m-0 text-sm leading-relaxed text-ld-graphite">
              Kamu tidak bisa membaca atau mengirim pesan lagi. Pesan yang sudah kamu kirim tetap ada. Untuk kembali, kamu perlu request join dan menunggu persetujuan admin.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setView('info')} className="min-h-11 px-4 rounded-lg border border-ld-frost bg-white text-sm font-medium text-ld-graphite cursor-pointer">Batal</button>
              <button
                type="button"
                disabled={leaving}
                onClick={async () => { setLeaving(true); await onLeave(); setLeaving(false); }}
                className="min-h-11 px-4 rounded-lg border-none bg-red-600 hover:bg-red-700 text-white text-sm font-medium cursor-pointer disabled:opacity-60"
              >
                {leaving ? 'Memproses…' : 'Keluar group'}
              </button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
};

export default CommunityInfoModal;
