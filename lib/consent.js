import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Legal links ────────────────────────────────────────────────
export const PRIVACY_URL = 'https://www.numerisoracle.com/privacy';
export const TERMS_URL = 'https://www.numerisoracle.com/terms';

// ── AI data-sharing consent (App Store Guideline 5.1.2(i)) ─────
// Readings send personal data to third-party AI providers, so the
// seeker must agree before the first reading is requested.
const AI_CONSENT_KEY = 'numeris_ai_consent_v1';

export async function hasAIConsent() {
  try {
    return (await AsyncStorage.getItem(AI_CONSENT_KEY)) === 'granted';
  } catch { return false; }
}

export async function setAIConsent(granted) {
  try {
    if (granted) await AsyncStorage.setItem(AI_CONSENT_KEY, 'granted');
    else await AsyncStorage.removeItem(AI_CONSENT_KEY);
  } catch {}
}
