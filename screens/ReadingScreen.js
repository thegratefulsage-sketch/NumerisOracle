import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Platform, KeyboardAvoidingView, ActivityIndicator,
} from 'react-native';
import { calc } from '../lib/numerology';
import { fetchReading } from '../lib/api';
import { BG, SURFACE, BORDER, GOLD, GOLD_LT, GOLD_DIM, TEXT, TEXT2, CINZEL, CINZEL_BOLD, GARAMOND, GARAMOND_ITALIC } from '../lib/theme';
import WheelPicker, { MONTH_ITEMS, DAY_ITEMS, YEAR_ITEMS, DEFAULT_YEAR_IDX } from '../components/WheelPicker';

export default function ReadingScreen({ onResult }) {
  const [name, setName] = useState('');
  const [monthIdx, setMonthIdx] = useState(0);
  const [dayIdx, setDayIdx] = useState(0);
  const [yearIdx, setYearIdx] = useState(DEFAULT_YEAR_IDX);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleRead() {
    setError('');
    if (!name.trim()) return setError('Please enter your full name.');

    const m = MONTH_ITEMS[monthIdx].value;
    const d = DAY_ITEMS[dayIdx].value;
    const y = YEAR_ITEMS[yearIdx].value;
    const mm = String(m).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    const dob = `${y}-${mm}-${dd}`;

    const test = new Date(dob + 'T12:00:00');
    if (test.getMonth() + 1 !== m) return setError(`${MONTH_ITEMS[monthIdx].label} doesn't have ${d} days.`);

    const nums = calc(name.trim(), dob, 'chaldean');
    setLoading(true);
    try {
      const text = await fetchReading(name.trim(), dob, nums);
      onResult({ name: name.trim(), dob, nums, text });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

        <Text style={styles.title}>✦ Your Reading</Text>
        <Text style={styles.sub}>Enter your full birth name and birthday to reveal your sacred blueprint.</Text>

        <Text style={styles.label}>FULL NAME</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="As it appears on your birth certificate"
          placeholderTextColor={TEXT2}
          autoCapitalize="words"
          returnKeyType="done"
        />

        <Text style={styles.label}>DATE OF BIRTH</Text>
        <View style={styles.wheelHeaders}>
          <Text style={[styles.wheelHeader, { flex: 2 }]}>MONTH</Text>
          <Text style={[styles.wheelHeader, { flex: 1 }]}>DAY</Text>
          <Text style={[styles.wheelHeader, { flex: 2 }]}>YEAR</Text>
        </View>
        <View style={styles.wheelRow}>
          <WheelPicker flex={2} items={MONTH_ITEMS} selectedIndex={monthIdx} onSelect={setMonthIdx} />
          <View style={styles.wheelDivider} />
          <WheelPicker flex={1} items={DAY_ITEMS} selectedIndex={dayIdx} onSelect={setDayIdx} />
          <View style={styles.wheelDivider} />
          <WheelPicker flex={2} items={YEAR_ITEMS} selectedIndex={yearIdx} onSelect={setYearIdx} />
        </View>

        <Text style={styles.dateConfirm}>
          {MONTH_ITEMS[monthIdx].label} {DAY_ITEMS[dayIdx].value}, {YEAR_ITEMS[yearIdx].value}
        </Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleRead} disabled={loading}>
          {loading
            ? <ActivityIndicator color={GOLD} />
            : <Text style={styles.btnText}>✦  Read My Numbers  ✦</Text>
          }
        </TouchableOpacity>

        {loading && <Text style={styles.loadingTxt}>The oracle is reading your blueprint…</Text>}

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: 28, paddingTop: 16 },
  title: { fontFamily: CINZEL_BOLD, fontSize: 20, color: GOLD_LT, letterSpacing: 4, textAlign: 'center', marginBottom: 10 },
  sub: { fontFamily: GARAMOND_ITALIC, fontSize: 16, color: TEXT2, textAlign: 'center', lineHeight: 24, marginBottom: 36 },
  label: { fontFamily: CINZEL, fontSize: 9, color: GOLD_DIM, letterSpacing: 3, marginBottom: 10, marginTop: 20 },
  input: {
    backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER,
    borderRadius: 12, padding: 16, color: TEXT, fontFamily: GARAMOND, fontSize: 18,
  },
  wheelHeaders: { flexDirection: 'row', marginBottom: 2 },
  wheelHeader: { textAlign: 'center', fontFamily: CINZEL, fontSize: 8, color: GOLD_DIM, letterSpacing: 2, opacity: 0.7 },
  wheelRow: { flexDirection: 'row', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: BORDER },
  wheelDivider: { width: StyleSheet.hairlineWidth, backgroundColor: BORDER },
  dateConfirm: { fontFamily: GARAMOND_ITALIC, fontSize: 15, color: TEXT2, textAlign: 'center', marginTop: 14, marginBottom: 4 },
  btn: { marginTop: 32, borderWidth: 1, borderColor: GOLD, borderRadius: 50, paddingVertical: 18, alignItems: 'center' },
  btnDisabled: { opacity: 0.5 },
  btnText: { fontFamily: CINZEL, fontSize: 13, color: GOLD, letterSpacing: 3 },
  error: { color: '#e57373', fontFamily: GARAMOND, fontSize: 14, textAlign: 'center', marginTop: 14 },
  loadingTxt: { fontFamily: GARAMOND_ITALIC, color: TEXT2, textAlign: 'center', marginTop: 20, fontSize: 15 },
});
