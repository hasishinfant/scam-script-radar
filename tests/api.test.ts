import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkCall } from '../src/api';

afterEach(() => vi.unstubAllGlobals());

describe('checkCall (browser side)', () => {
  it('removes OTP and account numbers before the text leaves the device', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ signals: [], quotes: [] })));
    vi.stubGlobal('fetch', fetchMock);
    await checkCall([], 'He asked my OTP 482913 and account 123456789012');
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body as string).text as string;
    expect(sent).not.toMatch(/482913|123456789012/);
    expect(sent).toContain('[number removed]');
  });

  it('still gives a verdict from built-in rules when the AI is unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"error":"ai_unavailable"}', { status: 503 })));
    const out = await checkCall([], 'You are under digital arrest, do not tell your family');
    expect(out.mode).toBe('offline');
    expect(out.result.verdict).toBe('STOP');
  });

  it('stops asking the server once it says no AI is configured', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"error":"ai_unavailable"}', { status: 503 }));
    vi.stubGlobal('fetch', fetchMock);
    vi.resetModules();
    const fresh = await import('../src/api');
    await fresh.checkCall([], 'They said I am under digital arrest');
    const out = await fresh.checkCall([], 'They want me to transfer money to a safe account');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(out.result.verdict).toBe('STOP');
  });

  it('keeps trying the AI after a 503 that did not come from our server', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => new Response('Service Unavailable', { status: 503 }));
    vi.stubGlobal('fetch', fetchMock);
    vi.resetModules();
    const fresh = await import('../src/api');
    await fresh.checkCall([], 'They said I am under digital arrest');
    await fresh.checkCall([], 'They want me to transfer money to a safe account');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not call the AI when only taps are given', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const out = await checkCall(['video_call', 'claims_authority'], '   ');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(out.mode).toBe('taps');
  });
});
