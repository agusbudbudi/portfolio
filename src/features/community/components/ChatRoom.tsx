import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, VolumeX, X } from 'lucide-react';
import LoadingState from '../../../components/common/LoadingState';
import { dayLabel, draftKey, isContinuation, repliesOf, timelineOf } from '../../../lib/communityChat';
import { formatDateLabel } from '../../../lib/dates';
import { REPORT_REASON_MAX, isMuted } from '../../../lib/community';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import { useCommunityStore } from '../../../store/useCommunityStore';
import { confirmAction, useConfirmStore } from '../../../store/useConfirmStore';
import type { CommunityMessage } from '../../../types/community';
import { useCommunityChat } from '../hooks/useCommunityChat';
import { PinnedBar, WelcomeCard } from './ChatBanners';
import MessageComposer from './LazyComposer';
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

const WELCOME_DAYS = 7;
const INTRO_DRAFT = 'Halo semua, aku ';

function readFlag(key: string): boolean {
  try { return localStorage.getItem(key) !== null; } catch { return true; }
}

function writeStorage(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* storage blocked */ }
}

/** One-time note for a newly approved member, kept until closed or they post. */
function useWelcome(userId: string, joinedAt: string | null, isAdmin: boolean) {
  const key = `community-welcome:${userId}:${joinedAt}`;
  const [dismissed, setDismissed] = useState(() => readFlag(key));
  const [now] = useState(() => Date.now());
  const recent = !!joinedAt && now - new Date(joinedAt).getTime() < WELCOME_DAYS * 86_400_000;
  return {
    visible: !isAdmin && recent && !dismissed,
    dismiss: () => { writeStorage(key, '1'); setDismissed(true); },
  };
}

