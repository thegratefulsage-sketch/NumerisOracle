// ── Claude API — via Numeris Oracle proxy worker ──
const PROXY_URL = 'https://numeris-proxy.thegratefulsage.workers.dev';
const MODEL = 'claude-haiku-4-5-20251001';

const SACRED_INVOCATION = 'Before this reading begins, we invoke the presence of the highest benevolent intelligence, the light of Source, and the guidance of the Ascended Masters — Yeshua, Saint Germain, and all beings of unconditional love and divine truth. We ask that only the highest, most accurate, most healing and empowering truth flows through this reading. May this message serve the highest good of the soul receiving it. May all shadow be transformed into light. May all confusion be met with clarity. May this reading be a vessel of divine love. So it is. ';

const STYLE_INSTRUCTIONS = {
  mystical:  'Write in deeply mystical, poetic, oracle-like language. Use vivid metaphor, sacred symbolism, and ancient wisdom. Let every word shimmer with divine light.',
  balanced:  'Write in a balanced tone — grounded yet spiritual, accessible yet profound. Blend practical insight with mystical depth.',
  raw:       'Write with raw, unfiltered honesty. Speak the direct, unvarnished truth of what the numbers reveal. No spiritual bypass. No softening. Truth above all.',
  plain:     'Write in simple, plain, everyday language. No mystical jargon or elaborate metaphors. Be clear, direct, and easy to understand for someone new to numerology.',
};

function styleInstr(style) {
  return STYLE_INSTRUCTIONS[style] || STYLE_INSTRUCTIONS.mystical;
}

