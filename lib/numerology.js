// ── Numerology Engine — ported directly from Numeris Oracle web ──

export const PYTH = {A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,I:9,J:1,K:2,L:3,M:4,N:5,O:6,P:7,Q:8,R:9,S:1,T:2,U:3,V:4,W:5,X:6,Y:7,Z:8};
export const CHALD = {A:1,B:2,C:3,D:4,E:5,F:8,G:3,H:5,I:1,J:1,K:2,L:3,M:4,N:5,O:7,P:8,Q:1,R:2,S:3,T:4,U:6,V:6,W:6,X:5,Y:1,Z:7};
const VOW = new Set(['A','E','I','O','U']);

export function lv(c, s) { return ((s === 'chaldean' ? CHALD : PYTH)[c.toUpperCase()]) || 0; }
export function ds(n) { return String(n).split('').reduce((a, c) => a + (parseInt(c) || 0), 0); }
export function red(n, m = true) { if (m && (n === 11 || n === 22 || n === 33)) return n; if (n < 10) return n; return red(ds(n), m); }
export function iM(n) { return n === 11 || n === 22 || n === 33; }

// Karmic Debt numbers
export const KD = [13, 14, 16, 19];

// System display name
export function sysName(sys) { return sys === 'chaldean' ? 'Chaldean (Authentic Ancient Babylonian)' : 'Pythagorean (Western)'; }

// Sum of all letters in a name for a given system
export function nameVal(n, s) { return n.toUpperCase().replace(/[^A-Z]/g, '').split('').reduce((a, c) => a + lv(c, s), 0); }

// Chaldean compound annotation if raw is 10–52 and differs from reduced
export function chaldComp(raw, reduced) {
  if (raw >= 10 && raw <= 52 && raw !== reduced) return raw + '/' + reduced + ' — ' + (CHALD_COMP[raw] || '');
  return null;
}

export function calc(name, dob, sys = 'chaldean') {
  const ls = name.toUpperCase().replace(/[^A-Z]/g, '').split('');
  const dt = new Date(dob + 'T12:00:00');
  const d = dt.getDate(), m = dt.getMonth() + 1, y = dt.getFullYear();
  const lpR = sys === 'chaldean' ? d : (ds(d) + ds(m) + ds(y));
  const lp = red(lpR);
  const exR = ls.reduce((a, c) => a + lv(c, sys), 0);
  const ex = red(exR);
  const suR = ls.filter(c => VOW.has(c)).reduce((a, c) => a + lv(c, sys), 0);
  const su = red(suR);
  const peR = ls.filter(c => !VOW.has(c)).reduce((a, c) => a + lv(c, sys), 0);
  const pe = red(peR);
  const bd = red(d, false);                          // Birthday
  const att = red(m + d, false);                     // Attitude
  const mat = red((lp % 9 || 9) + (ex % 9 || 9), false); // Maturity
  const kd = KD.filter(k => lpR === k || exR === k || suR === k); // Karmic Debt
  const freq = {};
  ls.forEach(c => { const v = lv(c, sys); if (v) freq[v] = (freq[v] || 0) + 1; });
  const mxF = ls.length ? Math.max(...Object.values(freq)) : 0;
  const hp = parseInt(Object.keys(freq).find(k => freq[k] === mxF) || '1'); // Hidden Passion
  const exComp = sys === 'chaldean' ? chaldComp(exR, ex) : null;
  const suComp = sys === 'chaldean' ? chaldComp(suR, su) : null;
  return { lp, lpR, ex, exR, su, suR, pe, peR, bd, att, mat, kd, hp, d, m, y, exComp, suComp };
}

// Blood type esoteric descriptions (used in the Full Report ancestral layer)
export function btDesc(bt) {
  const base = bt.replace(/[+-]/g, '');
  const rh = bt.indexOf('-') > -1 ? 'Rh-negative (rare, highly intuitive bloodline)' : 'Rh-positive';
  const desc = {
    'A': 'precise, conscientious, deeply sensitive, naturally cooperative and loyal. Shadow pattern: perfectionism, anxiety, and difficulty releasing control. Breakthrough: learning to trust the process and others',
    'B': 'creative, passionate, fiercely individualistic, and visionary. Shadow pattern: inconsistency and self-focus that isolates. Breakthrough: directing that powerful passion toward something larger than self',
    'O': 'natural leader, confident, strong-willed, with powerful survivor energy. Shadow pattern: arrogance and emotional bluntness that pushes others away. Breakthrough: discovering that true strength includes vulnerability',
    'AB': 'rare dual nature — simultaneously rational and deeply creative, a natural bridge between worlds. Shadow pattern: inner contradiction and indecision from carrying two opposing energies. Breakthrough: integrating both natures without suppressing either'
  };
  return (desc[base] || 'carries a unique energetic signature') + '. ' + rh + '.';
}

export function pYear(d, m, yr)      { return red(ds(d) + ds(m) + ds(yr), false); }
export function pMonth(py, mo)       { return red(py + mo, false); }
export function pDay(py, mo, day)    { return red(pMonth(py, mo) + ds(day), false); }

export function calcCycles(d, m, y, lp) {
  const fe = 36 - red(lp, false);
  const p1 = red(ds(m) + ds(d), false);
  const p2 = red(ds(d) + ds(y), false);
  const p3 = red(p1 + p2, false);
  const p4 = red(ds(m) + ds(y), false);
  const c1 = red(Math.abs((ds(m)%9||9) - (ds(d)%9||9)), false) || 9;
  const c2 = red(Math.abs((ds(d)%9||9) - (ds(y)%9||9)), false) || 9;
  const c3 = red(Math.abs(c1 - c2), false) || 9;
  const c4 = red(Math.abs((ds(m)%9||9) - (ds(y)%9||9)), false) || 9;
  return { pins: [p1, p2, p3, p4], chal: [c1, c2, c3, c4], fe };
}

