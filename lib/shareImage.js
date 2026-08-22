// ── Save/share a reading as a branded image card ──
// Ports the web version's quote-extraction logic (_bestQuote in the Worker)
// so the "pull quote" chosen for the image card matches across platforms.
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

export function bestQuote(rawText) {
  const text = (rawText || '').replace(/\n+/g, ' ').replace(/\*\*/g, '').trim();
  const sentences = [];
  const rx = /[^.!?]+[.!?]+/g;
  let m;
  while ((m = rx.exec(text)) !== null) {
    const s = m[0].trim();
    if (s.length >= 28 && s.length <= 220) sentences.push(s);
    if (sentences.length >= 30) break;
  }
  let startIdx = 0;
  for (let i = 0; i < sentences.length; i++) {
    if (/\byou(r)?\b/i.test(sentences[i])) { startIdx = i; break; }
  }
  let quote = '';
  for (let j = startIdx; j < Math.min(sentences.length, startIdx + 3); j++) {
    const candidate = quote + (quote ? ' ' : '') + sentences[j];
    if (candidate.length > 240) break;
    quote = candidate;
  }
  if (!quote && sentences.length) quote = sentences[0];
  if (!quote) quote = text.substring(0, 200);
  if (quote.length > 240) quote = quote.substring(0, 237) + '...';
  return quote.trim();
}

export async function captureAndShareImage(ref, filename = 'numeris-oracle.png') {
  const uri = await captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile' });
  await Sharing.shareAsync(uri, { UTI: 'public.png', mimeType: 'image/png', dialogTitle: filename });
}
