import { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Image, Share, Alert, Dimensions } from 'react-native';
import Slider from '@react-native-community/slider';
const { width: SW } = Dimensions.get('window');
import * as Clipboard from 'expo-clipboard';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { speakOracle, stopOracle, ORACLE_VOICES } from '../lib/voice';
import { calc, LP_NAME, LP_ESSENCE, iM, displayNum, pYear, pMonth, pDay, calcCycles, lv, ds, red } from '../lib/numerology';
import { fetchReading, fetchCompatReading, fetchDailyReading, fetchForecastReading, fetchPinnaclesReading, fetchAncestryReading, fetchNameChangeReading, fetchBusinessReading, fetchSpreadReading } from '../lib/api';
import { CARD_IMAGES, DECK, SPREADS, drawCards } from '../lib/tarotDeck';
import { loadProfiles, upsertProfile, removeProfile, profileId, loadSavedReadings, saveReading, removeSavedReading } from '../lib/storage';
import WheelPicker, { MONTH_ITEMS, DAY_ITEMS, YEAR_ITEMS, DEFAULT_YEAR_IDX } from '../components/WheelPicker';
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
  { key: 'chaldean',    label: 'Chaldean' },
  { key: 'pythagorean', label: 'Pythagorean' },
];

const READING_STYLES = [
  { key: 'mystical', label: '🔮 Mystical' },
  { key: 'balanced', label: '⚖️ Balanced' },
  { key: 'raw',      label: '🔥 Raw Truth' },
  { key: 'plain',    label: '✨ Plain & Clear' },
];

// ── Shared sub-components ──────────────────────────────────────


function OracleVoiceBar({ gender, onGender, volume, onVolume }) {
  return (
    <View style={styles.voiceBar}>
      <Text style={styles.voiceEmoji}>🔮</Text>
      <Text style={styles.voiceLabel}>ORACLE VOICE</Text>
      <TouchableOpacity
        style={[styles.voiceGenderBtn, gender === 'male' && styles.voiceGenderActive]}
        onPress={() => onGender('male')}
      >
        <Text style={[styles.voiceGenderText, gender === 'male' && styles.voiceGenderTextActive]}>♂</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.voiceGenderBtn, gender === 'female' && styles.voiceGenderActive]}
        onPress={() => onGender('female')}
      >
        <Text style={[styles.voiceGenderText, gender === 'female' && styles.voiceGenderTextActive]}>♀</Text>
      </TouchableOpacity>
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

