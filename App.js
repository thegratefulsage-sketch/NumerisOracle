import 'react-native-url-polyfill/auto';
import { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, TouchableOpacity, Image, ScrollView, Dimensions, Alert, Linking } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import { Cinzel_400Regular, Cinzel_700Bold } from '@expo-google-fonts/cinzel';
import { EBGaramond_400Regular, EBGaramond_400Regular_Italic, EBGaramond_700Bold } from '@expo-google-fonts/eb-garamond';
import * as SplashScreen from 'expo-splash-screen';

import ResultScreen from './screens/ResultScreen';
import AuthModal from './components/AuthModal';
import AIConsentModal from './components/AIConsentModal';
import FlowerOfLife from './components/FlowerOfLife';
import ShimmerBackground from './components/ShimmerBackground';
import { supabase, getSession, signOut, deleteAccount, setSignInRequiredHandler } from './lib/supabase';
import { hasAIConsent, setAIConsent, PRIVACY_URL, TERMS_URL } from './lib/consent';
import { BG, GOLD, GOLD_LT, GOLD_DIM, TEXT, TEXT2, GRAD_COLORS, GRAD_LOCATIONS, CINZEL, CINZEL_BOLD, GARAMOND_ITALIC, BORDER } from './lib/theme';

SplashScreen.preventAutoHideAsync();

const { width: SW } = Dimensions.get('window');
const HERO_URI = 'https://pub-bbccbdcd2ee2449bb09318b5ecaed2c0.r2.dev/Numeris-Oracle-Hero.jpg';

