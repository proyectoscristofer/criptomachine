/// <reference lib="deno.ns" />
// translateSimPlayerNickname — traduce un nickname de jugador simulado.
// Equivalente a la Cloud Function translateSimPlayerNickname de Firebase.

import { withCors } from '../_shared/auth.ts';

const TRANSLATE_TARGETS: Record<string, string> = {
  zh: 'zh-CN',
  ru: 'ru',
  pl: 'pl',
  ar: 'ar',
  es: 'es',
};

function sanitizeSimNickname(raw: string): string {
  const s = raw
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^\p{L}\p{N}_]/gu, '');
  const graphemes = [...s];
  if (graphemes.length < 3) {
    throw new Error('Nickname too short after translation');
  }
  return graphemes.slice(0, 16).join('');
}

async function translateNicknameText(
  text: string,
  target: string,
  sourceLang = 'es'
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Text required');
  const dest = TRANSLATE_TARGETS[target];
  if (!dest) throw new Error('Invalid target language');
  if (sourceLang === dest || sourceLang.split('-')[0] === dest.split('-')[0]) {
    return sanitizeSimNickname(trimmed);
  }

  const langpair = `${sourceLang}|${dest}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed)}&langpair=${langpair}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error('Translation service unavailable');
  const json = (await resp.json()) as {
    responseStatus?: number | string;
    responseData?: { translatedText?: string };
  };
  const status = Number(json.responseStatus);
  const translated = json.responseData?.translatedText?.trim();
  if (status !== 200 || !translated) {
    throw new Error('Translation service unavailable');
  }
  return sanitizeSimNickname(translated);
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const body = await req.json().catch(() => ({}));
    const text = String(body.text ?? '');
    const target = String(body.target ?? 'es');

    try {
      const translated = await translateNicknameText(text, target);
      return new Response(JSON.stringify({ success: true, data: { translated } }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