/** Timeline plus the thread panel: side by side from lg, one at a time below it. */
const ChatRoom: React.FC<{ viewerIsAdmin: boolean; joinedAt: string | null }> = ({ viewerIsAdmin, joinedAt }) => {
  const userId = useAdminAuthStore((s) => s.user?.id ?? '');
  const markSeen = useCommunityStore((s) => s.markSeen);
  const chat = useCommunityChat();
  const { messages, loadThread } = chat;
  const [threadId, setThreadId] = useState<number | null>(null);
  const lastMarked = useRef(0);
  const welcome = useWelcome(userId, joinedAt, viewerIsAdmin);
  const [introNonce, setIntroNonce] = useState(0);
  const [threadState, setThreadState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [threadAttempt, setThreadAttempt] = useState(0);
  const { width: threadWidth, setWidth: setThreadWidth } = useThreadWidth();

  const timeline = timelineOf(messages, chat.floorId);
  const root = threadId === null ? undefined : messages.get(threadId);
  const replies = threadId === null ? [] : repliesOf(messages, threadId);
  const newestId = Math.max(chat.latestId, ...messages.keys());

  // Refetched after a full reload too, which drops threads of older messages.
  useEffect(() => {
    if (threadId === null) return;
    let current = true;
    loadThread(threadId).then((ok) => { if (current) setThreadState(ok ? 'ready' : 'failed'); });
    return () => { current = false; };
  }, [threadId, loadThread, chat.generation, threadAttempt]);

  const openThread = (id: number | null) => {
    if (id !== threadId) setThreadState('loading');
    setThreadId(id);
  };
  const retryThread = () => {
    setThreadState('loading');
    setThreadAttempt((n) => n + 1);
  };
  const threadError = (
    <div className="flex flex-col items-center justify-center gap-3 py-6">
      <p role="alert" className="m-0 text-sm text-red-600">Gagal memuat thread.</p>
      <button type="button" onClick={retryThread} className="min-h-11 px-4 rounded-lg border border-ld-frost bg-white text-sm font-medium text-ld-graphite cursor-pointer">Coba lagi</button>
    </div>
  );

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
      reasonMaxLength: REPORT_REASON_MAX,
      confirmLabel: 'Kirim report',
      onConfirm: (reason) => chat.report(message.id, reason),
    });
  const muted = isMuted(chat.mutedUntil, chat.now);

  const introduce = () => setIntroNonce((n) => n + 1);
  const sendMain = (body: string) => {
    if (welcome.visible) welcome.dismiss();
    chat.send(body, null);
  };
  const togglePin = (message: CommunityMessage) => chat.setPin(message.id, chat.pinned?.id !== message.id);
  const firstUnreadId = chat.firstUnreadId ?? null;
  // More unread than one page: say so instead of marking the oldest loaded one.
  const unreadAbove = firstUnreadId !== null && chat.hasMore && firstUnreadId < chat.floorId;

  const item = (message: CommunityMessage, extra: Partial<React.ComponentProps<typeof MessageItem>> = {}) => (
    <MessageItem key={message.id} message={message} now={chat.now} viewerIsAdmin={viewerIsAdmin} onDelete={remove} onReport={report} isPinned={chat.pinned?.id === message.id} onReact={muted ? undefined : chat.react} onEdit={muted ? undefined : chat.edit} {...extra} />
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
            {chat.pinned && (
              <PinnedBar
                message={chat.pinned}
                onOpen={() => openThread(chat.pinned!.id)}
                onUnpin={viewerIsAdmin ? () => chat.setPin(chat.pinned!.id, false) : undefined}
              />
            )}
            {welcome.visible && !muted && <WelcomeCard onIntroduce={introduce} onClose={welcome.dismiss} />}
            <MessageScroller messages={timeline} outboxSize={outboxOf(null).length}>
              <div className="mt-auto" />
              {chat.hasMore && (
                <button type="button" onClick={chat.loadOlder} disabled={chat.loadingOlder} className="self-center shrink-0 min-h-9 border-none bg-transparent text-xs font-medium text-ld-violet cursor-pointer disabled:opacity-60">
                  {chat.loadingOlder ? 'Memuat…' : 'Muat pesan sebelumnya'}
                </button>
              )}
              {unreadAbove && <p className="shrink-0 m-0 px-5 text-center text-xs font-semibold text-red-600">Pesan baru dimulai sebelum ini</p>}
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
                    {message.id === firstUnreadId && (
                      <div data-unread-divider role="separator" className="shrink-0 flex items-center gap-3 px-5 py-1 text-xs font-semibold text-red-600">
                        <span className="flex-1 border-0 border-t border-solid border-red-300" />Pesan baru<span className="flex-1 border-0 border-t border-solid border-red-300" />
                      </div>
                    )}
                    {item(message, {
                      onOpenThread: openThread,
                      highlighted: message.id === threadId,
                      onTogglePin: viewerIsAdmin ? togglePin : undefined,
                      // A day or unread separator starts a new group.
                      continuation: !newDay && message.id !== firstUnreadId && isContinuation(previous, message),
                    })}
                  </React.Fragment>
                );
              })}
              <Outbox items={outboxOf(null)} onRetry={chat.retry} onDiscard={chat.discard} />
            </MessageScroller>
            {muted
              ? <MutedNotice until={chat.mutedUntil!} />
              : <MessageComposer draftKey={draftKey(userId, null)} label="Tulis pesan ke community" prefill={{ text: INTRO_DRAFT, nonce: introNonce }} onSend={sendMain} />}
          </>
        )}
      </div>

      {/* Rendered as soon as a thread is chosen: on phones the timeline is hidden,
          so there must always be a panel with a way back. */}
      {threadId !== null && (
        // The max-width keeps the conversation usable if the window narrows after resizing.
        <aside
          aria-label="Thread"
          style={{ '--thread-width': `${threadWidth}px` } as React.CSSProperties}
          className="relative flex flex-col min-h-0 w-full lg:w-[var(--thread-width)] lg:max-w-[calc(100%-360px)] lg:shrink-0 lg:border-0 lg:border-l lg:border-solid lg:border-ld-frost/60"
        >
          <ThreadResizer width={threadWidth} onChange={setThreadWidth} />
          <div className="h-14 shrink-0 flex items-center gap-1 px-2 border-0 border-b border-solid border-ld-frost/60">
            <button type="button" onClick={() => openThread(null)} className={`${ICON_BUTTON} lg:hidden`} aria-label="Kembali ke chat"><ChevronLeft size={20} /></button>
            <h2 className="m-0 flex-1 px-2 text-[15px] font-semibold text-ld-onyx">Thread</h2>
            <button type="button" onClick={() => openThread(null)} className={`${ICON_BUTTON} max-lg:hidden`} aria-label="Tutup thread"><X size={16} /></button>
          </div>
          {!root ? (
            threadState === 'failed' ? <div className="flex-1 flex flex-col justify-center">{threadError}</div> : <LoadingState label="Memuat thread…" />
          ) : (
          <>
          <MessageScroller key={`list-${threadId}`} messages={replies} outboxSize={outboxOf(threadId).length}>
            {item(root)}
            <div className="shrink-0 flex items-center gap-2.5 px-5 py-2 text-xs text-ld-slate">
              {replies.length ? `${replies.length} balasan` : threadState === 'ready' ? 'Belum ada balasan' : threadState === 'loading' ? 'Memuat balasan…' : 'Balasan belum dimuat'}
              <span className="flex-1 border-0 border-t border-solid border-ld-frost/60" />
            </div>
            {replies.map((reply, i) => item(reply, { continuation: isContinuation(replies[i - 1], reply) }))}
            {threadState === 'failed' && threadError}
            <Outbox items={outboxOf(threadId)} onRetry={chat.retry} onDiscard={chat.discard} />
          </MessageScroller>
          {muted
            ? <MutedNotice until={chat.mutedUntil!} />
            : <MessageComposer key={`composer-${threadId}`} draftKey={draftKey(userId, threadId)} label="Balas di thread" autoFocus onSend={(body) => chat.send(body, threadId)} />}
          </>
          )}
        </aside>
      )}
    </div>
  );
};

export default ChatRoom;
