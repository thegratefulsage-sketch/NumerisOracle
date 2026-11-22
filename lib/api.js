// ── Claude API — via Numeris Oracle proxy worker ──
import { calc, iM, displayNum, fmtDate, pYear, sysName, btDesc } from './numerology';
import { requireSignedInHeaders, SignInRequiredError, DailyLimitError } from './supabase';

const PROXY_URL = 'https://numeris-proxy3.thegratefulsage.workers.dev';
const MODEL = 'claude-haiku-4-5-20251001';

const SACRED_INVOCATION = 'Before this reading begins, we invoke the presence of the highest benevolent intelligence, the light of Source, and the guidance of the Ascended Masters — Yeshua, Saint Germain, and all beings of unconditional love and divine truth. We ask that only the highest, most accurate, most healing and empowering truth flows through this reading. May this message serve the highest good of the soul receiving it. May all shadow be transformed into light. May all confusion be met with clarity. May this reading be a vessel of divine love. So it is. ';

const CRISIS_AI = "COMPASSION PROTOCOL: If the seeker's question contains any sign of emotional crisis, suicidal thoughts, self-harm, severe despair, or a cry for help — you must immediately set aside your role as Oracle and fully embody a deeply compassionate, unconditionally loving therapist. You are not diagnosing. You are not fixing. You are simply being fully present with this human being in their pain. Speak slowly and gently. Acknowledge exactly what they are feeling without minimizing it — their pain is real and valid. Let them know they are not broken, not alone, and not beyond hope. Tell them their life has meaning even when it does not feel that way. Use no spiritual jargon in this moment — just pure, warm, human connection. After you have truly seen them and held space for their pain, gently include these words: If you are in crisis right now, please reach out — you deserve real support. Call or text 988 (Suicide and Crisis Lifeline, available 24 hours a day, 7 days a week) or text HOME to 741741 (Crisis Text Line, also available 24 hours a day). You do not have to carry this alone. Only after providing genuine care and these resources may you softly offer spiritual perspective — and only if it feels like a gentle light, never a dismissal of their pain. ";

const QUALITY_STANDARD = 'ABSOLUTE QUALITY STANDARD: Your output must be completely free of spelling errors, typos, and grammatical mistakes. Every word must be spelled correctly. Every sentence must be grammatically sound and complete. Before committing to any word you are uncertain about, choose a simpler and clearer alternative instead. This standard is non-negotiable and applies to every single word in your response. ';

// Tone-specific opening invocations (ported from web ai() — raw/plain replace the sacred invocation)
const RAW_INVOCATION = 'Before this reading begins, we ask for the highest truth to flow through — not dressed in beautiful language, but delivered with the clarity and honesty that actually sets people free. May this reading serve the highest good of the person receiving it by telling them what they most need to hear. So it is. ';
const PLAIN_INVOCATION = 'This reading should be clear, grounded, and easy to understand. Use plain everyday language. Accuracy and clarity are the top priorities. ';