export default function App() {
  const [screen, setScreen] = useState('loading'); // loading | auth | landing | main
  const [result, setResult] = useState(null);
  const [user, setUser] = useState(null);  // null = guest
  const [aiConsent, setAiConsent] = useState(false);
  const [consentPrompt, setConsentPrompt] = useState(null); // null | 'enter' | 'review'
  const [authReturn, setAuthReturn] = useState('landing'); // where to go after the auth screen
  const signInPromptOpen = useRef(false);

  const [fontsLoaded, fontError] = useFonts({
    Cinzel_400Regular, Cinzel_700Bold,
    EBGaramond_400Regular, EBGaramond_400Regular_Italic, EBGaramond_700Bold,
    Altheyra: require('./assets/Altheyra.otf'),
  });

  // ── Restore session on launch ──
  useEffect(() => {
    async function checkSession() {
      try {
        const session = await getSession();
        if (session?.user) setUser(session.user);
      } catch {}
      setAiConsent(await hasAIConsent());
      setScreen('landing');
    }
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
      checkSession();
    }
  }, [fontsLoaded, fontError]);

  // ── Listen for auth state changes ──
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  // ── Guests asking for a reading are invited to sign in ──
  useEffect(() => {
    setSignInRequiredHandler(() => {
      if (signInPromptOpen.current) return; // one prompt even if several requests fire
      signInPromptOpen.current = true;
      const close = () => { signInPromptOpen.current = false; };
      Alert.alert(
        'Sign In to Receive Readings',
        'Readings are created by the oracle for members. Creating an account is free, and your profiles and saved readings will sync across devices.',
        [
          { text: 'Not Now', style: 'cancel', onPress: close },
          { text: 'Sign In', onPress: () => { close(); setAuthReturn('main'); setScreen('auth'); } },
        ],
        { onDismiss: close },
      );
    });
    return () => setSignInRequiredHandler(null);
  }, []);


  if (screen === 'loading' || (!fontsLoaded && !fontError)) {
    return <SafeAreaProvider><View style={{ flex: 1, backgroundColor: '#180030' }} /></SafeAreaProvider>;
  }

  if (screen === 'auth') {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <AuthModal
          onAuth={(u) => { setUser(u); setScreen(authReturn); setAuthReturn('landing'); }}
          onGuest={() => { setUser(null); setScreen(authReturn); setAuthReturn('landing'); }}
        />
      </SafeAreaProvider>
    );
  }

  function handleResult(data) { setResult(data); }

  // Every reading calls a third-party AI service, so consent gates the main app.
  function enterOracle() {
    if (aiConsent) setScreen('main');
    else setConsentPrompt('enter');
  }

  async function agreeToAI() {
    await setAIConsent(true);
    setAiConsent(true);
    if (consentPrompt === 'enter') setScreen('main');
    setConsentPrompt(null);
  }

  async function declineAI() {
    await setAIConsent(false);
    setAiConsent(false);
    setConsentPrompt(null);
  }

  function confirmDeleteAccount() {
    Alert.alert(
      'Delete Account',
      'This permanently deletes your account, saved profiles, and readings. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount();
              setUser(null);
            } catch (e) {
              Alert.alert('Could Not Delete Account', e.message || 'Please try again.');
            }
          },
        },
      ],
    );
  }

  if (screen === 'landing') {
    return (
      <SafeAreaProvider>
      <View style={styles.landing}>
        <LinearGradient colors={GRAD_COLORS} locations={GRAD_LOCATIONS} style={StyleSheet.absoluteFill} />
        <ShimmerBackground />
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={styles.landingScroll} showsVerticalScrollIndicator={false} bounces={false}>

          {/* Spinning Flower of Life — exact SVG from Android */}
          <FlowerOfLife size={110} />

          {/* Title scroll */}
          <Image source={require('./assets/scroll-title.png')} style={styles.scrollTitle} resizeMode="contain" />

          <Text style={styles.landingSubtitle}>ANCIENT NUMBERS · MODERN WISDOM</Text>
          <Text style={styles.landingDiamond}>◆</Text>

          <Text style={styles.landingBody}>
            Your name and birth date carry a numerical blueprint —{'\n'}
            a vibrational signature encoded before memory begins.{'\n'}
            The ancient science of numbers reveals what the soul already knows.
          </Text>

          <Image source={{ uri: HERO_URI }} style={styles.heroImg} resizeMode="cover" />

          <TouchableOpacity onPress={enterOracle} activeOpacity={0.85}>
            <Image source={require('./assets/scroll-enter.png')} style={styles.scrollEnter} resizeMode="contain" />
          </TouchableOpacity>

          {/* Account bar */}
          {user ? (
            <View style={styles.accountBar}>
              <Text style={styles.accountEmail}>✦ {user.email}</Text>
              <View style={styles.accountBtnRow}>
                <TouchableOpacity onPress={async () => { await signOut(); setUser(null); }} style={styles.signOutBtn}>
                  <Text style={styles.signOutText}>SIGN OUT</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={confirmDeleteAccount} style={styles.deleteAccountBtn}>
                  <Text style={styles.deleteAccountText}>DELETE ACCOUNT</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity style={styles.signInBar} onPress={() => setScreen('auth')}>
              <Text style={styles.signInText}>SIGN IN  ·  SYNC YOUR DATA</Text>
            </TouchableOpacity>
          )}

          <View style={styles.legalRow}>
            <TouchableOpacity onPress={() => Linking.openURL(PRIVACY_URL)}>
              <Text style={styles.legalLink}>PRIVACY</Text>
            </TouchableOpacity>
            <Text style={styles.legalDot}>·</Text>
            <TouchableOpacity onPress={() => setConsentPrompt('review')}>
              <Text style={styles.legalLink}>AI DATA SHARING</Text>
            </TouchableOpacity>
            <Text style={styles.legalDot}>·</Text>
            <TouchableOpacity onPress={() => Linking.openURL(TERMS_URL)}>
              <Text style={styles.legalLink}>TERMS</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.landingFooter}>PYTHAGOREAN · CHALDEAN · ANCIENT ESOTERIC TRADITIONS</Text>
        </ScrollView>
        <AIConsentModal
          visible={consentPrompt !== null}
          consented={aiConsent}
          onAgree={agreeToAI}
          onDecline={declineAI}
        />
      </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
    <SafeAreaView style={styles.app}>
      <LinearGradient colors={GRAD_COLORS} locations={GRAD_LOCATIONS} style={StyleSheet.absoluteFill} />
      <ShimmerBackground />
      <StatusBar style="light" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setScreen('landing')} style={styles.headerBack}>
          <Text style={styles.headerBackText}>‹</Text>
        </TouchableOpacity>
        <Image source={require('./assets/numeris-logo.png')} style={styles.headerLogo} resizeMode="contain" />
        <View style={{ width: 32 }} />
      </View>
      {screen === 'main' && (
        <ResultScreen result={result} onResult={handleResult} user={user} />
      )}
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  // ── Landing ──
  flowerOfLife: { marginBottom: 24 },
  landing: { flex: 1, backgroundColor: '#180030' },
  landingScroll: { alignItems: 'center', paddingTop: 60, paddingBottom: 60, paddingHorizontal: 0 },
  scrollTitle: { width: SW * 0.88, height: SW * 0.88 * 0.56, marginBottom: 24 },
  landingSubtitle: { fontFamily: CINZEL, fontSize: 11, color: GOLD, letterSpacing: 3, textAlign: 'center', opacity: 0.85, marginBottom: 14 },
  landingDiamond: { fontSize: 10, color: GOLD, opacity: 0.6, marginBottom: 18 },
  landingBody: { fontFamily: GARAMOND_ITALIC, fontSize: 17, color: GOLD_DIM, textAlign: 'center', lineHeight: 28, paddingHorizontal: 28, marginBottom: 32 },
  heroImg: { width: SW * 0.80, height: SW * 0.80 * 0.72, borderRadius: 4, marginBottom: 32 },
  scrollEnter: { width: SW * 0.82, height: SW * 0.82 * 0.44, marginBottom: 28 },
  accountBar: { width: SW * 0.82, paddingVertical: 10, borderTopWidth: 1, borderColor: 'rgba(232,191,58,0.15)', marginBottom: 20 },
  accountEmail: { fontFamily: CINZEL, fontSize: 10, color: GOLD_DIM, letterSpacing: 1, marginBottom: 10 },
  accountBtnRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  signOutBtn: { paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(232,191,58,0.3)', borderRadius: 3, marginRight: 10 },
  signOutText: { fontFamily: CINZEL, fontSize: 9, color: GOLD_DIM, letterSpacing: 1.5 },
  deleteAccountBtn: { paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(229,115,115,0.35)', borderRadius: 3 },
  deleteAccountText: { fontFamily: CINZEL, fontSize: 9, color: '#e57373', letterSpacing: 1.5 },
  signInBar: { paddingVertical: 12, paddingHorizontal: 24, borderWidth: 1, borderColor: 'rgba(232,191,58,0.25)', borderRadius: 3, marginBottom: 20 },
  signInText: { fontFamily: CINZEL, fontSize: 10, color: GOLD_DIM, letterSpacing: 2 },
  legalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  legalLink: { fontFamily: CINZEL, fontSize: 9, color: GOLD_DIM, letterSpacing: 1.5, paddingVertical: 6, paddingHorizontal: 4 },
  legalDot: { fontSize: 9, color: GOLD_DIM, opacity: 0.6, marginHorizontal: 4 },
  landingFooter: { fontFamily: CINZEL, fontSize: 9, color: TEXT2, letterSpacing: 2.5, textAlign: 'center', opacity: 0.5, paddingHorizontal: 20 },

  // ── App shell ──
  app: { flex: 1, backgroundColor: '#180030' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: BORDER, backgroundColor: 'transparent' },
  headerBack: { width: 32, alignItems: 'flex-start' },
  headerBackText: { fontSize: 28, color: GOLD, lineHeight: 30 },
  headerLogo: { height: 42, width: 200 },
});
