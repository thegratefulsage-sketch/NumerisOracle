import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Alert, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { signIn, signUp, supabase } from '../lib/supabase';
import { PRIVACY_URL, TERMS_URL } from '../lib/consent';
import { GOLD, GOLD_LT, GOLD_DIM, TEXT, TEXT2, BG, BORDER, CINZEL, CINZEL_BOLD, GARAMOND_ITALIC } from '../lib/theme';

export default function AuthModal({ onAuth, onGuest }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [signupSuccess, setSignupSuccess] = useState(false);

  function switchMode(m) {
    setMode(m);
    setError('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirm(false);
  }

  async function handleForgotPassword() {
    if (!email.trim()) {
      setError('Please enter your email address first.');
      return;
    }
    try {
      const { error: e } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: 'https://www.numerisoracle.com',
      });
      if (e) throw e;
      Alert.alert('Check Your Email', `A password reset link has been sent to ${email.trim()}.`);
    } catch (e) {
      setError(e.message || 'Could not send reset email. Please try again.');
    }
  }

  async function handleSubmit() {
    setError('');
    if (!email.trim() || !password.trim()) { setError('Please enter your email and password.'); return; }
    if (mode === 'signup') {
      if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
      if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        const user = await signIn(email.trim().toLowerCase(), password);
        onAuth(user);
      } else {
        await signUp(email.trim().toLowerCase(), password);
        setSignupSuccess(true);
      }
    } catch (e) {
      setError(e.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (signupSuccess) {
    return (
      <View style={styles.overlay}>
        <LinearGradient colors={['#180030', '#250048', '#1e003c', '#140028']} style={StyleSheet.absoluteFill} />
        <View style={styles.successWrap}>
          <View style={styles.card}>
            <LinearGradient colors={['rgba(232,191,58,0.08)', 'rgba(5,2,13,0.9)']} style={StyleSheet.absoluteFill} />
            <Text style={styles.title}>✦  CHECK YOUR EMAIL  ✦</Text>
            <Text style={styles.body}>
              A confirmation link has been sent to{'\n'}
              <Text style={styles.emailHighlight}>{email.trim()}</Text>
              {'\n\n'}Click the link to verify your account, then come back and sign in.
            </Text>
            <TouchableOpacity style={styles.btn} onPress={() => { setSignupSuccess(false); switchMode('login'); }}>
              <Text style={styles.btnText}>SIGN IN</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.overlay}>
      <LinearGradient colors={['#180030', '#250048', '#1e003c', '#140028']} style={StyleSheet.absoluteFill} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, width: '100%' }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>✦  NUMERIS ORACLE  ✦</Text>
          <Text style={styles.subtitle}>ANCIENT NUMBERS · MODERN WISDOM</Text>
          <Text style={styles.diamond}>◆</Text>

          <View style={styles.card}>
            <LinearGradient colors={['rgba(232,191,58,0.08)', 'rgba(5,2,13,0.9)']} style={StyleSheet.absoluteFill} />

            <View style={styles.tabRow}>
              <TouchableOpacity style={[styles.tab, mode === 'login' && styles.tabActive]} onPress={() => switchMode('login')}>
                <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>SIGN IN</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.tab, mode === 'signup' && styles.tabActive]} onPress={() => switchMode('signup')}>
                <Text style={[styles.tabText, mode === 'signup' && styles.tabTextActive]}>CREATE ACCOUNT</Text>
              </TouchableOpacity>
            </View>

            {/* Email */}
            <Text style={styles.fieldLabel}>EMAIL</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="your@email.com"
              placeholderTextColor={TEXT2}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            {/* Password */}
            <Text style={styles.fieldLabel}>PASSWORD</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                style={styles.passwordInput}
                value={password}
                onChangeText={setPassword}
                placeholder={mode === 'signup' ? 'Choose a password (6+ characters)' : 'Your password'}
                placeholderTextColor={TEXT2}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity onPress={() => setShowPassword(v => !v)} style={styles.eyeBtn}>
                <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>

            {/* Confirm password — signup only */}
            {mode === 'signup' && (
              <>
                <Text style={styles.fieldLabel}>CONFIRM PASSWORD</Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    style={styles.passwordInput}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Re-enter your password"
                    placeholderTextColor={TEXT2}
                    secureTextEntry={!showConfirm}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity onPress={() => setShowConfirm(v => !v)} style={styles.eyeBtn}>
                    <Text style={styles.eyeIcon}>{showConfirm ? '🙈' : '👁️'}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* Forgot password — login only */}
            {mode === 'login' && (
              <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotWrap}>
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>
            )}

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <TouchableOpacity style={styles.btn} onPress={handleSubmit} disabled={loading} activeOpacity={0.8}>
              {loading
                ? <ActivityIndicator color={BG} />
                : <Text style={styles.btnText}>{mode === 'login' ? 'ENTER THE ORACLE' : 'CREATE ACCOUNT'}</Text>}
            </TouchableOpacity>
          </View>

          <View style={styles.divider}><Text style={styles.dividerText}>— or —</Text></View>

          <TouchableOpacity style={styles.guestBtn} onPress={onGuest} activeOpacity={0.75}>
            <Text style={styles.guestBtnText}>Continue as Guest</Text>
            <Text style={styles.guestNote}>Explore your numbers on this device · Sign in for oracle readings</Text>
          </TouchableOpacity>

          <Text style={styles.legalNote}>
            By continuing you agree to our{' '}
            <Text style={styles.legalLink} onPress={() => Linking.openURL(TERMS_URL)}>Terms</Text>
            {' '}and{' '}
            <Text style={styles.legalLink} onPress={() => Linking.openURL(PRIVACY_URL)}>Privacy Policy</Text>.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#180030' },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, paddingTop: 60, paddingBottom: 40 },
  successWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontFamily: CINZEL_BOLD, fontSize: 16, letterSpacing: 3, color: GOLD, textAlign: 'center', marginBottom: 8 },
  subtitle: { fontFamily: CINZEL, fontSize: 10, letterSpacing: 2, color: GOLD_DIM, textAlign: 'center', marginBottom: 6 },
  diamond: { fontFamily: CINZEL, fontSize: 14, color: GOLD_DIM, textAlign: 'center', marginBottom: 28 },
  card: { width: '100%', maxWidth: 420, borderWidth: 1, borderColor: BORDER, borderRadius: 8, padding: 24, overflow: 'hidden', marginBottom: 24 },
  tabRow: { flexDirection: 'row', marginBottom: 24, borderBottomWidth: 1, borderColor: 'rgba(232,191,58,0.15)' },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderColor: GOLD },
  tabText: { fontFamily: CINZEL, fontSize: 11, letterSpacing: 1.5, color: TEXT2 },
  tabTextActive: { color: GOLD },
  fieldLabel: { fontFamily: CINZEL, fontSize: 10, letterSpacing: 1.5, color: GOLD_DIM, marginBottom: 6, marginTop: 12 },
  input: { borderWidth: 1, borderColor: BORDER, borderRadius: 4, padding: 12, color: TEXT, fontFamily: GARAMOND_ITALIC, fontSize: 16, backgroundColor: 'rgba(255,255,255,0.04)' },
  passwordWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: BORDER, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.04)' },
  passwordInput: { flex: 1, padding: 12, color: TEXT, fontFamily: GARAMOND_ITALIC, fontSize: 16 },
  eyeBtn: { paddingHorizontal: 12, paddingVertical: 12 },
  eyeIcon: { fontSize: 16 },
  forgotWrap: { alignItems: 'flex-end', marginTop: 8 },
  forgotText: { fontFamily: GARAMOND_ITALIC, fontSize: 13, color: GOLD_DIM, fontStyle: 'italic' },
  error: { fontFamily: GARAMOND_ITALIC, fontSize: 14, color: '#e57373', marginTop: 10, textAlign: 'center' },
  btn: { marginTop: 20, backgroundColor: GOLD, borderRadius: 4, paddingVertical: 14, alignItems: 'center' },
  btnText: { fontFamily: CINZEL_BOLD, fontSize: 13, letterSpacing: 2, color: BG },
  divider: { marginVertical: 8 },
  dividerText: { fontFamily: GARAMOND_ITALIC, fontSize: 14, color: TEXT2, textAlign: 'center' },
  guestBtn: { alignItems: 'center', paddingVertical: 16 },
  guestBtnText: { fontFamily: CINZEL, fontSize: 13, color: GOLD_DIM, letterSpacing: 1, marginBottom: 4 },
  guestNote: { fontFamily: GARAMOND_ITALIC, fontSize: 12, color: TEXT2, textAlign: 'center' },
  body: { fontFamily: GARAMOND_ITALIC, fontSize: 16, color: TEXT, lineHeight: 26, textAlign: 'center', marginBottom: 24 },
  legalNote: { fontFamily: GARAMOND_ITALIC, fontSize: 12, color: TEXT2, textAlign: 'center', marginTop: 8, maxWidth: 320 },
  legalLink: { color: GOLD_DIM, textDecorationLine: 'underline' },
  emailHighlight: { color: GOLD_LT, fontStyle: 'normal' },
});
