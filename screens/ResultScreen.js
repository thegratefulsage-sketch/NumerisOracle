import { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, Pressable, StyleSheet, ActivityIndicator, Image, Share, Alert, Dimensions, Animated, Modal } from 'react-native';
import * as Haptics from 'expo-haptics';
import Slider from '@react-native-community/slider';
import { LinearGradient } from 'expo-linear-gradient';
const { width: SW, height: SH } = Dimensions.get('window');
const MATRIX_RAIN_HEIGHT = 14 * 22; // MATRIX_ROWS * cellH
import * as Clipboard from 'expo-clipboard';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { speakOracle, stopOracle, ORACLE_VOICES } from '../lib/voice';
import { calc, LP_NAME, LP_ESSENCE, iM, displayNum, pYear, pMonth, pDay, calcCycles, lv, ds, red } from '../lib/numerology';
import { fetchReading, fetchSoulPurpose, fetchCompatReading, fetchDailyReading, fetchForecastReading, fetchPinnaclesReading, fetchAncestryReading, fetchNameChangeReading, fetchBusinessReading, fetchSpreadReading, fetchPastLifeReading, fetchSurnameReading, fetchNameOracleReading, fetchBabyNameGenerate, fetchBabyNameCalculate } from '../lib/api';
import { CARD_IMAGES, DECK, SPREADS, drawCards } from '../lib/tarotDeck';
import { loadProfiles, upsertProfile, removeProfile, profileId, loadSavedReadings, saveReading, removeSavedReading, setCurrentUser } from '../lib/storage';
import WheelPicker, { MONTH_ITEMS, DAY_ITEMS, YEAR_ITEMS, DEFAULT_YEAR_IDX } from '../components/WheelPicker';
import OracleShareCard from '../components/OracleShareCard';
import { captureAndShareImage, bestQuote } from '../lib/shareImage';
import { BG, SURFACE, BORDER, GOLD, GOLD_LT, GOLD_DIM, TEXT, TEXT2, TEXT_BRIGHT, TEXT_READING, CINZEL, CINZEL_BOLD, GARAMOND, GARAMOND_ITALIC, GARAMOND_BOLD } from '../lib/theme';

const R2 = 'https://pub-bbccbdcd2ee2449bb09318b5ecaed2c0.r2.dev';

const BLOOD_TYPES = ['—', 'A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−'];
const GENDERS = [
  { key: 'female', label: '♀  Female' },
  { key: 'male',   label: '♂  Male' },
  { key: 'other',  label: '◆  Other' },
];
function genderIcon(g) {
  if (g === 'female') return '♀';
  if (g === 'male')   return '♂';
  return '◆';
}

const TABS = [
  { id: 'guide',    label: 'Guide',       icon: `${R2}/tab-guide.png` },
  { id: 'profiles', label: 'Profiles',    icon: `${R2}/tab-profiles.png` },
  { id: 'full',     label: 'Full Report', icon: `${R2}/tab-full.png` },
  { id: 'compat',   label: 'Compatibility', icon: `${R2}/tab-compat.png` },
  { id: 'tarot',    label: 'Tarot',       icon: `${R2}/tab-tarot.png` },
  { id: 'eye',      label: 'The Eye',     icon: `${R2}/tab-eye.png` },
  { id: 'cycles',   label: 'Cycles',      icon: `${R2}/tab-core.png` },
  { id: 'ancestry', label: 'Ancestry',    icon: `${R2}/tab-ancestry.png` },
  { id: 'names',    label: 'Names',       icon: `${R2}/tab-names.png` },
  { id: 'saved',    label: 'Saved',       icon: `${R2}/tab-saved.png` },
];

const REL_TYPES = [
  { key: 'romantic partnership', label: 'Romantic Partnership' },
  { key: 'platonic friendship',  label: 'Platonic Friendship' },
  { key: 'business partnership', label: 'Business Partnership' },
  { key: 'family bond',          label: 'Family Bond' },
];

const SYSTEMS = [
  { key: 'pythagorean', label: 'Pythagorean (Western)' },
  { key: 'chaldean',    label: 'Chaldean (Ancient)' },
];

const READING_STYLES = [
  { key: 'mystical', label: '🔮 Mystical' },
  { key: 'balanced', label: '⚖️ Balanced' },
  { key: 'raw',      label: '🔥 Raw Truth' },
  { key: 'plain',    label: '💡 Plain & Clear' },
];

// ── Crisis detection (mirrors Android _CRISIS_KEYS) ────────────
const CRISIS_KEYS = [
  'suicide','suicidal','kill myself','end my life','take my life',
  'want to die','dont want to live',"don't want to live",
  'no reason to live','not worth living','hurt myself','harm myself',
  'self harm','self-harm','end it all','ending it all',
  'hanging myself','overdose on','slit my wrists',
];
function hasCrisis(text) {
  if (!text) return false;
  const t = text.toLowerCase();
  return CRISIS_KEYS.some(k => t.includes(k));
}

function CrisisCard() {
  return (
    <View style={styles.crisisCard}>
      <LinearGradient colors={['rgba(232,191,58,0.06)','rgba(5,2,13,0.7)']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill} />
      <Text style={styles.crisisTitle}>✦  The Oracle Pauses  ✦</Text>
      <Text style={styles.crisisBody}>
        Before anything else — the Oracle sees you. Not just your question, but <Text style={styles.crisisEm}>you</Text>. And your presence here matters deeply.
      </Text>
      <Text style={styles.crisisBody}>
        If you are carrying something heavy right now — a pain that feels too large, a darkness that will not lift — please know you are not alone in it. You deserve real support, from real people who care.
      </Text>
      <View style={styles.crisisHotlineBox}>
        <Text style={styles.crisisHotlineHeader}>If you need someone to talk to right now:</Text>
        <Text style={styles.crisisHotline}>📞  <Text style={styles.crisisHotlineGold}>Call or text 988</Text> — Suicide &amp; Crisis Lifeline (24/7, free)</Text>
        <Text style={styles.crisisHotline}>💬  <Text style={styles.crisisHotlineGold}>Text HOME to 741741</Text> — Crisis Text Line (24/7, free)</Text>
      </View>
      <Text style={styles.crisisClosing}>When you are ready, the Oracle is here.</Text>
    </View>
  );
}

// ── Shared sub-components ──────────────────────────────────────


function OracleVoiceBar({ volume, onVolume }) {
  return (
    <View style={styles.voiceBar}>
      <Text style={styles.voiceEmoji}>🔮</Text>
      <Text style={styles.voiceLabel}>ORACLE VOICE</Text>
      <Slider
        style={styles.voiceSlider}
        minimumValue={0}
        maximumValue={1}
        value={volume}
        onValueChange={onVolume}
        minimumTrackTintColor={GOLD}
        maximumTrackTintColor="rgba(255,255,255,0.12)"
        thumbTintColor="#fff"
      />
      <Text style={styles.voicePct}>{Math.round(volume * 100)}%</Text>
    </View>
  );
}

function oracleErrorText(e) {
  if (e?.signInRequired) return 'Sign in to receive your reading.';
  if (e?.dailyLimit) return e.message;
  return 'Unable to reach the oracle. Please try again.';
}

// ── Reusable oracle speak buttons ────────────────────────────
function OracleButtons({ text, voiceVolume, speaking, onSpeakingChange, speakChunk, onChunkChange }) {
  const [activeGender, setActiveGender] = useState(null);

  async function handleSpeak(gender) {
    if (speaking) {
      await stopOracle();
      onSpeakingChange(false);
      onChunkChange(null);
      setActiveGender(null);
      return;
    }
    setActiveGender(gender);
    onSpeakingChange(true);
    try {
      await speakOracle(text, gender, voiceVolume, (phase) => {
        onChunkChange(phase);
      });
    } catch (e) {
      if (!e?.signInRequired) {
        console.warn('Oracle voice failed:', e);
        Alert.alert('Oracle Voice', e?.message || 'The oracle could not speak. Please try again.');
      }
    }
    onSpeakingChange(false);
    onChunkChange(null);
    setActiveGender(null);
  }

  return (
    <View style={styles.oracleBtns}>
      {Object.entries(ORACLE_VOICES).map(([g, v]) => {
        const isActive = speaking && activeGender === g;
        const isDisabled = speaking && activeGender !== g;
        let emoji = v.symbol;
        let label = v.label.toUpperCase();
        if (isActive) {
          if (speakChunk === 'preparing') { emoji = '⏳'; label = 'Preparing Oracle…'; }
          else { emoji = '⏸'; label = 'Playing…'; }
        }
        return (
        <TouchableOpacity
          key={g}
          style={[styles.oracleBtn, isActive && styles.oracleBtnActive, isDisabled && styles.oracleBtnDisabled]}
          onPress={() => handleSpeak(g)}
          activeOpacity={0.75}
          disabled={isDisabled}
        >
          <View style={styles.oracleBtnInner}>
            <Text style={styles.oracleBtnEmoji}>{emoji}</Text>
            <Text style={styles.oracleBtnText}>{label}</Text>
          </View>
        </TouchableOpacity>
        );
      })}
    </View>
  );
}

