import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useFocusTrap } from '../../../hooks/useFocusTrap';
import { useSheetMotion } from '../../../hooks/useSheetMotion';

export interface MessageAction {
  label: string;
  danger?: boolean;
  run: () => void;
}

const ITEM = 'min-h-[52px] px-5 text-left text-[15px] bg-white border-0 border-b border-solid border-ld-frost cursor-pointer active:bg-ld-cloud';

/** Long-press actions on touch screens. */
interface Props {
  preview: string;
  actions: MessageAction[];
  onClose: () => void;
  /** Shown above the actions; receives a close-then-run helper. */
  top?: (closeThen: (run: () => void) => void) => React.ReactNode;
}

const MessageActionsSheet: React.FC<Props> = ({ preview, actions, onClose, top }) => {
  const { close, closeWith, overlay, panel } = useSheetMotion(onClose);
  const trapRef = useFocusTrap<HTMLDivElement>();
  // The sheet opens while the finger is still down; lifting it then fires a
  // click here. Only clicks whose press started on the sheet count.
  const pressed = useRef(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  return (
    <motion.div
      {...overlay}
      className="ph-no-capture fixed inset-0 z-[1100] flex items-end justify-center bg-ld-onyx/45 font-ld-sans"
      onPointerDown={() => { pressed.current = true; }}
      onClickCapture={(e) => {
        // detail 0 = keyboard activation, which has no pointer press.
        if (!pressed.current && e.detail !== 0) { e.preventDefault(); e.stopPropagation(); }
      }}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}
    >
      <motion.div {...panel} ref={trapRef} role="dialog" aria-modal="true" aria-label="Aksi pesan" className="w-full sm:max-w-sm flex flex-col bg-white rounded-t-2xl pt-1 pb-[max(16px,env(safe-area-inset-bottom))]">
        <p className="m-0 px-5 py-3 text-[13px] text-ld-slate truncate border-0 border-b border-solid border-ld-frost">{preview}</p>
        {top && (
          <div className="px-4 py-2 border-0 border-b border-solid border-ld-frost">
            {top((run) => closeWith(() => { onClose(); run(); }))}
          </div>
        )}
        {actions.map((action) => (
          <button key={action.label} type="button" onClick={() => closeWith(() => { onClose(); action.run(); })} className={`${ITEM} ${action.danger ? 'text-red-600' : 'text-ld-onyx'}`}>
            {action.label}
          </button>
        ))}
        <button type="button" onClick={close} className={`${ITEM} text-ld-slate border-b-0`}>Batal</button>
      </motion.div>
    </motion.div>
  );
};

export default MessageActionsSheet;
