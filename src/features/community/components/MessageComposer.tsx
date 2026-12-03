import React, { useEffect, useRef, useState } from 'react';
import { Extension, markInputRule, type Editor } from '@tiptap/core';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { ALargeSmall, Bold, Check, Code, Italic, List, ListOrdered, Send, SquareCode, Strikethrough, TextQuote, Underline } from 'lucide-react';
import { MESSAGE_MAX } from '../../../lib/community';
import { EDITOR_EXTENSIONS } from '../../../lib/editorExtensions';
import { toDoc, toMarkup } from '../../../lib/editorMarkup';

// The same marks a message is stored with, applied as they are typed. (The
// editor's own rules are Markdown's, where a single * means italic.)
const SlackMarks = Extension.create({
  name: 'slackMarks',
  addInputRules() {
    const { marks } = this.editor.schema;
    return [
      { find: /(?:^|\s)(\*\*(?!\s)([^*\n]*[^*\s])\*\*)$/, type: marks.bold },
      { find: /(?:^|\s)(\*(?![\s*])([^*\n]*[^*\s])\*)$/, type: marks.bold },
      { find: /(?:^|\s)(_(?![\s_])([^_\n]*[^_\s])_)$/, type: marks.italic },
      { find: /(?:^|\s)(~(?![\s~])([^~\n]*[^~\s])~)$/, type: marks.strike },
      { find: /(?:^|\s)(\+\+(?![\s+])([^+\n]*[^+\s])\+\+)$/, type: marks.underline },
    ].map(markInputRule);
  },
});

const EXTENSIONS = [...EDITOR_EXTENSIONS, SlackMarks];
const INPUT_RULES = ['slackMarks', 'code', 'bulletList', 'orderedList', 'blockquote', 'codeBlock'];

// Lists, quotes and code blocks don't combine: picking one replaces the other.
function toggleBlock(editor: Editor, name: 'bulletList' | 'orderedList' | 'blockquote') {
  const chain = editor.chain().focus();
  if (editor.isActive(name)) {
    if (name === 'blockquote') chain.lift(name).run();
    else chain.liftListItem('listItem').run();
    return;
  }
  chain.clearNodes();
  if (name === 'blockquote') chain.wrapIn(name).run();
  else if (name === 'bulletList') chain.toggleBulletList().run();
  else chain.toggleOrderedList().run();
}

// Selected lines become one code block, not a block each.
function toggleCodeBlock(editor: Editor) {
  if (editor.isActive('codeBlock')) {
    editor.chain().focus().toggleCodeBlock().run();
    return;
  }
  editor.chain().focus().clearNodes().run();
  const { $from, $to } = editor.state.selection;
  if ($from.sameParent($to)) {
    editor.commands.setCodeBlock();
    return;
  }
  const range = { from: $from.before(1), to: $to.after(1) };
  const code = editor.state.doc.textBetween(range.from, range.to, '\n');
  editor.chain().focus().insertContentAt(range, { type: 'codeBlock', content: code ? [{ type: 'text', text: code }] : [] }).run();
}

const FORMATS: { name: string; label: string; icon: typeof Bold; shortcut?: string; run: (editor: Editor) => void }[] = [
  { name: 'bold', label: 'Tebal', icon: Bold, shortcut: 'B', run: (e) => e.chain().focus().toggleBold().run() },
  { name: 'italic', label: 'Miring', icon: Italic, shortcut: 'I', run: (e) => e.chain().focus().toggleItalic().run() },
  { name: 'underline', label: 'Garis bawah', icon: Underline, shortcut: 'U', run: (e) => e.chain().focus().toggleUnderline().run() },
  { name: 'strike', label: 'Coret', icon: Strikethrough, shortcut: 'Shift+X', run: (e) => e.chain().focus().toggleStrike().run() },
  { name: 'bulletList', label: 'Daftar poin', icon: List, run: (e) => toggleBlock(e, 'bulletList') },
  { name: 'orderedList', label: 'Daftar nomor', icon: ListOrdered, run: (e) => toggleBlock(e, 'orderedList') },
  { name: 'code', label: 'Kode', icon: Code, shortcut: 'E', run: (e) => e.chain().focus().toggleCode().run() },
  { name: 'codeBlock', label: 'Blok kode', icon: SquareCode, run: toggleCodeBlock },
  { name: 'blockquote', label: 'Kutipan', icon: TextQuote, run: (e) => toggleBlock(e, 'blockquote') },
];

