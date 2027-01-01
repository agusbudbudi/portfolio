import { afterEach, describe, expect, it, vi } from 'vitest';
const waitUntil = vi.fn();
vi.mock('@vercel/functions', () => ({ waitUntil: (p: Promise<unknown>) => waitUntil(p) }));

const { buildCapturePayload, captureServerEvent, cleanSourcePath, serverAnalyticsKey } = await import('./analytics');

const PROD = { VERCEL_ENV: 'production', VITE_POSTHOG_KEY: 'phc_test' };

afterEach(() => vi.unstubAllGlobals());

describe('serverAnalyticsKey', () => {
  it('sends only from production, or with the debug flag', () => {
    expect(serverAnalyticsKey(PROD)).toBe('phc_test');
    expect(serverAnalyticsKey({ ...PROD, VERCEL_ENV: 'preview' })).toBeNull();
    expect(serverAnalyticsKey({ VITE_POSTHOG_KEY: 'phc_test', POSTHOG_SERVER_DEBUG: '1' })).toBe('phc_test');
  });

  it('prefers POSTHOG_KEY and needs a key', () => {
    expect(serverAnalyticsKey({ ...PROD, POSTHOG_KEY: 'phc_server' })).toBe('phc_server');
    expect(serverAnalyticsKey({ VERCEL_ENV: 'production' })).toBeNull();
  });
});

describe('buildCapturePayload', () => {
  it('marks server events and drops undefined properties', () => {
    const payload = buildCapturePayload('phc_test', {
      event: 'account_created', distinctId: 'u1', properties: { source_path: '/courses', campaign: undefined },
    }, new Date('2027-01-05T03:00:00.000Z'));
    expect(payload).toEqual({
      api_key: 'phc_test',
      event: 'account_created',
      distinct_id: 'u1',
      timestamp: '2027-01-05T03:00:00.000Z',
      properties: { source_path: '/courses', $lib: 'mentorqa-api', source: 'server' },
    });
  });
});

describe('captureServerEvent', () => {
  it('on Vercel hands the send to waitUntil instead of holding up the response', async () => {
    let release!: (v: { ok: boolean; status: number }) => void;
    const fetchMock = vi.fn(() => new Promise((r) => { release = r; }));
    vi.stubGlobal('fetch', fetchMock);
    waitUntil.mockClear();
    // Resolves although PostHog hasn't answered yet.
    await captureServerEvent({ event: 'order_created', distinctId: 'u1' }, { ...PROD, VERCEL: '1' });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(waitUntil).toHaveBeenCalledOnce();
    release({ ok: true, status: 200 });
    await waitUntil.mock.calls[0][0];
  });

  it('posts to the capture endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);
    await captureServerEvent({ event: 'purchase_confirmed', distinctId: 'u1', properties: { amount: 49000 } }, PROD);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://us.i.posthog.com/i/v0/e/');
    expect(JSON.parse(init.body).properties.amount).toBe(49000);
  });

  it('does nothing outside production', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await captureServerEvent({ event: 'account_created', distinctId: 'u1' }, { ...PROD, VERCEL_ENV: 'preview' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('never throws when PostHog is down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(captureServerEvent({ event: 'account_created', distinctId: 'u1' }, PROD)).resolves.toBeUndefined();
    warn.mockRestore();
  });
});

describe('cleanSourcePath', () => {
  it('keeps plain app paths without query or hash', () => {
    expect(cleanSourcePath('/qa-simulator/splitbill?phase=2#x')).toBe('/qa-simulator/splitbill');
    expect(cleanSourcePath('/')).toBe('/');
  });

  it('rejects anything else', () => {
    expect(cleanSourcePath('https://evil.example')).toBeNull();
    expect(cleanSourcePath('/a b')).toBeNull();
    expect(cleanSourcePath(42)).toBeNull();
  });
});
