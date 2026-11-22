import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPA_URL = 'https://apeagagcuxkoflwmkuoj.supabase.co';
const SUPA_KEY = 'sb_publishable_dYF1-fC_9hEMXk-S1qdYlA_rbNtUUBf';

export const supabase = createClient(SUPA_URL, SUPA_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// ── Auth helpers ────────────────────────────────────────────────

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data?.session ?? null;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return data.user;
}

export async function signUp(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw new Error(error.message);
  return data.user;
}

// The reading and voice proxies only serve signed-in users, so every
// request carries the Supabase access token when a session exists.
export async function authHeaders() {
  const session = await getSession();
  const headers = { 'Content-Type': 'application/json', 'X-Numeris-Client': 'ios' };
  if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
  return headers;
}

// Readings are for signed-in members. Guests get one sign-in prompt
// (handler registered by App.js) instead of a connection error.
export class SignInRequiredError extends Error {
  constructor() {
    super('Sign in to receive readings.');
    this.signInRequired = true;
  }
}

// Free accounts have a daily allowance on the proxies (HTTP 403).
export class DailyLimitError extends Error {
  constructor(message) {
    super(message);
    this.dailyLimit = true;
  }
}

let _onSignInRequired = null;
export function setSignInRequiredHandler(fn) { _onSignInRequired = fn; }

export async function requireSignedInHeaders() {
  const headers = await authHeaders();
  if (!headers.Authorization) {
    if (_onSignInRequired) _onSignInRequired();
    throw new SignInRequiredError();
  }
  return headers;
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function deleteAccount() {
  const { error } = await supabase.rpc('delete_own_account');
  if (error) throw new Error(error.message);
  await supabase.auth.signOut();
}

// ── Profile sync ────────────────────────────────────────────────

export async function cloudLoadProfiles(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data.map(r => ({
    id: r.id,
    name: r.full_name,
    dob: r.dob,
    gender: r.gender || '',
    bloodType: r.blood_type || '',
    heritage: r.heritage || '',
  }));
}

export async function cloudUpsertProfile(userId, profile) {
  await supabase.from('profiles').upsert({
    id: profile.id,
    user_id: userId,
    full_name: profile.name,
    dob: profile.dob,
    gender: profile.gender || null,
    blood_type: profile.bloodType || null,
    heritage: profile.heritage || null,
    is_active: false,
  }, { onConflict: 'id' });
}

export async function cloudRemoveProfile(userId, id) {
  await supabase.from('profiles').delete().eq('id', id).eq('user_id', userId);
}

// ── Saved readings sync ─────────────────────────────────────────

export async function cloudLoadSavedReadings(userId) {
  const { data, error } = await supabase
    .from('saved_readings')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error || !data) return [];
  return data.map(r => ({
    id: r.id,
    name: r.profile_name,
    style: r.tab,
    text: r.content,
    savedAt: r.created_at,
  }));
}

export async function cloudSaveReading(userId, entry) {
  await supabase.from('saved_readings').insert({
    id: entry.id,
    user_id: userId,
    tab: entry.style || 'reading',
    profile_name: entry.name || '',
    content: entry.text || '',
  });
}

export async function cloudRemoveSavedReading(userId, id) {
  await supabase.from('saved_readings').delete().eq('id', id).eq('user_id', userId);
}