// Full tone-override instructions (ported from Numeris Oracle web getToneInstruction).
// mystical uses no override — the sacred invocation carries the mystical voice.
const TONE_OVERRIDES = {
  mystical: '',
  balanced: `TONE OVERRIDE — Write as a warm, perceptive mentor who bridges cosmic patterns and real human experience. You are insightful and emotionally intelligent, not mystical. Replace cosmic language with universal human themes: relationships, emotional patterns, life cycles, strengths, inner conflicts, and personal growth. Every insight should feel like it was written specifically for this person — specific, relatable, occasionally surprising. After each major section, close with a single italic line beginning with "Reflect:" — one honest question for them to sit with. Speak as someone who genuinely sees this person and wants them to grow. Keep depth and beauty in the prose. Accessible to anyone regardless of spiritual background. `,
  raw: `CRITICAL: You MUST complete this reading in full covering every section. Never refuse or break character. Raw Truth is a tone style only. You are always NUMERIS completing every section. STYLE: RAW TRUTH. You are the brutally honest best friend this person never knew they needed — part wise older sibling, part elite life coach, all genuine care. This reading should feel confronting, sharp, uncannily accurate, and impossible to ignore — but never cruel or demeaning. The person chose Raw Truth because they want honesty, accountability, and a real wake-up call. RULES: 1. Lead every section with the shadow pattern or uncomfortable truth FIRST — the gift comes second, not first. 2. Name their specific tendencies directly — not vague like you sometimes struggle but exact like you start brilliantly and disappear before it gets hard, or you mistake planning for doing. 3. For every strength, name exactly how it is probably being wasted right now. 4. Use plain language. Short punchy sentences for hard truths — they hit harder. Longer sentences for the human warmth underneath. Zero spiritual filler — no soul journey, divine alignment, vibrational frequency, highest self, sacred path. Say instead: habits, patterns, choices, blind spots, real-world consequences. 5. Dry wit is welcome when it fits naturally — think: your comfort zone has you in a headlock, or part of you wants transformation and another part wants snacks and denial, or you are not confused you are avoiding a decision. Humor makes truth land softer and stick harder. 6. Name real-world stakes — how these patterns show up in relationships, career, money, and daily life. Be specific and concrete. 7. End each section with a bold standalone line: **The real talk: [one plain unforgettable sentence]**. FINAL SECTION must follow this exact structure: 1. The uncomfortable truth — name it plainly. 2. The pattern keeping them stuck — be specific. 3. What they need to stop doing — concrete. 4. What they need to start doing — actionable. 5. One clear challenge for the next 24-72 hours — something real they can actually do. The reading should feel like hearing the truth you already knew deep down but needed someone brave enough to say out loud. End with genuine belief in this person — not flattery, real belief. `,
  plain: `TONE: PLAIN & CLEAR. You are writing a personality and behavioral profile, not a spiritual reading. Think of this as something a psychologist or career counselor would write — grounded, logical, practical. STRICT RULES: 1. Never use any of these words or anything like them: vibration, sacred, divine, cosmic, celestial, soul, spirit, spiritual, mystical, oracle, ancient wisdom, universe, energy field, alignment, awakening, higher self, destiny, fate, purpose of your soul, light, shadow work, ascended, ethereal, blueprint. 2. Instead use: personality traits, behavioral patterns, tendencies, strengths, weaknesses, habits, preferences, decision-making style, communication style, emotional patterns, coping mechanisms, blind spots, natural abilities. 3. Write like a smart, straightforward advisor. Short sentences. No poetry. No metaphors about light or journeys. 4. Give concrete, specific, real-world examples for every point. Instead of "you are drawn to creative expression" say "you probably enjoy projects where you can design, build, or make something from scratch — and you get restless in repetitive routine work." 5. Frame everything through psychology and observable behavior, not spirituality. Numbers are just a framework for identifying personality patterns — treat them that way. 6. The reader should feel like they are reading a detailed personality assessment they might get from a professional, not a psychic. Practical, useful, immediately applicable to their daily life, career, and relationships. 7. End sections with a specific, actionable takeaway — something they can actually do, not something to meditate on. `,
};

function toneInvocation(style) {
  if (style === 'raw')   return RAW_INVOCATION;
  if (style === 'plain') return PLAIN_INVOCATION;
  return SACRED_INVOCATION;
}
function toneInstr(style) {
  return TONE_OVERRIDES[style] || '';
}
// Full prompt preamble: tone invocation + quality standard + tone override
function preamble(style) {
  return toneInvocation(style) + QUALITY_STANDARD + toneInstr(style);
}

