import { describe, it, expect, vi } from 'vitest';

// ── sendToNeo ────────────────────────────────────────────────
describe('sendToNeo', () => {
  it('throws on non-ok HTTP response', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Unauthorized' }),
    } as unknown as Response);

    // Mock supabase auth
    vi.mock('@/integrations/supabase/client', () => ({
      supabase: { auth: { getSession: async () => ({ data: { session: null } }) } },
    }));

    const { sendToNeo } = await import('@/hooks/useChatApi');
    await expect(sendToNeo({ message: 'test' })).rejects.toThrow('Unauthorized');
  });

  it('returns reply on success', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ reply: 'Olá mano', nicheInfo: { nome: 'Neo Core', tema: '#00f3ff' } }),
    } as unknown as Response);

    vi.mock('@/integrations/supabase/client', () => ({
      supabase: { auth: { getSession: async () => ({ data: { session: { access_token: 'tok' } } }) } },
    }));

    const { sendToNeo } = await import('@/hooks/useChatApi');
    const result = await sendToNeo({ message: 'test' });
    expect(result.reply).toBe('Olá mano');
  });
});

// ── useChatScroll ────────────────────────────────────────────
describe('useChatScroll', () => {
  it('exports a function', async () => {
    const { useChatScroll } = await import('@/hooks/useChatScroll');
    expect(typeof useChatScroll).toBe('function');
  });
});
