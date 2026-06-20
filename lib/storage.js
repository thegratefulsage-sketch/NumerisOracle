import AsyncStorage from '@react-native-async-storage/async-storage';

const PROFILES_KEY = 'numeris_profiles';

export async function loadProfiles() {
  try {
    const raw = await AsyncStorage.getItem(PROFILES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function upsertProfile(profile) {
  const profiles = await loadProfiles();
  const idx = profiles.findIndex(p => p.id === profile.id);
  if (idx >= 0) profiles[idx] = profile;
  else profiles.unshift(profile);
  await AsyncStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
}

export async function removeProfile(id) {
  const profiles = await loadProfiles();
  await AsyncStorage.setItem(PROFILES_KEY, JSON.stringify(profiles.filter(p => p.id !== id)));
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
  const saved = await loadSavedReadings();
  const idx = saved.findIndex(r => r.id === entry.id);
  if (idx >= 0) saved[idx] = entry;
  else saved.unshift(entry);
  if (saved.length > MAX_SAVED) saved.length = MAX_SAVED;
  await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(saved));
}

export async function removeSavedReading(id) {
  const saved = await loadSavedReadings();
  await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(saved.filter(r => r.id !== id)));
}