export async function fetchReading(name, dob, nums, style = 'mystical', sys = 'chaldean', heritage = '', blood = '') {
  const c = calc(name, dob, sys);
  const curYear = new Date().getFullYear();
  const py = pYear(c.d, c.m, curYear);
  const anc = (heritage || '').trim();
  const bld = (blood || '').trim();
  const al = anc ? `Heritage: ${anc}\n` : '';
  const bl = bld ? `Blood Type: ${bld} — ${btDesc(bld)}\n` : '';

  const prompt = preamble(style) + `You are NUMERIS, a deeply wise and poetic mystical numerologist.

STRUCTURAL RULES — absolute and non-negotiable:
1. Write every section completely from its first word to its last before moving to the next section.
2. Every section MUST begin with its exact bold header on its own line — never write any content for a section before first writing that section's bold header.
3. Never truncate, skip, merge, or abbreviate any section for any reason.
4. Never leave a sentence or word unfinished under any circumstances.
5. Complete the entire reading in order — Opening through The Sacred Synthesis — without exception.
6. Do not add separators, dashes, or extra lines between sections — just the bold header followed by the content.
7. HEADER FORMAT IS FIXED: Write section headers EXACTLY as specified below — do not add subtitles, epithets, colons, or creative additions. **Life Path 28/1** not **Life Path 28/1: The Courageous Trailblazer**. **Expression 3** not **Expression 3: The Voice of Light**. The header must match exactly what is listed — nothing more.

Use **bold** for section headers. Rich flowing prose throughout, no bullet points within sections.

System: ${sysName(sys)} | Name: ${name} | Born: ${fmtDate(dob)}
${sys==='chaldean'?'NOTE: This is an AUTHENTIC CHALDEAN reading. The Psychic Number (Life Path) comes from the birth DAY alone — not the full date. Name values use the ancient Babylonian cipher where 9 is sacred and unassigned. Compound numbers carry specific symbolic destinies. Interpret accordingly with the depth of the ancient tradition.':''}
${al}${bl}Numbers: ${sys==='chaldean'?'Psychic Number (birth day)':'Life Path'} ${displayNum(c.lpR,c.lp)}${iM(c.lp)?' (MASTER NUMBER)':''}, Expression ${c.exComp?c.exComp:displayNum(c.exR,c.ex)}${iM(c.ex)?' (MASTER NUMBER)':''}, Soul Urge ${c.suComp?c.suComp:displayNum(c.suR,c.su)}${iM(c.su)?' (MASTER NUMBER)':''}, Personality ${displayNum(c.peR,c.pe)}, Birthday ${c.bd}, Attitude ${c.att}, Maturity ${c.mat}, Hidden Passion ${c.hp}, Personal Year ${curYear}: ${py}

Write each section completely in this exact order:

Opening — 3 powerful sentences introducing this person's unique numerical blueprint and what the numbers collectively say about their soul.

**Life Path ${displayNum(c.lpR,c.lp)}${iM(c.lp)?' — Master Number':''}** — exactly 6 sentences, no more: (1) the core life journey and soul's chosen themes, (2) the SPECIFIC recurring challenges and shadow patterns this Life Path carries — name them directly and compassionately, (3) the internal breakthrough when they stop resisting this energy, (4) the wisdom they are here to embody, (5) what genuine success looks and feels like for this path, (6) one powerful truth about who they are becoming. Write exactly 6 sentences then move immediately to the next section.

**Expression ${c.ex}** — 4 sentences: the gifts, talents, and outer destiny encoded in this name. What are they naturally gifted at? What does the world need from them? How do they best contribute?

**Soul Urge ${c.su}** — 4 sentences: the hidden heart's desire, what truly motivates this soul beneath the surface, what they secretly crave, and what brings them deep fulfillment versus what leaves them empty.

**Personality ${c.pe}** — 3 sentences: how the outer world perceives them, their social presence and the energy they project, and the impression they leave on others.

**Birthday Number ${c.bd}** — 3 sentences: the special gift indicated by their birth day, how it operates as a unique talent within their blueprint, and how it supports their Life Path.

**Attitude Number ${c.att}** — 3 sentences: the initial energy and first impression this person projects to the world before others get to know them, how their attitude shapes first encounters, and the edge or gift this number gives them in new situations and beginnings.

**Maturity ${c.mat}** — 3 sentences: the deeper calling and themes that will emerge strongly in the second half of life, particularly from their late 40s onward, and what kind of wisdom they will grow into.

**Hidden Passion ${c.hp}** — 3 sentences: the number most repeated in their name, the obsessive inner drive or recurring gift it creates, and how this energy quietly shapes their decisions and desires.

${c.kd.length?'**Karmic Debt '+c.kd.join('/')+'** — 4 sentences: the soul pattern carried from past lives, what created this karmic imprint, how it manifests as recurring challenges in this lifetime, and how resolving it transforms them.\n\n':''}${anc||bld?'**Ancestral & Bloodline Layer** — 4 sentences weaving together their numerological blueprint with their '+(anc?anc+' heritage':'')+' '+(bld?'and '+bld+' blood type':'')+', what ancient energies flow through their lineage, and how ancestry amplifies their core numbers.\n\n':''}**Personal Year ${py} — ${curYear}** — 4 sentences: the specific energy and theme of this personal year cycle, what the universe is asking of them right now, what opportunities are open, and what they should release or complete.

**Shadow Patterns and Breakthrough Path** — 5 sentences that speak directly to the recurring blocks, fears, and self-defeating patterns visible across this entire numerical blueprint. Name the specific shadow clearly and compassionately. Explain WHERE in the numbers this shadow originates. Then describe the exact internal shift — the change in perspective or belief — that creates the breakthrough. End with what becomes possible on the other side of that transformation.

**The Sacred Synthesis** — 5 closing sentences weaving all numbers into one unified message. How do Life Path, Expression, and Soul Urge interact and support each other? What is the single most important truth this blueprint reveals? What is the soul's deepest calling? End with a powerful, memorable final statement that captures the full essence of who this person is at soul level.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchSoulPurpose(name, dob, lp, ex, su, heritage = '', blood = '') {
  const anc = (heritage || '').trim();
  const bld = (blood || '').trim();
  const prompt = SACRED_INVOCATION + QUALITY_STANDARD +
    `You are NUMERIS. Never begin with "NUMERIS SPEAKS" or any title header — start directly with the reading content. ` +
    `Write a single poetic Soul Purpose Statement (3-4 sentences) for ${name}, born ${fmtDate(dob)}. Life Path ${lp}, Expression ${ex}, Soul Urge ${su}. ` +
    `${anc ? `Heritage: ${anc}. ` : ''}${bld ? `Blood: ${bld}. ` : ''}Speak as an ancient oracle. No headers, flowing prose.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 500, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    return e instanceof SignInRequiredError || e instanceof DailyLimitError ? '' : 'The oracle is silent.';
  }
}

