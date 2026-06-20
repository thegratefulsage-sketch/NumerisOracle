import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, Image, ScrollView, Dimensions } from 'react-native';
import { useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts, Cinzel_400Regular, Cinzel_700Bold } from '@expo-google-fonts/cinzel';
import { EBGaramond_400Regular, EBGaramond_400Regular_Italic, EBGaramond_700Bold } from '@expo-google-fonts/eb-garamond';
import * as SplashScreen from 'expo-splash-screen';

import ReadingScreen from './screens/ReadingScreen';
import ResultScreen from './screens/ResultScreen';
import { BG, GOLD, GOLD_LT, GOLD_DIM, TEXT, TEXT2, GRAD_COLORS, GRAD_LOCATIONS, CINZEL, CINZEL_BOLD, GARAMOND_ITALIC, BORDER } from './lib/theme';

SplashScreen.preventAutoHideAsync();

const { width: SW } = Dimensions.get('window');

const HERO_URI = 'https://pub-bbccbdcd2ee2449bb09318b5ecaed2c0.r2.dev/Numeris-Oracle-Hero.jpg';

export default function App() {
  const [screen, setScreen] = useState('landing');
  const [result, setResult] = useState(null);

  const [fontsLoaded, fontError] = useFonts({
    Cinzel_400Regular,
    Cinzel_700Bold,
    EBGaramond_400Regular,
    EBGaramond_400Regular_Italic,
    EBGaramond_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return <View style={{ flex: 1, backgroundColor: '#0d0020' }} />;

  function handleResult(data) {
    setResult(data);
    // ResultScreen's useEffect switches to Full Report tab automatically
  }

  if (screen === 'landing') {
    return (
      <View style={styles.landing}>
        <LinearGradient colors={GRAD_COLORS} locations={GRAD_LOCATIONS} style={StyleSheet.absoluteFill} />
        <StatusBar style="light" />
        <ScrollView
          contentContainerStyle={styles.landingScroll}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Title scroll */}
          <Image
            source={require('./assets/scroll-title.jpg')}
            style={styles.scrollTitle}
            resizeMode="contain"
          />

          {/* Subtitle */}
          <Text style={styles.landingSubtitle}>ANCIENT NUMBERS · MODERN WISDOM</Text>

          <Text style={styles.landingDiamond}>◆</Text>

          {/* Body copy */}
          <Text style={styles.landingBody}>
            Your name and birth date carry a numerical blueprint —{'\n'}
            a vibrational signature encoded before memory begins.{'\n'}
            The ancient science of numbers reveals what the soul already knows.
          </Text>

          {/* Hero photo */}
          <Image
            source={{ uri: HERO_URI }}
            style={styles.heroImg}
            resizeMode="cover"
          />

          {/* Enter scroll button */}
          <TouchableOpacity onPress={() => setScreen('main')} activeOpacity={0.85}>
            <Image
              source={require('./assets/scroll-enter.jpg')}
              style={styles.scrollEnter}
              resizeMode="contain"
            />
          </TouchableOpacity>

          {/* Footer */}
          <Text style={styles.landingFooter}>
            PYTHAGOREAN · CHALDEAN · ANCIENT ESOTERIC TRADITIONS
          </Text>
        </ScrollView>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.app}>
      <LinearGradient colors={GRAD_COLORS} locations={GRAD_LOCATIONS} style={StyleSheet.absoluteFill} />
      <StatusBar style="light" />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => setScreen('landing')}
          style={styles.headerBack}
        >
          <Text style={styles.headerBackText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>✦ NUMERIS ORACLE</Text>
        <View style={{ width: 32 }} />
      </View>

      {screen === 'main' && (
        <ResultScreen result={result} onResult={handleResult} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // ── Landing ──
  landing: { flex: 1, backgroundColor: '#0d0020' },
  landingScroll: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 60,
    paddingHorizontal: 0,
  },

  scrollTitle: {
    width: SW * 0.88,
    height: SW * 0.88 * 0.56,
    marginBottom: 24,
  },

  landingSubtitle: {
    fontFamily: CINZEL,
    fontSize: 11,
    color: GOLD,
    letterSpacing: 3,
    textAlign: 'center',
    opacity: 0.85,
    marginBottom: 14,
  },
  landingDiamond: {
    fontSize: 10,
    color: GOLD,
    opacity: 0.6,
    marginBottom: 18,
  },
  landingBody: {
    fontFamily: GARAMOND_ITALIC,
    fontSize: 17,
    color: GOLD_DIM,
    textAlign: 'center',
    lineHeight: 28,
    paddingHorizontal: 28,
    marginBottom: 32,
  },

  heroImg: {
    width: SW * 0.80,
    height: SW * 0.80 * 0.72,
    borderRadius: 4,
    marginBottom: 32,
  },

  scrollEnter: {
    width: SW * 0.82,
    height: SW * 0.82 * 0.44,
    marginBottom: 40,
  },

  landingFooter: {
    fontFamily: CINZEL,
    fontSize: 9,
    color: TEXT2,
    letterSpacing: 2.5,
    textAlign: 'center',
    opacity: 0.5,
    paddingHorizontal: 20,
  },

  // ── App shell ──
  app: { flex: 1, backgroundColor: BG },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: BORDER,
    backgroundColor: 'rgba(10,0,28,0.6)',
  },
  headerBack: { width: 32, alignItems: 'flex-start' },
  headerBackText: { fontSize: 28, color: GOLD, lineHeight: 30 },
  headerTitle: { fontFamily: CINZEL, fontSize: 12, color: GOLD_LT, letterSpacing: 3 },
});