const CONTENT = [
  'max-h-40 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-3 py-2.5 text-sm max-sm:text-base leading-relaxed text-ld-onyx [overflow-wrap:anywhere] focus:outline-none focus-visible:outline-none',
  '[&_p]:m-0 [&_ul]:m-0 [&_ul]:pl-5 [&_ul]:list-disc [&_ol]:m-0 [&_ol]:pl-5 [&_ol]:list-decimal',
  '[&_blockquote]:m-0 [&_blockquote]:border-0 [&_blockquote]:border-l-[3px] [&_blockquote]:border-solid [&_blockquote]:border-ld-ash [&_blockquote]:pl-2.5',
  '[&_pre]:m-0 [&_pre]:rounded-lg [&_pre]:bg-ld-cloud [&_pre]:px-3 [&_pre]:py-2 [&_pre]:whitespace-pre-wrap [&_code]:font-ld-mono [&_code]:text-[13px]',
  '[&_p_code]:rounded [&_p_code]:border [&_p_code]:border-solid [&_p_code]:border-ld-frost [&_p_code]:bg-ld-cloud [&_p_code]:px-1',
].join(' ');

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
  draftKey?: string;
  label: string;
  /** May return a promise; the editor ignores further submits until it settles. */
  onSend: (body: string) => void | Promise<unknown>;
  /** Editing a sent message: starts from its text, saves no draft, keeps the text on submit. */
  edit?: { body: string; onCancel: () => void };
  /** Focus on mount (ignored on touch, where it would pop the keyboard). */
  autoFocus?: boolean;
  /** Each new nonce offers `text` to an empty composer and focuses it. */
  prefill?: { text: string; nonce: number };
}