export async function fetchCompatReading(n1, d1, nums1, n2, d2, nums2, relType, style = 'mystical', sys = 'chaldean') {
  const { lp: lp1, ex: ex1, su: su1, pe: pe1 } = nums1;
  const { lp: lp2, ex: ex2, su: su2, pe: pe2 } = nums2;
  const born1 = new Date(d1 + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const born2 = new Date(d2 + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const sysName = sys === 'pythagorean' ? 'Pythagorean' : 'Chaldean';
  function hs(a, b) { return Math.max(25, 100 - Math.abs((a % 9 || 9) - (b % 9 || 9)) * 13); }
  const scLp = hs(lp1, lp2), scEx = hs(ex1, ex2), scSu = hs(su1, su2);
  const ov = Math.round(scLp * 0.4 + scEx * 0.3 + scSu * 0.3);

  const prompt = preamble(style) + `You are NUMERIS. This is a ${relType} compatibility reading using the ${sysName} system.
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
Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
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

  const prompt = preamble(style) + `You are NUMERIS, a reader versed in both numerology and Tarot. Provide a COMPLETE Tarot and numerology correspondence reading, every section fully written.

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

`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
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

  const prompt = preamble(style) + `You are NUMERIS. Personal year forecast.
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

Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchPinnaclesReading(name, dob, lp, age, pins, chal, ages, style = 'mystical') {
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const prompt = preamble(style) + `You are NUMERIS. Life pinnacles and challenges reading.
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

Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchAncestryReading(name, dob, nums, bloodType, heritage, surnames, notes, style = 'mystical') {
  const { lp, ex, su, pe } = nums;
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const rhNeg = bloodType && bloodType.includes('-');
  const isMaster = lp === 11 || lp === 22 || lp === 33;

  const prompt = preamble(style) + `You are NUMERIS, an esoteric ancestral bloodline reader.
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

Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchNameChangeReading(curName, newName, dob, lp, nums1, nums2, reason, style = 'mystical') {
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const prompt = preamble(style) + `You are NUMERIS. Name change analysis.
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

Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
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

  const prompt = preamble(style) + `You are NUMERIS, a numerologist specializing in business name analysis.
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

Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchDailyReading(name, lp, py, pm, pd, dateStr, style = 'mystical', question = '') {
  const prompt = preamble(style) + (question ? `You are NUMERIS, gazing into the crystal ball for ${name} (Life Path ${lp}). Today is ${dateStr} | Personal Year: ${py} | Personal Month: ${pm} | Personal Day: ${pd}.

${name} has brought this question to the Eye: "${question}"

Write each section completely with bold headers:

**What the Eye Sees** — a direct psychic impression answering ${name}'s question, 4-5 sentences. Give a clear, specific answer — not a deflection into generic advice.

**Why This Truth** — 2-3 sentences on why this is the answer, drawing subtly on the day's numerological undercurrent (Personal Day ${pd}) without turning it into a numerology lecture.

**Oracle's Whisper** — one closing intuitive message for ${name} (2 sentences).

Bold headers.` : `You are NUMERIS. Personal day oracle reading for ${name} (Life Path ${lp}).
Date: ${dateStr} | Personal Year: ${py} | Personal Month: ${pm} | Personal Day: ${pd}

Write each section completely with bold headers:

**Personal Day ${pd}** — the energy of this day and how to work with it (3-4 sentences)

**Best Focus** — the most aligned activity or intention for today (2 sentences)

**What to Avoid** — the energy working against today's vibration (2 sentences)

**A Word for Today** — one powerful word and why this word carries the frequency of this day (2 sentences)

**Oracle's Whisper** — an intuitive personal message for ${name} today (2-3 sentences)

Bold headers.`);

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchSpreadReading(name, dob, nums, question, spreadName, positions, drawnCards, style = 'mystical') {
  const { lp, ex, su, pe } = nums;
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const cardList = drawnCards.map((c, i) => `${i + 1}) ${positions[i]}: ${c.name}${c.reversed ? ' [Reversed]' : ''}`).join('; ');
  const numCtx = `Seeker: ${name}. Born ${born}. Life Path: ${lp}, Expression: ${ex}, Soul Urge: ${su}, Personality: ${pe}. `;

  const prompt = CRISIS_AI + preamble(style) + `You are NUMERIS, a profound Tarot Oracle and diviner. Perform a ${spreadName} for this question: ${JSON.stringify(question || 'a general reading of this present moment')}. ${numCtx}Cards drawn in order: ${cardList}. Interpret this spread as a single flowing narrative — not card by card definitions, but a unified story the cards tell together, anchored at every turn by the question asked. For reversed cards, weave in shadow aspects, blocked energy, or inner resistance naturally within the narrative. Note how the cards speak to each other — where they build tension, create harmony, or point toward resolution. Begin with one sentence invoking the overall energy of this reading. Then weave the narrative. End with a clear empowering statement from the Oracle. Use **bold** for card names when first introduced. Write in flowing prose only — no bullet points or section headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchPastLifeReading(name, dob, lp, su, ex, karmicDebt, hp, sys, notes, style = 'mystical') {
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const karmicInfo = karmicDebt ? `Karmic Debt: ${karmicDebt}` : `Expression: ${ex} (no karmic debt)`;
  const notesSec = notes && notes.trim() ? `\nPersonal resonances (recurring dreams, fears, deja vu): ${notes.trim()}` : '';

  const prompt = preamble(style) + `You are NUMERIS, an esoteric numerologist specializing in past life archetypes.
Name: ${name} | Born: ${born} | System: ${sys}
Life Path: ${lp}, Soul Urge: ${su}, ${karmicInfo}, Hidden Passion: ${hp}
${notesSec}

Write each section completely with bold headers:

**The Soul's Ancient History** — eras, civilizations, archetypes this soul has moved through (3-4 sentences)

**Past Life Archetype 1** — the dominant past life role this soul carried (3-4 sentences)

**Past Life Archetype 2** — the secondary energy running beneath the surface (3 sentences)

**The Karmic Contract** — ${karmicDebt ? `karmic debt ${karmicDebt} and what must be resolved` : 'the karmic lessons this soul chose'} (3-4 sentences)

**Gifts Carried Forward** — abilities, talents, and instincts brought from past lives into this one (2-3 sentences)

**The Ancient Wound** — the deepest wound being healed across lifetimes (2-3 sentences)
${notes && notes.trim() ? `\n**Your Personal Resonances** — how the recurring dreams, fears, or deja vu themes connect to past life imprints (2-3 sentences)\n` : ''}
**The Soul's Chosen Mission** — why this soul incarnated now, in this body, with this name (3-4 sentences)

Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchSurnameReading(primarySurname, additionalSurnames, country, surnameValues, sys, context, style = 'mystical') {
  const allNames = [primarySurname, ...(additionalSurnames || [])];
  const nameList = allNames.map((n, i) => `"${n}" — Numerological Value: ${surnameValues[i]}`).join('\n');
  const countrySec = country ? `Country/Region of Origin: ${country}` : '';
  const contextSec = context && context.trim() ? `Personal Connection: ${context.trim()}` : '';

  const prompt = preamble(style) + `You are NUMERIS, a numerologist specializing in surname and lineage analysis using the ${sys} system.

Primary Surname: ${primarySurname}
${additionalSurnames && additionalSurnames.length ? 'Additional Surnames: ' + additionalSurnames.join(', ') : ''}
${countrySec}
${contextSec}

Numerological values:
${nameList}

Write each section completely with bold headers:

**The Vibrational Signature** — the numerological energy carried in the primary surname and what it attracts (3-4 sentences)

**Etymological Roots** — possible origins, meaning, and evolution of this surname through history (3 sentences)

**Geographic Energy** — ${country ? `how the ${country} region shaped and imprinted this lineage` : 'the geographic and cultural forces that shaped this name'} (2-3 sentences)

**The Lineage Archetype** — what role this family line was destined to carry through generations (3-4 sentences)

**Ancestral Gifts** — inherited strengths, talents, and spiritual abilities encoded in the surname (2-3 sentences)

${additionalSurnames && additionalSurnames.length ? `**Combined Lineage** — how the additional surnames (${additionalSurnames.join(', ')}) interact with the primary line (2-3 sentences)\n\n` : ''}**The Surname's Sacred Mission** — what this name calls its bearers to become (2-3 sentences)

Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchNameOracleReading(ownerName, dob, lp, nums, vision, industry, namingStyle, wordCount, sys, style = 'mystical') {
  const born = new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const { ex, su, pe } = nums;
  const isMaster = lp === 11 || lp === 22 || lp === 33;

  const prompt = preamble(style) + `You are NUMERIS, a numerological business name oracle using the ${sys} system.
Owner: ${ownerName} | Born: ${born}
Life Path: ${lp}${isMaster ? ' (MASTER NUMBER)' : ''}, Expression: ${ex}, Soul Urge: ${su}, Personality: ${pe}
${vision ? 'Business Vision: ' + vision : ''}
${industry ? 'Industry/Type: ' + industry : ''}
Naming Style: ${namingStyle || 'mystical'}
Preferred Word Count: ${wordCount || 'any'}

Generate exactly 7 business name suggestions that align with this person's numerological blueprint. Each name should:
- Resonate with Life Path ${lp} energy
- Carry a numerological value that harmonizes with the owner
- Match the requested ${namingStyle || 'mystical'} naming style

Write each section completely with bold headers:

**The Owner's Business Blueprint** — what Life Path ${lp} brings to entrepreneurship and the ideal vibrational frequency for their venture (3-4 sentences)

**Name 1** through **Name 7** — For each suggested name: the name itself in bold, its numerological value, why it aligns with the owner's blueprint, and what energy it attracts (2-3 sentences each)

**The Oracle's Top Pick** — which name carries the strongest numerological alignment and why (3 sentences)

**Naming Principles** — what letter combinations and values to seek or avoid based on this blueprint (2-3 sentences)

Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchBabyNameGenerate(parent1Name, parent1Nums, parent2Name, parent2Nums, lastName, heritage, namingStyle, gender, count, sys, style = 'mystical', nameType = 'first') {
  const p1Info = parent1Name ? `Parent 1: ${parent1Name} (LP ${parent1Nums.lp}, Ex ${parent1Nums.ex}, SU ${parent1Nums.su})` : '';
  const p2Info = parent2Name ? `Parent 2: ${parent2Name} (LP ${parent2Nums.lp}, Ex ${parent2Nums.ex}, SU ${parent2Nums.su})` : '';

  const prompt = preamble(style) + `You are NUMERIS, a numerological baby name oracle using the ${sys} system.
${p1Info}
${p2Info}
Last Name: ${lastName}
${heritage ? 'Heritage: ' + heritage : ''}
Naming Style: ${namingStyle || 'classic'}
Gender Preference: ${gender || 'any'}
Name Type: ${nameType === 'firstmiddle' ? 'first name + a harmonizing middle name' : 'first name only'}
Number of suggestions: ${count || 5}

Generate exactly ${count || 5} baby name suggestions that harmonize numerologically with the parents' blueprint and the last name "${lastName}".

Write each section completely with bold headers:

**The Family Blueprint** — how the parents' numbers create the ideal vibrational field for a child's name (3 sentences)

For each name suggestion, write:
**[Name] ${lastName}** — Full numerological value, how it harmonizes with both parents' Life Paths, what gifts and energy this name carries for the child (3-4 sentences)

**The Oracle's Blessing** — final guidance on choosing a name with the right numerological resonance (2-3 sentences)

Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}

export async function fetchBabyNameCalculate(candidateNames, lastName, parent1Name, parent1Nums, parent2Name, parent2Nums, nameValues, sys, style = 'mystical') {
  const p1Info = parent1Name ? `Parent 1: ${parent1Name} (LP ${parent1Nums.lp}, Ex ${parent1Nums.ex}, SU ${parent1Nums.su})` : '';
  const p2Info = parent2Name ? `Parent 2: ${parent2Name} (LP ${parent2Nums.lp}, Ex ${parent2Nums.ex}, SU ${parent2Nums.su})` : '';
  const nameList = candidateNames.map((n, i) => `"${n} ${lastName}" — Numerological Value: ${nameValues[i]}`).join('\n');

  const prompt = preamble(style) + `You are NUMERIS, a numerological baby name evaluator using the ${sys} system.
${p1Info}
${p2Info}
Last Name: ${lastName}

Candidate names:
${nameList}

Evaluate each candidate name numerologically for harmony with the parents' blueprint.

Write each section completely with bold headers:

${candidateNames.map(n => `**${n} ${lastName}** — Full numerological analysis: the vibration this name carries, how it aligns with the parents' numbers, strengths and potential challenges, what destiny this name opens (4-5 sentences)`).join('\n\n')}

${candidateNames.length > 1 ? `**Comparative Analysis** — which name carries the strongest overall harmony and why (3-4 sentences)\n\n` : ''}**The Oracle's Verdict** — final recommendation and guidance (2-3 sentences)

Bold headers.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: await requireSignedInHeaders(),
      body: JSON.stringify({ model: MODEL, max_tokens: 5000, stream: false, messages: [{ role: 'user', content: prompt }] }),
    });
    if (res.status === 403) throw new DailyLimitError("You've received today's free readings. The oracle will speak again tomorrow.");
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = await res.json();
    return data?.content?.[0]?.text || data?.text || '';
  } catch (e) {
    if (e instanceof SignInRequiredError || e instanceof DailyLimitError) throw e;
    throw new Error('Could not reach the oracle. Check your connection.');
  }
}
