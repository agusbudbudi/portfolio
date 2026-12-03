import React, { useRef, useState } from 'react';
import { Copy, Flag, MessageSquareReply, Pencil, Pin, PinOff, SmilePlus, Trash2 } from 'lucide-react';
import { plainText } from '../../../lib/messageFormat';
import { canUnsend } from '../../../lib/community';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import type { CommunityMessage } from '../../../types/community';
import CommunityAvatar from './CommunityAvatar';
import LazyComposer from './LazyComposer';
import LinkPreviewCard from './LinkPreviewCard';
import MessageBody from './MessageBody';
import MessageActionsSheet, { type MessageAction } from './MessageActionsSheet';
import { ReactionBar, ReactionPicker } from './Reactions';

const LONG_PRESS_MS = 500;
const MOVE_TOLERANCE_PX = 10;

const time = (iso: string) => new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

interface Props {
  message: CommunityMessage;
  now: number;
  viewerIsAdmin: boolean;
  highlighted?: boolean;
  /** Timeline only: opens the thread. Replies can't be replied to. */
  onOpenThread?: (id: number) => void;
  onDelete: (message: CommunityMessage) => void;
  onReport: (message: CommunityMessage) => void;
  isPinned?: boolean;
  /** Absent while muted: counts stay visible but can't be changed. */
  onReact?: (id: number, emoji: string, on: boolean) => void;
  /** Same author, same minute as the row above: body only. */
  continuation?: boolean;
  /** Absent while muted. Resolves to false when saving failed. */
  onEdit?: (id: number, body: string) => Promise<boolean>;
  /** Admin, timeline only. */
  onTogglePin?: (message: CommunityMessage) => void;
}

const TRAY_BUTTON = 'inline-flex items-center gap-1.5 min-h-8 px-2.5 rounded-md border-none bg-transparent text-xs font-medium text-ld-graphite cursor-pointer hover:bg-ld-lilac hover:text-ld-violet';

