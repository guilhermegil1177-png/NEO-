import { supabase } from '@/integrations/supabase/client';

export interface ChatApiResponse {
  reply: string;
  nicheInfo?: { nome: string; tema: string };
}

export interface SendOptions {
  message: string;
  linkId?: string;
  bootContext?: string;
}

/**
 * Sends a message to the Neo API with the user's JWT attached.
 * Single source of truth — used by ChatShell, Mirror, and CommandCenter.
 */
export async function sendToNeo(options: SendOptions): Promise<ChatApiResponse> {
  const { message, linkId, bootContext } = options;

  // Attach the user's Supabase session token so the API can verify identity
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;

  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      message,
      link_id: linkId,
      boot_context: bootContext || undefined,
    }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }

  return res.json();
}
