import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, VolumeX, X } from 'lucide-react';
import LoadingState from '../../../components/common/LoadingState';
import { dayLabel, repliesOf, timelineOf } from '../../../lib/communityChat';
import { formatDateLabel } from '../../../lib/dates';
import { REPORT_REASON_MAX, isMuted } from '../../../lib/community';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import { useCommunityStore } from '../../../store/useCommunityStore';
import { confirmAction, useConfirmStore } from '../../../store/useConfirmStore';
import type { CommunityMessage } from '../../../types/community';
import { useCommunityChat } from '../hooks/useCommunityChat';
import MessageComposer from './MessageComposer';
import MessageItem from './MessageItem';
import { MessageScroller, Outbox } from './MessageList';
import ThreadResizer, { useThreadWidth } from './ThreadResizer';

const ICON_BUTTON = 'w-11 h-11 shrink-0 flex items-center justify-center rounded-lg border-none bg-transparent text-ld-graphite cursor-pointer hover:bg-ld-cloud';

const Separator: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div role="separator" className="shrink-0 flex items-center gap-3 px-5 py-2 text-xs font-semibold text-ld-slate">
    <span className="flex-1 border-0 border-t border-solid border-ld-frost/60" />{children}<span className="flex-1 border-0 border-t border-solid border-ld-frost/60" />
  </div>
);

/** Takes the composer's place; reading still works. */
const MutedNotice: React.FC<{ until: string }> = ({ until }) => (
  <div role="status" className="shrink-0 flex items-center gap-2.5 mx-5 my-3 px-3 py-3 rounded-lg bg-amber-50 text-[13px] text-amber-800">
    <VolumeX size={16} className="shrink-0" aria-hidden="true" />
    Kamu di-mute sampai {new Date(until).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}. Kamu masih bisa membaca.
  </div>
);