export const LP_NAME = {
  1: 'The Pioneer', 2: 'The Sacred Partner', 3: 'The Creative Heart',
  4: 'The Steadfast Soul', 5: 'The Free Spirit', 6: 'The Devoted Nurturer',
  7: 'The Spiritual Seeker', 8: 'The Magnetic Force', 9: 'The Universal Heart',
  11: 'The Illuminated Channel', 22: 'The Master Builder', 33: 'The Master of Love'
};

export const LP_ESSENCE = {
  1: 'Independence, leadership, and forging your own path.',
  2: 'Partnership, harmony, and the art of deep listening.',
  3: 'Creative expression, joy, and the power of your voice.',
  4: 'Structure, discipline, and building things that last.',
  5: 'Freedom, change, and the courage to live fully.',
  6: 'Love, responsibility, and holding space for others.',
  7: 'Wisdom, introspection, and the search for truth.',
  8: 'Power, abundance, and mastery of the material world.',
  9: 'Compassion, completion, and service to humanity.',
  11: 'Illumination, intuition, and spiritual mastery.',
  22: 'Visionary building — turning dreams into reality at scale.',
  33: 'The highest expression of love and teaching.',
};

export const CHALD_COMP = {
  10:'The Wheel — rise through intelligence and will',
  11:'The Awakener — hidden power, mastery through challenge',
  12:'The Sacrifice — unseen forces; caution with trust',
  13:'The Transformer — regeneration, not death; profound change',
  14:'The Movement — bold change, travel, freedom',
  15:'The Magician — eloquence, creative and occult mastery',
  16:'The Shattered Tower — warns against pride; sudden reversal',
  17:'The Star of the Magi — immortality of name, spiritual strength',
  18:'The Moon — hidden enemies, illusion, emotional turbulence',
  19:'The Sun — brilliant fortune, happiness, success',
  20:'The Awakening — new purpose, spiritual rebirth',
  21:'The Crown — victory after struggle, advancement and honor',
  22:'The Submission — illusions; caution with grand ambitions',
  23:'The Royal Star of the Lion — most fortunate; assured success',
  24:'Love and happiness; blessings through creative gifts',
  25:'Strength through experience; wisdom earned in difficulty',
  26:'The Partnerships — warns of ruin through others',
  27:'The Scepter — authority, command, courage rewarded',
  28:'Strength opposed; gain then loss; test of faith',
  29:'Grace under fire; power dissolves obstacles through spirit',
  30:'The Solitary — neither fortune nor misfortune; concentration key',
  31:'The Recluse — isolation, misunderstood; deep inner gifts',
  32:'The Magic of Venus — luck through intuition and charm',
  33:'The Master Teacher — rare gift, transformation through love',
  34:'Wisdom through experience (same essence as 25)',
  35:'Caution in partnerships (same essence as 26)',
  36:'Authority rewarded (same essence as 27)',
  37:'Soul partnerships; kindred connections',
  38:'Spiritual power (gentler form of 29)',
  39:'Concentration path (same essence as 30)',
  40:'Solitary strength (same essence as 31)',
  41:'Communication gifts (same essence as 32)',
  42:'Love and gifts (same essence as 24)',
  43:'Revolution and upheaval; challenge to ambition',
  44:'Material and spiritual tension (same essence as 26)',
  45:'Wisdom in authority (same essence as 27)',
  46:'Soul bonds (same essence as 37)',
  47:'Spirit dissolves obstacles (same essence as 29)',
  48:'The focused path (same essence as 30)',
  49:'The recluse reborn (same essence as 31)',
  50:'Charm and fortune (same essence as 32)',
  51:'The Royal Star of the Man — respected, honored, courageous',
  52:'Revolution and transformation (same essence as 43)',
};

export const TAROT_MAP = {
  1:{roman:'I',icon:'🌟',name:'The Magician',meaning:'Will, skill, manifestation'},
  2:{roman:'II',icon:'🌙',name:'The High Priestess',meaning:'Intuition, inner knowing'},
  3:{roman:'III',icon:'🌸',name:'The Empress',meaning:'Abundance, creativity, nurturing'},
  4:{roman:'IV',icon:'👑',name:'The Emperor',meaning:'Structure, authority, stability'},
  5:{roman:'V',icon:'🔑',name:'The Hierophant',meaning:'Spiritual wisdom, sacred knowledge'},
  6:{roman:'VI',icon:'💞',name:'The Lovers',meaning:'Love, harmony, alignment of heart'},
  7:{roman:'VII',icon:'⚔️',name:'The Chariot',meaning:'Willpower, victory, forward movement'},
  8:{roman:'VIII',icon:'⚖️',name:'Strength',meaning:'Inner courage, patience, compassion'},
  9:{roman:'IX',icon:'🏮',name:'The Hermit',meaning:'Introspection, wisdom, inner guidance'},
  11:{roman:'XI',icon:'⚖️',name:'Justice',meaning:'Truth, fairness, cause and effect'},
  22:{roman:'0',icon:'🌍',name:'The Fool / World',meaning:'Infinite potential, total manifestation'},
  33:{roman:'XII',icon:'🕊️',name:'The Hanged Man / World',meaning:'Surrender, enlightenment, sacred sacrifice'},
};

export function getTarot(n) {
  if (TAROT_MAP[n]) return TAROT_MAP[n];
  const base = n % 9 || 9;
  return TAROT_MAP[base] || TAROT_MAP[1];
}

export function fmtDate(dob) {
  return new Date(dob + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function displayNum(raw, reduced) {
  return raw !== reduced ? `${raw}/${reduced}` : String(reduced);
}
