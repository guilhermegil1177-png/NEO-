// NEO AI — TTS via ElevenLabs
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).end();

  const { text, voice_id } = req.body;
  if (!text) return res.status(400).json({ error: 'text required' });

  const ELEVEN_API_KEY = process.env.ELEVENLABS_API_KEY;
  const VOICE_ID = voice_id || process.env.ELEVENLABS_VOICE_ID || 'pNInz6obpgDQGcFmaJgB';

  if (!ELEVEN_API_KEY) {
    // Fallback: return empty so client uses browser TTS
    return res.status(200).json({ fallback: true });
  }

  try {
    const elevenRes = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/stream`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': ELEVEN_API_KEY,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
      }
    );

    if (!elevenRes.ok) {
      return res.status(200).json({ fallback: true });
    }

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Transfer-Encoding', 'chunked');
    const reader = elevenRes.body?.getReader();
    if (!reader) return res.status(500).end();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
    res.end();
  } catch (e: any) {
    return res.status(200).json({ fallback: true });
  }
}
