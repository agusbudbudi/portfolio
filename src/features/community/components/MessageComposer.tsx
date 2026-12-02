import React, { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { MESSAGE_MAX } from '../../../lib/community';

function readDraft(key: string): string {
  try { return localStorage.getItem(key) ?? ''; } catch { return ''; }
}

function writeDraft(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // Storage blocked: the draft just lives in memory.
  }
}

interface Props {
  /** Also keeps the draft across reloads and re-logins. Remount (key) when it changes. */
  draftKey: string;
  label: string;
  onSend: (body: string) => void;
  /** Focus on mount (ignored on touch, where it would pop the keyboard). */
  autoFocus?: boolean;
  /** Each new nonce offers `text` to an empty composer and focuses it. */
  prefill?: { text: string; nonce: number };
}

// Enter sends, Shift+Enter breaks the line. Phone keyboards have no
// Shift+Enter, so there Enter breaks the line and the button sends.
const MessageComposer: React.FC<Props> = ({ draftKey, label, onSend, autoFocus = false, prefill }) => {
  const [value, setValue] = useState(() => readDraft(draftKey));
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches);

  const change = (next: string) => {
    setValue(next);
    writeDraft(draftKey, next);
  };
  const input = useRef<HTMLTextAreaElement>(null);
  const [seenNonce, setSeenNonce] = useState(0);
  if (prefill && prefill.nonce !== seenNonce) {
    setSeenNonce(prefill.nonce);
    // Never overwrite something already typed.
    if (!value) setValue(prefill.text);
  }
  useEffect(() => {
    if (!seenNonce) return;
    writeDraft(draftKey, input.current?.value ?? '');
    if (!touch) input.current?.focus();
  }, [seenNonce, draftKey, touch]);

  const submit = () => {
    const body = value.trim();
    if (!body) return;
    onSend(body);
    change('');
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="shrink-0 flex flex-wrap items-end gap-x-2 gap-y-1 px-5 pt-3 pb-2 border-0 border-t border-solid border-ld-frost/60">
      <textarea
        ref={input}
        aria-label={label}
        autoFocus={autoFocus && !touch}
        // A prefilled draft starts with the caret at its end.
        onFocus={(e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)}
        placeholder={label}
        rows={Math.min(5, Math.max(1, value.split('\n').length))}
        maxLength={MESSAGE_MAX}
        value={value}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (touch || e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
          e.preventDefault();
          submit();
        }}
        className="flex-1 min-w-0 resize-none rounded-lg border border-ld-ash px-3 py-2.5 text-sm max-sm:text-base text-ld-onyx bg-white focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-lilac"
      />
      <button type="submit" aria-label="Kirim" disabled={!value.trim()} className="w-11 h-11 shrink-0 flex items-center justify-center rounded-lg border-none bg-ld-violet hover:bg-[#1f87e6] text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
        <Send size={16} />
      </button>
      <span className="w-full text-[11px] text-ld-slate">
        {value.length > MESSAGE_MAX - 200 ? `${value.length}/${MESSAGE_MAX}` : touch ? 'Hanya teks dan link' : 'Enter untuk kirim, Shift+Enter baris baru'}
      </span>
    </form>
  );
};

export default MessageComposer;