function StyleGrid({ value, onChange }) {
  const rows = [READING_STYLES.slice(0, 2), READING_STYLES.slice(2, 4)];
  return (
    <View style={styles.styleGrid}>
      <Text style={styles.styleGridLabel}>✦  READING STYLE  ✦</Text>
      {rows.map((row, ri) => (
        <View key={ri} style={styles.styleGridRow}>
          {row.map(s => (
            <TouchableOpacity
              key={s.key}
              style={[styles.stylePill, value === s.key && styles.stylePillActive]}
              onPress={() => onChange(s.key)}
            >
              <Text style={[styles.stylePillText, value === s.key && styles.stylePillTextActive]}>{s.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}
    </View>
  );
}

// Shared Add/Edit profile form fields
function ProfileForm({ name, onName, monthIdx, onMonth, dayIdx, onDay, yearIdx, onYear, gender, onGender, bloodType, onBloodType, heritage, onHeritage, error }) {
  return (
    <View>
      <Text style={styles.cInputLabel}>FULL BIRTH NAME</Text>
      <TextInput
        style={styles.cInput}
        value={name}
        onChangeText={onName}
        placeholder="Full birth name"
        placeholderTextColor={TEXT2}
        autoCapitalize="words"
      />

      <Text style={styles.cInputLabel}>DATE OF BIRTH</Text>
      <View style={styles.wheelHeaders}>
        <Text style={[styles.wheelHeader, { flex: 2 }]}>MONTH</Text>
        <Text style={[styles.wheelHeader, { flex: 1 }]}>DAY</Text>
        <Text style={[styles.wheelHeader, { flex: 2 }]}>YEAR</Text>
      </View>
      <View style={styles.wheelRow}>
        <WheelPicker flex={2} items={MONTH_ITEMS} selectedIndex={monthIdx} onSelect={onMonth} />
        <View style={styles.wheelDivider} />
        <WheelPicker flex={1} items={DAY_ITEMS} selectedIndex={dayIdx} onSelect={onDay} />
        <View style={styles.wheelDivider} />
        <WheelPicker flex={2} items={YEAR_ITEMS} selectedIndex={yearIdx} onSelect={onYear} />
      </View>
      <Text style={styles.dateConfirm}>{MONTH_ITEMS[monthIdx].label} {DAY_ITEMS[dayIdx].value}, {YEAR_ITEMS[yearIdx].value}</Text>

      <Text style={styles.cInputLabel}>GENDER</Text>
      <View style={styles.pGenderRow}>
        {GENDERS.map(g => (
          <TouchableOpacity
            key={g.key}
            style={[styles.pGenderPill, gender === g.key && styles.pGenderPillActive]}
            onPress={() => onGender(g.key)}
          >
            <Text style={[styles.pGenderPillText, gender === g.key && styles.pGenderPillTextActive]}>{g.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.cInputLabel}>BLOOD TYPE (OPTIONAL)</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
        {BLOOD_TYPES.map(bt => (
          <TouchableOpacity
            key={bt}
            style={[styles.pBloodPill, bloodType === bt && styles.pBloodPillActive]}
            onPress={() => onBloodType(bt)}
          >
            <Text style={[styles.pBloodPillText, bloodType === bt && styles.pBloodPillTextActive]}>{bt}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.cInputLabel}>HERITAGE / ANCESTRY (OPTIONAL)</Text>
      <TextInput
        style={styles.cInput}
        value={heritage}
        onChangeText={onHeritage}
        placeholder="e.g. Black Cherokee, Irish, Japanese…"
        placeholderTextColor={TEXT2}
        autoCapitalize="words"
      />
      {error ? <Text style={styles.cError}>{error}</Text> : null}
    </View>
  );
}

// ── Main screen ────────────────────────────────────────────────

export default function ResultScreen({ result, onResult, user }) {
  const [activeTab, setActiveTab] = useState('full');
  const [readingStyle, setReadingStyle] = useState('mystical');
  const [voiceGender, setVoiceGender] = useState('female');
  const [voiceVolume, setVoiceVolume] = useState(0.95);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [tabContentWidth, setTabContentWidth] = useState(SW);

  useEffect(() => { setCurrentUser(user?.id ?? null); }, [user]);
  useEffect(() => { if (!result) setActiveTab('profiles'); }, [result]);

  const tabBarWidth = SW;
  const indicatorWidth = tabContentWidth > tabBarWidth
    ? (tabBarWidth / tabContentWidth) * tabBarWidth
    : tabBarWidth;
  const indicatorTranslate = tabContentWidth > tabBarWidth
    ? scrollX.interpolate({
        inputRange: [0, tabContentWidth - tabBarWidth],
        outputRange: [0, tabBarWidth - indicatorWidth],
        extrapolate: 'clamp',
      })
    : 0;

  return (
    <View style={styles.container}>

      {/* Swipe hint */}
      <View style={styles.swipeHintWrap}>
        <Text style={styles.swipeHintText}>←  SWIPE TABS TO SEE ALL FEATURES  →</Text>
      </View>

      {/* Tab bar with icons */}
      <View style={styles.tabBar}>
        <Animated.ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabBarInner}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false }
          )}
          scrollEventThrottle={16}
          onContentSizeChange={(w) => setTabContentWidth(w)}
        >
          {TABS.map(t => (
            <TouchableOpacity key={t.id} style={[styles.tab, activeTab === t.id && styles.tabActive]} onPress={() => setActiveTab(t.id)}>
              <View style={[styles.tabIconWrap, activeTab === t.id && styles.tabIconWrapActive]}>
                <Image source={{ uri: t.icon }} style={styles.tabIcon} />
              </View>
              <Text style={[styles.tabText, activeTab === t.id && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </Animated.ScrollView>
        {/* Animated gold scroll indicator line */}
        <View style={styles.tabIndicatorTrack}>
          <Animated.View style={[styles.tabIndicatorThumb, { width: indicatorWidth, transform: [{ translateX: indicatorTranslate }] }]} />
        </View>
      </View>

      <OracleVoiceBar
        volume={voiceVolume} onVolume={setVoiceVolume}
      />

      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner} keyboardShouldPersistTaps="handled">
        {activeTab !== 'profiles' && <StyleGrid value={readingStyle} onChange={setReadingStyle} />}
        {result && <ReadingForBar result={result} onSwitch={() => setActiveTab('profiles')} />}
        {activeTab === 'profiles' && <ProfilesTab result={result} onResult={onResult} readingStyle={readingStyle} />}
        {activeTab === 'full'     && (result ? <FullReportTab result={result} readingStyle={readingStyle} onResult={onResult} onNewReport={() => { onResult(null); }} voiceGender={voiceGender} voiceVolume={voiceVolume} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'compat'   && (result ? <CompatTab result={result} readingStyle={readingStyle} onAddProfile={() => setActiveTab('profiles')} voiceGender={voiceGender} voiceVolume={voiceVolume} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'tarot'    && (result ? <TarotTab result={result} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'eye'      && (result ? <EyeTab result={result} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'cycles'   && (result ? <CyclesTab result={result} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'ancestry' && (result ? <AncestryTab result={result} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'names'    && (result ? <NamesTab    result={result} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'saved'    && <SavedTab onLoadReading={entry => { onResult({ name: entry.name, dob: entry.dob, nums: entry.nums, text: entry.text }); setActiveTab('full'); }} />}
        {activeTab === 'guide'    && <GuideTab />}
      </ScrollView>
    </View>
  );
}

// ── Reading For bar (scrolls with content) ────────────────────

function ReadingForBar({ result, onSwitch }) {
  return (
    <View style={styles.readingForWrap}>
      <Text style={styles.readingForRow} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
        <Text style={styles.readingForLabel}>READING FOR  </Text>
        <Text style={styles.readingForName}>{result.name}</Text>
      </Text>
      <TouchableOpacity style={styles.switchProfileBtn} onPress={onSwitch}>
        <Text style={styles.switchProfileText}>Switch Profile</Text>
      </TouchableOpacity>
    </View>
  );
}

// ── Full Report tab ────────────────────────────────────────────

function FullReportTab({ result, readingStyle, onResult, onNewReport, voiceGender, voiceVolume }) {
  const { name, dob, nums, text, heritage, bloodType } = result;
  const { lp, lpR, ex, exR, su, suR, pe, peR, d, m } = nums;
  const [saved, setSaved] = useState(false);
  const [copying, setCopying] = useState(false);
  const [pdfing, setPdfing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [localText, setLocalText] = useState(text || '');
  const [soulPurpose, setSoulPurpose] = useState('');
  const [soulPurposeLoading, setSoulPurposeLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [speakChunk, setSpeakChunk] = useState('');
  const [system, setSystem] = useState('chaldean');
  const [showSys, setShowSys] = useState(false);

  // Extra numerology numbers
  const bday    = red(d);           // Birthday (day reduced, master-aware)
  const curYr   = new Date().getFullYear();
  const pyRaw   = ds(d) + ds(m) + ds(curYr);
  const pyVal   = red(pyRaw, false); // Personal Year (no master numbers)
  const matRaw  = lp + ex;
  const matVal  = red(matRaw);      // Maturity = LP + Expression reduced

  // Hidden Passion: most frequently occurring letter value in name
  function calcHiddenPassion(n) {
    const cnt = {};
    n.toUpperCase().replace(/[^A-Z]/g, '').split('').forEach(c => {
      const v = lv(c, 'chaldean');
      if (v) cnt[v] = (cnt[v] || 0) + 1;
    });
    if (!Object.keys(cnt).length) return 1;
    const mx = Math.max(...Object.values(cnt));
    return +Object.keys(cnt).filter(k => cnt[k] === mx).sort((a, b) => a - b)[0];
  }
  const hp = calcHiddenPassion(name);

  const cards = [
    { label: 'Life Path',     value: displayNum(lpR, lp),        name: LP_NAME[lp] || '', master: iM(lp) },
    { label: 'Expression',    value: displayNum(exR, ex),        name: '', master: iM(ex) },
    { label: 'Soul Urge',     value: displayNum(suR, su),        name: '', master: iM(su) },
    { label: 'Personality',   value: displayNum(peR, pe),        name: '', master: iM(pe) },
    { label: 'Birthday',      value: displayNum(d, bday),        name: '', master: iM(bday) },
    { label: 'Attitude',      value: String(red(m + d, false)),  name: '', master: false },
    { label: 'Personal Year', value: displayNum(pyRaw, pyVal),   name: '', master: false },
    { label: 'Maturity',      value: displayNum(matRaw, matVal), name: '', master: iM(matVal) },
    { label: 'Hidden Passion',value: String(hp),                 name: '', master: false },
  ];

  useEffect(() => {
    loadSavedReadings().then(list => {
      setSaved(list.some(r => r.name === name && r.dob === dob && r.style === readingStyle));
    });
  }, []);

  const cleanText = (localText || '').replace(/\*\*/g, '');
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);

  async function handleShare() {
    try {
      await Share.share({
        title: `Numeris Oracle — ${name}`,
        message: `✦ NUMERIS ORACLE — SOUL BLUEPRINT ✦\n${name} · ${born}\n\n${cleanText}\n\n— Generated by Numeris Oracle`,
      });
    } catch {}
  }

  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, `numeris-oracle-lp${lp}.png`); } catch {}
    setSavingImg(false);
  }

  async function handleCopy() {
    setCopying(true);
    await Clipboard.setStringAsync(cleanText);
    setTimeout(() => setCopying(false), 1800);
  }

  async function handleSave() {
    const entry = {
      id: `${profileId(name, dob)}_${readingStyle}_${Date.now()}`,
      name, dob, nums, text, style: readingStyle,
      savedAt: new Date().toISOString(),
    };
    await saveReading(entry);
    setSaved(true);
  }

  async function handleGenerate() {
    setGenerating(true);
    setSoulPurposeLoading(true);
    fetchSoulPurpose(name, dob, nums.lp, nums.ex, nums.su, heritage || '', bloodType || '')
      .then(setSoulPurpose)
      .finally(() => setSoulPurposeLoading(false));
    try {
      const activeNums = system === 'chaldean' ? nums : calc(name, dob, 'pythagorean');
      const t = await fetchReading(name, dob, activeNums, readingStyle, system, heritage || '', bloodType || '');
      setLocalText(t);
      onResult({ name, dob, nums: activeNums, text: t, heritage, bloodType });
    } catch (e) {
      if (e?.dailyLimit) Alert.alert('Daily Readings', e.message);
    }
    setGenerating(false);
  }

  async function handlePdf() {
    setPdfing(true);
    try {
      const html = `
        <html><head><meta charset="utf-8">
        <style>
          body { font-family: Georgia, serif; background: #0d0020; color: #d4cae8; padding: 40px; }
          h1 { color: #f4c430; font-size: 28px; text-align: center; margin-bottom: 4px; }
          h2 { color: #ffe566; font-size: 16px; text-align: center; font-weight: normal; margin-bottom: 32px; }
          p { font-size: 16px; line-height: 1.9; white-space: pre-wrap; }
          .footer { margin-top: 40px; text-align: center; color: #8a7fa8; font-size: 12px; }
        </style></head>
        <body>
          <h1>✦ Numeris Oracle ✦</h1>
          <h2>${name} · ${born}</h2>
          <p>${cleanText.replace(/\n/g, '<br>')}</p>
          <div class="footer">Generated by Numeris Oracle · numerisoracle.com</div>
        </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch (e) {
      Alert.alert('PDF Error', 'Could not generate PDF. Please try again.');
    }
    setPdfing(false);
  }

  return (
    <View>
      {/* Form card with corner ornaments */}
      <View style={styles.formCard}>
        <LinearGradient
          colors={['rgba(232,191,58,0.06)', 'rgba(232,191,58,0.04)', 'rgba(201,168,76,0.02)']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.formCardCornerTL} />
        <View style={styles.formCardCornerBR} />
        <View style={styles.formCardTitleRow}>
          <Text style={styles.formCardTitle}>YOUR SACRED DETAILS</Text>
          <View style={styles.formCardTitleLine} />
        </View>

        {/* Reading for + Change */}
        <View style={styles.frReadingForRow}>
          <Text style={styles.frReadingForLabel}>Reading for: <Text style={styles.frReadingForName}>{name}</Text></Text>
          <TouchableOpacity onPress={onNewReport}>
            <Text style={styles.frChangeBtn}>Change</Text>
          </TouchableOpacity>
        </View>

        {/* System selector */}
        {!localText && <>
          <Text style={styles.cInputLabel}>NUMEROLOGY SYSTEM</Text>
          <SelectDropdown
            items={SYSTEMS}
            selectedKey={system}
            onSelect={k => { setSystem(k); setShowSys(false); }}
            open={showSys}
            onToggle={() => setShowSys(v => !v)}
          />
        </>}

        {localText && LP_ESSENCE[lp] ? <Text style={styles.essence}>{LP_ESSENCE[lp]}</Text> : null}
        {localText && <View style={styles.numGrid}>
          {cards.map((c, i) => (
            <View key={i} style={[styles.numCard, c.master && styles.numCardMaster]}>
              <LinearGradient
                colors={c.master
                  ? ['rgba(129,140,248,0.12)', 'rgba(232,191,58,0.08)']
                  : ['rgba(232,191,58,0.08)', 'rgba(5,2,13,0.8)']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Text style={[styles.numVal, c.master && styles.numValMaster]}>{c.value}</Text>
              <Text style={styles.numLabel}>{c.label}</Text>
              {c.name ? <Text style={styles.numName}>{c.name}</Text> : null}
            </View>
          ))}
        </View>}
      </View>

      {(soulPurposeLoading || soulPurpose) && (
        <View style={styles.soulBox}>
          <LinearGradient
            colors={['rgba(232,191,58,0.08)', 'rgba(5,2,13,0.85)']}
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.soulLabel}>✦ SOUL PURPOSE STATEMENT ✦</Text>
          {soulPurposeLoading && !soulPurpose ? (
            <ActivityIndicator color={GOLD} style={{ marginTop: 8 }} />
          ) : (
            <Text style={styles.soulText}>{soulPurpose}</Text>
          )}
        </View>
      )}

      {localText && <View style={styles.divider}><Text style={styles.dividerText}>◆</Text></View>}
      {localText && <Text style={styles.readingTitle}>✦  YOUR SACRED READING  ✦</Text>}
      {localText && <View style={styles.divider}><Text style={styles.dividerText}>◆</Text></View>}

      {/* Oracle voice buttons — shown when reading exists */}
      {localText && (
        <OracleButtons
          text={localText}
          voiceGender={voiceGender}
          voiceVolume={voiceVolume}
          speaking={speaking}
          onSpeakingChange={setSpeaking}
          speakChunk={speakChunk}
          onChunkChange={setSpeakChunk}
        />
      )}

      {localText ? (
        <ReadingText text={localText} />
      ) : generating ? (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <ActivityIndicator color={GOLD} />
          <Text style={styles.loadingTxt}>The oracle is reading your numbers…</Text>
        </View>
      ) : (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 8 }]} onPress={handleGenerate}>
          <Text style={styles.goBtnText}>✦  REVEAL MY FULL BLUEPRINT  ✦</Text>
        </TouchableOpacity>
      )}

      {/* ── Action buttons — only shown once reading exists ── */}
      {localText && <View style={styles.actionsWrap}>
        {/* Row 1 */}
        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
            <Text style={styles.actionBtnIcon}>📤</Text>
            <Text style={styles.actionBtnText}>SHARE</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
            <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
            <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handlePdf} disabled={pdfing}>
            {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
            <Text style={styles.actionBtnText}>PDF</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
            {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
            <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
          </TouchableOpacity>
        </View>

        {/* Row 2 */}
        <View style={styles.actionsRow}>
          <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleSave}>
            <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
            <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
          </TouchableOpacity>
        </View>

        {/* Begin New Report */}
        <TouchableOpacity style={styles.newReportBtn} onPress={onNewReport}>
          <Text style={styles.newReportBtnText}>✦  BEGIN A NEW REPORT  ✦</Text>
        </TouchableOpacity>
      </View>}

      {localText && <View style={styles.offscreenCapture}>
        <OracleShareCard ref={imgRef} lpNum={displayNum(lpR, lp)} personName={name.split(' ')[0]} quote={bestQuote(cleanText)} />
      </View>}
    </View>
  );
}

// ── Profiles tab ───────────────────────────────────────────────

function ProfilesTab({ result, onResult, readingStyle }) {
  const [profiles, setProfiles] = useState([]);
  const [refreshLoading, setRefreshLoading] = useState(false);

  // Add form state
  const [showAdd, setShowAdd] = useState(false);
  const [addName, setAddName] = useState('');
  const [addMonthIdx, setAddMonthIdx] = useState(0);
  const [addDayIdx, setAddDayIdx] = useState(0);
  const [addYearIdx, setAddYearIdx] = useState(DEFAULT_YEAR_IDX);
  const [addGender, setAddGender] = useState('female');
  const [addBloodType, setAddBloodType] = useState('—');
  const [addHeritage, setAddHeritage] = useState('');
  const [addError, setAddError] = useState('');

  // Edit form state
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editMonthIdx, setEditMonthIdx] = useState(0);
  const [editDayIdx, setEditDayIdx] = useState(0);
  const [editYearIdx, setEditYearIdx] = useState(DEFAULT_YEAR_IDX);
  const [editGender, setEditGender] = useState('female');
  const [editBloodType, setEditBloodType] = useState('—');
  const [editHeritage, setEditHeritage] = useState('');
  const [editError, setEditError] = useState('');

  // UI state
  const [expandedId, setExpandedId] = useState(null);
  const [menuOpenId, setMenuOpenId] = useState(null);

  useEffect(() => { autoSaveCurrent(); }, []);

  async function autoSaveCurrent() {
    if (!result) { setProfiles(await loadProfiles()); return; }
    const { name, dob, nums } = result;
    const id = profileId(name, dob);
    const existing = (await loadProfiles()).find(p => p.id === id);
    await upsertProfile({
      id, name, dob, nums,
      gender: existing?.gender || null,
      bloodType: existing?.bloodType || null,
      heritage: existing?.heritage || null,
    });
    setProfiles(await loadProfiles());
  }

  async function refresh() { setProfiles(await loadProfiles()); }

  async function handleAdd() {
    setAddError('');
    if (!addName.trim()) return setAddError('Please enter a name.');
    const m = MONTH_ITEMS[addMonthIdx].value;
    const d = DAY_ITEMS[addDayIdx].value;
    const y = YEAR_ITEMS[addYearIdx].value;
    const mm = String(m).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    const dob = `${y}-${mm}-${dd}`;
    if (new Date(dob + 'T12:00:00').getMonth() + 1 !== m) return setAddError(`${MONTH_ITEMS[addMonthIdx].label} doesn't have ${d} days.`);
    const nums = calc(addName.trim(), dob, 'chaldean');
    const id = profileId(addName.trim(), dob);
    await upsertProfile({
      id, name: addName.trim(), dob, nums,
      gender: addGender,
      bloodType: addBloodType === '—' ? null : addBloodType,
      heritage: addHeritage.trim() || null,
    });
    setAddName(''); setAddMonthIdx(0); setAddDayIdx(0); setAddYearIdx(DEFAULT_YEAR_IDX);
    setAddGender('female'); setAddBloodType('—'); setAddHeritage('');
    setShowAdd(false);
    refresh();
  }

  function openEdit(p) {
    const [y, mo, d] = p.dob.split('-').map(Number);
    setEditName(p.name);
    setEditMonthIdx(mo - 1);
    setEditDayIdx(d - 1);
    setEditYearIdx(y - 1920);
    setEditGender(p.gender || 'female');
    setEditBloodType(p.bloodType || '—');
    setEditHeritage(p.heritage || '');
    setEditError('');
    setEditingId(p.id);
    setMenuOpenId(null);
  }

  async function handleEditSave(originalId) {
    setEditError('');
    if (!editName.trim()) return setEditError('Please enter a name.');
    const m = MONTH_ITEMS[editMonthIdx].value;
    const d = DAY_ITEMS[editDayIdx].value;
    const y = YEAR_ITEMS[editYearIdx].value;
    const mm = String(m).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    const dob = `${y}-${mm}-${dd}`;
    if (new Date(dob + 'T12:00:00').getMonth() + 1 !== m) return setEditError(`${MONTH_ITEMS[editMonthIdx].label} doesn't have ${d} days.`);
    const nums = calc(editName.trim(), dob, 'chaldean');
    const newId = profileId(editName.trim(), dob);
    if (newId !== originalId) await removeProfile(originalId);
    await upsertProfile({
      id: newId, name: editName.trim(), dob, nums,
      gender: editGender,
      bloodType: editBloodType === '—' ? null : editBloodType,
      heritage: editHeritage.trim() || null,
    });
    setEditingId(null);
    refresh();
  }

  async function handleDelete(id) {
    await removeProfile(id);
    setMenuOpenId(null);
    refresh();
  }

  function handleSetActive(profile) {
    onResult({ name: profile.name, dob: profile.dob, nums: profile.nums, text: null, heritage: profile.heritage, bloodType: profile.bloodType });
  }

  async function handleRefreshReading(profile) {
    setRefreshLoading(true);
    try {
      const text = await fetchReading(profile.name, profile.dob, profile.nums, readingStyle, 'chaldean', profile.heritage || '', profile.bloodType || '');
      onResult({ name: profile.name, dob: profile.dob, nums: profile.nums, text, heritage: profile.heritage, bloodType: profile.bloodType });
    } catch (e) {
      if (e?.dailyLimit) Alert.alert('Daily Readings', e.message);
    }
    setRefreshLoading(false);
  }

  const currentId = result ? profileId(result.name, result.dob) : null;

  return (
    <View>
      {/* ── Add New Profile button ── */}
      <TouchableOpacity
        style={styles.pAddNewBtn}
        onPress={() => { setShowAdd(!showAdd); setMenuOpenId(null); setEditingId(null); }}
      >
        <Text style={styles.pAddNewText}>✦  + Add New Profile  ✦</Text>
      </TouchableOpacity>

      {/* ── Add form ── */}
      {showAdd && (
        <View style={styles.pFormBox}>
          <Text style={styles.pFormTitle}>★  ADD PROFILE  ★</Text>
          <ProfileForm
            name={addName} onName={setAddName}
            monthIdx={addMonthIdx} onMonth={setAddMonthIdx}
            dayIdx={addDayIdx} onDay={setAddDayIdx}
            yearIdx={addYearIdx} onYear={setAddYearIdx}
            gender={addGender} onGender={setAddGender}
            bloodType={addBloodType} onBloodType={setAddBloodType}
            heritage={addHeritage} onHeritage={setAddHeritage}
            error={addError}
          />
          <View style={styles.pFormBtns}>
            <TouchableOpacity style={[styles.goBtn, { flex: 1 }]} onPress={handleAdd}>
              <Text style={styles.goBtnText}>✦  Save Profile  ✦</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pCancelBtn} onPress={() => { setShowAdd(false); setAddError(''); }}>
              <Text style={styles.pCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── Profile cards ── */}
      {profiles.map(p => {
        const isCurrent = p.id === currentId;
        const isExpanded = expandedId === p.id;
        const isMenuOpen = menuOpenId === p.id;
        const isEditing = editingId === p.id;
        const born = new Date(p.dob + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

        return (
          <View key={p.id} style={[styles.pCard, isCurrent && styles.pCardActive]}>

            {/* Main row */}
            <View style={styles.pCardRow}>
              {/* Gender circle */}
              <View style={[styles.pGenderCircle, isCurrent && styles.pGenderCircleActive]}>
                <Text style={[styles.pGenderIcon, isCurrent && { color: GOLD }]}>{genderIcon(p.gender)}</Text>
              </View>

              {/* Name + DOB */}
              <View style={styles.pInfo}>
                <Text style={styles.pName} numberOfLines={1}>{p.name}</Text>
                <Text style={styles.pDob}>{born}</Text>
              </View>

              {/* Active badge or Set Active button */}
              {isCurrent ? (
                <View style={styles.pActiveBadge}>
                  <Text style={styles.pActiveBadgeText}>ACTIVE</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.pSetActiveBtn}
                  onPress={() => handleSetActive(p)}
                >
                  <Text style={styles.pSetActiveBtnText}>Set Active</Text>
                </TouchableOpacity>
              )}

              {/* Expand toggle */}
              <TouchableOpacity style={styles.pIconBtn} onPress={() => setExpandedId(isExpanded ? null : p.id)}>
                <Text style={styles.pExpandArrow}>{isExpanded ? '▲' : '▼'}</Text>
              </TouchableOpacity>

              {/* Three-dot menu toggle */}
              <TouchableOpacity style={styles.pIconBtn} onPress={() => setMenuOpenId(isMenuOpen ? null : p.id)}>
                <Text style={styles.pMenuDots}>⋮</Text>
              </TouchableOpacity>
            </View>

            {/* Inline Edit/Delete menu */}
            {isMenuOpen && !isEditing && (
              <View style={styles.pMenuRow}>
                <TouchableOpacity style={styles.pMenuInlineBtn} onPress={() => openEdit(p)}>
                  <Text style={styles.pMenuInlineBtnText}>✎  Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.pMenuInlineBtn, styles.pMenuInlineBtnDanger]} onPress={() => handleDelete(p.id)}>
                  <Text style={[styles.pMenuInlineBtnText, { color: '#e57373' }]}>✕  Delete</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Expanded info panel */}
            {isExpanded && !isEditing && (
              <View style={styles.pExpanded}>
                <Text style={styles.pNums}>LP {p.nums.lp} · Ex {p.nums.ex} · SU {p.nums.su} · Pe {p.nums.pe}</Text>
                {p.bloodType && <Text style={styles.pExpandDetail}>Blood Type: {p.bloodType}</Text>}
                {p.heritage  && <Text style={styles.pExpandDetail}>Heritage: {p.heritage}</Text>}
                {isCurrent && (
                  <TouchableOpacity
                    style={[styles.pSetActiveBtn, { marginTop: 12, paddingVertical: 10, paddingHorizontal: 20, alignSelf: 'center', opacity: refreshLoading ? 0.5 : 1 }]}
                    onPress={() => handleRefreshReading(p)}
                    disabled={refreshLoading}
                  >
                    {refreshLoading
                      ? <ActivityIndicator color={GOLD} size="small" />
                      : <Text style={styles.pSetActiveBtnText}>✦ Refresh Reading</Text>
                    }
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Edit form (inline) */}
            {isEditing && (
              <View style={styles.pEditForm}>
                <Text style={styles.pFormTitle}>★  EDIT PROFILE  ★</Text>
                <ProfileForm
                  name={editName} onName={setEditName}
                  monthIdx={editMonthIdx} onMonth={setEditMonthIdx}
                  dayIdx={editDayIdx} onDay={setEditDayIdx}
                  yearIdx={editYearIdx} onYear={setEditYearIdx}
                  gender={editGender} onGender={setEditGender}
                  bloodType={editBloodType} onBloodType={setEditBloodType}
                  heritage={editHeritage} onHeritage={setEditHeritage}
                  error={editError}
                />
                <View style={styles.pFormBtns}>
                  <TouchableOpacity style={[styles.goBtn, { flex: 1 }]} onPress={() => handleEditSave(p.id)}>
                    <Text style={styles.goBtnText}>✦  Save Profile  ✦</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.pCancelBtn} onPress={() => setEditingId(null)}>
                    <Text style={styles.pCancelText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

// ── Reusable inline dropdown ───────────────────────────────────

function SelectDropdown({ items, selectedKey, onSelect, open, onToggle, placeholder }) {
  const selected = items.find(i => i.key === selectedKey);
  return (
    <View style={styles.cDropdownWrap}>
      <TouchableOpacity style={styles.cDropdown} onPress={onToggle}>
        <Text style={[styles.cDropdownText, selected && { color: TEXT_BRIGHT }]}>
          {selected ? selected.label : (placeholder || '— Select —')}
        </Text>
        <Text style={styles.cDropdownChevron}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {open && (
        <View style={styles.cDropdownList}>
          {items.map((item, idx) => (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.cDropdownItem,
                item.key === selectedKey && styles.cDropdownItemActive,
                idx < items.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: BORDER },
              ]}
              onPress={() => onSelect(item.key)}
            >
              <Text style={[styles.cDropdownItemText, item.key === selectedKey && { color: GOLD }]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

function ProfileDropdown({ profiles, selectedId, onSelect, open, onToggle }) {
  const selected = profiles.find(p => p.id === selectedId);
  return (
    <View style={styles.cDropdownWrap}>
      <TouchableOpacity style={styles.cDropdown} onPress={onToggle}>
        <Text style={[styles.cDropdownText, selected && { color: TEXT_BRIGHT }]}>
          {selected ? selected.name : '— Select Profile —'}
        </Text>
        <Text style={styles.cDropdownChevron}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {open && (
        <View style={styles.cDropdownList}>
          {profiles.map((p, idx) => (
            <TouchableOpacity
              key={p.id}
              style={[
                styles.cDropdownItem,
                p.id === selectedId && styles.cDropdownItemActive,
                idx < profiles.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: BORDER },
              ]}
              onPress={() => onSelect(p.id)}
            >
              <Text style={[styles.cDropdownItemText, p.id === selectedId && { color: GOLD }]}>{p.name}</Text>
              <Text style={styles.cDropdownItemSub}>
                {new Date(p.dob + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

// ── Compatibility tab ──────────────────────────────────────────

function CompatTab({ result, readingStyle, onAddProfile, voiceGender, voiceVolume }) {
  const [profiles, setProfiles] = useState([]);
  const [p1Id, setP1Id] = useState(null);
  const [p2Id, setP2Id] = useState(null);
  const [relType, setRelType] = useState('romantic partnership');
  const [system, setSystem] = useState('chaldean');
  const [subTab, setSubTab] = useState('compat');

  const [showP1, setShowP1] = useState(false);
  const [showP2, setShowP2] = useState(false);
  const [showRel, setShowRel] = useState(false);
  const [showSys, setShowSys] = useState(false);

  const [scores, setScores] = useState(null);
  const [compatText, setCompatText] = useState('');
  const [compatLoading, setCompatLoading] = useState(false);
  const [cSpeaking, setCSpeaking] = useState(false);
  const [cSpeakChunk, setCSpeakChunk] = useState('');
  const [spectrum, setSpectrum] = useState(null);
  const [error, setError] = useState('');
  const [copying, setCopying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pdfing, setPdfing] = useState(false);

  useEffect(() => {
    loadProfiles().then(ps => {
      setProfiles(ps);
      if (result) {
        const id = profileId(result.name, result.dob);
        if (ps.find(p => p.id === id)) setP1Id(id);
      }
    });
  }, []);

  function closeAll() { setShowP1(false); setShowP2(false); setShowRel(false); setShowSys(false); }
  function numsFor(p) { return calc(p.name, p.dob, system); }
  function hs(a, b) { return Math.max(25, 100 - Math.abs((a % 9 || 9) - (b % 9 || 9)) * 13); }
  function clamp(v) { return Math.min(99, Math.max(5, Math.round(v))); }
  function scoreColor(v) {
    if (v >= 80) return GOLD_LT;
    if (v >= 65) return GOLD;
    if (v >= 50) return GOLD_DIM;
    if (v >= 35) return '#a07830';
    return '#6b4a1a';
  }

  const p1 = profiles.find(p => p.id === p1Id) || null;
  const p2 = profiles.find(p => p.id === p2Id) || null;

  function validate() {
    if (!p1) return 'Please select Person 1.';
    if (!p2) return 'Please select Person 2.';
    if (p1.id === p2.id) return 'Please select two different profiles.';
    return null;
  }

  async function handleCompat() {
    const err = validate();
    if (err) return setError(err);
    setError('');
    const nums1 = numsFor(p1);
    const nums2 = numsFor(p2);
    const sc = { lp: hs(nums1.lp, nums2.lp), ex: hs(nums1.ex, nums2.ex), su: hs(nums1.su, nums2.su) };
    sc.ov = Math.round(sc.lp * 0.4 + sc.ex * 0.3 + sc.su * 0.3);
    setScores(sc);
    setCompatLoading(true);
    setCompatText('');
    try {
      const text = await fetchCompatReading(p1.name, p1.dob, nums1, p2.name, p2.dob, nums2, relType, readingStyle, system);
      setCompatText(text);
    } catch (e) {
      setCompatText(oracleErrorText(e));
    }
    setCompatLoading(false);
  }

  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);
  async function handleShare() {
    try { await Share.share({ message: `✦ Compatibility Reading ✦\n\n${compatText}\n\n— Numeris Oracle` }); } catch {}
  }
  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, 'numeris-oracle-compat.png'); } catch {}
    setSavingImg(false);
  }
  async function handleCopy() {
    await Clipboard.setStringAsync(`✦ Compatibility Reading ✦\n\n${compatText}`);
    setCopying(true);
    setTimeout(() => setCopying(false), 1800);
  }
  async function handleSave() {
    await saveReading({ name: (p1?.name || '') + ' & ' + (p2?.name || ''), dob: result.dob, nums: result.nums, style: 'compatibility', text: compatText, savedAt: new Date().toISOString() });
    setSaved(true);
  }
  async function handlePdf() {
    setPdfing(true);
    try {
      const html = `<html><body style="background:#05020d;color:#d4cae8;padding:32px;font-family:Georgia,serif;">
        <h1 style="color:#e8bf3a;text-align:center;font-size:20px;letter-spacing:4px;">✦ Compatibility Reading ✦</h1>
        <p style="text-align:center;color:#c49a32;">Reading for ${(p1?.name || '')} & ${(p2?.name || '')}</p>
        <hr style="border-color:rgba(232,191,58,0.3);margin:20px 0;">
        <div style="color:#e8d080;line-height:1.8;white-space:pre-wrap;">${compatText.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fce95a;">$1</strong>')}</div>
        <p style="text-align:center;color:#c49a32;margin-top:32px;font-size:12px;">— Numeris Oracle —</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch { Alert.alert('PDF Error', 'Could not generate PDF.'); }
    setPdfing(false);
  }

  function handleSpectrum() {
    const err = validate();
    if (err) return setError(err);
    setError('');
    const nums1 = numsFor(p1);
    const nums2 = numsFor(p2);
    const lp = hs(nums1.lp, nums2.lp);
    const ex = hs(nums1.ex, nums2.ex);
    const su = hs(nums1.su, nums2.su);
    const ov = Math.round(lp * 0.4 + ex * 0.3 + su * 0.3);
    const tension = Math.round((Math.abs(lp - su) + Math.abs(ex - su)) / 2);
    const spark = Math.round((ex + su) / 2);
    const depth = Math.round((lp + su) / 2);
    function dv(seed) { return ((seed * 7 + nums1.lp * 3 + nums2.lp * 5) % 15) - 7; }
    const types = [
      { name: 'Divine Partnership',   desc: 'Written in the stars — a once-in-a-lifetime bond.',       pct: clamp(ov * 1.05 + dv(1) - 5) },
      { name: 'Twin Flame',            desc: 'Intense, transformative, all-consuming. Rare.',             pct: clamp(ov * 0.6 + tension * 0.4 + dv(2)) },
      { name: 'Soulmate',              desc: 'A connection that feels like coming home.',                  pct: clamp(depth * 0.9 + dv(3) + 5) },
      { name: 'Deep Romance',          desc: 'Lasting love energy — built to endure.',                    pct: clamp(lp * 0.5 + su * 0.5 + dv(4)) },
      { name: 'Romantic Flame',        desc: 'Passionate and electric — alive with chemistry.',           pct: clamp(spark * 0.9 + dv(5)) },
      { name: 'Business Soulmate',     desc: 'Built to build something great together.',                  pct: clamp(lp * 0.6 + ex * 0.4 + dv(6)) },
      { name: 'Chosen Family',         desc: 'Deeper than blood — a bond chosen by the soul.',           pct: clamp(ex * 0.5 + su * 0.5 + dv(7)) },
      { name: 'Best Friend',           desc: 'Soul-level friendship — they just get you.',               pct: clamp(depth * 0.85 + dv(8)) },
      { name: 'Kindred Spirit',        desc: 'You understand each other without explanation.',            pct: clamp((lp * 0.6 + ex * 0.4) * 0.85 + dv(9)) },
      { name: 'Ride or Die',           desc: 'Unshakeable loyalty — no questions asked.',                pct: clamp((lp * 0.7 + su * 0.3) * 0.82 + dv(10)) },
      { name: 'Creative Spark',        desc: 'Together you create things that did not exist before.',    pct: clamp((ex * 0.7 + tension * 0.3) * 0.8 + dv(11)) },
      { name: 'Partners in Crime',     desc: 'Chaotic energy — unforgettable memories.',                 pct: clamp((ex * 0.5 + tension * 0.5) * 0.78 + dv(12)) },
      { name: 'Good Friend',           desc: 'Solid, reliable, always shows up.',                        pct: clamp(ov * 0.72 + dv(13)) },
      { name: 'WiFi Password Friend',  desc: 'You would share the password. Say no more.',               pct: clamp((su * 0.6 + ex * 0.4) * 0.7 + dv(14)) },
      { name: 'Fascinating Stranger',  desc: 'Intriguing forever — never quite lands.',                  pct: clamp((su * 0.4 + (100 - lp) * 0.6) * 0.65 + dv(15)) },
      { name: 'The One That Got Away', desc: 'The timing was never on your side.',                       pct: clamp((su * 0.7 + (100 - lp) * 0.3) * 0.6 + dv(16)) },
      { name: 'Better on Paper',       desc: 'Looks perfect — somehow never quite clicks.',              pct: clamp((lp * 0.7 + (100 - su) * 0.3) * 0.55 + dv(17)) },
      { name: 'Holiday Romance',       desc: 'Magical in the moment — does not last.',                   pct: clamp((ex * 0.4 + (100 - lp) * 0.6) * 0.5 + dv(18)) },
      { name: 'Cosmic Sandpaper',      desc: 'Rubs you wrong — but polishes you smooth.',               pct: clamp(((100 - ov) * 0.6 + tension * 0.4) * 0.7 + dv(19)) },
      { name: 'Great Teacher',         desc: 'Growth through friction — every meeting has a lesson.',   pct: clamp((100 - ov) * 0.65 + dv(20)) },
    ].sort((a, b) => b.pct - a.pct);
    setSpectrum({ types, n1: p1.name.split(' ')[0], n2: p2.name.split(' ')[0] });
  }

  return (
    <View>

      {/* ── COMPATIBILITY | DISCOVER sub-tab buttons ── */}
      <View style={styles.cSubRow}>
        <TouchableOpacity
          style={[styles.cSubBtn, subTab === 'compat' && styles.cSubBtnActive]}
          onPress={() => { setSubTab('compat'); closeAll(); }}
        >
          <Text style={styles.cSubEmoji}>🌟</Text>
          <Text style={[styles.cSubText, subTab === 'compat' && styles.cSubTextActive]}>COMPATIBILITY</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.cSubBtn, subTab === 'discover' && styles.cSubBtnActive]}
          onPress={() => { setSubTab('discover'); closeAll(); }}
        >
          <Text style={styles.cSubEmoji}>🔮</Text>
          <Text style={[styles.cSubText, subTab === 'discover' && styles.cSubTextActive]}>DISCOVER</Text>
        </TouchableOpacity>
      </View>

      {/* ── SOUL COMPATIBILITY box ── */}
      <View style={styles.cSoulBox}>
        <View style={styles.cSoulBoxHeader}>
          <Text style={styles.cSoulBoxTitle}>SOUL COMPATIBILITY</Text>
          <View style={styles.cSoulBoxLine} />
        </View>

        <Text style={styles.cPersonLabel}>PERSON 1</Text>
        <ProfileDropdown
          profiles={profiles}
          selectedId={p1Id}
          onSelect={id => { setP1Id(id); setShowP1(false); }}
          open={showP1}
          onToggle={() => { const n = !showP1; closeAll(); setShowP1(n); }}
        />

        <Text style={styles.cPersonLabel}>PERSON 2</Text>
        <ProfileDropdown
          profiles={profiles}
          selectedId={p2Id}
          onSelect={id => { setP2Id(id); setShowP2(false); }}
          open={showP2}
          onToggle={() => { const n = !showP2; closeAll(); setShowP2(n); }}
        />

        <TouchableOpacity style={styles.cAddProfileLink} onPress={onAddProfile}>
          <Text style={styles.cAddProfileText}>— Add Another Profile —</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.cError}>{error}</Text> : null}

      {/* ── RELATIONSHIP TYPE ── */}
      <Text style={styles.cInputLabel}>RELATIONSHIP TYPE</Text>
      <SelectDropdown
        items={REL_TYPES}
        selectedKey={relType}
        onSelect={key => { setRelType(key); setShowRel(false); }}
        open={showRel}
        onToggle={() => { const n = !showRel; closeAll(); setShowRel(n); }}
      />

      {/* ── SYSTEM ── */}
      <Text style={styles.cInputLabel}>SYSTEM</Text>
      <SelectDropdown
        items={SYSTEMS}
        selectedKey={system}
        onSelect={key => { setSystem(key); setShowSys(false); }}
        open={showSys}
        onToggle={() => { const n = !showSys; closeAll(); setShowSys(n); }}
      />

      {/* ── Soul Compatibility results ── */}
      {subTab === 'compat' && (
        <View>
          <TouchableOpacity style={[styles.goBtn, { marginTop: 22 }]} onPress={handleCompat} disabled={compatLoading}>
            {compatLoading ? <ActivityIndicator color={GOLD} /> : <Text style={styles.goBtnText}>✦  READ OUR COMPATIBILITY  ✦</Text>}
          </TouchableOpacity>
          {compatLoading && <Text style={styles.loadingTxt}>The oracle is reading your connection…</Text>}
          {scores && (
            <View style={{ marginTop: 22 }}>
              {[['Life Path', scores.lp], ['Expression', scores.ex], ['Soul Urge', scores.su], ['Overall Harmony', scores.ov]].map(([label, val]) => (
                <View key={label} style={styles.cBarRow}>
                  <View style={styles.cBarMeta}>
                    <Text style={styles.cBarLabel}>{label}</Text>
                    <Text style={[styles.cBarPct, { color: scoreColor(val) }]}>{val}%</Text>
                  </View>
                  <View style={styles.cBarTrack}>
                    <View style={[styles.cBarFill, { width: `${val}%`, backgroundColor: scoreColor(val) }]} />
                  </View>
                </View>
              ))}
            </View>
          )}
          {compatText ? (
            <View style={{ marginTop: 20 }}>
              <View style={styles.divider}><Text style={styles.dividerText}>◆ ✦ ◆</Text></View>
              <OracleButtons text={compatText} voiceGender={voiceGender} voiceVolume={voiceVolume} speaking={cSpeaking} onSpeakingChange={setCSpeaking} speakChunk={cSpeakChunk} onChunkChange={setCSpeakChunk} />
              <ReadingText text={compatText} />
              <View style={styles.actionsWrap}>
                <View style={styles.actionsRow}>
                  <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                    <Text style={styles.actionBtnIcon}>📤</Text>
                    <Text style={styles.actionBtnText}>SHARE</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                    <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
                    <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handlePdf} disabled={pdfing}>
                    {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
                    <Text style={styles.actionBtnText}>PDF</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
                    {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
                    <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.actionsRow}>
                  <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleSave}>
                    <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
                    <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
              {scores && p1 && p2 && <View style={styles.offscreenCapture}>
                <OracleShareCard ref={imgRef} verdict={{ text: `${scores.ov}% HARMONY`, color: scoreColor(scores.ov) }} personName={`${p1.name.split(' ')[0]} & ${p2.name.split(' ')[0]}`} quote={bestQuote(compatText)} />
              </View>}
            </View>
          ) : null}
        </View>
      )}

      {/* ── Discover connection spectrum ── */}
      {subTab === 'discover' && (
        <View>
          <View style={styles.cSoulBox}>
            <View style={styles.cSoulBoxHeader}>
              <Text style={styles.cSoulBoxTitle}>DISCOVER YOUR CONNECTION TYPE</Text>
              <View style={styles.cSoulBoxLine} />
            </View>
            <Text style={[styles.essence, { marginBottom: 4, marginTop: 8 }]}>
              See how your energy maps across every possible relationship type — from Divine Partnership to Great Teacher — each ranked by percentage. The numbers reveal what the connection truly is.
            </Text>
          </View>
          <TouchableOpacity style={styles.goBtn} onPress={handleSpectrum}>
            <Text style={styles.goBtnText}>✦  DISCOVER YOUR CONNECTION TYPE  ✦</Text>
          </TouchableOpacity>
          {spectrum && (
            <View style={{ marginTop: 22 }}>
              <Text style={styles.readingTitle}>✦ {spectrum.n1} & {spectrum.n2} — Connection Spectrum</Text>
              {spectrum.types.map((t, i) => {
                const isTop = i < 3;
                const isLow = i >= 10;
                return (
                  <View key={t.name} style={[styles.cSpecRow, isTop && styles.cSpecRowTop, isLow && styles.cSpecRowLow]}>
                    <View style={styles.cSpecInfo}>
                      <Text style={[styles.cSpecName, isTop && styles.cSpecNameTop]}>{t.name}</Text>
                      <Text style={styles.cSpecDesc}>{t.desc}</Text>
                    </View>
                    <View style={styles.cSpecBarWrap}>
                      <View style={[styles.cSpecBarFill, { width: `${t.pct}%`, backgroundColor: isTop ? GOLD : isLow ? '#1a1228' : 'rgba(244,196,48,0.35)' }]} />
                    </View>
                    <Text style={[styles.cSpecPct, isTop && { color: GOLD_LT }]}>{t.pct}%</Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

// ── Tarot tab ──────────────────────────────────────────────────

// ── Tarot card image component ────────────────────────────────
function TarotCardImg({ card, position, posNum, cardWidth, crossed }) {
  const isReversed = card.reversed && !crossed;
  return (
    <View style={[styles.drawnCardWrap, { width: cardWidth }]}>
      <Text style={styles.drawnCardPos}>{posNum}. {position}</Text>
      <View style={[
        { width: cardWidth, height: cardWidth * 1.72 },
        isReversed && styles.drawnCardReversedBorder,
        crossed && { marginVertical: (cardWidth * 1.72 - cardWidth) / 2 * -1 + 10 },
      ]}>
        <Image
          source={CARD_IMAGES[card.key]}
          style={[
            styles.drawnCardImg,
            { width: cardWidth, height: cardWidth * 1.72 },
            isReversed && { transform: [{ rotate: '180deg' }] },
            crossed && { transform: [{ rotate: '90deg' }] },
          ]}
          resizeMode="cover"
        />
      </View>
      <Text style={styles.drawnCardName}>{card.name.toUpperCase()}</Text>
      {isReversed
        ? <Text style={styles.drawnCardReversed}>REVERSED</Text>
        : <Text style={styles.drawnCardSuit}>{card.suit.toUpperCase()}</Text>
      }
    </View>
  );
}

function ThreeCardLayout({ drawn, spreadObj }) {
  const cardGap = 8;
  const cardWidth = (SW - 32 - cardGap * 2) / 3;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: cardGap, marginBottom: 8 }}>
      {drawn.map((card, i) => (
        <TarotCardImg key={i} card={card} position={spreadObj.positions[i]} posNum={i + 1} cardWidth={cardWidth} />
      ))}
    </View>
  );
}

function FiveCardLayout({ drawn, spreadObj }) {
  const cardWidth = (SW - 32) / 3.5;
  const cardH = cardWidth * 1.72;
  return (
    <View style={{ alignItems: 'center', marginBottom: 8 }}>
      {/* Top: HELPS */}
      <View style={{ marginBottom: 6 }}>
        <TarotCardImg card={drawn[2]} position={spreadObj.positions[2]} posNum={3} cardWidth={cardWidth} />
      </View>
      {/* Middle row: HINDERS | SITUATION | OUTCOME */}
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 6 }}>
        <TarotCardImg card={drawn[3]} position={spreadObj.positions[3]} posNum={4} cardWidth={cardWidth} />
        <TarotCardImg card={drawn[0]} position={spreadObj.positions[0]} posNum={1} cardWidth={cardWidth} />
        <TarotCardImg card={drawn[4]} position={spreadObj.positions[4]} posNum={5} cardWidth={cardWidth} />
      </View>
      {/* Bottom: HIDDEN */}
      <View>
        <TarotCardImg card={drawn[1]} position={spreadObj.positions[1]} posNum={2} cardWidth={cardWidth} />
      </View>
    </View>
  );
}

function CelticCrossLayout({ drawn, spreadObj }) {
  const cardWidth = (SW - 32) / 5;
  const cardH = cardWidth * 1.72;
  const smallCard = cardWidth * 0.9;
  return (
    <View style={{ marginBottom: 8 }}>
      {/* Cross section (left) + Staff (right) */}
      <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
        {/* Left: the cross of 6 */}
        <View style={{ alignItems: 'center', marginRight: 12 }}>
          {/* Crown (5) */}
          <TarotCardImg card={drawn[4]} position={spreadObj.positions[4]} posNum={5} cardWidth={cardWidth} />
          {/* Middle row: Past (4) | Present+Cross (1,2) | Future (6) */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginVertical: 4 }}>
            <TarotCardImg card={drawn[3]} position={spreadObj.positions[3]} posNum={4} cardWidth={cardWidth} />
            <View style={{ alignItems: 'center' }}>
              <TarotCardImg card={drawn[0]} position={spreadObj.positions[0]} posNum={1} cardWidth={cardWidth} />
              <View style={{ position: 'absolute', top: 18 }}>
                <TarotCardImg card={drawn[1]} position={spreadObj.positions[1]} posNum={2} cardWidth={cardWidth} crossed />
              </View>
            </View>
            <TarotCardImg card={drawn[5]} position={spreadObj.positions[5]} posNum={6} cardWidth={cardWidth} />
          </View>
          {/* Root (3) */}
          <TarotCardImg card={drawn[2]} position={spreadObj.positions[2]} posNum={3} cardWidth={cardWidth} />
        </View>
        {/* Right: the staff (7-10, bottom to top) */}
        <View style={{ justifyContent: 'flex-end', gap: 4 }}>
          <TarotCardImg card={drawn[9]} position={spreadObj.positions[9]} posNum={10} cardWidth={smallCard} />
          <TarotCardImg card={drawn[8]} position={spreadObj.positions[8]} posNum={9} cardWidth={smallCard} />
          <TarotCardImg card={drawn[7]} position={spreadObj.positions[7]} posNum={8} cardWidth={smallCard} />
          <TarotCardImg card={drawn[6]} position={spreadObj.positions[6]} posNum={7} cardWidth={smallCard} />
        </View>
      </View>
    </View>
  );
}

function TarotTab({ result, readingStyle, voiceGender, voiceVolume }) {
  const { name, dob, nums } = result;

  // phase: 'intro' | 'selectSpread' | 'cards' | 'reading'
  const [phase, setPhase] = useState('intro');
  const [question, setQuestion] = useState('');
  const [spread, setSpread] = useState(null);   // SPREADS key
  const [drawn, setDrawn] = useState([]);
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [copying, setCopying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pdfing, setPdfing] = useState(false);
  const [tSpeaking, setTSpeaking] = useState(false);
  const [tSpeakChunk, setTSpeakChunk] = useState('');
  const [crisis, setCrisis] = useState(false);
  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);

  function handleDrawVeil() {
    setPhase('selectSpread');
  }

  function handleSelectSpread(key) {
    const s = SPREADS[key];
    setSpread(key);
    setDrawn(drawCards(s.count));
    setPhase('cards');
  }

  async function handleReveal() {
    setPhase('reading');
    if (hasCrisis(question.trim())) { setCrisis(true); return; }
    setLoading(true);
    try {
      const s = SPREADS[spread];
      const text = await fetchSpreadReading(name, dob, nums, question.trim(), s.name, s.positions, drawn, readingStyle);
      setReading(text);
    } catch (e) {
      setReading(oracleErrorText(e));
    } finally {
      setLoading(false);
    }
  }

  function handleNewReading() {
    setCrisis(false);
    setPhase('intro');
    setQuestion('');
    setSpread(null);
    setDrawn([]);
    setReading('');
    setLoading(false);
    setSaved(false);
  }

  async function handleTarotShare() {
    try {
      const spreadLabel = spread ? SPREADS[spread].name : 'Tarot';
      const cardList = drawn.map((c, i) => `${i + 1}. ${SPREADS[spread].positions[i]}: ${c.name}`).join('\n');
      await Share.share({
        message: `✦ ${spreadLabel} Reading for ${name} ✦\n\nCards Drawn:\n${cardList}\n\n${reading}\n\n— Numeris Oracle`,
      });
    } catch {}
  }

  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, 'numeris-oracle-tarot.png'); } catch {}
    setSavingImg(false);
  }

  async function handleTarotCopy() {
    const spreadLabel = spread ? SPREADS[spread].name : 'Tarot';
    const cardList = drawn.map((c, i) => `${i + 1}. ${SPREADS[spread].positions[i]}: ${c.name}`).join('\n');
    await Clipboard.setStringAsync(`✦ ${spreadLabel} Reading for ${name} ✦\n\nCards Drawn:\n${cardList}\n\n${reading}`);
    setCopying(true);
    setTimeout(() => setCopying(false), 1800);
  }

  async function handleTarotSave() {
    const spreadLabel = spread ? SPREADS[spread].name : 'Tarot';
    const cardList = drawn.map((c, i) => `${i + 1}. ${SPREADS[spread].positions[i]}: ${c.name}`).join('\n');
    const entry = {
      name, dob, nums,
      style: `tarot-${spread}`,
      text: `✦ ${spreadLabel} ✦\n\nCards Drawn:\n${cardList}\n\n${reading}`,
      savedAt: new Date().toISOString(),
    };
    await saveReading(entry);
    setSaved(true);
  }

  async function handleTarotPdf() {
    setPdfing(true);
    try {
      const spreadLabel = spread ? SPREADS[spread].name : 'Tarot';
      const cardRows = drawn.map((c, i) =>
        `<tr><td style="color:#c49a32;padding:4px 12px 4px 0;font-family:serif;">${i + 1}. ${SPREADS[spread].positions[i]}</td><td style="color:#fce95a;padding:4px 0;font-family:serif;">${c.name}</td></tr>`
      ).join('');
      const html = `<html><body style="background:#05020d;color:#d4cae8;padding:32px;font-family:Georgia,serif;">
        <h1 style="color:#e8bf3a;text-align:center;font-size:20px;letter-spacing:4px;">✦ ${spreadLabel} ✦</h1>
        <p style="text-align:center;color:#c49a32;">Reading for ${name}</p>
        ${question ? `<p style="text-align:center;color:#d4cae8;font-style:italic;">"${question}"</p>` : ''}
        <table style="margin:16px auto;">${cardRows}</table>
        <hr style="border-color:rgba(232,191,58,0.3);margin:20px 0;">
        <div style="color:#e8d080;line-height:1.8;white-space:pre-wrap;">${reading.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fce95a;">$1</strong>')}</div>
        <p style="text-align:center;color:#c49a32;margin-top:32px;font-size:12px;">— Numeris Oracle —</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch {
      Alert.alert('PDF Error', 'Could not generate PDF.');
    }
    setPdfing(false);
  }

  const spreadObj = spread ? SPREADS[spread] : null;

  // ── Phase: intro ─────────────────────────────────────────────
  if (phase === 'intro') {
    return (
      <View>
        <View style={styles.divider}><Text style={styles.dividerText}>◆</Text></View>
        <Text style={styles.readingTitle}>✦  TAROT DIVINATION  ✦</Text>
        <View style={styles.divider}><Text style={styles.dividerText}>◆</Text></View>

        <Text style={styles.tarotSubHead}>
          Reading for: <Text style={styles.tarotSubName}>{name.toUpperCase()}</Text>
        </Text>
        <View style={styles.thinRule} />

        <Text style={styles.tarotIntroText}>
          The cards speak in symbols, cycles, and shadow. Bring your question — honest and felt — and the deck will answer through the language of archetypes.
        </Text>

        <Text style={styles.cInputLabel}>YOUR QUESTION</Text>
        <TextInput
          style={styles.cInput}
          value={question}
          onChangeText={setQuestion}
          placeholder="What question do you bring to the cards?"
          placeholderTextColor={TEXT2}
          returnKeyType="done"
          multiline={false}
        />

        <TouchableOpacity style={[styles.goBtn, { marginTop: 20 }]} onPress={handleDrawVeil}>
          <Text style={styles.goBtnText}>✦  DRAW THE VEIL  ✦</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Phase: select spread ──────────────────────────────────────
  if (phase === 'selectSpread') {
    return (
      <View>
        <View style={styles.divider}><Text style={styles.dividerText}>◆</Text></View>
        <Text style={styles.readingTitle}>✦  CHOOSE YOUR SPREAD  ✦</Text>
        <View style={styles.divider}><Text style={styles.dividerText}>◆</Text></View>
        {question ? (
          <Text style={styles.tarotQuestion}>"{question}"</Text>
        ) : null}
        <View style={styles.thinRule} />

        {Object.entries(SPREADS).map(([key, s]) => (
          <TouchableOpacity key={key} style={styles.spreadCard} onPress={() => handleSelectSpread(key)} activeOpacity={0.75}>
            <Text style={styles.spreadCardTitle}>{s.name}</Text>
            <Text style={styles.spreadCardSub}>{s.subtitle}</Text>
            <Text style={styles.spreadCardDesc}>{s.description}</Text>
            <Text style={styles.spreadCardBest}>Best for: {s.bestFor}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  }

  // ── Phase: cards drawn (+ reading after reveal) ───────────────
  return (
    <View>
      <Text style={styles.spreadHeader}>{spreadObj.name.toUpperCase()}</Text>
      <View style={styles.thinRule} />

      {question ? (
        <Text style={styles.tarotQuestion}>"{question}"</Text>
      ) : null}

      {/* Card spread layout */}
      {spread === 'three' && <ThreeCardLayout drawn={drawn} spreadObj={spreadObj} />}
      {spread === 'five' && <FiveCardLayout drawn={drawn} spreadObj={spreadObj} />}
      {spread === 'celtic' && <CelticCrossLayout drawn={drawn} spreadObj={spreadObj} />}

      {/* Reveal / New Reading button */}
      {phase === 'cards' && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={handleReveal}>
          <Text style={styles.goBtnText}>✦  REVEAL THE READING  ✦</Text>
        </TouchableOpacity>
      )}

      {/* Reading output */}
      {phase === 'reading' && (
        <View style={{ marginTop: 20 }}>
          <View style={styles.divider}><Text style={styles.dividerText}>◆</Text></View>
          <Text style={styles.readingTitle}>✦  YOUR SACRED READING  ✦</Text>
          <View style={styles.divider}><Text style={styles.dividerText}>◆</Text></View>
          {loading ? (
            <View style={{ alignItems: 'center', marginTop: 24 }}>
              <ActivityIndicator color={GOLD} />
              <Text style={styles.loadingTxt}>The oracle is reading the cards…</Text>
            </View>
          ) : crisis ? <CrisisCard /> : (
            <View>
              {reading ? <OracleButtons text={reading} voiceGender={voiceGender} voiceVolume={voiceVolume} speaking={tSpeaking} onSpeakingChange={setTSpeaking} speakChunk={tSpeakChunk} onChunkChange={setTSpeakChunk} /> : null}
              <ReadingText text={reading} />
            </View>
          )}
        </View>
      )}

      {/* Action buttons — after reading is done */}
      {phase === 'reading' && !loading && reading ? (
        <View style={styles.actionsWrap}>
          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.actionBtn} onPress={handleTarotShare}>
              <Text style={styles.actionBtnIcon}>📤</Text>
              <Text style={styles.actionBtnText}>SHARE</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={handleTarotCopy}>
              <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
              <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handleTarotPdf} disabled={pdfing}>
              {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
              <Text style={styles.actionBtnText}>PDF</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
              {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
              <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.actionsRow}>
            <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleTarotSave}>
              <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
              <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.offscreenCapture}>
            <OracleShareCard ref={imgRef} lpNum={String(nums.lp)} personName={name.split(' ')[0]} quote={bestQuote(reading)} />
          </View>
          <TouchableOpacity style={styles.newReportBtn} onPress={handleNewReading}>
            <Text style={styles.newReportBtnText}>✦  START A NEW TAROT READING  ✦</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

// ── Ancestry tab (Bloodline Chronicle) ────────────────────────

function AncestryTab({ result, readingStyle, voiceGender, voiceVolume }) {
  const { name, dob, nums } = result;
  const [subTab, setSubTab] = useState('pastlife');

  return (
    <View>
      <View style={styles.cSubRow}>
        <TouchableOpacity style={[styles.cSubBtn, subTab === 'pastlife' && styles.cSubBtnActive]} onPress={() => setSubTab('pastlife')}>
          <Text style={styles.cSubEmoji}>🌀</Text>
          <Text style={[styles.cSubText, subTab === 'pastlife' && styles.cSubTextActive]}>PAST LIFE</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.cSubBtn, subTab === 'bloodline' && styles.cSubBtnActive]} onPress={() => setSubTab('bloodline')}>
          <Text style={styles.cSubEmoji}>🩸</Text>
          <Text style={[styles.cSubText, subTab === 'bloodline' && styles.cSubTextActive]}>BLOODLINE</Text>
        </TouchableOpacity>
      </View>
      {subTab === 'pastlife'  && <PastLifePanel  result={result} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} />}
      {subTab === 'bloodline' && <BloodlinePanel result={result} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} />}
    </View>
  );
}

function PastLifePanel({ result, readingStyle, voiceGender, voiceVolume }) {
  const { name, dob, nums } = result;
  const { lp, ex, su, pe } = nums;
  const [system, setSystem] = useState('chaldean');
  const [showSys, setShowSys] = useState(false);
  const [plNotes, setPlNotes] = useState('');
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [plSpeaking, setPlSpeaking] = useState(false);
  const [plSpeakChunk, setPlSpeakChunk] = useState('');
  const [copying, setCopying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pdfing, setPdfing] = useState(false);

  // Calculate Hidden Passion
  function calcHiddenPassion(n) {
    const cnt = {};
    n.toUpperCase().replace(/[^A-Z]/g, '').split('').forEach(c => {
      const v = lv(c, system);
      if (v) cnt[v] = (cnt[v] || 0) + 1;
    });
    if (!Object.keys(cnt).length) return 1;
    const mx = Math.max(...Object.values(cnt));
    return +Object.keys(cnt).filter(k => cnt[k] === mx).sort((a, b) => a - b)[0];
  }
  const hp = calcHiddenPassion(name);

  // Karmic Debt detection (13, 14, 16, 19 in LP, Ex, SU, or PE unreduced)
  const KARMIC_DEBTS = [13, 14, 16, 19];
  const karmicDebt = KARMIC_DEBTS.find(kd => [nums.lpR, nums.exR, nums.suR, nums.peR].some(raw => {
    let v = raw;
    while (v > 9 && v !== 11 && v !== 22 && v !== 33) {
      if (KARMIC_DEBTS.includes(v)) return v === kd;
      v = ds(v);
    }
    return false;
  })) || null;

  const cards = [
    { label: 'Life Path',      value: String(lp), master: iM(lp) },
    { label: 'Soul Urge',      value: String(su), master: iM(su) },
    { label: karmicDebt ? 'Karmic Debt' : 'Expression', value: String(karmicDebt || ex), master: !karmicDebt && iM(ex) },
    { label: 'Hidden Passion', value: String(hp), master: false },
  ];

  async function runReading() {
    setStarted(true);
    setLoading(true);
    try {
      const text = await fetchPastLifeReading(name, dob, lp, su, ex, karmicDebt, hp, system, plNotes.trim(), readingStyle);
      setReading(text);
    } catch (e) {
      setReading(oracleErrorText(e));
    } finally {
      setLoading(false);
    }
  }

  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);
  async function handleShare() {
    try { await Share.share({ message: `✦ Past Life Reading ✦\n\n${reading}\n\n— Numeris Oracle` }); } catch {}
  }
  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, 'numeris-oracle-pastlife.png'); } catch {}
    setSavingImg(false);
  }
  async function handleCopy() {
    await Clipboard.setStringAsync(`✦ Past Life Reading ✦\n\n${reading}`);
    setCopying(true);
    setTimeout(() => setCopying(false), 1800);
  }
  async function handleSave() {
    await saveReading({ name, dob, nums, style: 'pastlife', text: reading, savedAt: new Date().toISOString() });
    setSaved(true);
  }
  async function handlePdf() {
    setPdfing(true);
    try {
      const html = `<html><body style="background:#05020d;color:#d4cae8;padding:32px;font-family:Georgia,serif;">
        <h1 style="color:#e8bf3a;text-align:center;font-size:20px;letter-spacing:4px;">✦ Past Life Reading ✦</h1>
        <p style="text-align:center;color:#c49a32;">Reading for ${name}</p>
        <hr style="border-color:rgba(232,191,58,0.3);margin:20px 0;">
        <div style="color:#e8d080;line-height:1.8;white-space:pre-wrap;">${reading.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fce95a;">$1</strong>')}</div>
        <p style="text-align:center;color:#c49a32;margin-top:32px;font-size:12px;">— Numeris Oracle —</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch { Alert.alert('PDF Error', 'Could not generate PDF.'); }
    setPdfing(false);
  }

  return (
    <View>
      <Text style={styles.readingTitle}>✦  PAST LIFE ARCHETYPES  ✦</Text>
      <Text style={styles.essence}>Discover the ancient roles your soul has carried across lifetimes, revealed through your numerological blueprint.</Text>

      {/* Number cards */}
      <View style={styles.numGrid}>
        {cards.map((c, i) => (
          <View key={i} style={[styles.numCard, c.master && styles.numCardMaster]}>
            <Text style={[styles.numVal, c.master && styles.numValMaster]}>{c.value}</Text>
            <Text style={styles.numLabel}>{c.label}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.cInputLabel}>SYSTEM</Text>
      <SelectDropdown
        items={SYSTEMS}
        selectedKey={system}
        onSelect={key => { setSystem(key); setShowSys(false); }}
        open={showSys}
        onToggle={() => setShowSys(!showSys)}
      />

      <Text style={styles.cInputLabel}>RECURRING DREAMS, FEARS, OR DEJA VU THEMES (OPTIONAL)</Text>
      <TextInput style={[styles.cInput, styles.tarotQuestionInput]} value={plNotes} onChangeText={setPlNotes}
        placeholder="e.g. recurring dreams of water, draw to medieval history, unexplained fears..." placeholderTextColor={TEXT2}
        multiline numberOfLines={3} />

      {!started && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={runReading}>
          <Text style={styles.goBtnText}>✦  Reveal My Past Lives  ✦</Text>
        </TouchableOpacity>
      )}
      {started && !loading && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={() => { setStarted(false); setReading(''); }}>
          <Text style={styles.goBtnText}>✦  New Reading  ✦</Text>
        </TouchableOpacity>
      )}
      {loading && (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <ActivityIndicator color={GOLD} />
          <Text style={styles.loadingTxt}>Accessing the Akashic records…</Text>
        </View>
      )}
      {reading ? (
        <View style={{ marginTop: 20 }}>
          <View style={styles.divider}><Text style={styles.dividerText}>◆ ✦ ◆</Text></View>
          <OracleButtons text={reading} voiceGender={voiceGender} voiceVolume={voiceVolume} speaking={plSpeaking} onSpeakingChange={setPlSpeaking} speakChunk={plSpeakChunk} onChunkChange={setPlSpeakChunk} />
          <ReadingText text={reading} />
          <View style={styles.actionsWrap}>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                <Text style={styles.actionBtnIcon}>📤</Text>
                <Text style={styles.actionBtnText}>SHARE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
                <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handlePdf} disabled={pdfing}>
                {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
                <Text style={styles.actionBtnText}>PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
                {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
                <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleSave}>
                <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
                <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.offscreenCapture}>
            <OracleShareCard ref={imgRef} lpNum={String(lp)} personName={name.split(' ')[0]} quote={bestQuote(reading)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function BloodlinePanel({ result, readingStyle, voiceGender, voiceVolume }) {
  const { name, dob, nums } = result;
  const { lp, ex, su, pe } = nums;

  const [bloodType, setBloodType] = useState(result.bloodType || '');
  const [heritage, setHeritage]   = useState(result.heritage  || '');
  const [surnames, setSurnames]   = useState('');
  const [notes, setNotes]         = useState('');
  const [reading, setReading]     = useState('');
  const [loading, setLoading]     = useState(false);
  const [started, setStarted]     = useState(false);
  const [aSpeaking, setASpeaking] = useState(false);
  const [aSpeakChunk, setASpeakChunk] = useState('');
  const [copying, setCopying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pdfing, setPdfing] = useState(false);

  const cards = [
    { label: 'Life Path',   value: String(lp), master: iM(lp) },
    { label: 'Expression',  value: String(ex), master: iM(ex) },
    { label: 'Soul Urge',   value: String(su), master: iM(su) },
    { label: 'Personality', value: String(pe), master: iM(pe) },
  ];

  async function runReading() {
    setStarted(true);
    setLoading(true);
    try {
      const text = await fetchAncestryReading(name, dob, nums, bloodType.trim(), heritage.trim(), surnames.trim(), notes.trim(), readingStyle);
      setReading(text);
    } catch (e) {
      setReading(oracleErrorText(e));
    } finally {
      setLoading(false);
    }
  }

  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);
  async function handleShare() {
    try { await Share.share({ message: `✦ Ancestry Reading ✦\n\n${reading}\n\n— Numeris Oracle` }); } catch {}
  }
  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, 'numeris-oracle-ancestry.png'); } catch {}
    setSavingImg(false);
  }
  async function handleCopy() {
    await Clipboard.setStringAsync(`✦ Ancestry Reading ✦\n\n${reading}`);
    setCopying(true);
    setTimeout(() => setCopying(false), 1800);
  }
  async function handleSave() {
    await saveReading({ name, dob, nums, style: 'ancestry', text: reading, savedAt: new Date().toISOString() });
    setSaved(true);
  }
  async function handlePdf() {
    setPdfing(true);
    try {
      const html = `<html><body style="background:#05020d;color:#d4cae8;padding:32px;font-family:Georgia,serif;">
        <h1 style="color:#e8bf3a;text-align:center;font-size:20px;letter-spacing:4px;">✦ Ancestry Reading ✦</h1>
        <p style="text-align:center;color:#c49a32;">Reading for ${name}</p>
        <hr style="border-color:rgba(232,191,58,0.3);margin:20px 0;">
        <div style="color:#e8d080;line-height:1.8;white-space:pre-wrap;">${reading.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fce95a;">$1</strong>')}</div>
        <p style="text-align:center;color:#c49a32;margin-top:32px;font-size:12px;">— Numeris Oracle —</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch { Alert.alert('PDF Error', 'Could not generate PDF.'); }
    setPdfing(false);
  }

  return (
    <View>
      <Text style={styles.readingTitle}>✦  BLOODLINE & ANCESTRAL REPORT  ✦</Text>

      {/* Number cards */}
      <View style={styles.numGrid}>
        {cards.map((c, i) => (
          <View key={i} style={[styles.numCard, c.master && styles.numCardMaster]}>
            <Text style={[styles.numVal, c.master && styles.numValMaster]}>{c.value}</Text>
            <Text style={styles.numLabel}>{c.label}</Text>
          </View>
        ))}
      </View>

      {/* Input fields */}
      <Text style={styles.cInputLabel}>BLOOD TYPE (OPTIONAL)</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4, marginBottom: 4 }}>
        {BLOOD_TYPES.map(bt => (
          <TouchableOpacity key={bt} style={[styles.pBloodPill, bloodType === bt && styles.pBloodPillActive]} onPress={() => setBloodType(bloodType === bt ? '' : bt)}>
            <Text style={[styles.pBloodPillText, bloodType === bt && styles.pBloodPillTextActive]}>{bt}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.cInputLabel}>HERITAGE / ANCESTRY</Text>
      <TextInput style={styles.cInput} value={heritage} onChangeText={setHeritage}
        placeholder="e.g. Black Cherokee, Irish, Japanese…" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>KNOWN FAMILY SURNAMES (OPTIONAL)</Text>
      <TextInput style={styles.cInput} value={surnames} onChangeText={setSurnames}
        placeholder="e.g. Kujawa, Kowalski, Dubois" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>LINEAGE GIFTS, SENSITIVITIES, OR RECURRING THEMES (OPTIONAL)</Text>
      <TextInput style={[styles.cInput, styles.tarotQuestionInput]} value={notes} onChangeText={setNotes}
        placeholder="e.g. healers in the family, intuitive abilities..." placeholderTextColor={TEXT2}
        multiline numberOfLines={3} />

      {!started && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={runReading}>
          <Text style={styles.goBtnText}>✦  Reveal My Ancestral Blueprint  ✦</Text>
        </TouchableOpacity>
      )}
      {started && !loading && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={() => { setStarted(false); setReading(''); }}>
          <Text style={styles.goBtnText}>✦  New Reading  ✦</Text>
        </TouchableOpacity>
      )}
      {loading && (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <ActivityIndicator color={GOLD} />
          <Text style={styles.loadingTxt}>The ancestors are speaking…</Text>
        </View>
      )}
      {reading ? (
        <View style={{ marginTop: 20 }}>
          <View style={styles.divider}><Text style={styles.dividerText}>◆ ✦ ◆</Text></View>
          <OracleButtons text={reading} voiceGender={voiceGender} voiceVolume={voiceVolume} speaking={aSpeaking} onSpeakingChange={setASpeaking} speakChunk={aSpeakChunk} onChunkChange={setASpeakChunk} />
          <ReadingText text={reading} />
          <View style={styles.actionsWrap}>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                <Text style={styles.actionBtnIcon}>📤</Text>
                <Text style={styles.actionBtnText}>SHARE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
                <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handlePdf} disabled={pdfing}>
                {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
                <Text style={styles.actionBtnText}>PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
                {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
                <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleSave}>
                <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
                <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.offscreenCapture}>
            <OracleShareCard ref={imgRef} lpNum={String(lp)} personName={name.split(' ')[0]} quote={bestQuote(reading)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

// ── Names tab (Name Change + Business Name) ───────────────────

function NamesTab({ result, readingStyle, voiceGender, voiceVolume }) {
  const { name, dob, nums } = result;
  const { lp } = nums;
  const [subTab, setSubTab] = useState('namechange');

  return (
    <View>
      {/* Row 1 */}
      <View style={styles.cSubRow}>
        <TouchableOpacity style={[styles.cSubBtn, subTab === 'namechange' && styles.cSubBtnActive]} onPress={() => setSubTab('namechange')}>
          <Text style={styles.cSubEmoji}>✍️</Text>
          <Text style={[styles.cSubText, subTab === 'namechange' && styles.cSubTextActive]}>NAME CHANGE</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.cSubBtn, subTab === 'surname' && styles.cSubBtnActive]} onPress={() => setSubTab('surname')}>
          <Text style={styles.cSubEmoji}>🔤</Text>
          <Text style={[styles.cSubText, subTab === 'surname' && styles.cSubTextActive]}>SURNAME</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.cSubBtn, subTab === 'business' && styles.cSubBtnActive]} onPress={() => setSubTab('business')}>
          <Text style={styles.cSubEmoji}>💼</Text>
          <Text style={[styles.cSubText, subTab === 'business' && styles.cSubTextActive]}>BUSINESS NAME</Text>
        </TouchableOpacity>
      </View>
      {/* Row 2 */}
      <View style={[styles.cSubRow, { marginBottom: 18 }]}>
        <TouchableOpacity style={[styles.cSubBtn, subTab === 'nameoracle' && styles.cSubBtnActive]} onPress={() => setSubTab('nameoracle')}>
          <Text style={styles.cSubEmoji}>✨</Text>
          <Text style={[styles.cSubText, subTab === 'nameoracle' && styles.cSubTextActive]}>NAME ORACLE</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.cSubBtn, subTab === 'babyname' && styles.cSubBtnActive]} onPress={() => setSubTab('babyname')}>
          <Text style={styles.cSubEmoji}>👶</Text>
          <Text style={[styles.cSubText, subTab === 'babyname' && styles.cSubTextActive]}>BABY NAME</Text>
        </TouchableOpacity>
      </View>
      {subTab === 'namechange' && <NameChangePanel  name={name} dob={dob} lp={lp} nums={nums} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} />}
      {subTab === 'surname'    && <SurnamePanel     name={name} dob={dob} lp={lp} nums={nums} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} />}
      {subTab === 'business'   && <BusinessPanel    name={name} dob={dob} lp={lp} nums={nums} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} />}
      {subTab === 'nameoracle' && <NameOraclePanel  name={name} dob={dob} lp={lp} nums={nums} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} />}
      {subTab === 'babyname'   && <BabyNamePanel    result={result} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} />}
    </View>
  );
}

function NameChangePanel({ name, dob, lp, nums, readingStyle, voiceGender, voiceVolume }) {
  const [newName, setNewName] = useState('');
  const [reason, setReason]   = useState('');
  const [system, setSystem]   = useState('chaldean');
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError]     = useState('');
  const [ncSpeaking, setNcSpeaking] = useState(false);
  const [ncSpeakChunk, setNcSpeakChunk] = useState('');
  const [copying, setCopying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pdfing, setPdfing] = useState(false);

  const newNums = newName.trim() ? calc(newName.trim(), dob, system) : null;
  const curNums = calc(name, dob, system);

  async function runReading() {
    setError('');
    if (!newName.trim()) return setError('Please enter the proposed new name.');
    setStarted(true);
    setLoading(true);
    try {
      const text = await fetchNameChangeReading(name, newName.trim(), dob, lp, curNums, newNums, reason.trim(), readingStyle);
      setReading(text);
    } catch (e) {
      setReading(oracleErrorText(e));
    } finally {
      setLoading(false);
    }
  }

  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);
  async function handleShare() {
    try { await Share.share({ message: `✦ Name Change Reading ✦\n\n${reading}\n\n— Numeris Oracle` }); } catch {}
  }
  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, 'numeris-oracle-namechange.png'); } catch {}
    setSavingImg(false);
  }
  async function handleCopy() {
    await Clipboard.setStringAsync(`✦ Name Change Reading ✦\n\n${reading}`);
    setCopying(true);
    setTimeout(() => setCopying(false), 1800);
  }
  async function handleSave() {
    await saveReading({ name, dob, nums, style: 'namechange', text: reading, savedAt: new Date().toISOString() });
    setSaved(true);
  }
  async function handlePdf() {
    setPdfing(true);
    try {
      const html = `<html><body style="background:#05020d;color:#d4cae8;padding:32px;font-family:Georgia,serif;">
        <h1 style="color:#e8bf3a;text-align:center;font-size:20px;letter-spacing:4px;">✦ Name Change Reading ✦</h1>
        <p style="text-align:center;color:#c49a32;">Reading for ${name}</p>
        <hr style="border-color:rgba(232,191,58,0.3);margin:20px 0;">
        <div style="color:#e8d080;line-height:1.8;white-space:pre-wrap;">${reading.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fce95a;">$1</strong>')}</div>
        <p style="text-align:center;color:#c49a32;margin-top:32px;font-size:12px;">— Numeris Oracle —</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch { Alert.alert('PDF Error', 'Could not generate PDF.'); }
    setPdfing(false);
  }

  return (
    <View>
      <Text style={styles.readingTitle}>✦  NAME CHANGE ANALYSIS  ✦</Text>
      <Text style={styles.essence}>Compare the vibrational shift of a new name against your current blueprint.</Text>

      {newNums && (
        <View style={styles.numGrid}>
          {[
            { label: 'Current Expression',  value: String(nums.ex) },
            { label: 'New Expression',       value: String(newNums.ex) },
            { label: 'Current Soul Urge',    value: String(nums.su) },
            { label: 'New Soul Urge',        value: String(newNums.su) },
            { label: 'Current Personality',  value: String(nums.pe) },
            { label: 'New Personality',      value: String(newNums.pe) },
            { label: 'Life Path (fixed)',     value: String(lp), master: iM(lp) },
          ].map((c, i) => (
            <View key={i} style={[styles.numCard, c.master && styles.numCardMaster]}>
              <Text style={[styles.numVal, c.master && styles.numValMaster]}>{c.value}</Text>
              <Text style={styles.numLabel}>{c.label}</Text>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.cInputLabel}>CURRENT NAME</Text>
      <View style={[styles.cInput, { justifyContent: 'center' }]}>
        <Text style={{ fontFamily: GARAMOND, fontSize: 16, color: TEXT }}>{name}</Text>
      </View>

      <Text style={styles.cInputLabel}>PROPOSED NEW NAME</Text>
      <TextInput style={styles.cInput} value={newName} onChangeText={setNewName}
        placeholder="The name you are considering" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>NUMEROLOGY SYSTEM</Text>
      <View style={styles.sysPillRow}>
        {SYSTEMS.map(s => (
          <TouchableOpacity key={s.key} style={[styles.sysPill, system === s.key && styles.sysPillActive]} onPress={() => setSystem(s.key)}>
            <Text style={[styles.sysPillText, system === s.key && styles.sysPillTextActive]}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.cInputLabel}>REASON FOR CHANGE (OPTIONAL)</Text>
      <TextInput style={[styles.cInput, styles.tarotQuestionInput]} value={reason} onChangeText={setReason}
        placeholder="e.g. marriage, spiritual, rebranding" placeholderTextColor={TEXT2} multiline numberOfLines={2} />

      {error ? <Text style={styles.cError}>{error}</Text> : null}

      {!started && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={runReading}>
          <Text style={styles.goBtnText}>✦  Analyse the Name Shift  ✦</Text>
        </TouchableOpacity>
      )}
      {started && !loading && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={() => { setStarted(false); setReading(''); }}>
          <Text style={styles.goBtnText}>✦  New Analysis  ✦</Text>
        </TouchableOpacity>
      )}
      {loading && (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <ActivityIndicator color={GOLD} />
          <Text style={styles.loadingTxt}>Comparing vibrational signatures…</Text>
        </View>
      )}
      {reading ? (
        <View style={{ marginTop: 20 }}>
          <View style={styles.divider}><Text style={styles.dividerText}>◆ ✦ ◆</Text></View>
          <OracleButtons text={reading} voiceGender={voiceGender} voiceVolume={voiceVolume} speaking={ncSpeaking} onSpeakingChange={setNcSpeaking} speakChunk={ncSpeakChunk} onChunkChange={setNcSpeakChunk} />
          <ReadingText text={reading} />
          <View style={styles.actionsWrap}>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                <Text style={styles.actionBtnIcon}>📤</Text>
                <Text style={styles.actionBtnText}>SHARE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
                <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handlePdf} disabled={pdfing}>
                {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
                <Text style={styles.actionBtnText}>PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
                {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
                <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleSave}>
                <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
                <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.offscreenCapture}>
            <OracleShareCard ref={imgRef} lpNum={String(lp)} personName={name.split(' ')[0]} quote={bestQuote(reading)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function BusinessPanel({ name, dob, lp, nums, readingStyle, voiceGender, voiceVolume }) {
  const [biz1, setBiz1]   = useState('');
  const [biz2, setBiz2]   = useState('');
  const [biz3, setBiz3]   = useState('');
  const [bizType, setBizType] = useState('');
  const [system, setSystem]  = useState('chaldean');
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError]     = useState('');
  const [bSpeaking, setBSpeaking] = useState(false);
  const [bSpeakChunk, setBSpeakChunk] = useState('');
  const [copying, setCopying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pdfing, setPdfing] = useState(false);

  async function runReading() {
    setError('');
    const names = [biz1, biz2, biz3].map(n => n.trim()).filter(Boolean);
    if (!names.length) return setError('Please enter at least one business name.');
    setStarted(true);
    setLoading(true);
    try {
      const text = await fetchBusinessReading(name, dob, lp, calc(name, dob, system), names, bizType.trim(), readingStyle);
      setReading(text);
    } catch (e) {
      setReading(oracleErrorText(e));
    } finally {
      setLoading(false);
    }
  }

  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);
  async function handleShare() {
    try { await Share.share({ message: `✦ Business Name Reading ✦\n\n${reading}\n\n— Numeris Oracle` }); } catch {}
  }
  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, 'numeris-oracle-business.png'); } catch {}
    setSavingImg(false);
  }
  async function handleCopy() {
    await Clipboard.setStringAsync(`✦ Business Name Reading ✦\n\n${reading}`);
    setCopying(true);
    setTimeout(() => setCopying(false), 1800);
  }
  async function handleSave() {
    await saveReading({ name, dob, nums, style: 'business', text: reading, savedAt: new Date().toISOString() });
    setSaved(true);
  }
  async function handlePdf() {
    setPdfing(true);
    try {
      const html = `<html><body style="background:#05020d;color:#d4cae8;padding:32px;font-family:Georgia,serif;">
        <h1 style="color:#e8bf3a;text-align:center;font-size:20px;letter-spacing:4px;">✦ Business Name Reading ✦</h1>
        <p style="text-align:center;color:#c49a32;">Reading for ${name}</p>
        <hr style="border-color:rgba(232,191,58,0.3);margin:20px 0;">
        <div style="color:#e8d080;line-height:1.8;white-space:pre-wrap;">${reading.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fce95a;">$1</strong>')}</div>
        <p style="text-align:center;color:#c49a32;margin-top:32px;font-size:12px;">— Numeris Oracle —</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch { Alert.alert('PDF Error', 'Could not generate PDF.'); }
    setPdfing(false);
  }

  return (
    <View>
      <Text style={styles.readingTitle}>✦  BUSINESS NAME ANALYZER  ✦</Text>
      <Text style={styles.essence}>Enter up to 3 business name candidates for numerological alignment scoring against your blueprint.</Text>

      <Text style={styles.cInputLabel}>PRIMARY BUSINESS NAME TO ANALYZE</Text>
      <TextInput style={styles.cInput} value={biz1} onChangeText={setBiz1}
        placeholder="e.g. Sacred Oracle Studio" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>ALTERNATIVE BUSINESS NAME (OPTIONAL)</Text>
      <TextInput style={styles.cInput} value={biz2} onChangeText={setBiz2}
        placeholder="e.g. Numeris Oracle" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>THIRD OPTION (OPTIONAL)</Text>
      <TextInput style={styles.cInput} value={biz3} onChangeText={setBiz3}
        placeholder="e.g. The Oracle House" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>BUSINESS TYPE / INDUSTRY</Text>
      <TextInput style={styles.cInput} value={bizType} onChangeText={setBizType}
        placeholder="e.g. spiritual services, coaching, tech..." placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>NUMEROLOGY SYSTEM</Text>
      <View style={styles.sysPillRow}>
        {SYSTEMS.map(s => (
          <TouchableOpacity key={s.key} style={[styles.sysPill, system === s.key && styles.sysPillActive]} onPress={() => setSystem(s.key)}>
            <Text style={[styles.sysPillText, system === s.key && styles.sysPillTextActive]}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {error ? <Text style={styles.cError}>{error}</Text> : null}

      {!started && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={runReading}>
          <Text style={styles.goBtnText}>✦  Analyze the Business Name  ✦</Text>
        </TouchableOpacity>
      )}
      {started && !loading && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={() => { setStarted(false); setReading(''); }}>
          <Text style={styles.goBtnText}>✦  New Analysis  ✦</Text>
        </TouchableOpacity>
      )}
      {loading && (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <ActivityIndicator color={GOLD} />
          <Text style={styles.loadingTxt}>Reading the vibration of these names…</Text>
        </View>
      )}
      {reading ? (
        <View style={{ marginTop: 20 }}>
          <View style={styles.divider}><Text style={styles.dividerText}>◆ ✦ ◆</Text></View>
          <OracleButtons text={reading} voiceGender={voiceGender} voiceVolume={voiceVolume} speaking={bSpeaking} onSpeakingChange={setBSpeaking} speakChunk={bSpeakChunk} onChunkChange={setBSpeakChunk} />
          <ReadingText text={reading} />
          <View style={styles.actionsWrap}>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                <Text style={styles.actionBtnIcon}>📤</Text>
                <Text style={styles.actionBtnText}>SHARE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
                <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handlePdf} disabled={pdfing}>
                {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
                <Text style={styles.actionBtnText}>PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
                {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
                <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleSave}>
                <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
                <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.offscreenCapture}>
            <OracleShareCard ref={imgRef} lpNum={String(lp)} personName={name.split(' ')[0]} quote={bestQuote(reading)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function SurnamePanel({ name, dob, lp, nums, readingStyle, voiceGender, voiceVolume }) {
  const [primarySurname, setPrimarySurname] = useState('');
  const [additionalSurnames, setAdditionalSurnames] = useState('');
  const [country, setCountry] = useState('');
  const [system, setSystem] = useState('chaldean');
  const [showSys, setShowSys] = useState(false);
  const [context, setContext] = useState('');
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState('');
  const [snSpeaking, setSnSpeaking] = useState(false);
  const [snSpeakChunk, setSnSpeakChunk] = useState('');
  const [copying, setCopying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pdfing, setPdfing] = useState(false);

  function calcNameValue(n) {
    const v = n.toUpperCase().replace(/[^A-Z]/g, '').split('').reduce((a, c) => a + lv(c, system), 0);
    return red(v, true);
  }

  const allSurnames = [primarySurname.trim(), ...(additionalSurnames.split(',').map(s => s.trim()).filter(Boolean))];
  const surnameValues = allSurnames.map(s => calcNameValue(s));

  const cards = allSurnames.filter(Boolean).map((s, i) => ({
    label: s, value: String(surnameValues[i]), master: iM(surnameValues[i]),
  }));

  async function runReading() {
    setError('');
    if (!primarySurname.trim()) return setError('Please enter a primary surname.');
    const addl = additionalSurnames.split(',').map(s => s.trim()).filter(Boolean);
    const vals = [calcNameValue(primarySurname.trim()), ...addl.map(s => calcNameValue(s))];
    setStarted(true);
    setLoading(true);
    try {
      const text = await fetchSurnameReading(primarySurname.trim(), addl.length ? addl : null, country.trim(), vals, system, context.trim(), readingStyle);
      setReading(text);
    } catch (e) {
      setReading(oracleErrorText(e));
    } finally {
      setLoading(false);
    }
  }

  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);
  async function handleShare() {
    try { await Share.share({ message: `✦ Surname Reading ✦\n\n${reading}\n\n— Numeris Oracle` }); } catch {}
  }
  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, 'numeris-oracle-surname.png'); } catch {}
    setSavingImg(false);
  }
  async function handleCopy() {
    await Clipboard.setStringAsync(`✦ Surname Reading ✦\n\n${reading}`);
    setCopying(true);
    setTimeout(() => setCopying(false), 1800);
  }
  async function handleSave() {
    await saveReading({ name, dob, nums, style: 'surname', text: reading, savedAt: new Date().toISOString() });
    setSaved(true);
  }
  async function handlePdf() {
    setPdfing(true);
    try {
      const html = `<html><body style="background:#05020d;color:#d4cae8;padding:32px;font-family:Georgia,serif;">
        <h1 style="color:#e8bf3a;text-align:center;font-size:20px;letter-spacing:4px;">✦ Surname Reading ✦</h1>
        <p style="text-align:center;color:#c49a32;">Surname: ${primarySurname}</p>
        <hr style="border-color:rgba(232,191,58,0.3);margin:20px 0;">
        <div style="color:#e8d080;line-height:1.8;white-space:pre-wrap;">${reading.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fce95a;">$1</strong>')}</div>
        <p style="text-align:center;color:#c49a32;margin-top:32px;font-size:12px;">— Numeris Oracle —</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch { Alert.alert('PDF Error', 'Could not generate PDF.'); }
    setPdfing(false);
  }

  return (
    <View>
      <Text style={styles.readingTitle}>✦  SURNAME & LINEAGE DECODER  ✦</Text>
      <Text style={styles.essence}>Decode the vibrational signature encoded in your family surnames and discover the lineage energy they carry.</Text>

      {cards.length > 0 && (
        <View style={styles.numGrid}>
          {cards.map((c, i) => (
            <View key={i} style={[styles.numCard, c.master && styles.numCardMaster]}>
              <Text style={[styles.numVal, c.master && styles.numValMaster]}>{c.value}</Text>
              <Text style={styles.numLabel}>{c.label}</Text>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.cInputLabel}>PRIMARY SURNAME TO DECODE</Text>
      <TextInput style={styles.cInput} value={primarySurname} onChangeText={setPrimarySurname}
        placeholder="e.g. Kujawa" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>ADDITIONAL SURNAMES (COMMA SEPARATED, OPTIONAL)</Text>
      <TextInput style={styles.cInput} value={additionalSurnames} onChangeText={setAdditionalSurnames}
        placeholder="e.g. Kowalski, Dubois, Nowak" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>COUNTRY / REGION OF ORIGIN</Text>
      <TextInput style={styles.cInput} value={country} onChangeText={setCountry}
        placeholder="e.g. Poland, Kujawy region" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>SYSTEM</Text>
      <SelectDropdown
        items={SYSTEMS}
        selectedKey={system}
        onSelect={key => { setSystem(key); setShowSys(false); }}
        open={showSys}
        onToggle={() => setShowSys(!showSys)}
      />

      <Text style={styles.cInputLabel}>YOUR CONNECTION TO THIS NAME (OPTIONAL)</Text>
      <TextInput style={[styles.cInput, styles.tarotQuestionInput]} value={context} onChangeText={setContext}
        placeholder="e.g. paternal grandfather's surname I am trying to trace" placeholderTextColor={TEXT2}
        multiline numberOfLines={2} />

      {error ? <Text style={styles.cError}>{error}</Text> : null}

      {!started && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={runReading}>
          <Text style={styles.goBtnText}>✦  Decode the Surname  ✦</Text>
        </TouchableOpacity>
      )}
      {started && !loading && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={() => { setStarted(false); setReading(''); }}>
          <Text style={styles.goBtnText}>✦  New Analysis  ✦</Text>
        </TouchableOpacity>
      )}
      {loading && (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <ActivityIndicator color={GOLD} />
          <Text style={styles.loadingTxt}>Tracing the lineage codes…</Text>
        </View>
      )}
      {reading ? (
        <View style={{ marginTop: 20 }}>
          <View style={styles.divider}><Text style={styles.dividerText}>◆ ✦ ◆</Text></View>
          <OracleButtons text={reading} voiceGender={voiceGender} voiceVolume={voiceVolume} speaking={snSpeaking} onSpeakingChange={setSnSpeaking} speakChunk={snSpeakChunk} onChunkChange={setSnSpeakChunk} />
          <ReadingText text={reading} />
          <View style={styles.actionsWrap}>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                <Text style={styles.actionBtnIcon}>📤</Text>
                <Text style={styles.actionBtnText}>SHARE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
                <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handlePdf} disabled={pdfing}>
                {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
                <Text style={styles.actionBtnText}>PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
                {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
                <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleSave}>
                <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
                <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.offscreenCapture}>
            <OracleShareCard ref={imgRef} lpNum={String(lp)} personName={name.split(' ')[0]} quote={bestQuote(reading)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const NAMING_STYLES = [
  { key: 'mystical', label: 'Mystical & Sacred' },
  { key: 'modern',   label: 'Modern & Professional' },
  { key: 'nature',   label: 'Nature & Elemental' },
  { key: 'cosmic',   label: 'Cosmic & Universal' },
];

const WORD_COUNTS = [
  { key: 'any',   label: 'Any length' },
  { key: '1',     label: '1 word only' },
  { key: '2',     label: '2 words only' },
  { key: '3',     label: '3 words only' },
  { key: '1or2',  label: '1 or 2 words' },
  { key: '2or3',  label: '2 or 3 words' },
];

function NameOraclePanel({ name, dob, lp, nums, readingStyle, voiceGender, voiceVolume }) {
  const [vision, setVision] = useState('');
  const [industry, setIndustry] = useState('');
  const [namingStyle, setNamingStyle] = useState('mystical');
  const [wordCount, setWordCount] = useState('any');
  const [system, setSystem] = useState('chaldean');
  const [showSys, setShowSys] = useState(false);
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState('');
  const [noSpeaking, setNoSpeaking] = useState(false);
  const [noSpeakChunk, setNoSpeakChunk] = useState('');
  const [copying, setCopying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pdfing, setPdfing] = useState(false);

  const cards = [
    { label: 'Life Path',   value: String(lp), master: iM(lp) },
    { label: 'Expression',  value: String(nums.ex), master: iM(nums.ex) },
    { label: 'Soul Urge',   value: String(nums.su), master: iM(nums.su) },
    { label: 'Personality', value: String(nums.pe), master: iM(nums.pe) },
  ];

  async function runReading() {
    setError('');
    if (!vision.trim()) return setError('Please describe your business vision.');
    setStarted(true);
    setLoading(true);
    try {
      const text = await fetchNameOracleReading(name, dob, lp, nums, vision.trim(), industry.trim(), namingStyle, wordCount, system, readingStyle);
      setReading(text);
    } catch (e) {
      setReading(oracleErrorText(e));
    } finally {
      setLoading(false);
    }
  }

  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);
  async function handleShare() {
    try { await Share.share({ message: `✦ Name Oracle Reading ✦\n\n${reading}\n\n— Numeris Oracle` }); } catch {}
  }
  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, 'numeris-oracle-nameoracle.png'); } catch {}
    setSavingImg(false);
  }
  async function handleCopy() {
    await Clipboard.setStringAsync(`✦ Name Oracle Reading ✦\n\n${reading}`);
    setCopying(true);
    setTimeout(() => setCopying(false), 1800);
  }
  async function handleSave() {
    await saveReading({ name, dob, nums, style: 'nameoracle', text: reading, savedAt: new Date().toISOString() });
    setSaved(true);
  }
  async function handlePdf() {
    setPdfing(true);
    try {
      const html = `<html><body style="background:#05020d;color:#d4cae8;padding:32px;font-family:Georgia,serif;">
        <h1 style="color:#e8bf3a;text-align:center;font-size:20px;letter-spacing:4px;">✦ Name Oracle ✦</h1>
        <p style="text-align:center;color:#c49a32;">Generated for ${name}</p>
        <hr style="border-color:rgba(232,191,58,0.3);margin:20px 0;">
        <div style="color:#e8d080;line-height:1.8;white-space:pre-wrap;">${reading.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fce95a;">$1</strong>')}</div>
        <p style="text-align:center;color:#c49a32;margin-top:32px;font-size:12px;">— Numeris Oracle —</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch { Alert.alert('PDF Error', 'Could not generate PDF.'); }
    setPdfing(false);
  }

  return (
    <View>
      <Text style={styles.readingTitle}>✦  NAME ORACLE  ✦</Text>
      <Text style={styles.essence}>Let the oracle generate business name suggestions aligned with your numerological blueprint.</Text>

      <View style={styles.numGrid}>
        {cards.map((c, i) => (
          <View key={i} style={[styles.numCard, c.master && styles.numCardMaster]}>
            <Text style={[styles.numVal, c.master && styles.numValMaster]}>{c.value}</Text>
            <Text style={styles.numLabel}>{c.label}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.cInputLabel}>DESCRIBE YOUR BUSINESS VISION</Text>
      <TextInput style={[styles.cInput, styles.tarotQuestionInput]} value={vision} onChangeText={setVision}
        placeholder="What does your business do? Who do you serve? What transformation do you offer?" placeholderTextColor={TEXT2}
        multiline numberOfLines={3} />

      <Text style={styles.cInputLabel}>INDUSTRY / TYPE</Text>
      <TextInput style={styles.cInput} value={industry} onChangeText={setIndustry}
        placeholder="e.g. spiritual coaching, wellness, tech..." placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>NAMING STYLE</Text>
      <View style={styles.pGenderRow}>
        {NAMING_STYLES.map(s => (
          <TouchableOpacity key={s.key} style={[styles.pGenderPill, namingStyle === s.key && styles.pGenderPillActive]} onPress={() => setNamingStyle(s.key)}>
            <Text style={[styles.pGenderPillText, namingStyle === s.key && styles.pGenderPillTextActive]}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.cInputLabel}>NUMBER OF WORDS</Text>
      <View style={styles.pGenderRow}>
        {WORD_COUNTS.map(w => (
          <TouchableOpacity key={w.key} style={[styles.pGenderPill, wordCount === w.key && styles.pGenderPillActive]} onPress={() => setWordCount(w.key)}>
            <Text style={[styles.pGenderPillText, wordCount === w.key && styles.pGenderPillTextActive]}>{w.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.cInputLabel}>SYSTEM</Text>
      <SelectDropdown
        items={SYSTEMS}
        selectedKey={system}
        onSelect={key => { setSystem(key); setShowSys(false); }}
        open={showSys}
        onToggle={() => setShowSys(!showSys)}
      />

      {error ? <Text style={styles.cError}>{error}</Text> : null}

      {!started && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={runReading}>
          <Text style={styles.goBtnText}>✦  Oracle, Name My Business  ✦</Text>
        </TouchableOpacity>
      )}
      {started && !loading && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={() => { setStarted(false); setReading(''); }}>
          <Text style={styles.goBtnText}>✦  Generate Again  ✦</Text>
        </TouchableOpacity>
      )}
      {loading && (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <ActivityIndicator color={GOLD} />
          <Text style={styles.loadingTxt}>The oracle is naming your vision…</Text>
        </View>
      )}
      {reading ? (
        <View style={{ marginTop: 20 }}>
          <View style={styles.divider}><Text style={styles.dividerText}>◆ ✦ ◆</Text></View>
          <OracleButtons text={reading} voiceGender={voiceGender} voiceVolume={voiceVolume} speaking={noSpeaking} onSpeakingChange={setNoSpeaking} speakChunk={noSpeakChunk} onChunkChange={setNoSpeakChunk} />
          <ReadingText text={reading} />
          <View style={styles.actionsWrap}>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                <Text style={styles.actionBtnIcon}>📤</Text>
                <Text style={styles.actionBtnText}>SHARE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
                <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handlePdf} disabled={pdfing}>
                {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
                <Text style={styles.actionBtnText}>PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
                {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
                <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleSave}>
                <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
                <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.offscreenCapture}>
            <OracleShareCard ref={imgRef} lpNum={String(lp)} personName={name.split(' ')[0]} quote={bestQuote(reading)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const BABY_GENDERS = [
  { key: 'girl',   label: 'Girl' },
  { key: 'boy',    label: 'Boy' },
  { key: 'either', label: 'Either / Unisex' },
];

const BABY_STYLES = [
  { key: 'any',       label: 'Any / Open' },
  { key: 'spiritual', label: 'Spiritual / Mystical' },
  { key: 'biblical',  label: 'Biblical / Christian' },
  { key: 'nature',    label: 'Nature-inspired' },
  { key: 'celestial', label: 'Celestial (stars, cosmos)' },
  { key: 'classic',   label: 'Classic / Timeless' },
  { key: 'modern',    label: 'Modern / Contemporary' },
  { key: 'royal',     label: 'Royal / Regal' },
  { key: 'warrior',   label: 'Strong / Warrior' },
  { key: 'gentle',    label: 'Gentle / Soft' },
];

const BABY_HERITAGES = [
  { key: 'any',          label: 'Any / Open' },
  { key: 'american',     label: 'American' },
  { key: 'mexican',      label: 'Mexican / Latino' },
  { key: 'african',      label: 'African / African American' },
  { key: 'celtic',       label: 'Celtic / Irish' },
  { key: 'italian',      label: 'Italian' },
  { key: 'greek',        label: 'Greek' },
  { key: 'indian',       label: 'Indian / Sanskrit' },
  { key: 'hebrew',       label: 'Hebrew / Jewish' },
  { key: 'arabic',       label: 'Arabic' },
  { key: 'slavic',       label: 'Slavic' },
  { key: 'scandinavian', label: 'Scandinavian' },
  { key: 'asian',        label: 'Japanese / Asian' },
];

const BABY_NAMETYPES = [
  { key: 'first',       label: 'First name only' },
  { key: 'firstmiddle', label: 'First name + Middle name' },
];

const BABY_COUNTS = [
  { key: '3',  label: '3 names' },
  { key: '5',  label: '5 names' },
  { key: '7',  label: '7 names' },
];

function BabyNamePanel({ result, readingStyle, voiceGender, voiceVolume }) {
  const { name, dob, nums } = result;
  const [mode, setMode] = useState('generate');
  const [profiles, setProfiles] = useState([]);
  const [p1Id, setP1Id] = useState(null);
  const [p2Id, setP2Id] = useState(null);
  const [showP1, setShowP1] = useState(false);
  const [showP2, setShowP2] = useState(false);
  const [showHeritage, setShowHeritage] = useState(false);
  const [lastName, setLastName] = useState('');
  const [heritage, setHeritage] = useState('any');
  const [babyStyle, setBabyStyle] = useState('any');
  const [babyGender, setBabyGender] = useState('girl');
  const [nameType, setNameType] = useState('first');
  const [babyCount, setBabyCount] = useState('3');
  const [system, setSystem] = useState('chaldean');
  const [showSys, setShowSys] = useState(false);

  // Calculate mode state
  const [cand1, setCand1] = useState('');
  const [cand2, setCand2] = useState('');
  const [cand3, setCand3] = useState('');

  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState('');
  const [bnSpeaking, setBnSpeaking] = useState(false);
  const [bnSpeakChunk, setBnSpeakChunk] = useState('');
  const [copying, setCopying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pdfing, setPdfing] = useState(false);

  useEffect(() => {
    loadProfiles().then(ps => {
      setProfiles(ps);
      if (result) {
        const id = profileId(result.name, result.dob);
        if (ps.find(p => p.id === id)) setP1Id(id);
      }
    });
  }, []);

  function closeAll() { setShowP1(false); setShowP2(false); setShowSys(false); setShowHeritage(false); }

  const p1 = profiles.find(p => p.id === p1Id) || null;
  const p2 = profiles.find(p => p.id === p2Id) || null;

  function calcNameValue(n) {
    const v = n.toUpperCase().replace(/[^A-Z]/g, '').split('').reduce((a, c) => a + lv(c, system), 0);
    return red(v, true);
  }

  async function handleGenerate() {
    setError('');
    if (!lastName.trim()) return setError('Please enter a last name.');
    if (!p1) return setError('Please select at least one parent profile.');
    setStarted(true);
    setLoading(true);
    try {
      const p1Nums = calc(p1.name, p1.dob, system);
      const p2Nums = p2 ? calc(p2.name, p2.dob, system) : null;
      const text = await fetchBabyNameGenerate(
        p1.name, p1Nums,
        p2 ? p2.name : null, p2Nums,
        lastName.trim(), heritage, babyStyle, babyGender,
        parseInt(babyCount), system, readingStyle, nameType
      );
      setReading(text);
    } catch (e) {
      setReading(oracleErrorText(e));
    } finally {
      setLoading(false);
    }
  }

  async function handleCalculate() {
    setError('');
    const candidates = [cand1, cand2, cand3].map(n => n.trim()).filter(Boolean);
    if (!candidates.length) return setError('Please enter at least one candidate name.');
    if (!lastName.trim()) return setError('Please enter a last name.');
    setStarted(true);
    setLoading(true);
    try {
      const nameValues = candidates.map(n => calcNameValue(n + ' ' + lastName.trim()));
      const p1Nums = p1 ? calc(p1.name, p1.dob, system) : nums;
      const p2Nums = p2 ? calc(p2.name, p2.dob, system) : null;
      const text = await fetchBabyNameCalculate(
        candidates, lastName.trim(),
        p1 ? p1.name : name, p1Nums,
        p2 ? p2.name : null, p2Nums,
        nameValues, system, readingStyle
      );
      setReading(text);
    } catch (e) {
      setReading(oracleErrorText(e));
    } finally {
      setLoading(false);
    }
  }

  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);
  async function handleShare() {
    try { await Share.share({ message: `✦ Baby Name Reading ✦\n\n${reading}\n\n— Numeris Oracle` }); } catch {}
  }
  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, 'numeris-oracle-babyname.png'); } catch {}
    setSavingImg(false);
  }
  async function handleCopy() {
    await Clipboard.setStringAsync(`✦ Baby Name Reading ✦\n\n${reading}`);
    setCopying(true);
    setTimeout(() => setCopying(false), 1800);
  }
  async function handleSave() {
    await saveReading({ name, dob, nums, style: 'babyname', text: reading, savedAt: new Date().toISOString() });
    setSaved(true);
  }
  async function handlePdf() {
    setPdfing(true);
    try {
      const html = `<html><body style="background:#05020d;color:#d4cae8;padding:32px;font-family:Georgia,serif;">
        <h1 style="color:#e8bf3a;text-align:center;font-size:20px;letter-spacing:4px;">✦ Baby Name Oracle ✦</h1>
        <p style="text-align:center;color:#c49a32;">Generated by Numeris Oracle</p>
        <hr style="border-color:rgba(232,191,58,0.3);margin:20px 0;">
        <div style="color:#e8d080;line-height:1.8;white-space:pre-wrap;">${reading.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fce95a;">$1</strong>')}</div>
        <p style="text-align:center;color:#c49a32;margin-top:32px;font-size:12px;">— Numeris Oracle —</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch { Alert.alert('PDF Error', 'Could not generate PDF.'); }
    setPdfing(false);
  }

  return (
    <View>
      <Text style={styles.readingTitle}>✦  BABY NAME ORACLE  ✦</Text>
      <Text style={styles.essence}>Find the perfect name for your child, numerologically harmonized with the parents' blueprint.</Text>

      {/* Mode toggle */}
      <View style={styles.cSubRow}>
        <TouchableOpacity style={[styles.cSubBtn, mode === 'generate' && styles.cSubBtnActive]} onPress={() => { setMode('generate'); setStarted(false); setReading(''); }}>
          <Text style={styles.cSubEmoji}>✦</Text>
          <Text style={[styles.cSubText, mode === 'generate' && styles.cSubTextActive]}>GENERATE A NAME</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.cSubBtn, mode === 'calculate' && styles.cSubBtnActive]} onPress={() => { setMode('calculate'); setStarted(false); setReading(''); }}>
          <Text style={styles.cSubEmoji}>🔢</Text>
          <Text style={[styles.cSubText, mode === 'calculate' && styles.cSubTextActive]}>CALCULATE CHOSEN NAMES</Text>
        </TouchableOpacity>
      </View>

      {/* Shared fields */}
      <Text style={styles.cPersonLabel}>PARENT 1</Text>
      <ProfileDropdown
        profiles={profiles} selectedId={p1Id}
        onSelect={id => { setP1Id(id); setShowP1(false); }}
        open={showP1}
        onToggle={() => { const n = !showP1; closeAll(); setShowP1(n); }}
      />

      <Text style={styles.cPersonLabel}>PARENT 2 (OPTIONAL)</Text>
      <ProfileDropdown
        profiles={profiles} selectedId={p2Id}
        onSelect={id => { setP2Id(id); setShowP2(false); }}
        open={showP2}
        onToggle={() => { const n = !showP2; closeAll(); setShowP2(n); }}
      />

      <Text style={styles.cInputLabel}>LAST NAME</Text>
      <TextInput style={styles.cInput} value={lastName} onChangeText={setLastName}
        placeholder="e.g. Lucas" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>SYSTEM</Text>
      <SelectDropdown
        items={SYSTEMS}
        selectedKey={system}
        onSelect={key => { setSystem(key); setShowSys(false); }}
        open={showSys}
        onToggle={() => { const n = !showSys; closeAll(); setShowSys(n); }}
      />

      {/* Generate mode fields */}
      {mode === 'generate' && (
        <View>
          <Text style={styles.cInputLabel}>HERITAGE</Text>
          <SelectDropdown
            items={BABY_HERITAGES}
            selectedKey={heritage}
            onSelect={key => { setHeritage(key); setShowHeritage(false); }}
            open={showHeritage}
            onToggle={() => { const n = !showHeritage; closeAll(); setShowHeritage(n); }}
          />

          <Text style={styles.cInputLabel}>STYLE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
            {BABY_STYLES.map(s => (
              <TouchableOpacity key={s.key} style={[styles.pBloodPill, babyStyle === s.key && styles.pBloodPillActive]} onPress={() => setBabyStyle(s.key)}>
                <Text style={[styles.pBloodPillText, babyStyle === s.key && styles.pBloodPillTextActive]}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.cInputLabel}>GENDER</Text>
          <View style={styles.pGenderRow}>
            {BABY_GENDERS.map(g => (
              <TouchableOpacity key={g.key} style={[styles.pGenderPill, babyGender === g.key && styles.pGenderPillActive]} onPress={() => setBabyGender(g.key)}>
                <Text style={[styles.pGenderPillText, babyGender === g.key && styles.pGenderPillTextActive]}>{g.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.cInputLabel}>WHAT ARE YOU LOOKING FOR?</Text>
          <View style={styles.pGenderRow}>
            {BABY_NAMETYPES.map(t => (
              <TouchableOpacity key={t.key} style={[styles.pGenderPill, nameType === t.key && styles.pGenderPillActive]} onPress={() => setNameType(t.key)}>
                <Text style={[styles.pGenderPillText, nameType === t.key && styles.pGenderPillTextActive]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.cInputLabel}>HOW MANY SUGGESTIONS?</Text>
          <View style={styles.pGenderRow}>
            {BABY_COUNTS.map(c => (
              <TouchableOpacity key={c.key} style={[styles.pGenderPill, babyCount === c.key && styles.pGenderPillActive]} onPress={() => setBabyCount(c.key)}>
                <Text style={[styles.pGenderPillText, babyCount === c.key && styles.pGenderPillTextActive]}>{c.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Calculate mode fields */}
      {mode === 'calculate' && (
        <View>
          <Text style={styles.cInputLabel}>NAMES TO EVALUATE (UP TO 3 CANDIDATES)</Text>
          <TextInput style={styles.cInput} value={cand1} onChangeText={setCand1}
            placeholder="First name" placeholderTextColor={TEXT2} autoCapitalize="words" />

          <TextInput style={[styles.cInput, { marginTop: 8 }]} value={cand2} onChangeText={setCand2}
            placeholder="First name (optional)" placeholderTextColor={TEXT2} autoCapitalize="words" />

          <TextInput style={[styles.cInput, { marginTop: 8 }]} value={cand3} onChangeText={setCand3}
            placeholder="First name (optional)" placeholderTextColor={TEXT2} autoCapitalize="words" />

          {/* Show number cards for entered candidates */}
          {[cand1, cand2, cand3].some(c => c.trim()) && lastName.trim() && (
            <View style={[styles.numGrid, { marginTop: 12 }]}>
              {[cand1, cand2, cand3].filter(c => c.trim()).map((c, i) => {
                const fullName = c.trim() + ' ' + lastName.trim();
                const val = calcNameValue(fullName);
                return (
                  <View key={i} style={[styles.numCard, iM(val) && styles.numCardMaster]}>
                    <Text style={[styles.numVal, iM(val) && styles.numValMaster]}>{val}</Text>
                    <Text style={styles.numLabel}>{c.trim()}</Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}

      {error ? <Text style={styles.cError}>{error}</Text> : null}

      {!started && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={mode === 'generate' ? handleGenerate : handleCalculate}>
          <Text style={styles.goBtnText}>{mode === 'generate' ? '✦  Generate Names  ✦' : '✦  Calculate These Names  ✦'}</Text>
        </TouchableOpacity>
      )}
      {started && !loading && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={() => { setStarted(false); setReading(''); }}>
          <Text style={styles.goBtnText}>✦  Start Over  ✦</Text>
        </TouchableOpacity>
      )}
      {loading && (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <ActivityIndicator color={GOLD} />
          <Text style={styles.loadingTxt}>{mode === 'generate' ? 'The oracle is choosing names…' : 'Evaluating numerological harmony…'}</Text>
        </View>
      )}
      {reading ? (
        <View style={{ marginTop: 20 }}>
          <View style={styles.divider}><Text style={styles.dividerText}>◆ ✦ ◆</Text></View>
          <OracleButtons text={reading} voiceGender={voiceGender} voiceVolume={voiceVolume} speaking={bnSpeaking} onSpeakingChange={setBnSpeaking} speakChunk={bnSpeakChunk} onChunkChange={setBnSpeakChunk} />
          <ReadingText text={reading} />
          <View style={styles.actionsWrap}>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                <Text style={styles.actionBtnIcon}>📤</Text>
                <Text style={styles.actionBtnText}>SHARE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
                <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handlePdf} disabled={pdfing}>
                {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
                <Text style={styles.actionBtnText}>PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
                {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
                <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleSave}>
                <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
                <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.offscreenCapture}>
            <OracleShareCard ref={imgRef} personName={lastName.trim() ? `The ${lastName.trim()} Family` : ''} quote={bestQuote(reading)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

// ── Cycles tab (Daily + Forecast + Pinnacles) ─────────────────

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function CyclesTab({ result, readingStyle, voiceGender, voiceVolume }) {
  const { name, dob, nums } = result;
  const { lp, d, m, y } = nums;
  const [subTab, setSubTab] = useState('daily');

  return (
    <View>
      <View style={styles.cSubRow}>
        <TouchableOpacity
          style={[styles.cSubBtn, subTab === 'daily' && styles.cSubBtnActive]}
          onPress={() => setSubTab('daily')}
        >
          <Text style={styles.cSubEmoji}>🌙</Text>
          <Text style={[styles.cSubText, subTab === 'daily' && styles.cSubTextActive]}>DAILY NUMBER</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.cSubBtn, subTab === 'pinnacles' && styles.cSubBtnActive]}
          onPress={() => setSubTab('pinnacles')}
        >
          <Text style={styles.cSubEmoji}>📈</Text>
          <Text style={[styles.cSubText, subTab === 'pinnacles' && styles.cSubTextActive]}>PINNACLES</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.cSubBtn, subTab === 'forecast' && styles.cSubBtnActive]}
          onPress={() => setSubTab('forecast')}
        >
          <Text style={styles.cSubEmoji}>📅</Text>
          <Text style={[styles.cSubText, subTab === 'forecast' && styles.cSubTextActive]}>FORECAST</Text>
        </TouchableOpacity>
      </View>

      {subTab === 'daily'     && <DailyPanel     name={name} dob={dob} lp={lp} d={d} m={m} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} />}
      {subTab === 'pinnacles' && <PinnaclesPanel name={name} dob={dob} lp={lp} d={d} m={m} y={y} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} />}
      {subTab === 'forecast'  && <ForecastPanel  name={name} dob={dob} lp={lp} d={d} m={m} readingStyle={readingStyle} voiceGender={voiceGender} voiceVolume={voiceVolume} />}
    </View>
  );
}

function DailyPanel({ name, dob, lp, d, m, readingStyle, voiceGender, voiceVolume }) {
  const [date, setDate] = useState(new Date());
  const [system, setSystem] = useState('chaldean');
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [dySpeaking, setDySpeaking] = useState(false);
  const [dySpeakChunk, setDySpeakChunk] = useState('');
  const [copying, setCopying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pdfing, setPdfing] = useState(false);

  const activeLp = system === 'chaldean' ? lp : calc(name, dob, 'pythagorean').lp;
  const yr = date.getFullYear();
  const mo = date.getMonth() + 1;
  const dy = date.getDate();
  const py = pYear(d, m, yr);
  const pm = pMonth(py, mo);
  const pd = pDay(py, mo, dy);
  const dateStr = date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  function prevDay() {
    const n = new Date(date);
    n.setDate(n.getDate() - 1);
    setDate(n);
    setStarted(false); setReading('');
  }
  function nextDay() {
    const n = new Date(date);
    n.setDate(n.getDate() + 1);
    setDate(n);
    setStarted(false); setReading('');
  }

  async function runReading() {
    setStarted(true);
    setLoading(true);
    try {
      const text = await fetchDailyReading(name, activeLp, py, pm, pd, dateStr, readingStyle);
      setReading(text);
    } catch (e) {
      setReading(oracleErrorText(e));
    } finally {
      setLoading(false);
    }
  }

  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);
  async function handleShare() {
    try { await Share.share({ message: `✦ Daily Number Reading ✦\n${dateStr}\n\n${reading}\n\n— Numeris Oracle` }); } catch {}
  }
  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, 'numeris-oracle-daily.png'); } catch {}
    setSavingImg(false);
  }
  async function handleCopy() {
    await Clipboard.setStringAsync(`✦ Daily Number Reading ✦\n${dateStr}\n\n${reading}`);
    setCopying(true);
    setTimeout(() => setCopying(false), 1800);
  }
  async function handleSave() {
    await saveReading({ name, dob, nums: { lp, d, m }, style: 'daily', text: `${dateStr}\n\n${reading}`, savedAt: new Date().toISOString() });
    setSaved(true);
  }
  async function handlePdf() {
    setPdfing(true);
    try {
      const html = `<html><body style="background:#05020d;color:#d4cae8;padding:32px;font-family:Georgia,serif;">
        <h1 style="color:#e8bf3a;text-align:center;font-size:20px;letter-spacing:4px;">✦ Daily Number Reading ✦</h1>
        <p style="text-align:center;color:#c49a32;">Reading for ${name} — ${dateStr}</p>
        <hr style="border-color:rgba(232,191,58,0.3);margin:20px 0;">
        <div style="color:#e8d080;line-height:1.8;white-space:pre-wrap;">${reading.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fce95a;">$1</strong>')}</div>
        <p style="text-align:center;color:#c49a32;margin-top:32px;font-size:12px;">— Numeris Oracle —</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch { Alert.alert('PDF Error', 'Could not generate PDF.'); }
    setPdfing(false);
  }

  const cards = [
    { label: 'Personal Year',  value: String(py) },
    { label: 'Personal Month', value: String(pm) },
    { label: 'Personal Day',   value: String(pd), highlight: true },
    { label: 'Life Path',      value: String(activeLp), master: iM(activeLp) },
  ];

  return (
    <View>
      {/* System selector */}
      <View style={styles.sysPillRow}>
        {SYSTEMS.map(s => (
          <TouchableOpacity key={s.key} style={[styles.sysPill, system === s.key && styles.sysPillActive]} onPress={() => { setSystem(s.key); setStarted(false); setReading(''); }}>
            <Text style={[styles.sysPillText, system === s.key && styles.sysPillTextActive]}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {/* Date navigator */}
      <View style={styles.eyeDateRow}>
        <TouchableOpacity onPress={prevDay} style={styles.eyeDateArrow}>
          <Text style={styles.eyeDateArrowText}>{'‹'}</Text>
        </TouchableOpacity>
        <View style={styles.eyeDateCenter}>
          <Text style={styles.eyeDateLabel}>DAILY NUMBER</Text>
          <Text style={styles.eyeDateText}>{dateStr}</Text>
        </View>
        <TouchableOpacity onPress={nextDay} style={styles.eyeDateArrow}>
          <Text style={styles.eyeDateArrowText}>{'›'}</Text>
        </TouchableOpacity>
      </View>

      {/* Personal Day hero */}
      <View style={styles.eyeHero}>
        <Text style={styles.eyeHeroNum}>{pd}</Text>
        <Text style={styles.eyeHeroLabel}>PERSONAL DAY NUMBER</Text>
      </View>

      {/* Number cards */}
      <View style={styles.numGrid}>
        {cards.map((c, i) => (
          <View key={i} style={[styles.numCard, (c.highlight || c.master) && styles.numCardMaster]}>
            <Text style={[styles.numVal, (c.highlight || c.master) && styles.numValMaster]}>{c.value}</Text>
            <Text style={styles.numLabel}>{c.label}</Text>
          </View>
        ))}
      </View>

      {!started && (
        <TouchableOpacity style={styles.goBtn} onPress={runReading}>
          <Text style={styles.goBtnText}>✦  What Does Today Hold?  ✦</Text>
        </TouchableOpacity>
      )}
      {started && !loading && (
        <TouchableOpacity style={styles.goBtn} onPress={() => { setStarted(false); setReading(''); }}>
          <Text style={styles.goBtnText}>✦  New Reading  ✦</Text>
        </TouchableOpacity>
      )}
      {loading && (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <ActivityIndicator color={GOLD} />
          <Text style={styles.loadingTxt}>Reading today's vibration…</Text>
        </View>
      )}
      {reading ? (
        <View style={{ marginTop: 20 }}>
          <View style={styles.divider}><Text style={styles.dividerText}>◆ ✦ ◆</Text></View>
          <OracleButtons text={reading} voiceGender={voiceGender} voiceVolume={voiceVolume} speaking={dySpeaking} onSpeakingChange={setDySpeaking} speakChunk={dySpeakChunk} onChunkChange={setDySpeakChunk} />
          <ReadingText text={reading} />
          <View style={styles.actionsWrap}>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                <Text style={styles.actionBtnIcon}>📤</Text>
                <Text style={styles.actionBtnText}>SHARE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
                <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handlePdf} disabled={pdfing}>
                {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
                <Text style={styles.actionBtnText}>PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
                {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
                <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleSave}>
                <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
                <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.offscreenCapture}>
            <OracleShareCard ref={imgRef} lpNum={String(lp)} personName={name.split(' ')[0]} quote={bestQuote(reading)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function ForecastPanel({ name, dob, lp, d, m, readingStyle, voiceGender, voiceVolume }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [system, setSystem] = useState('chaldean');
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [fSpeaking, setFSpeaking] = useState(false);
  const [fSpeakChunk, setFSpeakChunk] = useState('');
  const [copying, setCopying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pdfing, setPdfing] = useState(false);

  const activeLp = system === 'chaldean' ? lp : calc(name, dob, 'pythagorean').lp;
  const py = pYear(d, m, year);
  const curMo = now.getMonth() + 1;
  const curYr = now.getFullYear();
  const monthlyNums = MONTH_NAMES.map((_, i) => pMonth(py, i + 1));

  function prevYear() { setYear(y => y - 1); setStarted(false); setReading(''); }
  function nextYear() { setYear(y => y + 1); setStarted(false); setReading(''); }

  async function runReading() {
    setStarted(true);
    setLoading(true);
    try {
      const text = await fetchForecastReading(name, dob, activeLp, py, year, monthlyNums, readingStyle);
      setReading(text);
    } catch (e) {
      setReading(oracleErrorText(e));
    } finally {
      setLoading(false);
    }
  }

  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);
  async function handleShare() {
    try { await Share.share({ message: `✦ Forecast Reading ✦\n\n${reading}\n\n— Numeris Oracle` }); } catch {}
  }
  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, 'numeris-oracle-forecast.png'); } catch {}
    setSavingImg(false);
  }
  async function handleCopy() {
    await Clipboard.setStringAsync(`✦ Forecast Reading ✦\n\n${reading}`);
    setCopying(true);
    setTimeout(() => setCopying(false), 1800);
  }
  async function handleSave() {
    await saveReading({ name, dob, nums: { lp, d, m }, style: 'forecast', text: reading, savedAt: new Date().toISOString() });
    setSaved(true);
  }
  async function handlePdf() {
    setPdfing(true);
    try {
      const html = `<html><body style="background:#05020d;color:#d4cae8;padding:32px;font-family:Georgia,serif;">
        <h1 style="color:#e8bf3a;text-align:center;font-size:20px;letter-spacing:4px;">✦ Forecast Reading ✦</h1>
        <p style="text-align:center;color:#c49a32;">Reading for ${name}</p>
        <hr style="border-color:rgba(232,191,58,0.3);margin:20px 0;">
        <div style="color:#e8d080;line-height:1.8;white-space:pre-wrap;">${reading.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fce95a;">$1</strong>')}</div>
        <p style="text-align:center;color:#c49a32;margin-top:32px;font-size:12px;">— Numeris Oracle —</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch { Alert.alert('PDF Error', 'Could not generate PDF.'); }
    setPdfing(false);
  }

  return (
    <View>
      {/* System selector */}
      <View style={styles.sysPillRow}>
        {SYSTEMS.map(s => (
          <TouchableOpacity key={s.key} style={[styles.sysPill, system === s.key && styles.sysPillActive]} onPress={() => { setSystem(s.key); setStarted(false); setReading(''); }}>
            <Text style={[styles.sysPillText, system === s.key && styles.sysPillTextActive]}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {/* Year navigator */}
      <View style={styles.eyeDateRow}>
        <TouchableOpacity onPress={prevYear} style={styles.eyeDateArrow}>
          <Text style={styles.eyeDateArrowText}>‹</Text>
        </TouchableOpacity>
        <View style={styles.eyeDateCenter}>
          <Text style={styles.eyeDateLabel}>FORECAST YEAR</Text>
          <Text style={[styles.eyeDateText, { fontSize: 22, fontFamily: CINZEL, color: GOLD_LT }]}>{year}</Text>
        </View>
        <TouchableOpacity onPress={nextYear} style={styles.eyeDateArrow}>
          <Text style={styles.eyeDateArrowText}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Personal Year hero */}
      <View style={styles.eyeHero}>
        <Text style={styles.eyeHeroNum}>{py}</Text>
        <Text style={styles.eyeHeroLabel}>PERSONAL YEAR NUMBER</Text>
      </View>

      {/* Monthly grid */}
      <Text style={styles.cycSectionTitle}>✦ Monthly Numbers for {year}</Text>
      <View style={styles.cycMonthGrid}>
        {monthlyNums.map((n, i) => {
          const isCurrent = year === curYr && i + 1 === curMo;
          return (
            <View key={i} style={[styles.cycMonthCell, isCurrent && styles.cycMonthCellNow]}>
              <Text style={[styles.cycMonthNum, isCurrent && styles.cycMonthNumNow]}>{n}</Text>
              <Text style={[styles.cycMonthName, isCurrent && styles.cycMonthNameNow]}>
                {MONTH_NAMES[i]}{isCurrent ? ' ◆' : ''}
              </Text>
            </View>
          );
        })}
      </View>

      {!started && (
        <TouchableOpacity style={styles.goBtn} onPress={runReading}>
          <Text style={styles.goBtnText}>✦  Reveal My Year Ahead  ✦</Text>
        </TouchableOpacity>
      )}
      {started && !loading && (
        <TouchableOpacity style={styles.goBtn} onPress={() => { setStarted(false); setReading(''); }}>
          <Text style={styles.goBtnText}>✦  New Forecast  ✦</Text>
        </TouchableOpacity>
      )}
      {loading && (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <ActivityIndicator color={GOLD} />
          <Text style={styles.loadingTxt}>Charting the year ahead…</Text>
        </View>
      )}
      {reading ? (
        <View style={{ marginTop: 20 }}>
          <View style={styles.divider}><Text style={styles.dividerText}>◆ ✦ ◆</Text></View>
          <OracleButtons text={reading} voiceGender={voiceGender} voiceVolume={voiceVolume} speaking={fSpeaking} onSpeakingChange={setFSpeaking} speakChunk={fSpeakChunk} onChunkChange={setFSpeakChunk} />
          <ReadingText text={reading} />
          <View style={styles.actionsWrap}>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                <Text style={styles.actionBtnIcon}>📤</Text>
                <Text style={styles.actionBtnText}>SHARE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
                <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handlePdf} disabled={pdfing}>
                {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
                <Text style={styles.actionBtnText}>PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
                {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
                <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleSave}>
                <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
                <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.offscreenCapture}>
            <OracleShareCard ref={imgRef} lpNum={String(lp)} personName={name.split(' ')[0]} quote={bestQuote(reading)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function PinnaclesPanel({ name, dob, lp, d, m, y, readingStyle, voiceGender, voiceVolume }) {
  const [system, setSystem] = useState('chaldean');
  const activeLp = system === 'chaldean' ? lp : calc(name, dob, 'pythagorean').lp;
  const { pins, chal, fe } = calcCycles(d, m, y, activeLp);
  const age = new Date().getFullYear() - y;
  const ages = [`Birth–${fe}`, `${fe + 1}–${fe + 9}`, `${fe + 10}–${fe + 18}`, `${fe + 19}+`];

  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [pSpeaking, setPSpeaking] = useState(false);
  const [pSpeakChunk, setPSpeakChunk] = useState('');
  const [copying, setCopying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pdfing, setPdfing] = useState(false);

  async function runReading() {
    setStarted(true);
    setLoading(true);
    try {
      const text = await fetchPinnaclesReading(name, dob, activeLp, age, pins, chal, ages, readingStyle);
      setReading(text);
    } catch (e) {
      setReading(oracleErrorText(e));
    } finally {
      setLoading(false);
    }
  }

  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);
  async function handleShare() {
    try { await Share.share({ message: `✦ Pinnacles Reading ✦\n\n${reading}\n\n— Numeris Oracle` }); } catch {}
  }
  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, 'numeris-oracle-pinnacles.png'); } catch {}
    setSavingImg(false);
  }
  async function handleCopy() {
    await Clipboard.setStringAsync(`✦ Pinnacles Reading ✦\n\n${reading}`);
    setCopying(true);
    setTimeout(() => setCopying(false), 1800);
  }
  async function handleSave() {
    await saveReading({ name, dob, nums: { lp, d, m, y }, style: 'pinnacles', text: reading, savedAt: new Date().toISOString() });
    setSaved(true);
  }
  async function handlePdf() {
    setPdfing(true);
    try {
      const html = `<html><body style="background:#05020d;color:#d4cae8;padding:32px;font-family:Georgia,serif;">
        <h1 style="color:#e8bf3a;text-align:center;font-size:20px;letter-spacing:4px;">✦ Pinnacles Reading ✦</h1>
        <p style="text-align:center;color:#c49a32;">Reading for ${name}</p>
        <hr style="border-color:rgba(232,191,58,0.3);margin:20px 0;">
        <div style="color:#e8d080;line-height:1.8;white-space:pre-wrap;">${reading.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fce95a;">$1</strong>')}</div>
        <p style="text-align:center;color:#c49a32;margin-top:32px;font-size:12px;">— Numeris Oracle —</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch { Alert.alert('PDF Error', 'Could not generate PDF.'); }
    setPdfing(false);
  }

  return (
    <View>
      {/* System selector */}
      <View style={styles.sysPillRow}>
        {SYSTEMS.map(s => (
          <TouchableOpacity key={s.key} style={[styles.sysPill, system === s.key && styles.sysPillActive]} onPress={() => { setSystem(s.key); setStarted(false); setReading(''); }}>
            <Text style={[styles.sysPillText, system === s.key && styles.sysPillTextActive]}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {/* Pinnacle cards — single bordered row with internal dividers, matching web */}
      <Text style={styles.cycSectionTitle}>✦ Pinnacle Numbers</Text>
      <View style={styles.cycPinBorder}>
        {pins.map((p, i) => {
          const isNow = age >= [0, fe + 1, fe + 10, fe + 19][i] && age <= [fe, fe + 9, fe + 18, 999][i];
          return (
            <View key={i} style={[styles.cycPinCell, i < 3 && styles.cycPinCellDivider, isNow && styles.cycPinCellNow]}>
              <Text style={[styles.cycPinNum, isNow && { color: GOLD }]}>{p}</Text>
              <Text style={styles.cycPinAge}>{ages[i]}</Text>
              <Text style={styles.cycPinLbl}>Pinnacle {i + 1}</Text>
            </View>
          );
        })}
      </View>

      {/* Challenge cards — same bordered row style */}
      <Text style={[styles.cycSectionTitle, { marginTop: 20 }]}>✦ Challenge Numbers</Text>
      <View style={styles.cycPinBorder}>
        {chal.map((c, i) => (
          <View key={i} style={[styles.cycPinCell, i < 3 && styles.cycPinCellDivider]}>
            <Text style={styles.cycChalNum}>{c}</Text>
            <Text style={styles.cycPinAge}>{ages[i]}</Text>
            <Text style={styles.cycPinLbl}>Challenge {i + 1}</Text>
          </View>
        ))}
      </View>

      {!started && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 22 }]} onPress={runReading}>
          <Text style={styles.goBtnText}>✦  Reveal My Life Chapters  ✦</Text>
        </TouchableOpacity>
      )}
      {started && !loading && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 22 }]} onPress={() => { setStarted(false); setReading(''); }}>
          <Text style={styles.goBtnText}>✦  New Reading  ✦</Text>
        </TouchableOpacity>
      )}
      {loading && (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <ActivityIndicator color={GOLD} />
          <Text style={styles.loadingTxt}>Reading the soul chapters…</Text>
        </View>
      )}
      {reading ? (
        <View style={{ marginTop: 20 }}>
          <View style={styles.divider}><Text style={styles.dividerText}>◆ ✦ ◆</Text></View>
          <OracleButtons text={reading} voiceGender={voiceGender} voiceVolume={voiceVolume} speaking={pSpeaking} onSpeakingChange={setPSpeaking} speakChunk={pSpeakChunk} onChunkChange={setPSpeakChunk} />
          <ReadingText text={reading} />
          <View style={styles.actionsWrap}>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                <Text style={styles.actionBtnIcon}>📤</Text>
                <Text style={styles.actionBtnText}>SHARE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
                <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handlePdf} disabled={pdfing}>
                {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
                <Text style={styles.actionBtnText}>PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
                {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
                <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleSave}>
                <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
                <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.offscreenCapture}>
            <OracleShareCard ref={imgRef} lpNum={String(lp)} personName={name.split(' ')[0]} quote={bestQuote(reading)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

// ── The Eye tab (Daily Oracle) ─────────────────────────────────

function EyeTab({ result, readingStyle, voiceGender, voiceVolume }) {
  const { name, nums } = result;
  const { lp, d, m } = nums;

  // ── Date state ──
  const [date, setDate] = useState(new Date());
  const [question, setQuestion] = useState('');
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [speakChunk, setSpeakChunk] = useState('');
  const [copying, setCopying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pdfing, setPdfing] = useState(false);

  // ── Phase: idle | charging | revealing | result ──
  const [phase, setPhase] = useState('idle');
  const [crisis, setCrisis] = useState(false);

  // ── Animated values ──
  const glowAnim = useRef(new Animated.Value(0)).current;       // 0→1 charge progress
  const flashAnim = useRef(new Animated.Value(0)).current;       // white flash opacity
  const progressAnim = useRef(new Animated.Value(0)).current;    // hold bar width
  const matrixOpacity = useRef(new Animated.Value(0)).current;   // matrix rain opacity
  const resultOpacity = useRef(new Animated.Value(0)).current;   // result fade in
  const instructionOpacity = useRef(new Animated.Value(1)).current;
  const waitingOpacity = useRef(new Animated.Value(0)).current;

  // ── Hold tracking ──
  const holdTimer = useRef(null);
  const holdStart = useRef(0);
  const chargeFrame = useRef(null);
  const hapticInterval = useRef(null);
  const HOLD_TIME = 2800;

  // ── Matrix rain state ──
  const MATRIX_CHARS = '0123456789IIIVVVIVIIVIIIIXX'.split('');
  const MATRIX_COLS = 18;
  const MATRIX_ROWS = 14;
  const [matrixDrops, setMatrixDrops] = useState([]);
  const matrixTimer = useRef(null);

  // ── Numerology calculations ──
  const yr = date.getFullYear();
  const mo = date.getMonth() + 1;
  const dy = date.getDate();
  const py = pYear(d, m, yr);
  const pm = pMonth(py, mo);
  const pd = pDay(py, mo, dy);
  const dateStr = date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  // ── Cleanup on unmount ──
  useEffect(() => {
    return () => {
      if (holdTimer.current) clearTimeout(holdTimer.current);
      if (chargeFrame.current) cancelAnimationFrame(chargeFrame.current);
      if (hapticInterval.current) clearInterval(hapticInterval.current);
      if (matrixTimer.current) clearInterval(matrixTimer.current);
    };
  }, []);

  // ── Date navigation ──
  function prevDay() {
    const n = new Date(date);
    n.setDate(n.getDate() - 1);
    setDate(n);
    resetToIdle();
  }
  function nextDay() {
    const n = new Date(date);
    n.setDate(n.getDate() + 1);
    setDate(n);
    resetToIdle();
  }

  function resetToIdle() {
    setPhase('idle');
    setReading('');
    setCrisis(false);
    setLoading(false);
    glowAnim.setValue(0);
    flashAnim.setValue(0);
    progressAnim.setValue(0);
    matrixOpacity.setValue(0);
    resultOpacity.setValue(0);
    instructionOpacity.setValue(1);
    waitingOpacity.setValue(0);
    setMatrixDrops([]);
    if (holdTimer.current) clearTimeout(holdTimer.current);
    if (chargeFrame.current) cancelAnimationFrame(chargeFrame.current);
    if (hapticInterval.current) clearInterval(hapticInterval.current);
    if (matrixTimer.current) clearInterval(matrixTimer.current);
  }

  // ── Glow color interpolation: blue → red → gold ──
  const glowColor = glowAnim.interpolate({
    inputRange: [0, 0.4, 0.7, 1],
    outputRange: ['rgba(115,191,251,0.28)', 'rgba(230,46,58,0.32)', 'rgba(255,200,48,0.36)', 'rgba(255,200,48,0.45)'],
  });

  // ── Hold bar color ──
  const barColor = glowAnim.interpolate({
    inputRange: [0, 0.4, 0.7, 1],
    outputRange: ['#73bffb', '#e62e3a', '#ffc830', '#ffc830'],
  });

  // ── Charging loop ──
  function startChargeLoop() {
    holdStart.current = Date.now();
    function tick() {
      const elapsed = Date.now() - holdStart.current;
      const prog = Math.min(elapsed / HOLD_TIME, 1);
      glowAnim.setValue(prog);
      progressAnim.setValue(prog);
      if (prog >= 1) {
        doReveal();
        return;
      }
      chargeFrame.current = requestAnimationFrame(tick);
    }
    chargeFrame.current = requestAnimationFrame(tick);
  }

  // ── Haptic escalation ──
  function startHaptics() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    let count = 0;
    hapticInterval.current = setInterval(() => {
      count++;
      const elapsed = Date.now() - holdStart.current;
      const prog = elapsed / HOLD_TIME;
      if (prog < 0.25) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else if (prog < 0.5) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } else if (prog < 0.75) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        // Double tap feel at high charge
        setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 40);
      }
    }, 280);
  }

  // ── Press handlers ──
  function onPressIn() {
    if (phase !== 'idle') return;
    setPhase('charging');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.timing(instructionOpacity, { toValue: 0, duration: 300, useNativeDriver: true }).start();
    startChargeLoop();
    startHaptics();
  }

  function onPressOut() {
    if (phase !== 'charging') return;
    // Released too early — reset
    if (chargeFrame.current) cancelAnimationFrame(chargeFrame.current);
    if (hapticInterval.current) clearInterval(hapticInterval.current);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPhase('idle');
    Animated.parallel([
      Animated.timing(glowAnim, { toValue: 0, duration: 400, useNativeDriver: false }),
      Animated.timing(progressAnim, { toValue: 0, duration: 400, useNativeDriver: false }),
      Animated.timing(instructionOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }

  // ── Reveal sequence ──
  function doReveal() {
    if (chargeFrame.current) cancelAnimationFrame(chargeFrame.current);
    if (hapticInterval.current) clearInterval(hapticInterval.current);
    setPhase('revealing');

    // Big haptic burst
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 100);
    setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 220);

    // White flash
    flashAnim.setValue(1);
    Animated.timing(flashAnim, { toValue: 0, duration: 800, useNativeDriver: true }).start();

    // Fade glow down slowly
    Animated.timing(glowAnim, { toValue: 0.2, duration: 1200, useNativeDriver: false }).start();
    Animated.timing(progressAnim, { toValue: 0, duration: 600, useNativeDriver: false }).start();

    // Show matrix rain
    startMatrixRain();
    Animated.timing(matrixOpacity, { toValue: 1, duration: 400, useNativeDriver: true }).start();

    // Show waiting message
    Animated.timing(waitingOpacity, { toValue: 1, duration: 600, useNativeDriver: true }).start();

    // Fetch the reading
    runReading();
  }

  // ── Matrix rain ──
  function startMatrixRain() {
    const cols = [];
    for (let c = 0; c < MATRIX_COLS; c++) {
      cols.push({ col: c, row: -Math.floor(Math.random() * 6), char: MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)], opacity: 0.3 + Math.random() * 0.7 });
    }
    setMatrixDrops(cols);

    matrixTimer.current = setInterval(() => {
      setMatrixDrops(prev => prev.map(drop => {
        let nextRow = drop.row + 1;
        if (nextRow > MATRIX_ROWS) nextRow = -Math.floor(Math.random() * 4);
        return {
          ...drop,
          row: nextRow,
          char: MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)],
          opacity: 0.2 + Math.random() * 0.8,
        };
      }));
    }, 120);
  }

  function stopMatrixRain() {
    if (matrixTimer.current) clearInterval(matrixTimer.current);
    Animated.timing(matrixOpacity, { toValue: 0, duration: 600, useNativeDriver: true }).start();
  }

  // ── Fetch reading ──
  async function runReading() {
    if (hasCrisis(question.trim())) {
      setCrisis(true);
      stopMatrixRain();
      Animated.timing(waitingOpacity, { toValue: 0, duration: 400, useNativeDriver: true }).start();
      Animated.timing(glowAnim, { toValue: 0, duration: 600, useNativeDriver: false }).start();
      setPhase('result');
      Animated.timing(resultOpacity, { toValue: 1, duration: 800, useNativeDriver: true }).start();
      return;
    }
    setLoading(true);
    try {
      const text = await fetchDailyReading(name, lp, py, pm, pd, dateStr, readingStyle, question.trim());
      setReading(text);
    } catch (e) {
      setReading(oracleErrorText(e));
    } finally {
      setLoading(false);
      // Stop matrix, show result
      stopMatrixRain();
      Animated.timing(waitingOpacity, { toValue: 0, duration: 400, useNativeDriver: true }).start();
      Animated.timing(glowAnim, { toValue: 0, duration: 600, useNativeDriver: false }).start();
      setPhase('result');
      Animated.timing(resultOpacity, { toValue: 1, duration: 800, useNativeDriver: true }).start();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }

  const imgRef = useRef(null);
  const [savingImg, setSavingImg] = useState(false);
  async function handleShare() {
    try { await Share.share({ message: `✦ Oracle Eye Reading ✦\n\n${reading}\n\n— Numeris Oracle` }); } catch {}
  }
  async function handleSaveImage() {
    setSavingImg(true);
    try { await captureAndShareImage(imgRef, 'numeris-oracle-eye.png'); } catch {}
    setSavingImg(false);
  }
  async function handleCopy() {
    await Clipboard.setStringAsync(`✦ Oracle Eye Reading ✦\n\n${reading}`);
    setCopying(true);
    setTimeout(() => setCopying(false), 1800);
  }
  async function handleSave() {
    await saveReading({ name, dob: result.dob, nums, style: 'eye-oracle', text: reading, savedAt: new Date().toISOString() });
    setSaved(true);
  }
  async function handlePdf() {
    setPdfing(true);
    try {
      const html = `<html><body style="background:#05020d;color:#d4cae8;padding:32px;font-family:Georgia,serif;">
        <h1 style="color:#e8bf3a;text-align:center;font-size:20px;letter-spacing:4px;">✦ Oracle Eye Reading ✦</h1>
        <p style="text-align:center;color:#c49a32;">Reading for ${name}</p>
        <hr style="border-color:rgba(232,191,58,0.3);margin:20px 0;">
        <div style="color:#e8d080;line-height:1.8;white-space:pre-wrap;">${reading.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fce95a;">$1</strong>')}</div>
        <p style="text-align:center;color:#c49a32;margin-top:32px;font-size:12px;">— Numeris Oracle —</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
    } catch { Alert.alert('PDF Error', 'Could not generate PDF.'); }
    setPdfing(false);
  }

  // ── Render matrix drops ──
  function renderMatrixRain() {
    const cellW = (SW - 40) / MATRIX_COLS;
    const cellH = 22;
    return (
      <Animated.View style={[styles.eyeMatrixWrap, { opacity: matrixOpacity }]} pointerEvents="none">
        {matrixDrops.map((drop, i) => {
          if (drop.row < 0 || drop.row >= MATRIX_ROWS) return null;
          return (
            <Text
              key={i}
              style={[styles.eyeMatrixChar, {
                left: drop.col * cellW,
                top: drop.row * cellH,
                opacity: drop.opacity,
                color: drop.opacity > 0.7 ? GOLD_LT : GOLD_DIM,
              }]}
            >
              {drop.char}
            </Text>
          );
        })}
      </Animated.View>
    );
  }

  return (
    <View>
      {/* Oracle's Eye landing title */}
      <Text style={styles.readingTitle}>✦  THE ORACLE'S EYE  ✦</Text>
      <Text style={[styles.essence, { marginBottom: 12 }]}>What the Oracle sees, it speaks without judgment</Text>

      {/* Date navigator */}
      <View style={styles.eyeDateRow}>
        <TouchableOpacity onPress={prevDay} style={styles.eyeDateArrow}>
          <Text style={styles.eyeDateArrowText}>{'‹'}</Text>
        </TouchableOpacity>
        <View style={styles.eyeDateCenter}>
          <Text style={styles.eyeDateLabel}>ORACLE DATE</Text>
          <Text style={styles.eyeDateText}>{dateStr}</Text>
        </View>
        <TouchableOpacity onPress={nextDay} style={styles.eyeDateArrow}>
          <Text style={styles.eyeDateArrowText}>{'›'}</Text>
        </TouchableOpacity>
      </View>

      {/* Question input */}
      {phase === 'idle' && (
        <View style={styles.eyeQuestionWrap}>
          <Text style={styles.eyeQuestionLabel}>YOUR QUESTION</Text>
          <TextInput
            style={styles.eyeQuestionInput}
            placeholder="Ask a question with a clear answer... What the Oracle sees, it will speak."
            placeholderTextColor="rgba(212,175,55,0.3)"
            value={question}
            onChangeText={setQuestion}
            multiline
            maxLength={200}
          />
        </View>
      )}

      {/* Crystal ball area */}
      <View style={styles.eyeBallContainer}>
        {/* Glow layers behind the ball */}
        <Animated.View style={[styles.eyeGlowOuter, { backgroundColor: glowColor, opacity: glowAnim }]} pointerEvents="none" />
        <Animated.View style={[styles.eyeGlowInner, {
          opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] }),
        }]} pointerEvents="none" />

        {/* Crystal ball image — pressable */}
        <Pressable onPressIn={onPressIn} onPressOut={onPressOut} disabled={phase !== 'idle'}>
          <Image
            source={{ uri: 'https://pub-bbccbdcd2ee2449bb09318b5ecaed2c0.r2.dev/oracle-ball.jpg' }}
            style={styles.eyeBallImage}
            resizeMode="contain"
          />
        </Pressable>

        {/* White flash overlay */}
        <Animated.View style={[styles.eyeFlash, { opacity: flashAnim }]} pointerEvents="none" />
      </View>

      {/* Instruction text */}
      <Animated.View style={[styles.eyeInstructionWrap, { opacity: instructionOpacity }]}>
        {phase === 'idle' && (
          <Text style={styles.eyeInstructionText}>◆ Press & hold the crystal ball for 3 seconds ◆</Text>
        )}
      </Animated.View>

      {/* Hold progress bar */}
      {(phase === 'charging' || phase === 'revealing') && (
        <View style={styles.eyeHoldBarTrack}>
          <Animated.View style={[styles.eyeHoldBarFill, {
            width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
            backgroundColor: barColor,
          }]} />
        </View>
      )}

      {/* Waiting message */}
      <Animated.View style={[styles.eyeWaitingWrap, { opacity: waitingOpacity }]} pointerEvents="none">
        <Text style={styles.eyeWaitingText}>The Oracle is channeling...</Text>
        <ActivityIndicator color={GOLD} size="small" style={{ marginTop: 12 }} />
      </Animated.View>

      {/* Matrix rain overlay */}
      {(phase === 'revealing' || (phase === 'result' && loading)) && renderMatrixRain()}

      {/* Number cards — shown in idle */}
      {phase === 'idle' && (
        <View style={[styles.numGrid, { marginTop: 16 }]}>
          {[
            { label: 'Personal Year',  value: String(py) },
            { label: 'Personal Month', value: String(pm) },
            { label: 'Personal Day',   value: String(pd), highlight: true },
            { label: 'Life Path',      value: String(lp) },
          ].map((c, i) => (
            <View key={i} style={[styles.numCard, c.highlight && styles.numCardMaster]}>
              <Text style={[styles.numVal, c.highlight && styles.numValMaster]}>{c.value}</Text>
              <Text style={styles.numLabel}>{c.label}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Result phase */}
      {phase === 'result' && (
        <Animated.View style={{ opacity: resultOpacity }}>
          <View style={styles.divider}><Text style={styles.dividerText}>{'◆'} {'✦'} {'◆'}</Text></View>

          {/* Show the question if one was asked */}
          {question.trim() !== '' && (
            <Text style={styles.eyeQuestionDisplay}>"{question.trim()}"</Text>
          )}

          {crisis ? <CrisisCard /> : <>
          {/* Oracle voice buttons */}
          {reading ? (
            <OracleButtons
              text={reading}
              voiceGender={voiceGender}
              voiceVolume={voiceVolume}
              speaking={speaking}
              onSpeakingChange={setSpeaking}
              speakChunk={speakChunk}
              onChunkChange={setSpeakChunk}
            />
          ) : null}

          <ReadingText text={reading} />
          </>}

          {reading ? <View style={styles.actionsWrap}>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                <Text style={styles.actionBtnIcon}>📤</Text>
                <Text style={styles.actionBtnText}>SHARE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                <Text style={styles.actionBtnIcon}>{copying ? '✓' : '📋'}</Text>
                <Text style={styles.actionBtnText}>{copying ? 'COPIED!' : 'COPY TEXT'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, pdfing && { opacity: 0.5 }]} onPress={handlePdf} disabled={pdfing}>
                {pdfing ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>📄</Text>}
                <Text style={styles.actionBtnText}>PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, savingImg && { opacity: 0.5 }]} onPress={handleSaveImage} disabled={savingImg}>
                {savingImg ? <ActivityIndicator color={GOLD} size="small" /> : <Text style={styles.actionBtnIcon}>🖼️</Text>}
                <Text style={styles.actionBtnText}>SAVE IMAGE</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWide, saved && styles.actionBtnSaved]} onPress={handleSave}>
                <Text style={styles.actionBtnIcon}>{saved ? '✦' : '📖'}</Text>
                <Text style={styles.actionBtnText}>{saved ? 'SAVED ✦' : 'SAVE READING'}</Text>
              </TouchableOpacity>
            </View>
          </View> : null}

          {reading && <View style={styles.offscreenCapture}>
            <OracleShareCard ref={imgRef} lpNum={String(lp)} personName={name.split(' ')[0]} quote={bestQuote(reading)} />
          </View>}

          <TouchableOpacity style={[styles.goBtn, { marginTop: 24 }]} onPress={() => { stopOracle(); setSpeaking(false); setSpeakChunk(''); resetToIdle(); setQuestion(''); }}>
            <Text style={styles.goBtnText}>{'✦'}  Ask Again  {'✦'}</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}

// ── Saved Readings tab ─────────────────────────────────────────

function SavedTab({ onLoadReading }) {
  const [saved, setSaved] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadSavedReadings().then(list => { setSaved(list); setLoaded(true); });
  }, []);

  async function handleDelete(id) {
    await removeSavedReading(id);
    setSaved(await loadSavedReadings());
  }

  if (!loaded) return <View style={{ alignItems: 'center', paddingTop: 40 }}><ActivityIndicator color={GOLD} /></View>;

  if (!saved.length) return (
    <View style={styles.comingSoon}>
      <Text style={styles.comingSoonMark}>📘</Text>
      <Text style={styles.comingSoonLabel}>No saved readings yet</Text>
      <Text style={styles.comingSoonSub}>After any reading completes, tap "Save Reading" to add it here</Text>
    </View>
  );

  const STYLE_ICONS = { mystical: '🔮', balanced: '⚖️', raw: '🔥', plain: '✨' };

  return (
    <View>
      <Text style={styles.readingTitle}>✦  YOUR SAVED READINGS  ✦</Text>
      <Text style={[styles.essence, { marginBottom: 16 }]}>{saved.length} saved reading{saved.length !== 1 ? 's' : ''}</Text>
      {saved.map(entry => {
        const date = new Date(entry.savedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const born = new Date(entry.dob + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        return (
          <View key={entry.id} style={styles.savedCard}>
            <View style={styles.savedCardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.savedName}>{entry.name}</Text>
                <Text style={styles.savedDob}>{born}</Text>
              </View>
              <Text style={styles.savedIcon}>{STYLE_ICONS[entry.style] || '✦'}</Text>
            </View>
            <Text style={styles.savedDate}>Saved {date}</Text>
            <Text style={styles.savedPreview} numberOfLines={2}>
              {entry.text.replace(/\*\*/g, '').trim()}
            </Text>
            <View style={styles.savedActions}>
              <TouchableOpacity style={styles.savedLoadBtn} onPress={() => onLoadReading(entry)}>
                <Text style={styles.savedLoadText}>LOAD READING</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.savedDeleteBtn} onPress={() => handleDelete(entry.id)}>
                <Text style={styles.savedDeleteText}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
    </View>
  );
}

// ── No reading yet ─────────────────────────────────────────────

function NoReadingTab({ onTab }) {
  return (
    <View style={styles.comingSoon}>
      <Text style={styles.comingSoonMark}>✦</Text>
      <Text style={styles.comingSoonLabel}>No Reading Loaded</Text>
      <Text style={styles.comingSoonSub}>Go to Profiles to begin</Text>
      <TouchableOpacity onPress={onTab} style={[styles.goBtn, { marginTop: 28, paddingHorizontal: 32 }]}>
        <Text style={styles.goBtnText}>✦  Open Profiles  ✦</Text>
      </TouchableOpacity>
    </View>
  );
}

// ── Guide Tab ─────────────────────────────────────────────────

function GuideSection({ title, intro, children }) {
  return (
    <View style={styles.guideSect}>
      <Text style={styles.guideSectHead}>{title}</Text>
      {intro ? <Text style={styles.guideSectIntro}>{intro}</Text> : null}
      {children}
    </View>
  );
}

function GuideCard({ icon, name, desc, subs }) {
  return (
    <View style={styles.guideCard}>
      <View style={styles.guideCardHead}>
        <Text style={styles.guideCardIcon}>{icon}</Text>
        <Text style={styles.guideCardName}>{name}</Text>
      </View>
      <Text style={styles.guideCardDesc}>{desc}</Text>
      {subs && subs.map((s, i) => (
        <View key={i} style={styles.guideSub}>
          <Text style={styles.guideSubHead}>{s.head}</Text>
          <Text style={styles.guideSubBody}>{s.body}</Text>
        </View>
      ))}
    </View>
  );
}

function GuideTab() {
  const PYT_IMG = `${R2}/pythagorean-example.png`;
  const CHA_IMG = `${R2}/chaldean-example.png`;
  const [zoomImg, setZoomImg] = useState(null);
  return (
    <View style={{ paddingHorizontal: 20, paddingBottom: 40 }}>

      {/* Reading Styles */}
      <GuideSection title="Reading Styles" intro="Before every reading, you choose how you want the oracle to speak. The four styles deliver the same insight — the same numbers, the same truth — through a different voice. There is no wrong choice. Pick the one that matches where you are right now.">
        <View style={styles.guideStyleGrid}>
          {[
            { icon: '🔮', name: 'Mystical', body: 'Rich in symbolism, archetype, and spiritual depth. The oracle speaks in the language of energy and ancient wisdom. You feel the reading as much as you understand it.', best: 'You are drawn to the mystical and want to experience the numbers as living forces.' },
            { icon: '⚖️', name: 'Balanced', body: 'A blend of the intuitive and the practical. The oracle honors both the sacred nature of numbers and the reality of your daily life. Recommended for most readings.', best: 'You want spiritual depth without losing your footing in the practical world.' },
            { icon: '🔥', name: 'Raw Truth', body: 'No softening, no poetry. The oracle delivers what it sees with directness and clarity — including what you may not want to hear. Honest, sharp, and unfiltered.', best: 'You are ready for truth over comfort and want the oracle to hold nothing back.' },
            { icon: '💡', name: 'Plain & Clear', body: 'Straightforward language, clear explanations. The oracle translates numerological insight into everyday terms with no mystique and no metaphor.', best: 'You are new to numerology or simply prefer direct, practical answers.' },
          ].map((s, i) => (
            <View key={i} style={styles.guideStyleCard}>
              <Text style={styles.guideStyleIcon}>{s.icon}</Text>
              <Text style={styles.guideStyleName}>{s.name}</Text>
              <Text style={styles.guideStyleBody}>{s.body}</Text>
              <Text style={styles.guideStyleBest}>Best when: {s.best}</Text>
            </View>
          ))}
        </View>
      </GuideSection>

      {/* Full Report */}
      <GuideSection title="Full Report">
        <GuideCard icon="📜" name="Full Report"
          desc="Your complete numerological blueprint. Enter your birth name and date of birth to receive your five core numbers — the foundational energies that shape who you are, how you move through the world, and what you are here to do. Available in Pythagorean (Western) or Chaldean (Ancient) system."
          subs={[
            { head: 'Life Path',      body: "Your soul's purpose — the central lesson and journey you are here to walk in this lifetime. Derived from your date of birth." },
            { head: 'Expression',     body: 'Your natural gifts, talents, and highest potential. Derived from the full letters of your birth name.' },
            { head: 'Soul Urge',      body: 'What truly drives and motivates you beneath the surface — your deepest desires, often unseen by others. Derived from the vowels in your name.' },
            { head: 'Personality',    body: 'How the world perceives and experiences you — the outer impression you project. Derived from the consonants in your name.' },
            { head: 'Birthday Number', body: 'A unique gift or talent you carry into this lifetime, added to your path by the specific day you were born.' },
          ]} />
      </GuideSection>

      {/* Compatibility */}
      <GuideSection title="Compatibility">
        <GuideCard icon="💫" name="Compatibility" desc="Place two profiles side by side to reveal the numerological energy between them. See where you naturally align, where you complement each other, and where friction may arise. Works for romantic partners, friendships, family, and creative collaborators." />
        <GuideCard icon="🔮" name="Discover" desc="Not just whether you are compatible — but why you are together. The oracle identifies the type of soul connection you share: karmic, romantic, creative, or transformational. Understand the deeper purpose and lesson woven into this bond." />
      </GuideSection>

      {/* Tarot */}
      <GuideSection title="Tarot" intro="All three spreads draw from a full 78-card deck, shuffled fresh for each reading. The cards work invisibly — you receive the insight, not a list of card names. Choose your spread based on the depth of the question you are bringing.">
        <GuideCard icon="🃏" name="3-Card Spread — Past · Present · Future" desc="A clear, direct lens on one focused question. Three cards reveal where you have been, where you stand now, and where you are heading. Fast, precise, and complete. Best for direct questions, decisions, and short-term clarity." />
        <GuideCard icon="🃏" name="5-Card Spread — Situation · Hidden · Helps · Hinders · Outcome" desc="Adds depth beneath the surface. Hidden forces, inner blocks, and what is working for and against you are all brought into the light. Best for emotional questions, relationships, and situations with hidden layers." />
        <GuideCard icon="🃏" name="Celtic Cross — 10 Cards · The Complete Picture" desc="The most comprehensive spread in the tarot tradition. Root causes, hidden fears, external forces, and the final outcome — fully illuminated. Use this for major life decisions, complex situations, or when you feel truly stuck and need the full landscape." />
      </GuideSection>

      {/* The Eye */}
      <GuideSection title="The Eye">
        <GuideCard icon="👁" name="Oracle's Eye" desc="The Eye is a crystal ball reading. Hold your question in your mind, gaze into the Eye, and receive a direct psychic impression. No numbers, no cards — pure oracle vision. Ask what you need to know. The Eye sees." />
      </GuideSection>

      {/* Cycles */}
      <GuideSection title="Cycles" intro="Numerology is not static — it moves through time. Your personal numbers shift by the day, month, and year, creating seasons of energy that you can learn to navigate with intention.">
        <GuideCard icon="🌙" name="Daily Number" desc="Your personal number for today, this month, and this year. Understand the specific energy currently flowing through your life so you can move with it rather than against it." />
        <GuideCard icon="📈" name="Pinnacles" desc="The four major chapters of your lifetime, each governed by a different pinnacle number. See the larger arc of your life's story, what each phase is calling you toward, and exactly when each one begins and ends." />
        <GuideCard icon="📅" name="Forecast" desc="A detailed map of what lies ahead — month by month and year by year. Know the energetic weather of any period before you step into it so you can plan, prepare, and move with the current." />
      </GuideSection>

      {/* Ancestry */}
      <GuideSection title="Ancestry" intro="You did not arrive here empty. Your numerological chart carries echoes of lives lived before and the energetic imprint of the lineage that made you.">
        <GuideCard icon="🌀" name="Past Life" desc="Your name and birth data carry the imprint of past life patterns still active in your current experience — gifts brought forward, debts still being resolved, lessons still in motion. This reading illuminates what you are carrying from before." />
        <GuideCard icon="🩸" name="Bloodline" desc="The lineage you were born into leaves a numerological mark. This reading explores the energetic inheritance running through your bloodline — ancestral strengths, recurring patterns, and the thread of karma woven through your family line across generations." />
      </GuideSection>

      {/* Names */}
      <GuideSection title="Names" intro="Every name carries a number — and every number carries an energy. The Names tools let you explore, analyze, and find names aligned with the energy you intend to project or call into the world.">
        <GuideCard icon="✍️" name="Name Change" desc="Thinking about changing your name? See exactly how a new name would alter your Expression number and the energy you project to the world. Compare your current name and potential new name side by side before you decide." />
        <GuideCard icon="🔤" name="Surname" desc="Analyze any last name for its numerological signature. Understand what energy a surname carries — what it amplifies, what it softens, and how it shapes the full name it is attached to." />
        <GuideCard icon="💼" name="Business Name" desc="The name of your business projects an energy into the world. This reading reveals the numerological signature of any business name and whether that energy is aligned with your goals, your brand, and the impact you want to make." />
        <GuideCard icon="✨" name="Name Oracle" desc="Can't find the right name? Give the oracle your intentions, the energy you are looking for, and the numbers that matter to you — and receive a set of names numerologically aligned to what you are calling in." />
        <GuideCard icon="👶" name="Baby Name" desc="A child's name shapes the energy they carry into the world. The Baby Name oracle helps you find a name aligned with your child's birth date, your hopes for their path, and the energy of your family." />
      </GuideSection>

      {/* How Numbers Are Assigned */}
      <GuideSection title="How Numbers Are Assigned to a Name" intro="Every letter in your name corresponds to a number. Add those numbers together, reduce to a single digit, and you have a core number. The two systems use different letter-to-number assignments — which is why the same name carries a different energy in each system.">
        <TouchableOpacity onPress={() => setZoomImg(PYT_IMG)} activeOpacity={0.85}>
          <Image source={{ uri: PYT_IMG }} style={styles.guideImg} resizeMode="contain" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setZoomImg(CHA_IMG)} activeOpacity={0.85} style={{ marginTop: 12 }}>
          <Image source={{ uri: CHA_IMG }} style={styles.guideImg} resizeMode="contain" />
        </TouchableOpacity>
        <Text style={{ fontFamily: CINZEL, fontSize: 9, color: TEXT2, textAlign: 'center', marginTop: 8, letterSpacing: 1 }}>TAP TO ZOOM</Text>
      </GuideSection>

      {/* Zoom modal */}
      <Modal visible={!!zoomImg} transparent animationType="fade" onRequestClose={() => setZoomImg(null)}>
        <TouchableOpacity style={styles.guideZoomOverlay} activeOpacity={1} onPress={() => setZoomImg(null)}>
          <Image source={{ uri: zoomImg }} style={styles.guideZoomImg} resizeMode="contain" />
          <Text style={styles.guideZoomHint}>Tap anywhere to close</Text>
        </TouchableOpacity>
      </Modal>

    </View>
  );
}

// ── Coming soon placeholder ────────────────────────────────────

function ComingSoonTab({ label }) {
  return (
    <View style={styles.comingSoon}>
      <Text style={styles.comingSoonMark}>✦</Text>
      <Text style={styles.comingSoonLabel}>{label}</Text>
      <Text style={styles.comingSoonSub}>Coming soon</Text>
    </View>
  );
}

// ── Reading text renderer (bold markdown) ─────────────────────

function ReadingText({ text }) {
  if (!text) return null;
  // Strip markdown headers (# ## ### ####), horizontal rules (--- ***), and "NUMERIS SPEAKS" framing
  let cleaned = text
    .replace(/\r\n/g, '\n')
    .replace(/^[ \t]*#{1,6}[ \t]*/gm, '')
    .replace(/[ \t]*#{1,6}[ \t]*$/gm, '')
    .replace(/^[ \t]*[-*_]{3,}[ \t]*$/gm, '')
    .replace(/^[ \t]*NUMERIS[\s:]*(SPEAKS|HAS SPOKEN)[:\s\-]*/im, '');
  const parts = cleaned.split(/(\*\*.*?\*\*)/g);
  return (
    <View style={styles.readingBox}>
      <LinearGradient
        colors={['rgba(232,191,58,0.05)', 'rgba(5,2,13,0.6)']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Text style={styles.readingBody}>
        {parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <Text key={i} style={styles.readingBold}>{part.slice(2, -2)}</Text>;
          }
          return <Text key={i}>{part}</Text>;
        })}
      </Text>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },

  // Reading For bar (scrolls with content)
  readingForWrap: {
    alignItems: 'center', paddingVertical: 16, paddingHorizontal: 16,
    marginBottom: 20, backgroundColor: 'rgba(5,2,13,0.96)',
    marginHorizontal: -20,
  },
  readingForRow: { textAlign: 'center', width: '100%', marginBottom: 2 },
  readingForLabel: { fontFamily: CINZEL, fontSize: 10, color: GOLD_DIM, letterSpacing: 3 },
  readingForName: { fontFamily: CINZEL_BOLD, fontSize: 15, color: GOLD_LT, letterSpacing: 1 },
  readingForSub: { fontFamily: GARAMOND_ITALIC, fontSize: 13, color: TEXT, textAlign: 'center', lineHeight: 20 },
  switchProfileBtn: {
    marginTop: 12, borderWidth: 1, borderColor: 'rgba(232,191,58,0.40)', borderRadius: 20,
    paddingHorizontal: 24, paddingVertical: 8,
    backgroundColor: 'rgba(232,191,58,0.08)',
  },
  switchProfileText: { fontFamily: CINZEL, fontSize: 9, color: GOLD, letterSpacing: 2 },

  // Swipe hint
  swipeHintWrap: { backgroundColor: 'rgba(5,2,13,0.96)', paddingVertical: 6, alignItems: 'center' },
  swipeHintText: { fontFamily: CINZEL, fontSize: 8, color: GOLD_DIM, letterSpacing: 3 },

  // Tab bar
  tabBar: { borderBottomWidth: 0, backgroundColor: 'rgba(5,2,13,0.96)' },
  tabBarInner: { gap: 0 },
  tab: { width: SW / 3, paddingVertical: 6, borderBottomWidth: 2, borderBottomColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  tabActive: { borderBottomColor: GOLD_LT, backgroundColor: 'rgba(232,191,58,0.14)' },
  tabIconWrap: { marginBottom: 3 },
  tabIconWrapActive: { shadowColor: GOLD_LT, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 8 },
  tabIcon: { width: 44, height: 44 },
  tabText: { fontFamily: CINZEL_BOLD, fontSize: 10, color: GOLD, letterSpacing: 1, textAlign: 'center' },
  tabTextActive: { color: GOLD_LT },

  // Tab scroll indicator
  tabIndicatorTrack: { height: 3, backgroundColor: 'rgba(232,191,58,0.12)' },
  tabIndicatorThumb: { height: 3, backgroundColor: GOLD, borderRadius: 1.5 },

  // Oracle Voice bar — original label/emoji sizes, tighter vertical padding
  voiceBar: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 6,
    borderBottomWidth: 1, borderBottomColor: 'rgba(232,191,58,0.14)',
    backgroundColor: 'rgba(5,2,13,0.96)', gap: 8,
  },
  voiceEmoji: { fontSize: 16 },
  voiceLabel: { fontFamily: CINZEL, fontSize: 8, color: GOLD, letterSpacing: 2.5 },
  voiceGenderBtn: { borderWidth: 1, borderColor: 'rgba(232,191,58,0.25)', borderRadius: 14, width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  voiceGenderActive: { backgroundColor: 'rgba(232,191,58,0.22)', borderColor: GOLD },
  voiceGenderText: { fontFamily: CINZEL_BOLD, fontSize: 11, color: GOLD },
  voiceGenderTextActive: { color: GOLD_LT },
  voiceSlider: { flex: 1, height: 26 },
  voicePct: { fontFamily: CINZEL, fontSize: 8, color: GOLD, letterSpacing: 1, minWidth: 28, textAlign: 'right' },

  // Oracle speak buttons (below reading title)
  oracleBtns: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  oracleBtn: { flex: 1, borderWidth: 1, borderColor: 'rgba(232,191,58,0.28)', borderRadius: 2, paddingVertical: 10, alignItems: 'center', backgroundColor: 'rgba(232,191,58,0.06)' },
  oracleBtnActive: { borderColor: GOLD, backgroundColor: 'rgba(232,191,58,0.18)' },
  oracleBtnDisabled: { opacity: 0.35 },
  oracleBtnInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  oracleBtnEmoji: { fontSize: 18 },
  oracleBtnText: { fontFamily: CINZEL_BOLD, fontSize: 9, color: GOLD, letterSpacing: 2 },

  // 2×2 Style grid (scrolls with content)
  styleGrid: {
    marginBottom: 0, gap: 8, paddingVertical: 16, paddingHorizontal: 20,
    backgroundColor: 'rgba(5,2,13,0.96)',
    marginHorizontal: -20, marginTop: -20,
  },
  styleGridLabel: {
    fontFamily: CINZEL, fontSize: 8, color: GOLD_DIM,
    letterSpacing: 3, textAlign: 'center', marginBottom: 6,
  },
  styleGridRow: { flexDirection: 'row', gap: 8 },
  stylePill: {
    flex: 1, paddingVertical: 10, borderRadius: 20, borderWidth: 1,
    borderColor: 'rgba(232,191,58,0.30)', backgroundColor: 'rgba(232,191,58,0.06)', alignItems: 'center',
  },
  stylePillActive: { borderColor: GOLD, backgroundColor: 'rgba(232,191,58,0.16)' },
  stylePillText: { fontFamily: GARAMOND, fontSize: 13, color: TEXT },
  stylePillTextActive: { color: GOLD_LT },

  // Content
  content: { flex: 1, backgroundColor: 'transparent' },
  contentInner: { padding: 20, paddingBottom: 40 },

  // Form card with corner ornaments
  formCard: {
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.18)', borderRadius: 2,
    padding: 22, marginBottom: 20, overflow: 'hidden',
  },
  formCardCornerTL: {
    position: 'absolute', top: 0, left: 0, width: 36, height: 36,
    borderTopWidth: 1, borderLeftWidth: 1,
    borderTopColor: 'rgba(232,191,58,0.45)', borderLeftColor: 'rgba(232,191,58,0.45)',
  },
  formCardCornerBR: {
    position: 'absolute', bottom: 0, right: 0, width: 36, height: 36,
    borderBottomWidth: 1, borderRightWidth: 1,
    borderBottomColor: 'rgba(232,191,58,0.35)', borderRightColor: 'rgba(232,191,58,0.35)',
  },
  formCardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  formCardTitle: { fontFamily: CINZEL, fontSize: 9, color: GOLD_DIM, letterSpacing: 3 },
  formCardTitleLine: { flex: 1, height: 1, backgroundColor: 'rgba(232,191,58,0.25)' },

  // Number grid
  essence: { fontFamily: GARAMOND_ITALIC, color: TEXT, fontSize: 15, textAlign: 'center', lineHeight: 24, marginBottom: 20 },
  soulBox: {
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.25)', borderRadius: 4,
    padding: 20, alignItems: 'center', overflow: 'hidden', marginBottom: 24,
  },
  soulLabel: { fontFamily: CINZEL, fontSize: 11, letterSpacing: 2, color: GOLD_DIM, marginBottom: 10 },
  soulText: { fontFamily: GARAMOND_ITALIC, fontSize: 16, color: TEXT, textAlign: 'center', lineHeight: 26, fontStyle: 'italic' },
  numGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  numCard: {
    flex: 1, minWidth: '45%',
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.14)',
    borderRadius: 1, padding: 16, alignItems: 'center', overflow: 'hidden',
  },
  numCardMaster: { borderColor: GOLD },
  numVal: { fontFamily: CINZEL_BOLD, fontSize: 28, color: GOLD_LT, marginBottom: 5, lineHeight: 32 },
  numValMaster: { color: GOLD },
  numLabel: { fontFamily: CINZEL, fontSize: 7, color: GOLD_DIM, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 3 },
  numName: { fontFamily: GARAMOND_ITALIC, fontSize: 12, color: GOLD, textAlign: 'center' },

  // Divider
  divider: { alignItems: 'center', marginVertical: 16 },
  dividerText: { color: GOLD, letterSpacing: 8, opacity: 0.7, fontSize: 12 },

  // Reading
  readingTitle: { fontFamily: CINZEL, fontSize: 11, color: GOLD_LT, letterSpacing: 3, textAlign: 'center', marginBottom: 10 },
  readingBox: {
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.12)',
    borderRadius: 2, padding: 24, marginTop: 4, overflow: 'hidden',
  },
  readingBody: { fontFamily: GARAMOND_ITALIC, fontSize: 17, color: TEXT_READING, lineHeight: 30 },
  readingBold: { fontFamily: GARAMOND_BOLD, color: GOLD_LT, fontSize: 17 },

  // ── Full Report form ──
  frReadingForRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, marginTop: 4 },
  frReadingForLabel: { fontFamily: CINZEL, fontSize: 10, color: GOLD_DIM, letterSpacing: 1, flex: 1 },
  frReadingForName: { color: GOLD_LT, fontFamily: CINZEL_BOLD },
  frChangeBtn: { fontFamily: CINZEL, fontSize: 10, color: GOLD, letterSpacing: 1, textDecorationLine: 'underline' },

  // ── System pill selector (Chaldean / Pythagorean) ──
  sysPillRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  sysPill: { flex: 1, paddingVertical: 8, borderRadius: 4, borderWidth: 1, borderColor: BORDER, alignItems: 'center', backgroundColor: 'transparent' },
  sysPillActive: { borderColor: GOLD, backgroundColor: 'rgba(244,196,48,0.1)' },
  sysPillText: { fontFamily: CINZEL, fontSize: 10, color: TEXT2, letterSpacing: 1.5 },
  sysPillTextActive: { color: GOLD },

  // ── Crisis card ──
  crisisCard: { borderWidth: 1, borderColor: 'rgba(232,191,58,0.3)', borderRadius: 8, padding: 24, marginTop: 16, overflow: 'hidden' },
  crisisTitle: { fontFamily: CINZEL, fontSize: 13, letterSpacing: 2, color: GOLD, textAlign: 'center', marginBottom: 16 },
  crisisBody: { fontFamily: GARAMOND_ITALIC, fontSize: 16, color: TEXT, lineHeight: 28, marginBottom: 14 },
  crisisEm: { fontStyle: 'italic', color: GOLD_LT },
  crisisHotlineBox: { borderWidth: 1, borderColor: 'rgba(232,191,58,0.25)', borderRadius: 6, padding: 16, marginVertical: 16, backgroundColor: 'rgba(232,191,58,0.06)' },
  crisisHotlineHeader: { fontFamily: CINZEL, fontSize: 11, letterSpacing: 2, color: GOLD, marginBottom: 10 },
  crisisHotline: { fontFamily: GARAMOND_ITALIC, fontSize: 15, color: TEXT, lineHeight: 26, marginBottom: 4 },
  crisisHotlineGold: { color: GOLD, fontStyle: 'normal' },
  crisisClosing: { fontFamily: GARAMOND_ITALIC, fontSize: 15, color: TEXT2, textAlign: 'center', fontStyle: 'italic' },

  // ── Cycles tab ──
  cycSectionTitle: { fontFamily: CINZEL, fontSize: 9, color: GOLD, letterSpacing: 3, textAlign: 'center', marginBottom: 12 },
  cycMonthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 20 },
  cycMonthCell: {
    width: '22%', flexGrow: 1, backgroundColor: 'rgba(5,2,13,0.6)', borderWidth: 1,
    borderColor: 'rgba(232,191,58,0.12)', borderRadius: 1, paddingVertical: 10, alignItems: 'center',
  },
  cycMonthCellNow: { borderColor: 'rgba(232,191,58,0.55)', backgroundColor: 'rgba(232,191,58,0.1)' },
  cycMonthNum: { fontFamily: CINZEL_BOLD, fontSize: 22, color: GOLD_LT },
  cycMonthNumNow: { color: GOLD },
  cycMonthName: { fontFamily: CINZEL, fontSize: 6, color: GOLD_DIM, letterSpacing: 1.2, marginTop: 3 },
  cycMonthNameNow: { color: GOLD },
  cycPinBorder: { flexDirection: 'row', borderWidth: 1, borderColor: 'rgba(232,191,58,0.14)' },
  cycPinCell: { flex: 1, paddingVertical: 16, paddingHorizontal: 6, alignItems: 'center', gap: 4 },
  cycPinCellDivider: { borderRightWidth: 1, borderRightColor: 'rgba(232,191,58,0.1)' },
  cycPinCellNow: { backgroundColor: 'rgba(232,191,58,0.09)' },
  cycPinNum: { fontFamily: CINZEL_BOLD, fontSize: 26, color: GOLD_LT, lineHeight: 30 },
  cycPinAge: { fontFamily: CINZEL, fontSize: 6, color: GOLD_DIM, letterSpacing: 0.5, textAlign: 'center' },
  cycPinLbl: { fontFamily: CINZEL, fontSize: 6, color: GOLD, letterSpacing: 1, textAlign: 'center' },
  cycChalNum: { fontFamily: CINZEL_BOLD, fontSize: 26, color: '#ef4444', lineHeight: 30 },

  // The Eye — daily oracle
  eyeDateRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 4 },
  eyeDateArrow: { padding: 14 },
  eyeDateArrowText: { fontFamily: CINZEL, fontSize: 30, color: GOLD_LT },
  eyeDateCenter: { flex: 1, alignItems: 'center' },
  eyeDateLabel: { fontFamily: CINZEL, fontSize: 7, color: GOLD_DIM, letterSpacing: 3, marginBottom: 6 },
  eyeDateText: { fontFamily: CINZEL, fontSize: 13, color: TEXT, textAlign: 'center', letterSpacing: 1 },
  eyeHero: {
    alignItems: 'center', paddingVertical: 36, marginBottom: 20,
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.22)',
    backgroundColor: 'rgba(232,191,58,0.09)',
  },
  eyeHeroNum: { fontFamily: CINZEL_BOLD, fontSize: 88, color: GOLD_LT, lineHeight: 96 },
  eyeHeroLabel: { fontFamily: CINZEL, fontSize: 9, color: GOLD, letterSpacing: 3, marginTop: 6 },

  // The Eye — crystal ball experience
  eyeQuestionWrap: {
    marginBottom: 16, paddingHorizontal: 4,
  },
  eyeQuestionLabel: {
    fontFamily: CINZEL, fontSize: 8, color: GOLD_DIM, letterSpacing: 3,
    textAlign: 'center', marginBottom: 8,
  },
  eyeQuestionInput: {
    backgroundColor: 'rgba(5,2,13,0.7)', borderWidth: 1,
    borderColor: 'rgba(232,191,58,0.22)', borderRadius: 2,
    padding: 14, color: TEXT, fontFamily: GARAMOND_ITALIC, fontSize: 16,
    textAlign: 'center', minHeight: 50,
  },
  eyeQuestionDisplay: {
    fontFamily: GARAMOND_ITALIC, fontSize: 16, color: GOLD_LT,
    textAlign: 'center', marginBottom: 16, paddingHorizontal: 10,
  },
  eyeBallContainer: {
    alignItems: 'center', justifyContent: 'center',
    position: 'relative', marginVertical: 8,
  },
  eyeBallImage: {
    width: SW * 0.88, height: SW * 0.88,
  },
  eyeGlowOuter: {
    position: 'absolute', width: SW * 0.88, height: SW * 0.88,
    borderRadius: SW * 0.44,
    alignSelf: 'center',
  },
  eyeGlowInner: {
    position: 'absolute', width: SW * 0.55, height: SW * 0.55,
    borderRadius: SW * 0.275,
    backgroundColor: 'rgba(212,175,55,0.15)',
    top: SW * 0.055, alignSelf: 'center',
  },
  eyeFlash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: SW * 0.375,
  },
  eyeInstructionWrap: {
    alignItems: 'center', marginTop: 12, minHeight: 24,
  },
  eyeInstructionText: {
    fontFamily: CINZEL, fontSize: 11, color: 'rgba(212,175,55,0.65)',
    letterSpacing: 2, textAlign: 'center',
  },
  eyeHoldBarTrack: {
    width: 160, height: 3, backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 3, overflow: 'hidden', alignSelf: 'center', marginTop: 10,
  },
  eyeHoldBarFill: {
    height: 3, borderRadius: 3,
  },
  eyeWaitingWrap: {
    alignItems: 'center', marginTop: 16,
  },
  eyeWaitingText: {
    fontFamily: CINZEL, fontSize: 11, color: 'rgba(201,184,255,0.9)',
    letterSpacing: 2, textAlign: 'center',
  },
  eyeMatrixWrap: {
    height: MATRIX_RAIN_HEIGHT, position: 'relative', overflow: 'hidden',
    alignSelf: 'center', width: SW - 40, marginTop: 10,
  },
  eyeMatrixChar: {
    position: 'absolute', fontFamily: CINZEL_BOLD, fontSize: 14,
    letterSpacing: 1,
  },

  // Multiline textarea variant (Ancestry notes etc.)
  tarotQuestionInput: { minHeight: 70, textAlignVertical: 'top' },

  // Tarot — intro phase
  tarotSubHead: { fontFamily: GARAMOND_ITALIC, fontSize: 15, color: TEXT, textAlign: 'center', marginBottom: 12, marginTop: 8 },
  tarotSubName: { fontFamily: GARAMOND_BOLD, color: GOLD_LT },
  tarotIntroText: { fontFamily: GARAMOND_ITALIC, fontSize: 17, color: TEXT, lineHeight: 28, textAlign: 'center', marginBottom: 20, paddingHorizontal: 4 },
  thinRule: { height: 1, backgroundColor: 'rgba(232,191,58,0.18)', marginVertical: 14 },

  // Tarot — question display
  tarotQuestion: { fontFamily: GARAMOND_ITALIC, fontSize: 16, color: GOLD_LT, textAlign: 'center', marginBottom: 14, paddingHorizontal: 4 },

  // Tarot — spread selection cards
  spreadCard: { backgroundColor: 'rgba(232,191,58,0.06)', borderWidth: 1, borderColor: 'rgba(232,191,58,0.18)', borderRadius: 2, padding: 20, marginBottom: 14 },
  spreadCardTitle: { fontFamily: CINZEL_BOLD, fontSize: 13, color: GOLD_LT, textAlign: 'center', marginBottom: 4 },
  spreadCardSub: { fontFamily: CINZEL, fontSize: 8, color: GOLD_DIM, letterSpacing: 2, textAlign: 'center', marginBottom: 12 },
  spreadCardDesc: { fontFamily: GARAMOND, fontSize: 16, color: TEXT, lineHeight: 26, textAlign: 'center', marginBottom: 10 },
  spreadCardBest: { fontFamily: GARAMOND_ITALIC, fontSize: 14, color: GOLD, textAlign: 'center', lineHeight: 22 },

  // Tarot — spread header above drawn cards
  spreadHeader: { fontFamily: CINZEL_BOLD, fontSize: 11, color: GOLD_LT, letterSpacing: 3, marginBottom: 10 },

  // Tarot — drawn card grid
  drawnGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  drawnCardWrap: { alignItems: 'center', marginBottom: 8 },
  drawnCardPos: { fontFamily: CINZEL, fontSize: 7, color: GOLD_DIM, letterSpacing: 2, marginBottom: 6, textAlign: 'center' },
  drawnCardImg: { borderRadius: 4, borderWidth: 1, borderColor: 'rgba(232,191,58,0.35)' },
  drawnCardName: { fontFamily: CINZEL_BOLD, fontSize: 7, color: GOLD_LT, letterSpacing: 1.5, textAlign: 'center', marginTop: 6 },
  drawnCardSuit: { fontFamily: CINZEL, fontSize: 6, color: GOLD_DIM, letterSpacing: 1.5, textAlign: 'center', marginTop: 2 },
  drawnCardReversed: { fontFamily: CINZEL, fontSize: 6, color: GOLD, letterSpacing: 1.5, textAlign: 'center', marginTop: 2 },
  drawnCardReversedBorder: { borderWidth: 1, borderColor: GOLD, borderRadius: 4, shadowColor: GOLD, shadowOpacity: 0.6, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },

  // Legacy emoji tarot grid (kept for safety)
  tarotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  tarotCard: { width: '30%', flexGrow: 1, backgroundColor: 'rgba(232,191,58,0.12)', borderWidth: 1, borderColor: 'rgba(232,191,58,0.28)', borderRadius: 2, padding: 16, alignItems: 'center' },
  tarotRoman: { fontFamily: CINZEL_BOLD, fontSize: 8, color: GOLD, letterSpacing: 2, marginBottom: 4 },
  tarotIcon: { fontSize: 34, marginBottom: 6 },
  tarotName: { fontFamily: CINZEL, fontSize: 7, letterSpacing: 1.5, color: GOLD_LT, textAlign: 'center', lineHeight: 14, marginBottom: 4 },
  tarotNum: { fontFamily: CINZEL_BOLD, fontSize: 20, color: GOLD_LT },
  tarotLabel: { fontFamily: CINZEL, fontSize: 7, color: GOLD_DIM, letterSpacing: 1.5, textAlign: 'center', marginTop: 3 },

  // Go button (shared) — matches web .go-btn
  goBtn: {
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.45)',
    borderRadius: 1, paddingVertical: 16, alignItems: 'center', marginTop: 16,
    backgroundColor: 'rgba(232,191,58,0.13)',
  },
  goBtnText: { fontFamily: CINZEL_BOLD, fontSize: 11, color: GOLD_LT, letterSpacing: 3 },
  loadingTxt: { fontFamily: CINZEL, fontSize: 8, color: GOLD_DIM, textAlign: 'center', marginTop: 12, letterSpacing: 3 },

  // Coming soon
  // ── Guide tab ──
  guideSect: { marginBottom: 32 },
  guideSectHead: { fontFamily: CINZEL_BOLD, fontSize: 13, color: GOLD, letterSpacing: 2, marginBottom: 10, marginTop: 28, borderBottomWidth: 1, borderBottomColor: 'rgba(232,191,58,0.2)', paddingBottom: 8 },
  guideSectIntro: { fontFamily: GARAMOND_ITALIC, fontSize: 15, color: TEXT, lineHeight: 24, marginBottom: 14, fontStyle: 'italic' },
  guideStyleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  guideStyleCard: { width: '47%', borderWidth: 1, borderColor: BORDER, borderRadius: 6, padding: 12, backgroundColor: 'rgba(232,191,58,0.03)' },
  guideStyleIcon: { fontSize: 22, marginBottom: 6 },
  guideStyleName: { fontFamily: CINZEL_BOLD, fontSize: 11, color: GOLD, letterSpacing: 1, marginBottom: 6 },
  guideStyleBody: { fontFamily: GARAMOND_ITALIC, fontSize: 13, color: TEXT, lineHeight: 20, marginBottom: 8 },
  guideStyleBest: { fontFamily: GARAMOND_ITALIC, fontSize: 12, color: GOLD_DIM, lineHeight: 18, fontStyle: 'italic' },
  guideCard: { borderWidth: 1, borderColor: BORDER, borderRadius: 6, padding: 14, marginBottom: 10, backgroundColor: 'rgba(232,191,58,0.03)' },
  guideCardHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  guideCardIcon: { fontSize: 18, marginRight: 8 },
  guideCardName: { fontFamily: CINZEL_BOLD, fontSize: 11, color: GOLD_LT, letterSpacing: 0.5, flex: 1 },
  guideCardDesc: { fontFamily: GARAMOND_ITALIC, fontSize: 14, color: TEXT, lineHeight: 22 },
  guideSub: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(232,191,58,0.1)' },
  guideSubHead: { fontFamily: CINZEL_BOLD, fontSize: 10, color: GOLD_DIM, letterSpacing: 1, marginBottom: 4 },
  guideSubBody: { fontFamily: GARAMOND_ITALIC, fontSize: 13, color: TEXT2, lineHeight: 20 },
  guideImg: { width: SW, marginHorizontal: -20, height: SW * 0.55, backgroundColor: 'transparent' },
  guideZoomOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.97)', alignItems: 'center', justifyContent: 'center' },
  guideZoomImg: { width: SW, height: SH * 0.75 },
  guideZoomHint: { fontFamily: CINZEL, fontSize: 10, color: TEXT2, letterSpacing: 1.5, marginTop: 24 },

  comingSoon: { alignItems: 'center', paddingTop: 60 },
  comingSoonMark: { fontSize: 32, color: GOLD, opacity: 0.4, marginBottom: 16 },
  comingSoonLabel: { fontFamily: CINZEL, fontSize: 16, color: GOLD_LT, letterSpacing: 3, marginBottom: 8 },
  comingSoonSub: { fontFamily: GARAMOND_ITALIC, color: TEXT, fontSize: 15 },

  // Wheel pickers (shared)
  wheelHeaders: { flexDirection: 'row', marginBottom: 2 },
  wheelHeader: { textAlign: 'center', fontFamily: CINZEL, fontSize: 8, color: GOLD, letterSpacing: 2 },
  wheelRow: { flexDirection: 'row', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: BORDER },
  wheelDivider: { width: StyleSheet.hairlineWidth, backgroundColor: BORDER },
  dateConfirm: { fontFamily: GARAMOND_ITALIC, fontSize: 14, color: TEXT, textAlign: 'center', marginTop: 10, marginBottom: 4 },

  // ── Profiles tab ──
  pAddNewBtn: {
    borderWidth: 1, borderColor: 'rgba(244,196,48,0.3)', borderStyle: 'dashed',
    borderRadius: 14, paddingVertical: 18, alignItems: 'center', marginBottom: 16,
  },
  pAddNewText: { fontFamily: CINZEL, fontSize: 11, color: GOLD, letterSpacing: 2 },

  pFormBox: { backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER, borderRadius: 14, padding: 16, marginBottom: 14 },
  pFormTitle: { fontFamily: CINZEL, fontSize: 11, color: GOLD, letterSpacing: 3, textAlign: 'center', marginBottom: 18 },
  pFormBtns: { flexDirection: 'row', gap: 10, marginTop: 16, alignItems: 'center' },
  pCancelBtn: { paddingHorizontal: 16, paddingVertical: 14, alignItems: 'center' },
  pCancelText: { fontFamily: GARAMOND, fontSize: 14, color: TEXT },

  pCard: { backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER, borderRadius: 14, marginBottom: 10 },
  pCardActive: { borderColor: GOLD },
  pCardRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
  pGenderCircle: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: 'rgba(100,60,160,0.22)', borderWidth: 1, borderColor: 'rgba(100,60,160,0.4)',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  pGenderCircleActive: { borderColor: GOLD, backgroundColor: 'rgba(244,196,48,0.1)' },
  pGenderIcon: { fontSize: 20, color: GOLD_DIM },
  pInfo: { flex: 1, minWidth: 0 },
  pName: { fontFamily: CINZEL_BOLD, fontSize: 13, color: GOLD_LT, letterSpacing: 0.5 },
  pDob: { fontFamily: GARAMOND_ITALIC, fontSize: 12, color: TEXT, marginTop: 2 },
  pActiveBadge: { borderWidth: 1, borderColor: GOLD, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, flexShrink: 0 },
  pActiveBadgeText: { fontFamily: CINZEL, fontSize: 8, color: GOLD, letterSpacing: 1 },
  pSetActiveBtn: { borderWidth: 1, borderColor: BORDER, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, flexShrink: 0 },
  pSetActiveBtnText: { fontFamily: CINZEL, fontSize: 8, color: GOLD_DIM, letterSpacing: 0.5 },
  pIconBtn: { padding: 6 },
  pExpandArrow: { fontSize: 11, color: GOLD_DIM },
  pMenuDots: { fontSize: 20, color: GOLD_DIM, lineHeight: 22 },
  pMenuRow: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: BORDER, padding: 10, gap: 8 },
  pMenuInlineBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10, borderWidth: 1, borderColor: BORDER, backgroundColor: 'rgba(255,255,255,0.03)' },
  pMenuInlineBtnDanger: { borderColor: 'rgba(229,115,115,0.25)' },
  pMenuInlineBtnText: { fontFamily: GARAMOND, fontSize: 14, color: TEXT },
  pExpanded: { paddingHorizontal: 14, paddingBottom: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: BORDER },
  pNums: { fontFamily: GARAMOND, fontSize: 13, color: GOLD, letterSpacing: 0.3, marginTop: 10, textAlign: 'center' },
  pExpandDetail: { fontFamily: GARAMOND_ITALIC, fontSize: 13, color: TEXT, marginTop: 4, textAlign: 'center' },
  pEditForm: { padding: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: BORDER },

  pGenderRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  pGenderPill: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: BORDER, backgroundColor: 'rgba(255,255,255,0.03)', alignItems: 'center' },
  pGenderPillActive: { borderColor: GOLD, backgroundColor: 'rgba(244,196,48,0.08)' },
  pGenderPillText: { fontFamily: GARAMOND, fontSize: 14, color: TEXT },
  pGenderPillTextActive: { color: GOLD },

  pBloodPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: BORDER, backgroundColor: SURFACE },
  pBloodPillActive: { borderColor: GOLD, backgroundColor: 'rgba(244,196,48,0.1)' },
  pBloodPillText: { fontFamily: GARAMOND, fontSize: 13, color: TEXT },
  pBloodPillTextActive: { color: GOLD },

  // ── Compat tab ──
  cSubRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  cSubBtn: { flex: 1, paddingVertical: 20, borderRadius: 16, borderWidth: 1, borderColor: BORDER, alignItems: 'center', backgroundColor: SURFACE, gap: 5 },
  cSubBtnActive: { borderColor: GOLD, backgroundColor: 'rgba(244,196,48,0.1)' },
  cSubEmoji: { fontSize: 26 },
  cSubText: { fontFamily: CINZEL, fontSize: 10, color: GOLD_DIM, letterSpacing: 2 },
  cSubTextActive: { color: GOLD_LT },

  cSoulBox: {
    borderWidth: 1, borderColor: BORDER, borderRadius: 14,
    padding: 16, marginBottom: 6, backgroundColor: 'rgba(255,255,255,0.02)',
  },
  cSoulBoxHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  cSoulBoxTitle: { fontFamily: CINZEL, fontSize: 9, color: GOLD, letterSpacing: 3 },
  cSoulBoxLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: BORDER },
  cPersonLabel: { fontFamily: CINZEL, fontSize: 8, color: GOLD, letterSpacing: 2, marginTop: 14, marginBottom: 7 },
  cAddProfileLink: { alignItems: 'center', paddingTop: 16, paddingBottom: 4 },
  cAddProfileText: { fontFamily: GARAMOND_ITALIC, fontSize: 14, color: GOLD },

  cDropdownWrap: { marginBottom: 2 },
  cDropdown: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(5,2,13,0.7)', borderWidth: 1, borderColor: 'rgba(232,191,58,0.22)',
    borderRadius: 1, paddingHorizontal: 14, paddingVertical: 11,
  },
  cDropdownText: { fontFamily: GARAMOND, fontSize: 16, color: TEXT, flex: 1 },
  cDropdownChevron: { fontSize: 10, color: TEXT2, marginLeft: 8 },
  cDropdownList: {
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.22)', borderRadius: 1,
    overflow: 'hidden', marginTop: 2, backgroundColor: '#0d0025',
  },
  cDropdownItem: { paddingHorizontal: 14, paddingVertical: 13 },
  cDropdownItemActive: { backgroundColor: 'rgba(232,191,58,0.07)' },
  cDropdownItemText: { fontFamily: GARAMOND, fontSize: 15, color: TEXT },
  cDropdownItemSub: { fontFamily: GARAMOND_ITALIC, fontSize: 12, color: TEXT2, marginTop: 2 },

  cInputLabel: { fontFamily: CINZEL, fontSize: 7, color: GOLD_DIM, letterSpacing: 3, marginBottom: 6, marginTop: 16 },
  cInput: { backgroundColor: 'rgba(5,2,13,0.7)', borderWidth: 1, borderColor: 'rgba(232,191,58,0.22)', borderRadius: 1, padding: 11, color: TEXT, fontFamily: GARAMOND, fontSize: 16 },
  cError: { color: '#e57373', fontFamily: GARAMOND, fontSize: 14, textAlign: 'center', marginTop: 10 },
  cBarRow: { marginBottom: 14 },
  cBarMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  cBarLabel: { fontFamily: CINZEL, fontSize: 7, color: GOLD_DIM, letterSpacing: 1.4, textTransform: 'uppercase' },
  cBarPct: { fontFamily: CINZEL, fontSize: 12, color: GOLD_LT },
  cBarTrack: { height: 3, backgroundColor: 'rgba(232,191,58,0.1)', borderRadius: 2, overflow: 'hidden' },
  cBarFill: { height: 3, borderRadius: 2 },
  cSpecRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.02)', gap: 8 },
  cSpecRowTop: { backgroundColor: 'rgba(244,196,48,0.07)', borderWidth: 1, borderColor: BORDER },
  cSpecRowLow: { opacity: 0.55 },
  cSpecInfo: { flex: 1 },
  cSpecName: { fontFamily: GARAMOND, fontSize: 14, color: TEXT, marginBottom: 2 },
  cSpecNameTop: { fontFamily: GARAMOND_BOLD, color: GOLD_LT },
  cSpecDesc: { fontFamily: GARAMOND_ITALIC, fontSize: 12, color: TEXT2, lineHeight: 17 },
  cSpecBarWrap: { width: 70, height: 4, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 2, overflow: 'hidden' },
  cSpecBarFill: { height: 4, borderRadius: 2 },
  cSpecPct: { fontFamily: GARAMOND, fontSize: 12, color: TEXT2, width: 34, textAlign: 'right' },

  // ── Saved readings tab ──
  savedCard: {
    backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER,
    borderRadius: 14, padding: 16, marginBottom: 12,
  },
  savedCardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
  savedName: { fontFamily: CINZEL_BOLD, fontSize: 14, color: GOLD_LT, letterSpacing: 0.5 },
  savedDob: { fontFamily: GARAMOND_ITALIC, fontSize: 13, color: TEXT, marginTop: 2 },
  savedIcon: { fontSize: 22, marginLeft: 8 },
  savedDate: { fontFamily: CINZEL, fontSize: 8, color: GOLD_DIM, letterSpacing: 1.5, marginBottom: 8 },
  savedPreview: { fontFamily: GARAMOND_ITALIC, fontSize: 13, color: TEXT, lineHeight: 20, marginBottom: 12 },
  savedActions: { flexDirection: 'row', gap: 8 },
  savedLoadBtn: {
    flex: 1, borderWidth: 1, borderColor: GOLD, borderRadius: 10,
    paddingVertical: 10, alignItems: 'center',
  },
  savedLoadText: { fontFamily: CINZEL, fontSize: 9, color: GOLD, letterSpacing: 2 },
  savedDeleteBtn: {
    width: 44, borderWidth: 1, borderColor: 'rgba(229,115,115,0.3)', borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  savedDeleteText: { fontFamily: GARAMOND, fontSize: 16, color: '#e57373' },

  // ── Full Report action buttons — match web .action-btn ──
  offscreenCapture: { position: 'absolute', top: -99999, left: -99999 },
  actionsWrap: { marginTop: 16, gap: 10 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    flex: 1, backgroundColor: 'rgba(232,191,58,0.09)', borderWidth: 1,
    borderColor: 'rgba(232,191,58,0.28)', borderRadius: 1,
    paddingVertical: 12, alignItems: 'center', gap: 4,
  },
  actionBtnWide: { flex: 1 },
  actionBtnSaved: { borderColor: GOLD, backgroundColor: 'rgba(232,191,58,0.15)' },
  actionBtnIcon: { fontSize: 18 },
  actionBtnText: { fontFamily: CINZEL, fontSize: 7, color: GOLD_DIM, letterSpacing: 1.6, textTransform: 'uppercase' },
  newReportBtn: {
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.22)', borderRadius: 1,
    paddingVertical: 12, alignItems: 'center', marginTop: 8,
  },
  newReportBtnText: { fontFamily: CINZEL, fontSize: 9, color: GOLD_DIM, letterSpacing: 3 },
});
