import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';
import { useCommunityStore } from '../../../store/useCommunityStore';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import type { CommunityInfo } from '../../../types/community';
import CommunityInfoModal from './CommunityInfoModal';

/** The chat room's title in the dashboard top bar; opens the group info. */
const CommunityHeaderTitle: React.FC<{ info: Extract<CommunityInfo, { visible: true }> }> = ({ info }) => {
  const leave = useCommunityStore((s) => s.leave);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [open, setOpen] = useState(false);

  return (
    <>
      <h1 className="m-0 min-w-0">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 sm:gap-2.5 min-h-11 -ml-1 px-1 rounded-lg border-none bg-transparent text-left cursor-pointer hover:bg-ld-cloud"
        >
          <img src="/shared/img/mentor-logo-96.webp" alt="" width={28} height={28} className="w-7 h-7 rounded-md object-contain shrink-0 max-[379px]:hidden" />
          <span className="whitespace-nowrap text-[15px] max-[379px]:text-sm sm:text-base font-semibold leading-tight text-ld-onyx">{info.name}</span>
          <Info size={15} className="shrink-0 text-ld-slate" aria-hidden="true" />
        </button>
      </h1>
      {/* Portal: the top bar's backdrop blur would trap a fixed overlay inside it. */}
      {open && createPortal(
        <CommunityInfoModal
          name={info.name}
          memberCount={info.memberCount}
          recentMembers={info.recentMembers}
          joinedAt={info.joinedAt}
          canLeave={!info.isAdmin}
          onClose={() => setOpen(false)}
          onLeave={async () => {
            const result = await leave();
            if (!result.ok) showSnackbar(result.reason, 'error');
          }}
        />,
        document.body,
      )}
    </>
  );
};

export default CommunityHeaderTitle;
