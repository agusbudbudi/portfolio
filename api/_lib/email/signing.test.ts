import { describe, expect, it } from 'vitest';
import { signWebhook, unsubscribeToken, verifyUnsubscribeToken, verifyWebhook } from './signing';

describe('unsubscribe token', () => {
  it('verifies for the same user and secret only', async () => {
    const token = await unsubscribeToken('s1', 'user-1');
    expect(await verifyUnsubscribeToken('s1', 'user-1', token)).toBe(true);
    expect(await verifyUnsubscribeToken('s1', 'user-2', token)).toBe(false);
    expect(await verifyUnsubscribeToken('s2', 'user-1', token)).toBe(false);
    expect(await verifyUnsubscribeToken('s1', 'user-1', '')).toBe(false);
    expect(await verifyUnsubscribeToken('s1', 'user-1', 'garbage')).toBe(false);
  });
});

describe('webhook signature', () => {
  const secret = `whsec_${Buffer.from('test-secret-key-bytes').toString('base64')}`;
  const body = '{"type":"email.bounced","data":{"email_id":"m1"}}';
  const now = 1_800_000_000;

  it('accepts a valid signature, also among several', async () => {
    const sig = await signWebhook(secret, 'msg_1', String(now), body);
    expect(await verifyWebhook(secret, { id: 'msg_1', timestamp: String(now), signature: `v1,${sig}` }, body, now)).toBe(true);
    expect(await verifyWebhook(secret, { id: 'msg_1', timestamp: String(now), signature: `v1,b2xk v1,${sig}` }, body, now)).toBe(true);
  });

  it('rejects a changed body, wrong id, old timestamp or missing header', async () => {
    const sig = await signWebhook(secret, 'msg_1', String(now), body);
    const headers = { id: 'msg_1', timestamp: String(now), signature: `v1,${sig}` };
    expect(await verifyWebhook(secret, headers, `${body} `, now)).toBe(false);
    expect(await verifyWebhook(secret, { ...headers, id: 'msg_2' }, body, now)).toBe(false);
    expect(await verifyWebhook(secret, headers, body, now + 10 * 60)).toBe(false);
    expect(await verifyWebhook(secret, { ...headers, signature: undefined }, body, now)).toBe(false);
  });
});
