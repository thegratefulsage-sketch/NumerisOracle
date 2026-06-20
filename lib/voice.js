// ── Oracle Voice — OpenAI TTS via numeris-voice proxy ──
import * as FileSystem from 'expo-file-system';
import { Audio } from 'expo-av';

const VOICE_URL = 'https://numeris-voice.thegratefulsage.workers.dev';

export const ORACLE_VOICES = {
  male:   { key: 'onyx',    label: 'Male Oracle',   symbol: '♂' },
  female: { key: 'shimmer', label: 'Female Oracle', symbol: '♀' },
};

let _sound = null;
let _speaking = false;

export function isSpeaking() { return _speaking; }

export async function stopOracle() {
  _speaking = false;
  if (_sound) {
    try { await _sound.stopAsync(); await _sound.unloadAsync(); } catch {}
    _sound = null;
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
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export async function speakOracle(text, voiceGender = 'female', volume = 0.95, onChunk = null) {
  await stopOracle();
  _speaking = true;

  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
  });

  const voice = ORACLE_VOICES[voiceGender]?.key || 'shimmer';
  const chunks = chunkText(text);

  for (let i = 0; i < chunks.length; i++) {
    if (!_speaking) break;

    if (onChunk) onChunk(i, chunks.length);

    try {
      const res = await fetch(VOICE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: chunks[i], voice }),
      });
      if (!res.ok) throw new Error(`Voice error ${res.status}`);

      const buffer = await res.arrayBuffer();
      const base64 = arrayBufferToBase64(buffer);
      const uri = FileSystem.cacheDirectory + `oracle_chunk_${i}_${Date.now()}.mp3`;
      await FileSystem.writeAsStringAsync(uri, base64, { encoding: FileSystem.EncodingType.Base64 });

      if (!_speaking) { FileSystem.deleteAsync(uri, { idempotent: true }); break; }

      const { sound } = await Audio.Sound.createAsync({ uri }, { volume, shouldPlay: true });
      _sound = sound;

      await new Promise(resolve => {
        sound.setOnPlaybackStatusUpdate(status => {
          if (status.didJustFinish || !_speaking) resolve();
        });
      });

      await sound.unloadAsync();
      _sound = null;
      FileSystem.deleteAsync(uri, { idempotent: true });
    } catch (e) {
      console.warn('Oracle voice chunk error:', e);
      break;
    }
  }

  _speaking = false;
  if (onChunk) onChunk(-1, chunks.length); // signal done
}