// Enter sends, Shift+Enter breaks the line. Phone keyboards have no
// Shift+Enter, so there Enter breaks the line and the button sends.
const MessageComposer: React.FC<Props> = ({ draftKey, label, onSend, edit, autoFocus = false, prefill }) => {
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches);
  const [initial] = useState(() => toDoc(edit ? edit.body : draftKey ? readDraft(draftKey) : ''));
  // Phone screens are short: the formats wait behind "Aa".
  const [showFormats, setShowFormats] = useState(!touch);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const editorRef = useRef<Editor | null>(null);

  const submit = async () => {
    const editor = editorRef.current;
    if (!editor || busy.current) return;
    const body = toMarkup(editor.getJSON());
    if (!body || body.length > MESSAGE_MAX) return;
    if (!edit) {
      onSend(body);
      editor.commands.clearContent(true);
      return;
    }
    // Loading may tidy the markup, so compare with the loaded form, not the stored text.
    if (body === toMarkup(toDoc(edit.body))) {
      edit.onCancel();
      return;
    }
    busy.current = true;
    setSaving(true);
    await onSend(body);
    busy.current = false;
    setSaving(false);
  };

  const handleKey = (event: KeyboardEvent): boolean => {
    const editor = editorRef.current;
    if (!editor || event.isComposing) return false;
    const mod = event.metaKey || event.ctrlKey;
    if (edit && event.key === 'Escape') {
      edit.onCancel();
      return true;
    }
    if (mod && event.shiftKey && event.key.toLowerCase() === 'x') {
      editor.commands.toggleStrike();
      return true;
    }
    // Lists are one level deep, so Tab moves on instead of indenting.
    if (event.key === 'Tab' && !event.shiftKey && editor.isActive('listItem')) {
      editor.view.dom.closest('form')?.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus();
      return true;
    }
    if (event.key !== 'Enter') return false;
    if (mod) { submit(); return true; }
    const { parent } = editor.state.selection.$from;
    // "```" then Enter opens a code block rather than sending the backticks.
    if (parent.type.name === 'paragraph' && /^```\w*$/.test(parent.textContent)) {
      const { $from } = editor.state.selection;
      editor.chain().deleteRange({ from: $from.start(), to: $from.end() }).clearNodes().setCodeBlock().run();
      return true;
    }
    if (touch) return false;
    if (event.shiftKey) {
      return editor.commands.first(({ commands }) => [
        () => commands.newlineInCode(),
        () => commands.splitListItem('listItem'),
        () => commands.liftEmptyBlock(),
        () => commands.splitBlock(),
      ]);
    }
    // Like Slack: inside a code block, Enter is a new line of code.
    if (editor.isActive('codeBlock')) return false;
    submit();
    return true;
  };

  const editor = useEditor({
    extensions: EXTENSIONS,
    content: initial,
    enableInputRules: INPUT_RULES,
    // Pasted logs and code stay exactly as they were.
    enablePasteRules: false,
    // Tapping "Edit" is asking for the keyboard; opening a thread isn't.
    autofocus: edit || (autoFocus && !touch) ? 'end' : false,
    editorProps: {
      attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': label, class: CONTENT },
      handleKeyDown: (_view, event) => handleKey(event),
    },
    onUpdate: ({ editor: current }) => { if (draftKey) writeDraft(draftKey, toMarkup(current.getJSON())); },
  });
  useEffect(() => { editorRef.current = editor; }, [editor]);

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const { doc } = current.state;
      return {
        length: toMarkup(current.getJSON()).length,
        blank: doc.childCount === 1 && doc.firstChild?.type.name === 'paragraph' && doc.firstChild.content.size === 0,
        active: FORMATS.map((f) => current.isActive(f.name)),
      };
    },
  });

  const nonce = prefill?.nonce ?? 0;
  const prefillText = prefill?.text ?? '';
  useEffect(() => {
    if (!nonce || !editor) return;
    // Never overwrite something already typed.
    if (!toMarkup(editor.getJSON())) editor.commands.setContent(toDoc(prefillText), { emitUpdate: true });
    if (!touch) editor.commands.focus('end');
  }, [nonce, prefillText, editor, touch]);

  const tooLong = state.length > MESSAGE_MAX;

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className={`shrink-0 flex flex-col gap-1 ${edit ? '' : 'px-5 pb-2'}`}>
      {/* One box, Slack style: the toolbar and send button sit inside the field's border and focus ring. */}
      <div className="w-full rounded-lg border border-solid border-ld-ash bg-white focus-within:border-ld-violet focus-within:ring-2 focus-within:ring-ld-lilac">
        <div role="toolbar" aria-label="Format pesan" className={`${showFormats ? 'flex' : 'hidden'} flex-wrap items-center gap-0.5 px-1.5 py-1 border-0 border-b border-solid border-ld-frost`}>
          {FORMATS.map(({ name, label: title, icon: Icon, shortcut, run }, i) => (
            <button
              key={name}
              type="button"
              aria-label={title}
              aria-pressed={state.active[i]}
              title={shortcut && !touch ? `${title} (Ctrl/⌘+${shortcut})` : title}
              // Keeps the selection (and the phone keyboard) in the editor.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => run(editor)}
              className={`w-8 h-8 [@media(pointer:coarse)]:w-[34px] [@media(pointer:coarse)]:h-9 flex items-center justify-center rounded-md border-none cursor-pointer hover:bg-ld-lilac hover:text-ld-violet ${state.active[i] ? 'bg-ld-lilac text-ld-violet' : 'bg-transparent text-ld-slate'}`}
            >
              <Icon size={15} aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="flex items-end gap-1">
          <div className="relative flex-1 min-w-0">
            {state.blank && (
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-2.5 truncate text-sm max-sm:text-base leading-relaxed text-ld-slate">{label}</span>
            )}
            <EditorContent editor={editor} />
          </div>
          {touch && (
            <button
              type="button"
              aria-label="Format teks"
              aria-pressed={showFormats}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setShowFormats((shown) => !shown)}
              className={`w-9 h-9 mb-1 shrink-0 flex items-center justify-center rounded-lg border-none cursor-pointer ${showFormats ? 'bg-ld-lilac text-ld-violet' : 'bg-transparent text-ld-slate'}`}
            >
              <ALargeSmall size={18} aria-hidden="true" />
            </button>
          )}
          <button type="submit" aria-label={edit ? 'Simpan perubahan' : 'Kirim'} disabled={!state.length || tooLong || saving} className="w-9 h-9 mr-1 mb-1 shrink-0 flex items-center justify-center rounded-lg border-none bg-ld-violet hover:bg-[#1f87e6] text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
            {edit ? <Check size={16} /> : <Send size={16} />}
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className={`text-[11px] ${tooLong ? 'text-red-600' : 'text-ld-slate'}`}>
          {state.length > MESSAGE_MAX - 200 ? `${state.length}/${MESSAGE_MAX}`
            : touch ? 'Teks dan link'
              : edit ? 'Enter untuk simpan, Esc untuk batal' : 'Enter untuk kirim, Shift+Enter baris baru'}
        </span>
        {edit && <button type="button" onClick={edit.onCancel} className="min-h-8 shrink-0 border-none bg-transparent px-1 text-xs font-semibold text-ld-slate cursor-pointer hover:text-ld-onyx">Batal</button>}
      </div>
    </form>
  );
};

export default MessageComposer;