export async function fetchReading(name, dob, nums, style = 'mystical') {
  const { lp, ex, su, pe } = nums;
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const prompt = SACRED_INVOCATION + `You are NUMERIS, a sacred numerology oracle. This is a full soul blueprint reading using the Chaldean system.
RULES: Write every section completely before moving to the next. Never leave a sentence unfinished.
Name: ${name} | Born: ${born}
Life Path: ${lp}${lp===11||lp===22||lp===33?' (MASTER NUMBER)':''}, Expression: ${ex}, Soul Urge: ${su}, Personality: ${pe}

1. **Opening** — 3 sentences welcoming this soul and acknowledging the power of their specific blueprint.
2. **Life Path ${lp}${lp===11||lp===22||lp===33?' — Master Number':''}** — 6 sentences: core journey, shadow patterns, breakthrough, wisdom, what success feels like, one powerful truth about who they are becoming.
3. **Expression ${ex}** — 4 sentences: how they are meant to show up in the world, their natural gifts, how others experience them.
4. **Soul Urge ${su}** — 4 sentences: the deepest longing of their heart, what truly drives them from within.
5. **Personality ${pe}** — 3 sentences: the first impression they leave, their outer mask and shield.
6. **The Sacred Synthesis** — 5 closing sentences weaving all numbers into one unified message. End with a powerful, memorable final statement.

${styleInstr(style)} Bold headers. Complete every section fully.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2500, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchCompatReading(n1, d1, nums1, n2, d2, nums2, relType, style = 'mystical') {
  const { lp: lp1, ex: ex1, su: su1, pe: pe1 } = nums1;
  const { lp: lp2, ex: ex2, su: su2, pe: pe2 } = nums2;
  const born1 = new Date(d1 + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const born2 = new Date(d2 + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  function hs(a, b) { return Math.max(25, 100 - Math.abs((a % 9 || 9) - (b % 9 || 9)) * 13); }
  const scLp = hs(lp1, lp2), scEx = hs(ex1, ex2), scSu = hs(su1, su2);
  const ov = Math.round(scLp * 0.4 + scEx * 0.3 + scSu * 0.3);

  const prompt = SACRED_INVOCATION + `You are NUMERIS. This is a ${relType} compatibility reading using the Chaldean system.
RULES: Write every section completely before moving to the next. Each section header must be written EXACTLY as shown. Never leave a sentence unfinished. Keep all language strictly appropriate to the relationship type — no romantic language unless the type is romantic partnership.
${n1} (${born1}): LP ${lp1}, Ex ${ex1}, SU ${su1}, Pe ${pe1}
${n2} (${born2}): LP ${lp2}, Ex ${ex2}, SU ${su2}, Pe ${pe2}
Relationship: ${relType} | Overall harmony: ${ov}%
1. **The Soul Pairing** — nature of this meeting numerologically (2 sentences)
2. **Life Path Harmony (${lp1} & ${lp2})** — how core journeys interact (3 sentences)
3. **Expression Dynamics (${ex1} & ${ex2})** — outer energies blend or challenge (2-3 sentences)
4. **Soul Urge Connection (${su1} & ${su2})** — hidden emotional current between them (2-3 sentences)
5. **What They Build Together** — unique gifts of this pairing (2-3 sentences)
6. **Sacred Tensions** — friction and why it exists for growth (2-3 sentences)
7. **The Oracle's Verdict** — ultimate truth about this ${relType} connection (3-4 sentences)
${styleInstr(style)} Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2500, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchTarotReading(name, dob, nums, py, tarotCards, style = 'mystical', question = '') {
  const { lp, ex, su, pe } = nums;
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const cardList = tarotCards.map(c => `${c.label}: ${c.tarot.name} (${c.n}) — ${c.tarot.meaning}`).join('\n');
  const questionSec = question
    ? `\n**Reading for "${question}"** - 4 sentences drawing on all five cards: what specific guidance the Tarot and numbers offer for this question or theme.\n`
    : '';

  const prompt = SACRED_INVOCATION + `You are NUMERIS, a reader versed in both numerology and Tarot. Provide a COMPLETE Tarot and numerology correspondence reading, every section fully written.

Name: ${name} | Born: ${born}${question ? ` | Question: ${question}` : ''}
Life Path: ${lp}, Expression: ${ex}, Soul Urge: ${su}, Personality: ${pe}, Personal Year: ${py}

Major Arcana correspondences:
${cardList}

Write each section completely with bold headers:

**Opening** - 3 sentences on the profound relationship between numbers and Tarot archetypes, and what it means that this specific spread has appeared for this person.

**Life Path Card - ${tarotCards[0].tarot.name}** - 4 sentences: how this archetype embodies their core soul journey, the lessons this card brings, its light and shadow aspects, and what the Tarot says about who they are here to become.

**Expression Card - ${tarotCards[1].tarot.name}** - 3 sentences: how this archetype reflects their outer gifts and the way they are meant to show up in the world.

**Soul Urge Card - ${tarotCards[2].tarot.name}** - 3 sentences: how this archetype reveals the deepest longing and what truly drives them from within.

**Personality Card - ${tarotCards[3].tarot.name}** - 3 sentences: how the world experiences them through this archetypal lens.

**Personal Year Card - ${tarotCards[4].tarot.name}** - 3 sentences: what this archetype says about the energy at work in their life this year.
${questionSec}
**The Full Spread Reading** - 5 sentences synthesizing all five cards as a unified message. End with a powerful oracle statement.

${styleInstr(style)}`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2500, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchForecastReading(name, dob, lp, py, year, monthlyNums, style = 'mystical') {
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const MS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const ml = monthlyNums.map((n, i) => `${MS[i]}:${n}`).join(', ');
  const q1 = monthlyNums.slice(0, 3).join('/');
  const q2 = monthlyNums.slice(3, 6).join('/');
  const q3 = monthlyNums.slice(6, 9).join('/');
  const q4 = monthlyNums.slice(9).join('/');
  const isMaster = lp === 11 || lp === 22 || lp === 33;

  const prompt = SACRED_INVOCATION + `You are NUMERIS. Personal year forecast.
Name: ${name} | Born: ${born}
Personal Year ${year}: ${py}${isMaster ? ' (MASTER YEAR)' : ''}
Monthly numbers: ${ml}

Write each section completely with bold headers:

**Personal Year ${py} — Theme of ${year}** — overarching energy, what it demands and offers (3-4 sentences)

**First Quarter (Jan–Mar)** — months ${q1} and what they bring (2-3 sentences)

**Second Quarter (Apr–Jun)** — months ${q2} and what they bring (2-3 sentences)

**Third Quarter (Jul–Sep)** — months ${q3} and what they bring (2-3 sentences)

**Fourth Quarter (Oct–Dec)** — months ${q4} and what they bring (2-3 sentences)

**Peak Month of ${year}** — the most powerful month and why (2 sentences)

**Caution Month** — the most challenging month and how to navigate it (2 sentences)

**Oracle's Message for ${year}** — sacred wisdom for this personal year (3 sentences)

${styleInstr(style)} Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchPinnaclesReading(name, dob, lp, age, pins, chal, ages, style = 'mystical') {
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const prompt = SACRED_INVOCATION + `You are NUMERIS. Life pinnacles and challenges reading.
Name: ${name} | Born: ${born} | Age: ~${age} | Life Path: ${lp}
Pinnacles: 1=${pins[0]} (${ages[0]}), 2=${pins[1]} (${ages[1]}), 3=${pins[2]} (${ages[2]}), 4=${pins[3]} (${ages[3]})
Challenges: 1=${chal[0]}, 2=${chal[1]}, 3=${chal[2]}, 4=${chal[3]}

Write each section completely with bold headers:

**Opening** — what pinnacles are as soul chapters (2 sentences)

**First Pinnacle ${pins[0]}** — the foundation chapter, ${ages[0]} (2-3 sentences)

**Second Pinnacle ${pins[1]}** — the building chapter, ${ages[1]} (2-3 sentences)

**Third Pinnacle ${pins[2]}** — the harvest chapter, ${ages[2]} (2-3 sentences)

**Fourth Pinnacle ${pins[3]}** — the legacy chapter, ${ages[3]} (2-3 sentences)

**The Challenge Path** — how challenges ${chal.join(', ')} weave through as soul lessons (3 sentences)

**Where They Are Now** — at ~${age}, which chapter they occupy and what it demands (3-4 sentences)

**The Grand Design** — all chapters as one arc (2-3 sentences)

${styleInstr(style)} Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchAncestryReading(name, dob, nums, bloodType, heritage, surnames, notes, style = 'mystical') {
  const { lp, ex, su, pe } = nums;
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const rhNeg = bloodType && bloodType.includes('-');
  const isMaster = lp === 11 || lp === 22 || lp === 33;

  const prompt = SACRED_INVOCATION + `You are NUMERIS, an esoteric ancestral bloodline reader.
Name: ${name} | Born: ${born}
${bloodType ? 'Blood: ' + bloodType + (rhNeg ? ' (Rh Negative)' : '') : ''}
${heritage ? 'Heritage: ' + heritage : ''}
${surnames ? 'Surnames: ' + surnames : ''}
${notes ? 'Lineage notes: ' + notes : ''}
Numbers: LP ${lp}${isMaster ? ' (MASTER)' : ''}, Ex ${ex}, SU ${su}, Pe ${pe}

Write each section completely with bold headers:

**The Bloodline Signature** — how numbers interweave with ancestral heritage (3-4 sentences)
${rhNeg ? '\n**The Rh Negative Mystery** — esoteric significance, ancient theories, how it manifests in this blueprint (3-4 sentences)\n' : ''}
**Ancestral Gifts** — abilities and powers the lineage carries (3 sentences)

**The Karmic Inheritance** — ancestral wounds or patterns to heal (3 sentences)
${surnames ? `\n**The Surname Codes** — numerological significance of ${surnames} (2-3 sentences)\n` : ''}
**Soul Mission Within the Lineage** — why this soul chose this bloodline (3-4 sentences)

**Message from the Ancestors** — what the ancestral line says directly (3-4 sentences, in ancestors' voice)

${styleInstr(style)} Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchNameChangeReading(curName, newName, dob, lp, nums1, nums2, reason, style = 'mystical') {
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const prompt = SACRED_INVOCATION + `You are NUMERIS. Name change analysis.
Born: ${born} | Life Path: ${lp} (fixed)
Current "${curName}": Expression ${nums1.ex}, Soul Urge ${nums1.su}, Personality ${nums1.pe}
Proposed "${newName}": Expression ${nums2.ex}, Soul Urge ${nums2.su}, Personality ${nums2.pe}
${reason ? 'Reason: ' + reason : ''}

Write each section completely with bold headers:

**The Power of Names** — changing a name as a vibrational act (2 sentences)

**Current Name "${curName}"** — energy it has shaped and carried (3 sentences)

**Proposed Name "${newName}"** — new vibrational field it opens (3 sentences)

**Expression Shift (${nums1.ex}→${nums2.ex})** — what changes in outer destiny (2-3 sentences)

**Soul Urge Shift (${nums1.su}→${nums2.su})** — how inner desire changes (2-3 sentences)

**Personality Shift (${nums1.pe}→${nums2.pe})** — how the world will see them differently (2 sentences)

**Alignment with Life Path ${lp}** — harmony or tension with the new name (2-3 sentences)

**Oracle's Recommendation** — should they change it, and when? (3-4 sentences, decisive)

${styleInstr(style)} Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchBusinessReading(owner, dob, lp, nums, bizNames, bizType, style = 'mystical') {
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const { ex, su, pe } = nums;
  const isMaster = lp === 11 || lp === 22 || lp === 33;

  function nameVal(n) {
    const CHALD = {A:1,B:2,C:3,D:4,E:5,F:8,G:3,H:5,I:1,J:1,K:2,L:3,M:4,N:5,O:7,P:8,Q:1,R:2,S:3,T:4,U:6,V:6,W:6,X:5,Y:1,Z:7};
    function ds(x) { return String(x).split('').reduce((a,c)=>a+(parseInt(c)||0),0); }
    function red(x,m=true) { if(m&&(x===11||x===22||x===33))return x; if(x<10)return x; return red(ds(x),m); }
    const v = n.toUpperCase().replace(/[^A-Z]/g,'').split('').reduce((a,c)=>a+(CHALD[c]||0),0);
    return red(v, true);
  }
  function alignScore(bv) {
    const diff = Math.abs((bv%9||9) - (lp%9||9));
    if (diff === 0) return { score: 'Perfect', pct: 100 };
    if (diff <= 2) return { score: 'Strong', pct: 85 };
    if (diff <= 4) return { score: 'Good', pct: 70 };
    return { score: 'Workable', pct: 55 };
  }

  const bizData = bizNames.map(n => { const v = nameVal(n); return { name: n, val: v, align: alignScore(v) }; });
  const bizList = bizData.map(b => `"${b.name}" — Value: ${b.val}, Alignment: ${b.align.score} (${b.align.pct}%)`).join('\n');
  const bizSections = bizData.map(b =>
    `**"${b.name}" — Numerological Value ${b.val}** — 4 sentences: vibrational profile, what energy it attracts, alignment with Life Path ${lp} (${b.align.score}), what customers and opportunities it magnetizes.`
  ).join('\n\n');
  const compSec = bizData.length > 1
    ? `**Comparative Recommendation** — 4 sentences comparing all ${bizData.length} names, which is numerologically strongest for this person and why.\n\n`
    : '';

  const prompt = SACRED_INVOCATION + `You are NUMERIS, a numerologist specializing in business name analysis.
Owner: ${owner} | Born: ${born}
Owner numbers (Chaldean): Life Path ${lp}${isMaster ? ' (MASTER)' : ''}, Expression ${ex}, Soul Urge ${su}, Personality ${pe}
${bizType ? 'Business type: ' + bizType : ''}

Business name analysis:
${bizList}

Write each section completely in flowing prose, bold headers:

**Opening** — why a business name carries vibrational power (3 sentences)

**Owner Business Blueprint** — Life Path ${lp}'s entrepreneurial gifts and the energy they need their business to carry (3 sentences)

${bizSections}

${compSec}**Auspicious Naming Principles** — what numerological value would be ideal and what letters to incorporate (3 sentences)

**The Oracle Business Verdict** — final recommendation, adjustments, long-term destiny (4 sentences)

${styleInstr(style)} Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2500, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchDailyReading(name, lp, py, pm, pd, dateStr, style = 'mystical') {
  const prompt = SACRED_INVOCATION + `You are NUMERIS. Personal day oracle reading for ${name} (Life Path ${lp}).
Date: ${dateStr} | Personal Year: ${py} | Personal Month: ${pm} | Personal Day: ${pd}

Write each section completely with bold headers:

**Personal Day ${pd}** — the energy of this day and how to work with it (3-4 sentences)

**Best Focus** — the most aligned activity or intention for today (2 sentences)

**What to Avoid** — the energy working against today's vibration (2 sentences)

**A Word for Today** — one powerful word and why this word carries the frequency of this day (2 sentences)

**Oracle's Whisper** — an intuitive personal message for ${name} today (2-3 sentences)

${styleInstr(style)} Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 1500, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchSpreadReading(name, dob, nums, question, spreadName, positions, drawnCards, style = 'mystical') {
  const { lp, ex, su, pe } = nums;
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const cardList = drawnCards.map((c, i) => `${i + 1}. ${positions[i]}: ${c.name} (${c.suit})`).join('\n');
  const questionLine = question ? `Question: "${question}"\n` : '';
  const sectionList = drawnCards.map((c, i) =>
    `**${positions[i]} — ${c.name}** — 3 sentences: what this card means in this position, what specific guidance or warning it carries for ${name}, and how it speaks to the ${question ? 'question at hand' : "present situation"}.`
  ).join('\n\n');

  const prompt = SACRED_INVOCATION + `You are NUMERIS, a mystical Tarot oracle. Write a COMPLETE ${spreadName} reading. Every section must be fully written.
Name: ${name} | Born: ${born} | Life Path: ${lp}, Expression: ${ex}, Soul Urge: ${su}, Personality: ${pe}
${questionLine}
Cards drawn:
${cardList}

Write each section completely, bold headers:

**Opening** — 3 sentences on what this specific combination of cards has come to reveal for ${name}, and what the Tarot is trying to illuminate right now.

${sectionList}

**The Full Message** — 5 sentences weaving all ${drawnCards.length} cards into one unified transmission. What story are these cards collectively telling? What is the Tarot, through this spread, urging this soul to know, do, or release? End with a powerful oracle statement that speaks directly to the heart.

${styleInstr(style)} Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 3000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}