// ── Reusable oracle speak buttons ────────────────────────────
function OracleButtons({ text, voiceGender, voiceVolume, speaking, onSpeakingChange, speakChunk, onChunkChange }) {
  async function handleSpeak(gender) {
    if (speaking) {
      await stopOracle();
      onSpeakingChange(false);
      onChunkChange('');
      return;
    }
    onSpeakingChange(true);
    try {
      await speakOracle(text, gender, voiceVolume, (i, total) => {
        if (i < 0) { onChunkChange(''); }
        else if (total > 1) { onChunkChange(`${i + 1} / ${total}`); }
      });
    } catch {}
    onSpeakingChange(false);
    onChunkChange('');
  }

  return (
    <View style={styles.oracleBtns}>
      {Object.entries(ORACLE_VOICES).map(([g, v]) => (
        <TouchableOpacity
          key={g}
          style={[styles.oracleBtn, speaking && voiceGender === g && styles.oracleBtnActive]}
          onPress={() => handleSpeak(g)}
          activeOpacity={0.75}
        >
          <Text style={styles.oracleBtnText}>
            {speaking && voiceGender === g
              ? `⏸ ${speakChunk || 'Speaking…'}`
              : `${v.symbol} ${v.label.toUpperCase()}`}
          </Text>
        </TouchableOpacity>
      ))}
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

export default function ResultScreen({ result, onResult }) {
  const [activeTab, setActiveTab] = useState('full');
  const [readingStyle, setReadingStyle] = useState('mystical');
  const [voiceGender, setVoiceGender] = useState('female');
  const [voiceVolume, setVoiceVolume] = useState(0.95);

  useEffect(() => { if (!result) setActiveTab('profiles'); }, [result]);

  return (
    <View style={styles.container}>

      {/* Tab bar with icons */}
      <View style={styles.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabBarInner}>
          {TABS.map(t => (
            <TouchableOpacity key={t.id} style={[styles.tab, activeTab === t.id && styles.tabActive]} onPress={() => setActiveTab(t.id)}>
              <Image source={{ uri: t.icon }} style={[styles.tabIcon, activeTab === t.id && styles.tabIconActive]} />
              <Text style={[styles.tabText, activeTab === t.id && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <OracleVoiceBar
        gender={voiceGender} onGender={setVoiceGender}
        volume={voiceVolume} onVolume={setVoiceVolume}
      />

      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner} keyboardShouldPersistTaps="handled">
        <StyleGrid value={readingStyle} onChange={setReadingStyle} />
        {result && <ReadingForBar result={result} onSwitch={() => setActiveTab('profiles')} />}
        {activeTab === 'profiles' && <ProfilesTab result={result} onResult={onResult} readingStyle={readingStyle} />}
        {activeTab === 'full'     && (result ? <FullReportTab result={result} readingStyle={readingStyle} onResult={onResult} onNewReport={() => { onResult(null); }} voiceGender={voiceGender} voiceVolume={voiceVolume} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'compat'   && (result ? <CompatTab result={result} readingStyle={readingStyle} onAddProfile={() => setActiveTab('profiles')} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'tarot'    && (result ? <TarotTab result={result} readingStyle={readingStyle} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'eye'      && (result ? <EyeTab result={result} readingStyle={readingStyle} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'cycles'   && (result ? <CyclesTab result={result} readingStyle={readingStyle} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'ancestry' && (result ? <AncestryTab result={result} readingStyle={readingStyle} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'names'    && (result ? <NamesTab    result={result} readingStyle={readingStyle} /> : <NoReadingTab onTab={() => setActiveTab('profiles')} />)}
        {activeTab === 'saved'    && <SavedTab onLoadReading={entry => { onResult({ name: entry.name, dob: entry.dob, nums: entry.nums, text: entry.text }); setActiveTab('full'); }} />}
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
  const { name, dob, nums, text } = result;
  const { lp, lpR, ex, exR, su, suR, pe, peR, d, m } = nums;
  const [saved, setSaved] = useState(false);
  const [copying, setCopying] = useState(false);
  const [pdfing, setPdfing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [localText, setLocalText] = useState(text || '');
  const [speaking, setSpeaking] = useState(false);
  const [speakChunk, setSpeakChunk] = useState('');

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

  async function handleShare() {
    try {
      await Share.share({
        title: `Numeris Oracle — ${name}`,
        message: `✦ NUMERIS ORACLE — SOUL BLUEPRINT ✦\n${name} · ${born}\n\n${cleanText}\n\n— Generated by Numeris Oracle`,
      });
    } catch {}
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
    try {
      const t = await fetchReading(name, dob, nums, readingStyle);
      setLocalText(t);
      onResult({ name, dob, nums, text: t });
    } catch { /* no-op */ }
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
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch (e) {
      Alert.alert('PDF Error', 'Could not generate PDF. Please try again.');
    }
    setPdfing(false);
  }

  return (
    <View>
      {LP_ESSENCE[lp] ? <Text style={styles.essence}>{LP_ESSENCE[lp]}</Text> : null}
      <View style={styles.numGrid}>
        {cards.map((c, i) => (
          <View key={i} style={[styles.numCard, c.master && styles.numCardMaster]}>
            <Text style={[styles.numVal, c.master && styles.numValMaster]}>{c.value}</Text>
            <Text style={styles.numLabel}>{c.label}</Text>
            {c.name ? <Text style={styles.numName}>{c.name}</Text> : null}
          </View>
        ))}
      </View>
      <View style={styles.divider}><Text style={styles.dividerText}>◆</Text></View>
      <Text style={styles.readingTitle}>✦  YOUR SACRED READING  ✦</Text>
      <View style={styles.divider}><Text style={styles.dividerText}>◆</Text></View>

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
          <Text style={styles.goBtnText}>✦  GENERATE READING  ✦</Text>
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
    onResult({ name: profile.name, dob: profile.dob, nums: profile.nums, text: null });
  }

  async function handleRefreshReading(profile) {
    setRefreshLoading(true);
    try {
      const text = await fetchReading(profile.name, profile.dob, profile.nums, readingStyle);
      onResult({ name: profile.name, dob: profile.dob, nums: profile.nums, text });
    } catch { /* no-op */ }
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

function CompatTab({ result, readingStyle, onAddProfile }) {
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
  const [spectrum, setSpectrum] = useState(null);
  const [error, setError] = useState('');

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
      const text = await fetchCompatReading(p1.name, p1.dob, nums1, p2.name, p2.dob, nums2, relType, readingStyle);
      setCompatText(text);
    } catch {
      setCompatText('Unable to reach the oracle. Please try again.');
    }
    setCompatLoading(false);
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
              <ReadingText text={compatText} />
            </View>
          ) : null}
        </View>
      )}

      {/* ── Discover connection spectrum ── */}
      {subTab === 'discover' && (
        <View>
          <Text style={[styles.essence, { marginBottom: 16, marginTop: 16 }]}>
            Your numerological pairing mapped across every possible connection type. The highest scores reveal where your energy naturally flows.
          </Text>
          <TouchableOpacity style={styles.goBtn} onPress={handleSpectrum}>
            <Text style={styles.goBtnText}>✦  DISCOVER YOUR CONNECTION  ✦</Text>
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
function TarotCardImg({ card, position, posNum, cardWidth }) {
  return (
    <View style={[styles.drawnCardWrap, { width: cardWidth }]}>
      <Text style={styles.drawnCardPos}>{posNum}. {position}</Text>
      <Image
        source={CARD_IMAGES[card.key]}
        style={[styles.drawnCardImg, { width: cardWidth, height: cardWidth * 1.72 }]}
        resizeMode="cover"
      />
      <Text style={styles.drawnCardName}>{card.name.toUpperCase()}</Text>
      <Text style={styles.drawnCardSuit}>{card.suit.toUpperCase()}</Text>
    </View>
  );
}

function TarotTab({ result, readingStyle }) {
  const { name, dob, nums } = result;

  // phase: 'intro' | 'selectSpread' | 'cards' | 'reading'
  const [phase, setPhase] = useState('intro');
  const [question, setQuestion] = useState('');
  const [spread, setSpread] = useState(null);   // SPREADS key
  const [drawn, setDrawn] = useState([]);
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);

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
    setLoading(true);
    try {
      const s = SPREADS[spread];
      const text = await fetchSpreadReading(name, dob, nums, question.trim(), s.name, s.positions, drawn, readingStyle);
      setReading(text);
    } catch {
      setReading('Unable to reach the oracle. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleNewReading() {
    setPhase('intro');
    setQuestion('');
    setSpread(null);
    setDrawn([]);
    setReading('');
    setLoading(false);
  }

  const spreadObj = spread ? SPREADS[spread] : null;

  // Card layout: 3 cols for 3-card, else 2 cols (or scroll for 10)
  const cardCols = drawn.length === 3 ? 3 : 2;
  const cardGap = 8;
  const cardWidth = (SW - 32 - cardGap * (cardCols - 1)) / cardCols;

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

      {/* Card grid */}
      <View style={styles.drawnGrid}>
        {drawn.map((card, i) => (
          <TarotCardImg
            key={i}
            card={card}
            position={spreadObj.positions[i]}
            posNum={i + 1}
            cardWidth={cardWidth}
          />
        ))}
      </View>

      {/* Reveal / New Reading button */}
      {phase === 'cards' && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={handleReveal}>
          <Text style={styles.goBtnText}>✦  REVEAL THE READING  ✦</Text>
        </TouchableOpacity>
      )}

      {phase === 'reading' && !loading && reading && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={handleNewReading}>
          <Text style={styles.goBtnText}>✦  NEW READING  ✦</Text>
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
          ) : (
            <ReadingText text={reading} />
          )}
        </View>
      )}
    </View>
  );
}

// ── Ancestry tab (Bloodline Chronicle) ────────────────────────

function AncestryTab({ result, readingStyle }) {
  const { name, dob, nums } = result;
  const { lp, ex, su, pe } = nums;

  const [bloodType, setBloodType] = useState(result.bloodType || '');
  const [heritage, setHeritage]   = useState(result.heritage  || '');
  const [surnames, setSurnames]   = useState('');
  const [notes, setNotes]         = useState('');
  const [reading, setReading]     = useState('');
  const [loading, setLoading]     = useState(false);
  const [started, setStarted]     = useState(false);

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
    } catch {
      setReading('Unable to reach the oracle. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View>
      <Text style={styles.readingTitle}>✦  ANCESTRY CHRONICLE  ✦</Text>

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

      <Text style={styles.cInputLabel}>FAMILY SURNAMES (OPTIONAL)</Text>
      <TextInput style={styles.cInput} value={surnames} onChangeText={setSurnames}
        placeholder="e.g. Williams, O'Brien, Nakamura" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>LINEAGE NOTES (OPTIONAL)</Text>
      <TextInput style={[styles.cInput, styles.tarotQuestionInput]} value={notes} onChangeText={setNotes}
        placeholder="Any notable family history, patterns, or stories…" placeholderTextColor={TEXT2}
        multiline numberOfLines={3} />

      {!started && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={runReading}>
          <Text style={styles.goBtnText}>✦  Read My Bloodline  ✦</Text>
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
          <ReadingText text={reading} />
        </View>
      ) : null}
    </View>
  );
}

// ── Names tab (Name Change + Business Name) ───────────────────

function NamesTab({ result, readingStyle }) {
  const { name, dob, nums } = result;
  const { lp } = nums;
  const [subTab, setSubTab] = useState('namechange');

  return (
    <View>
      <View style={styles.cSubRow}>
        <TouchableOpacity style={[styles.cSubBtn, subTab === 'namechange' && styles.cSubBtnActive]} onPress={() => setSubTab('namechange')}>
          <Text style={styles.cSubEmoji}>✍️</Text>
          <Text style={[styles.cSubText, subTab === 'namechange' && styles.cSubTextActive]}>NAME CHANGE</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.cSubBtn, subTab === 'business' && styles.cSubBtnActive]} onPress={() => setSubTab('business')}>
          <Text style={styles.cSubEmoji}>💼</Text>
          <Text style={[styles.cSubText, subTab === 'business' && styles.cSubTextActive]}>BUSINESS</Text>
        </TouchableOpacity>
      </View>
      {subTab === 'namechange' && <NameChangePanel name={name} dob={dob} lp={lp} nums={nums} readingStyle={readingStyle} />}
      {subTab === 'business'   && <BusinessPanel   name={name} dob={dob} lp={lp} nums={nums} readingStyle={readingStyle} />}
    </View>
  );
}

function NameChangePanel({ name, dob, lp, nums, readingStyle }) {
  const [newName, setNewName] = useState('');
  const [reason, setReason]   = useState('');
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError]     = useState('');

  const newNums = newName.trim() ? calc(newName.trim(), dob, 'chaldean') : null;

  async function runReading() {
    setError('');
    if (!newName.trim()) return setError('Please enter the proposed new name.');
    setStarted(true);
    setLoading(true);
    try {
      const text = await fetchNameChangeReading(name, newName.trim(), dob, lp, nums, newNums, reason.trim(), readingStyle);
      setReading(text);
    } catch {
      setReading('Unable to reach the oracle. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View>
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
        placeholder="Enter proposed name" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>REASON FOR CHANGE (OPTIONAL)</Text>
      <TextInput style={[styles.cInput, styles.tarotQuestionInput]} value={reason} onChangeText={setReason}
        placeholder="Why are you considering this change?" placeholderTextColor={TEXT2} multiline numberOfLines={2} />

      {error ? <Text style={styles.cError}>{error}</Text> : null}

      {!started && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={runReading}>
          <Text style={styles.goBtnText}>✦  Analyze the Name  ✦</Text>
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
          <ReadingText text={reading} />
        </View>
      ) : null}
    </View>
  );
}

function BusinessPanel({ name, dob, lp, nums, readingStyle }) {
  const [biz1, setBiz1]   = useState('');
  const [biz2, setBiz2]   = useState('');
  const [biz3, setBiz3]   = useState('');
  const [bizType, setBizType] = useState('');
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError]     = useState('');

  async function runReading() {
    setError('');
    const names = [biz1, biz2, biz3].map(n => n.trim()).filter(Boolean);
    if (!names.length) return setError('Please enter at least one business name.');
    setStarted(true);
    setLoading(true);
    try {
      const text = await fetchBusinessReading(name, dob, lp, nums, names, bizType.trim(), readingStyle);
      setReading(text);
    } catch {
      setReading('Unable to reach the oracle. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View>
      <Text style={styles.essence}>Enter up to 3 business name candidates for numerological alignment scoring against your blueprint.</Text>

      <Text style={styles.cInputLabel}>BUSINESS NAME 1</Text>
      <TextInput style={styles.cInput} value={biz1} onChangeText={setBiz1}
        placeholder="Primary candidate" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>BUSINESS NAME 2 (OPTIONAL)</Text>
      <TextInput style={styles.cInput} value={biz2} onChangeText={setBiz2}
        placeholder="Second candidate" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>BUSINESS NAME 3 (OPTIONAL)</Text>
      <TextInput style={styles.cInput} value={biz3} onChangeText={setBiz3}
        placeholder="Third candidate" placeholderTextColor={TEXT2} autoCapitalize="words" />

      <Text style={styles.cInputLabel}>BUSINESS TYPE (OPTIONAL)</Text>
      <TextInput style={styles.cInput} value={bizType} onChangeText={setBizType}
        placeholder="e.g. Healing Arts, Tech Startup, Boutique…" placeholderTextColor={TEXT2} autoCapitalize="words" />

      {error ? <Text style={styles.cError}>{error}</Text> : null}

      {!started && (
        <TouchableOpacity style={[styles.goBtn, { marginTop: 16 }]} onPress={runReading}>
          <Text style={styles.goBtnText}>✦  Analyze the Names  ✦</Text>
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
          <ReadingText text={reading} />
        </View>
      ) : null}
    </View>
  );
}

// ── Cycles tab (Forecast + Pinnacles) ─────────────────────────

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function CyclesTab({ result, readingStyle }) {
  const { name, dob, nums } = result;
  const { lp, d, m, y } = nums;
  const [subTab, setSubTab] = useState('forecast');

  return (
    <View>
      <View style={styles.cSubRow}>
        <TouchableOpacity
          style={[styles.cSubBtn, subTab === 'forecast' && styles.cSubBtnActive]}
          onPress={() => setSubTab('forecast')}
        >
          <Text style={styles.cSubEmoji}>📅</Text>
          <Text style={[styles.cSubText, subTab === 'forecast' && styles.cSubTextActive]}>FORECAST</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.cSubBtn, subTab === 'pinnacles' && styles.cSubBtnActive]}
          onPress={() => setSubTab('pinnacles')}
        >
          <Text style={styles.cSubEmoji}>🏔</Text>
          <Text style={[styles.cSubText, subTab === 'pinnacles' && styles.cSubTextActive]}>PINNACLES</Text>
        </TouchableOpacity>
      </View>

      {subTab === 'forecast'  && <ForecastPanel  name={name} dob={dob} lp={lp} d={d} m={m} readingStyle={readingStyle} />}
      {subTab === 'pinnacles' && <PinnaclesPanel name={name} dob={dob} lp={lp} d={d} m={m} y={y} readingStyle={readingStyle} />}
    </View>
  );
}

function ForecastPanel({ name, dob, lp, d, m, readingStyle }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);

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
      const text = await fetchForecastReading(name, dob, lp, py, year, monthlyNums, readingStyle);
      setReading(text);
    } catch {
      setReading('Unable to reach the oracle. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View>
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
          <ReadingText text={reading} />
        </View>
      ) : null}
    </View>
  );
}

function PinnaclesPanel({ name, dob, lp, d, m, y, readingStyle }) {
  const { pins, chal, fe } = calcCycles(d, m, y, lp);
  const age = new Date().getFullYear() - y;
  const ages = [`Birth–${fe}`, `${fe + 1}–${fe + 9}`, `${fe + 10}–${fe + 18}`, `${fe + 19}+`];

  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);

  async function runReading() {
    setStarted(true);
    setLoading(true);
    try {
      const text = await fetchPinnaclesReading(name, dob, lp, age, pins, chal, ages, readingStyle);
      setReading(text);
    } catch {
      setReading('Unable to reach the oracle. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View>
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
          <Text style={styles.goBtnText}>✦  Read My Soul Chapters  ✦</Text>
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
          <ReadingText text={reading} />
        </View>
      ) : null}
    </View>
  );
}

// ── The Eye tab (Daily Oracle) ─────────────────────────────────

function EyeTab({ result, readingStyle }) {
  const { name, nums } = result;
  const { lp, d, m } = nums;

  const [date, setDate] = useState(new Date());
  const [reading, setReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);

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
    setStarted(false);
    setReading('');
  }
  function nextDay() {
    const n = new Date(date);
    n.setDate(n.getDate() + 1);
    setDate(n);
    setStarted(false);
    setReading('');
  }

  async function runReading() {
    setStarted(true);
    setLoading(true);
    try {
      const text = await fetchDailyReading(name, lp, py, pm, pd, dateStr, readingStyle);
      setReading(text);
    } catch {
      setReading('Unable to reach the oracle. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const eyeCards = [
    { label: 'Personal Year',  value: String(py) },
    { label: 'Personal Month', value: String(pm) },
    { label: 'Personal Day',   value: String(pd), highlight: true },
    { label: 'Life Path',      value: String(lp) },
  ];

  return (
    <View>
      {/* Date navigator */}
      <View style={styles.eyeDateRow}>
        <TouchableOpacity onPress={prevDay} style={styles.eyeDateArrow}>
          <Text style={styles.eyeDateArrowText}>‹</Text>
        </TouchableOpacity>
        <View style={styles.eyeDateCenter}>
          <Text style={styles.eyeDateLabel}>ORACLE DATE</Text>
          <Text style={styles.eyeDateText}>{dateStr}</Text>
        </View>
        <TouchableOpacity onPress={nextDay} style={styles.eyeDateArrow}>
          <Text style={styles.eyeDateArrowText}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Hero number */}
      <View style={styles.eyeHero}>
        <Text style={styles.eyeHeroNum}>{pd}</Text>
        <Text style={styles.eyeHeroLabel}>PERSONAL DAY NUMBER</Text>
      </View>

      {/* 4 number cards */}
      <View style={styles.numGrid}>
        {eyeCards.map((c, i) => (
          <View key={i} style={[styles.numCard, c.highlight && styles.numCardMaster]}>
            <Text style={[styles.numVal, c.highlight && styles.numValMaster]}>{c.value}</Text>
            <Text style={styles.numLabel}>{c.label}</Text>
          </View>
        ))}
      </View>

      {!started && (
        <TouchableOpacity style={styles.goBtn} onPress={runReading}>
          <Text style={styles.goBtnText}>✦  The Oracle Speaks  ✦</Text>
        </TouchableOpacity>
      )}
      {started && !loading && (
        <TouchableOpacity style={styles.goBtn} onPress={() => { setStarted(false); setReading(''); }}>
          <Text style={styles.goBtnText}>✦  New Day Reading  ✦</Text>
        </TouchableOpacity>
      )}
      {loading && (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <ActivityIndicator color={GOLD} />
          <Text style={styles.loadingTxt}>Reading the currents of this day…</Text>
        </View>
      )}
      {reading ? (
        <View style={{ marginTop: 20 }}>
          <View style={styles.divider}><Text style={styles.dividerText}>◆ ✦ ◆</Text></View>
          <ReadingText text={reading} />
        </View>
      ) : null}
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
      <Text style={styles.comingSoonMark}>📖</Text>
      <Text style={styles.comingSoonLabel}>No Saved Readings</Text>
      <Text style={styles.comingSoonSub}>Save a Full Report to build your library</Text>
    </View>
  );

  const STYLE_ICONS = { mystical: '🔮', balanced: '⚖️', raw: '🔥', plain: '✨' };

  return (
    <View>
      <Text style={styles.readingTitle}>✦  READING LIBRARY  ✦</Text>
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
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return (
    <View style={styles.readingBox}>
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
  container: { flex: 1, backgroundColor: BG },

  // Reading For bar (scrolls with content)
  readingForWrap: {
    alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16,
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.22)', borderRadius: 2,
    backgroundColor: 'rgba(232,191,58,0.06)', marginBottom: 20,
  },
  readingForRow: { textAlign: 'center', width: '100%', marginBottom: 2 },
  readingForLabel: { fontFamily: CINZEL, fontSize: 10, color: TEXT2, letterSpacing: 3 },
  readingForName: { fontFamily: CINZEL_BOLD, fontSize: 15, color: GOLD_LT, letterSpacing: 1 },
  readingForSub: { fontFamily: GARAMOND_ITALIC, fontSize: 13, color: TEXT2, textAlign: 'center', lineHeight: 20 },
  switchProfileBtn: {
    marginTop: 12, borderWidth: 1, borderColor: 'rgba(232,191,58,0.22)', borderRadius: 1,
    paddingHorizontal: 20, paddingVertical: 7,
  },
  switchProfileText: { fontFamily: CINZEL, fontSize: 8, color: TEXT2, letterSpacing: 2 },

  // Tab bar — original icon/text sizes, tighter vertical spacing
  tabBar: { borderBottomWidth: 1, borderBottomColor: BORDER, height: 62, overflow: 'hidden', backgroundColor: BG },
  tabBarInner: { gap: 0 },
  tab: { width: SW / 3, paddingVertical: 4, borderBottomWidth: 2, borderBottomColor: 'transparent', alignItems: 'center' },
  tabActive: { borderBottomColor: GOLD, backgroundColor: 'rgba(232,191,58,0.12)' },
  tabIcon: { width: 34, height: 34, marginBottom: 2, opacity: 0.65 },
  tabIconActive: { opacity: 1 },
  tabText: { fontFamily: CINZEL, fontSize: 8, color: 'rgba(232,191,58,0.65)', letterSpacing: 0.8, textAlign: 'center' },
  tabTextActive: { color: GOLD_LT },

  // Oracle Voice bar — original label/emoji sizes, tighter vertical padding
  voiceBar: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 6,
    borderBottomWidth: 1, borderBottomColor: 'rgba(232,191,58,0.14)',
    backgroundColor: BG, gap: 8,
  },
  voiceEmoji: { fontSize: 16 },
  voiceLabel: { fontFamily: CINZEL, fontSize: 8, color: GOLD_DIM, letterSpacing: 2.5 },
  voiceGenderBtn: { borderWidth: 1, borderColor: 'rgba(232,191,58,0.25)', borderRadius: 14, width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  voiceGenderActive: { backgroundColor: 'rgba(232,191,58,0.22)', borderColor: GOLD },
  voiceGenderText: { fontFamily: CINZEL_BOLD, fontSize: 11, color: GOLD_DIM },
  voiceGenderTextActive: { color: GOLD_LT },
  voiceSlider: { flex: 1, height: 26 },
  voicePct: { fontFamily: CINZEL, fontSize: 8, color: GOLD, letterSpacing: 1, minWidth: 28, textAlign: 'right' },

  // Oracle speak buttons (below reading title)
  oracleBtns: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  oracleBtn: { flex: 1, borderWidth: 1, borderColor: 'rgba(232,191,58,0.28)', borderRadius: 2, paddingVertical: 9, alignItems: 'center', backgroundColor: 'rgba(232,191,58,0.06)' },
  oracleBtnActive: { borderColor: GOLD, backgroundColor: 'rgba(232,191,58,0.18)' },
  oracleBtnText: { fontFamily: CINZEL, fontSize: 8, color: GOLD_DIM, letterSpacing: 2 },

  // 2×2 Style grid (scrolls with content)
  styleGrid: { marginBottom: 20, gap: 8 },
  styleGridLabel: {
    fontFamily: CINZEL, fontSize: 8, color: TEXT2,
    letterSpacing: 3, textAlign: 'center', marginBottom: 6,
  },
  styleGridRow: { flexDirection: 'row', gap: 8 },
  stylePill: {
    flex: 1, paddingVertical: 9, borderRadius: 1, borderWidth: 1,
    borderColor: 'rgba(232,191,58,0.22)', backgroundColor: 'rgba(232,191,58,0.06)', alignItems: 'center',
  },
  stylePillActive: { borderColor: GOLD, backgroundColor: 'rgba(232,191,58,0.14)' },
  stylePillText: { fontFamily: GARAMOND, fontSize: 13, color: TEXT2 },
  stylePillTextActive: { color: GOLD_LT },

  // Content
  content: { flex: 1 },
  contentInner: { padding: 20, paddingBottom: 40 },

  // Number grid
  essence: { fontFamily: GARAMOND_ITALIC, color: TEXT2, fontSize: 15, textAlign: 'center', lineHeight: 24, marginBottom: 20 },
  numGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  numCard: {
    flex: 1, minWidth: '45%',
    backgroundColor: 'rgba(232,191,58,0.08)',
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.14)',
    borderRadius: 2, padding: 14, alignItems: 'center',
  },
  numCardMaster: { borderColor: GOLD, backgroundColor: 'rgba(232,191,58,0.12)' },
  numVal: { fontFamily: CINZEL_BOLD, fontSize: 28, color: GOLD_LT, marginBottom: 5, lineHeight: 32 },
  numValMaster: { color: GOLD },
  numLabel: { fontFamily: CINZEL, fontSize: 7, color: TEXT2, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 3 },
  numName: { fontFamily: GARAMOND_ITALIC, fontSize: 12, color: GOLD, textAlign: 'center' },

  // Divider
  divider: { alignItems: 'center', marginVertical: 16 },
  dividerText: { color: GOLD, letterSpacing: 8, opacity: 0.5, fontSize: 12 },

  // Reading
  readingTitle: { fontFamily: CINZEL, fontSize: 11, color: GOLD_LT, letterSpacing: 3, textAlign: 'center', marginBottom: 10 },
  readingBox: {
    backgroundColor: 'rgba(232,191,58,0.05)',
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.12)',
    borderRadius: 2, padding: 20, marginTop: 4,
  },
  readingBody: { fontFamily: GARAMOND_ITALIC, fontSize: 17, color: TEXT_READING, lineHeight: 30 },
  readingBold: { fontFamily: GARAMOND_BOLD, color: GOLD_LT, fontSize: 17 },

  // ── Cycles tab ──
  cycSectionTitle: { fontFamily: CINZEL, fontSize: 9, color: GOLD_DIM, letterSpacing: 3, textAlign: 'center', marginBottom: 12 },
  cycMonthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 20 },
  cycMonthCell: {
    width: '22%', flexGrow: 1, backgroundColor: 'rgba(5,2,13,0.6)', borderWidth: 1,
    borderColor: 'rgba(232,191,58,0.12)', borderRadius: 1, paddingVertical: 10, alignItems: 'center',
  },
  cycMonthCellNow: { borderColor: 'rgba(232,191,58,0.55)', backgroundColor: 'rgba(232,191,58,0.1)' },
  cycMonthNum: { fontFamily: CINZEL_BOLD, fontSize: 22, color: GOLD_LT },
  cycMonthNumNow: { color: GOLD },
  cycMonthName: { fontFamily: CINZEL, fontSize: 6, color: TEXT2, letterSpacing: 1.2, marginTop: 3 },
  cycMonthNameNow: { color: TEXT2 },
  cycPinBorder: { flexDirection: 'row', borderWidth: 1, borderColor: 'rgba(232,191,58,0.14)' },
  cycPinCell: { flex: 1, paddingVertical: 16, paddingHorizontal: 6, alignItems: 'center', gap: 4 },
  cycPinCellDivider: { borderRightWidth: 1, borderRightColor: 'rgba(232,191,58,0.1)' },
  cycPinCellNow: { backgroundColor: 'rgba(232,191,58,0.09)' },
  cycPinNum: { fontFamily: CINZEL_BOLD, fontSize: 26, color: GOLD_LT, lineHeight: 30 },
  cycPinAge: { fontFamily: CINZEL, fontSize: 6, color: TEXT2, letterSpacing: 0.5, textAlign: 'center' },
  cycPinLbl: { fontFamily: CINZEL, fontSize: 6, color: GOLD_DIM, letterSpacing: 1, textAlign: 'center' },
  cycChalNum: { fontFamily: CINZEL_BOLD, fontSize: 26, color: '#ef4444', lineHeight: 30 },

  // The Eye — daily oracle
  eyeDateRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 4 },
  eyeDateArrow: { padding: 14 },
  eyeDateArrowText: { fontFamily: CINZEL, fontSize: 30, color: GOLD_LT },
  eyeDateCenter: { flex: 1, alignItems: 'center' },
  eyeDateLabel: { fontFamily: CINZEL, fontSize: 7, color: TEXT2, letterSpacing: 3, marginBottom: 6 },
  eyeDateText: { fontFamily: CINZEL, fontSize: 13, color: TEXT2, textAlign: 'center', letterSpacing: 1 },
  eyeHero: {
    alignItems: 'center', paddingVertical: 36, marginBottom: 20,
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.22)',
    backgroundColor: 'rgba(232,191,58,0.09)',
  },
  eyeHeroNum: { fontFamily: CINZEL_BOLD, fontSize: 88, color: GOLD_LT, lineHeight: 96 },
  eyeHeroLabel: { fontFamily: CINZEL, fontSize: 9, color: 'rgba(232,191,58,0.7)', letterSpacing: 3, marginTop: 6 },

  // Multiline textarea variant (Ancestry notes etc.)
  tarotQuestionInput: { minHeight: 70, textAlignVertical: 'top' },

  // Tarot — intro phase
  tarotSubHead: { fontFamily: GARAMOND_ITALIC, fontSize: 15, color: TEXT2, textAlign: 'center', marginBottom: 12, marginTop: 8 },
  tarotSubName: { fontFamily: GARAMOND_BOLD, color: TEXT },
  tarotIntroText: { fontFamily: GARAMOND_ITALIC, fontSize: 17, color: TEXT, lineHeight: 28, textAlign: 'center', marginBottom: 20, paddingHorizontal: 4 },
  thinRule: { height: 1, backgroundColor: 'rgba(232,191,58,0.18)', marginVertical: 14 },

  // Tarot — question display
  tarotQuestion: { fontFamily: GARAMOND_ITALIC, fontSize: 16, color: GOLD_LT, textAlign: 'center', marginBottom: 14, paddingHorizontal: 4 },

  // Tarot — spread selection cards
  spreadCard: { backgroundColor: 'rgba(232,191,58,0.06)', borderWidth: 1, borderColor: 'rgba(232,191,58,0.18)', borderRadius: 2, padding: 20, marginBottom: 14 },
  spreadCardTitle: { fontFamily: CINZEL_BOLD, fontSize: 13, color: GOLD_LT, textAlign: 'center', marginBottom: 4 },
  spreadCardSub: { fontFamily: CINZEL, fontSize: 8, color: TEXT2, letterSpacing: 2, textAlign: 'center', marginBottom: 12 },
  spreadCardDesc: { fontFamily: GARAMOND, fontSize: 16, color: TEXT, lineHeight: 26, textAlign: 'center', marginBottom: 10 },
  spreadCardBest: { fontFamily: GARAMOND_ITALIC, fontSize: 14, color: GOLD_DIM, textAlign: 'center', lineHeight: 22 },

  // Tarot — spread header above drawn cards
  spreadHeader: { fontFamily: CINZEL_BOLD, fontSize: 11, color: TEXT2, letterSpacing: 3, marginBottom: 10 },

  // Tarot — drawn card grid
  drawnGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  drawnCardWrap: { alignItems: 'center', marginBottom: 8 },
  drawnCardPos: { fontFamily: CINZEL, fontSize: 7, color: TEXT2, letterSpacing: 2, marginBottom: 6, textAlign: 'center' },
  drawnCardImg: { borderRadius: 4, borderWidth: 1, borderColor: 'rgba(232,191,58,0.35)' },
  drawnCardName: { fontFamily: CINZEL_BOLD, fontSize: 7, color: GOLD_LT, letterSpacing: 1.5, textAlign: 'center', marginTop: 6 },
  drawnCardSuit: { fontFamily: CINZEL, fontSize: 6, color: TEXT2, letterSpacing: 1.5, textAlign: 'center', marginTop: 2 },

  // Legacy emoji tarot grid (kept for safety)
  tarotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  tarotCard: { width: '30%', flexGrow: 1, backgroundColor: 'rgba(232,191,58,0.12)', borderWidth: 1, borderColor: 'rgba(232,191,58,0.28)', borderRadius: 2, padding: 16, alignItems: 'center' },
  tarotRoman: { fontFamily: CINZEL_BOLD, fontSize: 8, color: GOLD_DIM, letterSpacing: 2, marginBottom: 4 },
  tarotIcon: { fontSize: 34, marginBottom: 6 },
  tarotName: { fontFamily: CINZEL, fontSize: 7, letterSpacing: 1.5, color: GOLD_LT, textAlign: 'center', lineHeight: 14, marginBottom: 4 },
  tarotNum: { fontFamily: CINZEL_BOLD, fontSize: 20, color: GOLD_LT },
  tarotLabel: { fontFamily: CINZEL, fontSize: 7, color: TEXT2, letterSpacing: 1.5, textAlign: 'center', marginTop: 3 },

  // Go button (shared) — matches web .go-btn
  goBtn: {
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.45)',
    borderRadius: 1, paddingVertical: 14, alignItems: 'center', marginTop: 16,
    backgroundColor: 'rgba(232,191,58,0.12)',
  },
  goBtnText: { fontFamily: CINZEL_BOLD, fontSize: 11, color: GOLD_LT, letterSpacing: 3 },
  loadingTxt: { fontFamily: CINZEL, fontSize: 8, color: TEXT2, textAlign: 'center', marginTop: 12, letterSpacing: 3 },

  // Coming soon
  comingSoon: { alignItems: 'center', paddingTop: 60 },
  comingSoonMark: { fontSize: 32, color: GOLD, opacity: 0.4, marginBottom: 16 },
  comingSoonLabel: { fontFamily: CINZEL, fontSize: 16, color: GOLD_LT, letterSpacing: 3, marginBottom: 8 },
  comingSoonSub: { fontFamily: GARAMOND_ITALIC, color: TEXT2, fontSize: 15 },

  // Wheel pickers (shared)
  wheelHeaders: { flexDirection: 'row', marginBottom: 2 },
  wheelHeader: { textAlign: 'center', fontFamily: CINZEL, fontSize: 8, color: GOLD_DIM, letterSpacing: 2, opacity: 0.8 },
  wheelRow: { flexDirection: 'row', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: BORDER },
  wheelDivider: { width: StyleSheet.hairlineWidth, backgroundColor: BORDER },
  dateConfirm: { fontFamily: GARAMOND_ITALIC, fontSize: 14, color: TEXT2, textAlign: 'center', marginTop: 10, marginBottom: 4 },

  // ── Profiles tab ──
  pAddNewBtn: {
    borderWidth: 1, borderColor: 'rgba(244,196,48,0.3)', borderStyle: 'dashed',
    borderRadius: 14, paddingVertical: 18, alignItems: 'center', marginBottom: 16,
  },
  pAddNewText: { fontFamily: CINZEL, fontSize: 11, color: GOLD_DIM, letterSpacing: 2 },

  pFormBox: { backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER, borderRadius: 14, padding: 16, marginBottom: 14 },
  pFormTitle: { fontFamily: CINZEL, fontSize: 11, color: GOLD, letterSpacing: 3, textAlign: 'center', marginBottom: 18 },
  pFormBtns: { flexDirection: 'row', gap: 10, marginTop: 16, alignItems: 'center' },
  pCancelBtn: { paddingHorizontal: 16, paddingVertical: 14, alignItems: 'center' },
  pCancelText: { fontFamily: GARAMOND, fontSize: 14, color: TEXT2 },

  pCard: { backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER, borderRadius: 14, marginBottom: 10 },
  pCardActive: { borderColor: GOLD },
  pCardRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
  pGenderCircle: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: 'rgba(100,60,160,0.22)', borderWidth: 1, borderColor: 'rgba(100,60,160,0.4)',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  pGenderCircleActive: { borderColor: GOLD, backgroundColor: 'rgba(244,196,48,0.1)' },
  pGenderIcon: { fontSize: 20, color: TEXT2 },
  pInfo: { flex: 1, minWidth: 0 },
  pName: { fontFamily: CINZEL_BOLD, fontSize: 13, color: GOLD_LT, letterSpacing: 0.5 },
  pDob: { fontFamily: GARAMOND_ITALIC, fontSize: 12, color: TEXT2, marginTop: 2 },
  pActiveBadge: { borderWidth: 1, borderColor: GOLD, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, flexShrink: 0 },
  pActiveBadgeText: { fontFamily: CINZEL, fontSize: 8, color: GOLD, letterSpacing: 1 },
  pSetActiveBtn: { borderWidth: 1, borderColor: BORDER, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, flexShrink: 0 },
  pSetActiveBtnText: { fontFamily: CINZEL, fontSize: 8, color: TEXT2, letterSpacing: 0.5 },
  pIconBtn: { padding: 6 },
  pExpandArrow: { fontSize: 11, color: TEXT2 },
  pMenuDots: { fontSize: 20, color: TEXT2, lineHeight: 22 },
  pMenuRow: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: BORDER, padding: 10, gap: 8 },
  pMenuInlineBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10, borderWidth: 1, borderColor: BORDER, backgroundColor: 'rgba(255,255,255,0.03)' },
  pMenuInlineBtnDanger: { borderColor: 'rgba(229,115,115,0.25)' },
  pMenuInlineBtnText: { fontFamily: GARAMOND, fontSize: 14, color: TEXT2 },
  pExpanded: { paddingHorizontal: 14, paddingBottom: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: BORDER },
  pNums: { fontFamily: GARAMOND, fontSize: 13, color: GOLD_DIM, letterSpacing: 0.3, marginTop: 10, textAlign: 'center' },
  pExpandDetail: { fontFamily: GARAMOND_ITALIC, fontSize: 13, color: TEXT2, marginTop: 4, textAlign: 'center' },
  pEditForm: { padding: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: BORDER },

  pGenderRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  pGenderPill: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: BORDER, backgroundColor: 'rgba(255,255,255,0.03)', alignItems: 'center' },
  pGenderPillActive: { borderColor: GOLD, backgroundColor: 'rgba(244,196,48,0.08)' },
  pGenderPillText: { fontFamily: GARAMOND, fontSize: 14, color: TEXT2 },
  pGenderPillTextActive: { color: GOLD },

  pBloodPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: BORDER, backgroundColor: SURFACE },
  pBloodPillActive: { borderColor: GOLD, backgroundColor: 'rgba(244,196,48,0.1)' },
  pBloodPillText: { fontFamily: GARAMOND, fontSize: 13, color: TEXT2 },
  pBloodPillTextActive: { color: GOLD },

  // ── Compat tab ──
  cSubRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  cSubBtn: { flex: 1, paddingVertical: 20, borderRadius: 16, borderWidth: 1, borderColor: BORDER, alignItems: 'center', backgroundColor: SURFACE, gap: 5 },
  cSubBtnActive: { borderColor: GOLD, backgroundColor: 'rgba(244,196,48,0.1)' },
  cSubEmoji: { fontSize: 26 },
  cSubText: { fontFamily: CINZEL, fontSize: 10, color: TEXT2, letterSpacing: 2 },
  cSubTextActive: { color: GOLD_LT },

  cSoulBox: {
    borderWidth: 1, borderColor: BORDER, borderRadius: 14,
    padding: 16, marginBottom: 6, backgroundColor: 'rgba(255,255,255,0.02)',
  },
  cSoulBoxHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  cSoulBoxTitle: { fontFamily: CINZEL, fontSize: 9, color: GOLD_DIM, letterSpacing: 3 },
  cSoulBoxLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: BORDER },
  cPersonLabel: { fontFamily: CINZEL, fontSize: 8, color: GOLD_DIM, letterSpacing: 2, marginTop: 14, marginBottom: 7 },
  cAddProfileLink: { alignItems: 'center', paddingTop: 16, paddingBottom: 4 },
  cAddProfileText: { fontFamily: GARAMOND_ITALIC, fontSize: 14, color: GOLD_DIM },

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

  cInputLabel: { fontFamily: CINZEL, fontSize: 7, color: TEXT2, letterSpacing: 3, marginBottom: 6, marginTop: 16 },
  cInput: { backgroundColor: 'rgba(5,2,13,0.7)', borderWidth: 1, borderColor: 'rgba(232,191,58,0.22)', borderRadius: 1, padding: 11, color: TEXT, fontFamily: GARAMOND, fontSize: 16 },
  cError: { color: '#e57373', fontFamily: GARAMOND, fontSize: 14, textAlign: 'center', marginTop: 10 },
  cBarRow: { marginBottom: 14 },
  cBarMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  cBarLabel: { fontFamily: CINZEL, fontSize: 7, color: TEXT2, letterSpacing: 1.4, textTransform: 'uppercase' },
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
  savedDob: { fontFamily: GARAMOND_ITALIC, fontSize: 13, color: TEXT2, marginTop: 2 },
  savedIcon: { fontSize: 22, marginLeft: 8 },
  savedDate: { fontFamily: CINZEL, fontSize: 8, color: TEXT2, letterSpacing: 1.5, marginBottom: 8 },
  savedPreview: { fontFamily: GARAMOND_ITALIC, fontSize: 13, color: TEXT2, lineHeight: 20, marginBottom: 12 },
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
  actionBtnText: { fontFamily: CINZEL, fontSize: 7, color: TEXT2, letterSpacing: 1.6, textTransform: 'uppercase' },
  newReportBtn: {
    borderWidth: 1, borderColor: 'rgba(232,191,58,0.22)', borderRadius: 1,
    paddingVertical: 12, alignItems: 'center', marginTop: 8,
  },
  newReportBtnText: { fontFamily: CINZEL, fontSize: 9, color: TEXT2, letterSpacing: 3 },
});
