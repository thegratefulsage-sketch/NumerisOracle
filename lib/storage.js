import AsyncStorage from '@react-native-async-storage/async-storage';
import { cloudUpsertProfile, cloudRemoveProfile, cloudSaveReading, cloudRemoveSavedReading } from './supabase';

const PROFILES_KEY = 'numeris_profiles';

// Module-level user id — set once from ResultScreen when user prop changes
let _userId = null;
export function setCurrentUser(id) { _userId = id ?? null; }

// ── Profiles ───────────────────────────────────────────────────

export async function loadProfiles() {
  try {
    const raw = await AsyncStorage.getItem(PROFILES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export async function upsertProfile(profile) {
  const profiles = await loadProfiles();
  const idx = profiles.findIndex(p => p.id === profile.id);
  if (idx >= 0) profiles[idx] = profile;
  else profiles.unshift(profile);
  await AsyncStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  if (_userId) { try { await cloudUpsertProfile(_userId, profile); } catch {} }
}

export async function removeProfile(id) {
  const profiles = await loadProfiles();
  await AsyncStorage.setItem(PROFILES_KEY, JSON.stringify(profiles.filter(p => p.id !== id)));
  if (_userId) { try { await cloudRemoveProfile(_userId, id); } catch {} }
}

export function profileId(name, dob) {
  return `${name.toLowerCase().replace(/\s+/g, '_')}_${dob}`;
}

// ── Saved Readings ─────────────────────────────────────────────

const SAVED_KEY = 'numeris_saved_readings';
const MAX_SAVED = 50;

export async function loadSavedReadings() {
  try {
    const raw = await AsyncStorage.getItem(SAVED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export async function saveReading(entry) {
  const withId = { ...entry, id: entry.id || `${Date.now()}_${Math.random().toString(36).slice(2)}` };
  const saved = await loadSavedReadings();
  const idx = saved.findIndex(r => r.id === withId.id);
  if (idx >= 0) saved[idx] = withId;
  else saved.unshift(withId);
  if (saved.length > MAX_SAVED) saved.length = MAX_SAVED;
  await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(saved));
  if (_userId) { try { await cloudSaveReading(_userId, withId); } catch {} }
}

export async function removeSavedReading(id) {
  const saved = await loadSavedReadings();
  await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(saved.filter(r => r.id !== id)));
  if (_userId) { try { await cloudRemoveSavedReading(_userId, id); } catch {} }
}