const MessageItem: React.FC<Props> = ({ message, now, viewerIsAdmin, highlighted, onOpenThread, onDelete, onReport, isPinned, onTogglePin, continuation, onReact, onEdit }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [sheetOpen, setSheetOpen] = useState(false);
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  // Hides the tray once the thread is opened, even though the pointer is still
  // on the row. Hovering the row again brings it back.
  const [trayDismissed, setTrayDismissed] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const pick = onReact && ((emoji: string, on: boolean) => {
    setPickerOpen(false);
    onReact(message.id, emoji, on);
  });
  const [editRequested, setEditing] = useState(false);
  const save = async (body: string) => {
    if (await onEdit?.(message.id, body)) setEditing(false);
  };
  const openThread = () => {
    setTrayDismissed(true);
    onOpenThread?.(message.id);
  };

  const deleted = message.deletedBy !== null;
  // A mute or a deletion arriving mid-edit closes the editor.
  const editing = editRequested && !!onEdit && !deleted;
  // A pinned message keeps its header so the pin marker has a place.
  const compact = !!continuation && !isPinned;
  const unsend = !deleted && message.mine && (viewerIsAdmin || canUnsend(message.createdAt, now));
  const adminDelete = !deleted && !message.mine && viewerIsAdmin;
  const deleteLabel = unsend ? 'Unsend' : adminDelete ? 'Hapus' : null;
  // Own words only, in the same window as unsend.
  const canEdit = !!onEdit && !deleted && message.mine && canUnsend(message.createdAt, now);
  // Admins delete directly, so there is nothing for them to report.
  const canReport = !deleted && !message.mine && !viewerIsAdmin;

  const cancelPress = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  };
  const startPress = (e: React.PointerEvent) => {
    if (e.pointerType !== 'touch' || deleted || editing) return;
    cancelPress();
    press.current = { x: e.clientX, y: e.clientY, timer: window.setTimeout(() => setSheetOpen(true), LONG_PRESS_MS) };
  };
  // Scrolling must not count as a long press.
  const movePress = (e: React.PointerEvent) => {
    const start = press.current;
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > MOVE_TOLERANCE_PX) cancelPress();
  };

  const copy = () => {
    navigator.clipboard.writeText(message.body).then(
      () => showSnackbar('Teks disalin.', 'success'),
      () => showSnackbar('Gagal menyalin.', 'error'),
    );
  };

  const actions: MessageAction[] = [
    ...(onOpenThread ? [{ label: 'Balas di thread', run: () => onOpenThread(message.id) }] : []),
    { label: 'Salin teks', run: copy },
    ...(canEdit ? [{ label: 'Edit pesan', run: () => setEditing(true) }] : []),
    ...(onTogglePin ? [{ label: isPinned ? 'Lepas pin' : 'Pin pesan', run: () => onTogglePin(message) }] : []),
    ...(deleteLabel ? [{ label: deleteLabel, danger: true, run: () => onDelete(message) }] : []),
    ...(canReport ? [{ label: 'Report', danger: true, run: () => onReport(message) }] : []),
  ];

  return (
    <>
    <article
      tabIndex={0}
      onPointerDown={startPress}
      onPointerMove={movePress}
      onPointerUp={cancelPress}
      onPointerLeave={() => { cancelPress(); setTrayDismissed(false); setPickerOpen(false); }}
      onPointerCancel={cancelPress}
      onContextMenu={(e) => { if (!editing && window.matchMedia('(hover: none)').matches) e.preventDefault(); }}
      className={`group relative shrink-0 flex gap-2.5 px-5 ${compact ? 'py-0.5' : 'pt-3 pb-0.5'} ${editing ? '' : '[@media(hover:none)]:select-none [-webkit-touch-callout:none]'} hover:bg-ld-cloud/70 focus-visible:outline-2 focus-visible:outline-ld-violet focus-visible:-outline-offset-2 ${highlighted ? 'bg-ld-cream/70' : ''}`}
    >
      {/* The spacer keeps grouped bodies in line with the ones above. */}
      {compact
        ? <span className="w-[30px] shrink-0" aria-hidden="true" />
        : <CommunityAvatar name={message.author.name} src={message.author.avatarUrl} size={30} />}
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        {compact && <span className="sr-only">{message.author.name}, {time(message.createdAt)}</span>}
        {!compact && <div className="flex flex-wrap items-center gap-2">
          <strong className="text-sm font-semibold text-ld-onyx">{message.author.name}</strong>
          {message.author.isAdmin && <span className="px-1.5 py-0.5 rounded-md bg-ld-lilac text-ld-violet text-[11px] font-semibold leading-none">Admin</span>}
          <time dateTime={message.createdAt} className="text-xs text-ld-slate">{time(message.createdAt)}</time>
          {isPinned && <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ld-violet"><Pin size={11} aria-hidden="true" />Di-pin</span>}
        </div>}
        {deleted ? (
          <p className="m-0 text-sm italic text-ld-slate">{message.deletedBy === 'admin' ? 'Pesan ini telah dihapus oleh Admin' : 'Pesan ini telah dihapus'}</p>
        ) : (
          <>
            {editing ? (
              <LazyComposer label="Edit pesan" edit={{ body: message.body, onCancel: () => setEditing(false) }} onSend={save} />
            ) : (
              <MessageBody body={message.body} />
            )}
            {message.editedAt && !editing && <span className="text-[11px] text-ld-slate" title={`Diedit ${new Date(message.editedAt).toLocaleString('id-ID')}`}>(diedit)</span>}
            {message.linkPreview && <LinkPreviewCard preview={message.linkPreview} />}
            <ReactionBar reactions={message.reactions} onPick={pick} />
          </>
        )}
        {onOpenThread && message.replyCount > 0 && (
          <button type="button" onClick={openThread} className="self-start -ml-2 inline-flex items-center gap-2 min-h-8 px-2 rounded-lg border border-transparent bg-transparent text-xs text-ld-violet cursor-pointer hover:border-ld-ash hover:bg-white">
            <strong className="font-semibold">Lihat {message.replyCount} balasan</strong>
            {message.lastReplyAt && <span className="text-ld-slate">terakhir {time(message.lastReplyAt)}</span>}
          </button>
        )}
      </div>

      {!deleted && !editing && (
        <div role="toolbar" aria-label="Aksi pesan" className={`${trayDismissed ? '!invisible' : ''} whitespace-nowrap absolute -top-3 right-3 z-10 hidden [@media(hover:hover)]:flex gap-0.5 p-0.5 rounded-lg border border-ld-frost bg-white opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-visible:opacity-100 group-focus-visible:pointer-events-auto group-has-[:focus-visible]:opacity-100 group-has-[:focus-visible]:pointer-events-auto`}>
          {pick && (
            <button type="button" onClick={() => setPickerOpen((open) => !open)} aria-expanded={pickerOpen} aria-label="Tambah reaksi" title="Tambah reaksi" className={TRAY_BUTTON}>
              <SmilePlus size={14} aria-hidden="true" />
            </button>
          )}
          {pickerOpen && pick && (
            // Directly under its button, with padding rather than margin: any gap
            // on the way would count as leaving the row.
            <div className="absolute top-full left-0 pt-1">
              <div className="p-1 rounded-lg border border-ld-frost bg-white">
                <ReactionPicker reactions={message.reactions} onPick={pick} />
              </div>
            </div>
          )}
          {onOpenThread && (
            <button type="button" onClick={openThread} className={TRAY_BUTTON}><MessageSquareReply size={14} aria-hidden="true" />Balas di thread</button>
          )}
          <button type="button" onClick={copy} className={TRAY_BUTTON}><Copy size={14} aria-hidden="true" />Salin teks</button>
          {canEdit && (
            <button type="button" onClick={() => { setTrayDismissed(true); setEditing(true); }} className={TRAY_BUTTON}><Pencil size={14} aria-hidden="true" />Edit</button>
          )}
          {onTogglePin && (
            <button type="button" onClick={() => onTogglePin(message)} className={TRAY_BUTTON}>
              {isPinned ? <PinOff size={14} aria-hidden="true" /> : <Pin size={14} aria-hidden="true" />}{isPinned ? 'Lepas pin' : 'Pin'}
            </button>
          )}
          {deleteLabel && (
            <button type="button" onClick={() => onDelete(message)} className={TRAY_BUTTON}><Trash2 size={14} aria-hidden="true" />{deleteLabel}</button>
          )}
          {canReport && (
            <button type="button" onClick={() => onReport(message)} className={TRAY_BUTTON}><Flag size={14} aria-hidden="true" />Report</button>
          )}
        </div>
      )}

    </article>
      {sheetOpen && (
        <MessageActionsSheet
          preview={`${message.author.name} · ${plainText(message.body)}`}
          actions={actions}
          onClose={() => setSheetOpen(false)}
          top={pick && ((closeThen) => <ReactionPicker large reactions={message.reactions} onPick={(emoji, on) => closeThen(() => pick(emoji, on))} />)}
        />
      )}
    </>
  );
};

export default MessageItem;
