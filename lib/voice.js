// ── Oracle Voice — OpenAI TTS via numeris-voice proxy ──
import * as FileSystem from 'expo-file-system/legacy';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { requireSignedInHeaders } from './supabase';

const VOICE_URL = 'https://numeris-voice.thegratefulsage.workers.dev';

export const ORACLE_VOICES = {
  male:   { key: 'onyx',    label: 'Male Oracle',   symbol: '🔮' },
  female: { key: 'shimmer', label: 'Female Oracle', symbol: '🌙' },
};

let _player = null;
let _speaking = false;

export function isSpeaking() { return _speaking; }

export async function stopOracle() {
  _speaking = false;
  if (_player) {
    try { _player.remove(); } catch {}
    _player = null;
  }
}

// Chunk text at sentence boundaries, max 1500 chars each
function chunkText(text, maxLen = 1500) {
  const clean = text.replace(/\*\*/g, '');
  const chunks = [];
  let remaining = clean;
  while (remaining.length > maxLen) {
    const slice = remaining.substring(0, maxLen);
    const cut = Math.max(
      slice.lastIndexOf('. '),
      slice.lastIndexOf('! '),
      slice.lastIndexOf('? '),
      slice.lastIndexOf('\n')
    );
    const splitAt = cut > 0 ? cut + 1 : maxLen;
    chunks.push(remaining.substring(0, splitAt).trim());
    remaining = remaining.substring(splitAt).trim();
  }
  if (remaining.length > 0) chunks.push(remaining);
  return chunks.filter(Boolean);
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export async function speakOracle(text, voiceGender = 'female', volume = 0.95, onPhase = null) {
  await stopOracle();
  _speaking = true;

  await setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
  });

  const voice = ORACLE_VOICES[voiceGender]?.key || 'shimmer';
  const chunks = chunkText(text);

  if (onPhase) onPhase('preparing');

  // Fetch a chunk and write it to the cache — returns a local file URI
  async function fetchChunk(index) {
    const res = await fetch(VOICE_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ text: chunks[index], voice }),
    });
    if (res.status === 403) throw new Error("You've reached today's free Oracle Voice listening. It renews tomorrow.");
    if (!res.ok) throw new Error(`Voice error ${res.status}`);
    const buffer = await res.arrayBuffer();
    const base64 = arrayBufferToBase64(buffer);
    const uri = FileSystem.cacheDirectory + `oracle_chunk_${index}_${Date.now()}.mp3`;
    await FileSystem.writeAsStringAsync(uri, base64, { encoding: FileSystem.EncodingType.Base64 });
    return uri;
  }

  // Kick off the first chunk fetch immediately while showing "Preparing..."
  let nextFetchPromise = fetchChunk(0);

  for (let i = 0; i < chunks.length; i++) {
    if (!_speaking) break;

    // Wait for this chunk's file to be ready
    let uri;
    try {
      uri = await nextFetchPromise;
    } catch (e) {
      console.warn('Oracle voice fetch error:', e);
      _speaking = false;
      if (onPhase) onPhase(null);
      throw e;
    }

    if (!_speaking) { FileSystem.deleteAsync(uri, { idempotent: true }); break; }

    // Immediately kick off fetching the NEXT chunk in the background
    // so it's ready by the time this one finishes playing
    if (i + 1 < chunks.length) {
      nextFetchPromise = fetchChunk(i + 1);
    }

    try {
      const player = createAudioPlayer({ uri });
      _player = player;
      player.volume = volume;

      let started = false;
      await new Promise((resolve) => {
        const sub = player.addListener('playbackStatusUpdate', status => {
          if (status.isLoaded && !started) {
            started = true;
            player.play();
            if (onPhase) onPhase('playing');
          }
          if (started && (status.didJustFinish || !_speaking)) {
            sub.remove();
            resolve();
          }
        });
        setTimeout(() => { sub.remove(); resolve(); }, 90000);
      });

      try { player.pause(); } catch {}
      await new Promise(r => setTimeout(r, 80));
      player.remove();
      _player = null;
      FileSystem.deleteAsync(uri, { idempotent: true });
    } catch (e) {
      console.warn('Oracle voice chunk error:', e);
      _speaking = false;
      if (onPhase) onPhase(null);
      throw e;
    }
  }

  _speaking = false;
  if (onPhase) onPhase(null);
}
