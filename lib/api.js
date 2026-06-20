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
