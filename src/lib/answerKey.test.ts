import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { SimulatorProject } from '../types/qaSimulator';
import { FREE_ANSWER_KEY_ITEMS, publicAnswerKey, type ProjectAnswerKeys } from './answerKey';

const item = (title: string, tag?: string) => ({ title, detail: `${title} detail`, ...(tag ? { tag } : {}) });

describe('publicAnswerKey', () => {
  it('keeps the free items and describes the lock', () => {
    const pub = publicAnswerKey({ intro: 'i', items: [item('a'), item('b'), item('c'), item('d', 'T'), item('e')] });
    expect(pub).toEqual({ intro: 'i', items: [item('a'), item('b'), item('c')], lockedCount: 2, teaser: { title: 'd', tag: 'T' } });
    expect(JSON.stringify(pub)).not.toContain('d detail');
  });

  it('locks nothing in a short key', () => {
    expect(publicAnswerKey({ items: [item('a')] })).toEqual({ items: [item('a')] });
  });
});

// Guards the split: the public JSON must hold exactly the free part of the
// server keys (run `npm run sync:answer-keys` after editing either).
describe('simulator answer keys are in sync', () => {
  const publicDir = path.join('public', 'qa-simulator', 'config');
  const projects = fs.readdirSync(publicDir).filter((f) => f.endsWith('.json') && f !== 'index.json');

  it.each(projects)('%s', (file) => {
    const project = JSON.parse(fs.readFileSync(path.join(publicDir, file), 'utf8')) as SimulatorProject;
    const keys = JSON.parse(fs.readFileSync(path.join('content', 'qa-simulator', 'answer-keys', file), 'utf8')) as ProjectAnswerKeys;
    for (const a of project.phases.flatMap((p) => p.assignments)) {
      expect(a.answerKey, a.id).toEqual(keys[a.id] ? publicAnswerKey(keys[a.id]) : undefined);
      expect(a.answerKey?.items.length ?? 0, a.id).toBeLessThanOrEqual(FREE_ANSWER_KEY_ITEMS);
    }
  });
});
