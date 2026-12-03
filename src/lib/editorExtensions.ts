// The composer's document model: only what a stored message can express.
import { Node, mergeAttributes, wrappingInputRule } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';

// A quote holds plain lines only. The stock one also takes code blocks and
// lists, which "> " markup can't carry.
const Quote = Node.create({
  name: 'blockquote',
  group: 'block',
  content: 'paragraph+',
  defining: true,
  parseHTML: () => [{ tag: 'blockquote' }],
  renderHTML: ({ HTMLAttributes }) => ['blockquote', mergeAttributes(HTMLAttributes), 0],
  addInputRules() {
    return [wrappingInputRule({ find: /^\s*>\s$/, type: this.type })];
  },
});

// Links are made when a message is shown, not while typing.
export const EDITOR_EXTENSIONS = [StarterKit.configure({ heading: false, horizontalRule: false, link: false, blockquote: false }), Quote];