/** Timeline plus the thread panel: side by side from lg, one at a time below it. */
const ChatRoom: React.FC<{ viewerIsAdmin: boolean }> = ({ viewerIsAdmin }) => {
  const userId = useAdminAuthStore((s) => s.user?.id ?? '');
  const markSeen = useCommunityStore((s) => s.markSeen);
  const chat = useCommunityChat();
  const { messages, loadThread } = chat;
  const [threadId, setThreadId] = useState<number | null>(null);
  const lastMarked = useRef(0);
  const { width: threadWidth, setWidth: setThreadWidth } = useThreadWidth();

  const timeline = timelineOf(messages, chat.floorId);
  const root = threadId === null ? undefined : messages.get(threadId);
  const replies = threadId === null ? [] : repliesOf(messages, threadId);
  const newestId = Math.max(0, ...messages.keys());

  useEffect(() => { if (threadId !== null) loadThread(threadId); }, [threadId, loadThread]);

  // What is on screen counts as read; a hidden tab doesn't.
  useEffect(() => {
    const mark = () => {
      if (document.hidden || chat.status !== 'ready' || newestId <= lastMarked.current) return;
      lastMarked.current = newestId;
      markSeen(newestId);
    };
    mark();
    document.addEventListener('visibilitychange', mark);
    return () => document.removeEventListener('visibilitychange', mark);
  }, [newestId, chat.status, markSeen]);

  const remove = async (message: CommunityMessage) => {
    const ok = await confirmAction({
      title: message.mine ? 'Unsend pesan?' : 'Hapus pesan ini?',
      description: 'Pesan hilang untuk semua member dan tidak bisa dikembalikan.',
      confirmLabel: message.mine ? 'Unsend' : 'Hapus',
    });
    if (ok) await chat.remove(message.id);
  };

  const report = (message: CommunityMessage) =>
    useConfirmStore.getState().open({
      mode: 'reason',
      variant: 'warning',
      icon: 'alert',
      title: `Report pesan ${message.author.name}?`,
      description: 'Admin akan meninjau pesan ini. Pengirim tidak tahu siapa yang melapor.',
      reasonLabel: `Alasan (maksimal ${REPORT_REASON_MAX} karakter)`,
      reasonPlaceholder: 'Contoh: spam atau promosi',
      confirmLabel: 'Kirim report',
      onConfirm: (reason) => chat.report(message.id, reason),
    });
  const muted = isMuted(chat.mutedUntil, chat.now);

  const item = (message: CommunityMessage, extra: Partial<React.ComponentProps<typeof MessageItem>> = {}) => (
    <MessageItem key={message.id} message={message} now={chat.now} viewerIsAdmin={viewerIsAdmin} onDelete={remove} onReport={report} {...extra} />
  );
  const outboxOf = (rootId: number | null) => chat.outbox.filter((o) => o.threadRootId === rootId);

  return (
    <div className="flex h-full min-h-0">
      <div className={`flex-1 min-w-0 flex-col ${threadId === null ? 'flex' : 'hidden lg:flex'}`}>
        {chat.status === 'loading' ? (
          <LoadingState label="Memuat pesan…" />
        ) : chat.status === 'error' ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3">
            <p role="alert" className="m-0 text-sm text-red-600">Gagal memuat pesan.</p>
            <button type="button" onClick={chat.loadLatest} className="min-h-11 px-4 rounded-lg border border-ld-frost bg-white text-sm font-medium text-ld-graphite cursor-pointer">Coba lagi</button>
          </div>
        ) : (
          <>
            <MessageScroller messages={timeline} outboxSize={outboxOf(null).length}>
              <div className="mt-auto" />
              {chat.hasMore && (
                <button type="button" onClick={chat.loadOlder} disabled={chat.loadingOlder} className="self-center shrink-0 min-h-9 border-none bg-transparent text-xs font-medium text-ld-violet cursor-pointer disabled:opacity-60">
                  {chat.loadingOlder ? 'Memuat…' : 'Muat pesan sebelumnya'}
                </button>
              )}
              {timeline.length === 0 && outboxOf(null).length === 0 && (
                <div className="mb-auto self-center text-center py-10">
                  <p className="m-0 text-base font-semibold text-ld-onyx">Belum ada pesan</p>
                  <p className="m-0 mt-1 text-sm text-ld-slate">Jadilah yang pertama menyapa.</p>
                </div>
              )}
              {timeline.map((message, i) => {
                const label = dayLabel(message.createdAt, new Date(chat.now), formatDateLabel);
                const previous = timeline[i - 1];
                const newDay = !previous || dayLabel(previous.createdAt, new Date(chat.now), formatDateLabel) !== label;
                return (
                  <React.Fragment key={message.id}>
                    {newDay && <Separator>{label}</Separator>}
                    {item(message, { onOpenThread: setThreadId, highlighted: message.id === threadId })}
                  </React.Fragment>
                );
              })}
              <Outbox items={outboxOf(null)} onRetry={chat.retry} onDiscard={chat.discard} />
            </MessageScroller>
            {muted
              ? <MutedNotice until={chat.mutedUntil!} />
              : <MessageComposer draftKey={`community-draft:${userId}:main`} label="Tulis pesan ke community" onSend={(body) => chat.send(body, null)} />}
          </>
        )}
      </div>

      {threadId !== null && root && (
        // The max-width keeps the conversation usable if the window narrows after resizing.
        <aside
          aria-label="Thread"
          style={{ '--thread-width': `${threadWidth}px` } as React.CSSProperties}
          className="relative flex flex-col min-h-0 w-full lg:w-[var(--thread-width)] lg:max-w-[calc(100%-360px)] lg:shrink-0 lg:border-0 lg:border-l lg:border-solid lg:border-ld-frost/60"
        >
          <ThreadResizer width={threadWidth} onChange={setThreadWidth} />
          <div className="h-14 shrink-0 flex items-center gap-1 px-2 border-0 border-b border-solid border-ld-frost/60">
            <button type="button" onClick={() => setThreadId(null)} className={`${ICON_BUTTON} lg:hidden`} aria-label="Kembali ke chat"><ChevronLeft size={20} /></button>
            <h2 className="m-0 flex-1 px-2 text-[15px] font-semibold text-ld-onyx">Thread</h2>
            <button type="button" onClick={() => setThreadId(null)} className={`${ICON_BUTTON} max-lg:hidden`} aria-label="Tutup thread"><X size={16} /></button>
          </div>
          <MessageScroller key={`list-${threadId}`} messages={replies} outboxSize={outboxOf(threadId).length}>
            {item(root)}
            <div className="shrink-0 flex items-center gap-2.5 px-5 py-2 text-xs text-ld-slate">
              {replies.length ? `${replies.length} balasan` : 'Belum ada balasan'}
              <span className="flex-1 border-0 border-t border-solid border-ld-frost/60" />
            </div>
            {replies.map((reply) => item(reply))}
            <Outbox items={outboxOf(threadId)} onRetry={chat.retry} onDiscard={chat.discard} />
          </MessageScroller>
          {muted
            ? <MutedNotice until={chat.mutedUntil!} />
            : <MessageComposer key={`composer-${threadId}`} draftKey={`community-draft:${userId}:${threadId}`} label="Balas di thread" autoFocus onSend={(body) => chat.send(body, threadId)} />}
        </aside>
      )}
    </div>
  );
};

export default ChatRoom;
