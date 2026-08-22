import { forwardRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { GRAD_COLORS, GRAD_LOCATIONS, GOLD, GOLD_LT, GOLD_DIM, TEXT, CINZEL, CINZEL_BOLD, GARAMOND_ITALIC } from '../lib/theme';

// Branded 9:16 share card — rendered off-screen and captured via react-native-view-shot.
// Mirrors the web version's canvas-drawn "Save as Image" card (Life Path number,
// person's name, a pulled quote from the reading, gold-on-cosmic branding).
const OracleShareCard = forwardRef(function OracleShareCard({ lpNum, personName, quote, verdict }, ref) {
  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <LinearGradient colors={GRAD_COLORS} locations={GRAD_LOCATIONS} style={StyleSheet.absoluteFill} />
      <View style={styles.frame}>
        <Text style={styles.brand}>✦  NUMERIS ORACLE  ✦</Text>
        <Text style={styles.diamond}>◆</Text>

        {verdict ? (
          <Text style={[styles.verdict, { color: verdict.color || GOLD_LT }]}>{verdict.text}</Text>
        ) : lpNum ? (
          <View style={styles.lpBadge}>
            <Text style={styles.lpNum}>{lpNum}</Text>
            <Text style={styles.lpLabel}>LIFE PATH</Text>
          </View>
        ) : null}

        {personName ? <Text style={styles.name}>{personName}</Text> : null}

        <Text style={styles.quoteMark}>“</Text>
        <Text style={styles.quote}>{quote}</Text>
        <Text style={styles.quoteMarkEnd}>”</Text>
      </View>
      <Text style={styles.footer}>ANCIENT NUMBERS · MODERN WISDOM</Text>
    </View>
  );
});

export default OracleShareCard;

const CARD_W = 360;
const CARD_H = 640;

const styles = StyleSheet.create({
  card: {
    width: CARD_W, height: CARD_H,
    alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 48, paddingHorizontal: 28,
  },
  frame: {
    flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.35)', borderRadius: 6,
    paddingVertical: 32, paddingHorizontal: 20,
  },
  brand: { fontFamily: CINZEL_BOLD, fontSize: 13, letterSpacing: 3, color: GOLD, marginBottom: 8 },
  diamond: { fontSize: 12, color: GOLD_DIM, marginBottom: 24 },
  lpBadge: { alignItems: 'center', marginBottom: 20 },
  lpNum: { fontFamily: CINZEL_BOLD, fontSize: 56, color: GOLD_LT, lineHeight: 60 },
  lpLabel: { fontFamily: CINZEL, fontSize: 10, letterSpacing: 3, color: GOLD_DIM, marginTop: 4 },
  verdict: { fontFamily: CINZEL_BOLD, fontSize: 22, letterSpacing: 1, textAlign: 'center', marginBottom: 20 },
  name: { fontFamily: CINZEL, fontSize: 13, letterSpacing: 1.5, color: GOLD_DIM, marginBottom: 20 },
  quoteMark: { fontFamily: GARAMOND_ITALIC, fontSize: 32, color: GOLD, lineHeight: 32, marginBottom: 4 },
  quote: { fontFamily: GARAMOND_ITALIC, fontSize: 19, color: TEXT, textAlign: 'center', lineHeight: 29, fontStyle: 'italic' },
  quoteMarkEnd: { fontFamily: GARAMOND_ITALIC, fontSize: 32, color: GOLD, lineHeight: 32, marginTop: 4, alignSelf: 'flex-end' },
  footer: { fontFamily: CINZEL, fontSize: 9, letterSpacing: 2.5, color: TEXT, opacity: 0.5, textAlign: 'center' },
});
