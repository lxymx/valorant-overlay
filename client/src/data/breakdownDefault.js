export const AGENT_OPTIONS = [
  'Jett', 'Reyna', 'Raze', 'Phoenix', 'Yoru', 'Neon', 'Iso', 'Waylay', 'Hush',
  'Sova', 'Breach', 'Skye', 'KAY/O', 'Fade', 'Gekko', 'Tejo',
  'Omen', 'Brimstone', 'Viper', 'Astra', 'Harbor', 'Clove',
  'Killjoy', 'Cypher', 'Sage', 'Chamber', 'Deadlock', 'Vyse',
];

export const ACCENT_PRESETS = [
  { id: 'red', label: 'Red / Coral', accent: '#d93644', accent2: '#ff5f6d' },
  { id: 'gold', label: 'Gold', accent: '#d4a017', accent2: '#ffd76a' },
];

export const ROUND_CONDITIONS = [
  { id: 'elimination', label: 'Elimination' },
  { id: 'detonation', label: 'Spike Detonation' },
  { id: 'defuse', label: 'Defuse' },
  { id: 'time', label: 'Time' },
];

export const MAP_OPTIONS = [
  'ABYSS', 'ASCENT', 'BIND', 'BREEZE', 'CORRODE', 'FRACTURE',
  'HAVEN', 'ICEBOX', 'LOTUS', 'PEARL', 'SPLIT', 'SUMMIT', 'SUNSET',
];

export function mapArtPath(mapName) {
  const clean = String(mapName || 'ASCENT').trim();
  const title = clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
  return `/maps/tall/${title}.webp`;
}

function clamp255(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 217, g: 54, b: 68 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function mixHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const toHex = (n) => clamp255(n).toString(16).padStart(2, '0');
  return `#${toHex(ca.r + (cb.r - ca.r) * t)}${toHex(ca.g + (cb.g - ca.g) * t)}${toHex(ca.b + (cb.b - ca.b) * t)}`;
}

export function accentPair(hex) {
  const accent = /^#[0-9a-fA-F]{6}$/.test(hex || '') ? hex : '#d93644';
  return { accent, accent2: mixHex(accent, '#ffffff', 0.38) };
}

const DEFAULT_ROUNDS = [
  ['left', 'elimination'], ['right', 'detonation'], ['left', 'elimination'], ['left', 'defuse'],
  ['right', 'elimination'], ['left', 'time'], ['right', 'detonation'], ['left', 'elimination'],
  ['right', 'defuse'], ['left', 'detonation'], ['left', 'elimination'], ['right', 'elimination'],
  ['left', 'defuse'], ['right', 'detonation'], ['left', 'elimination'], ['left', 'time'],
  ['right', 'elimination'], ['left', 'detonation'], ['right', 'defuse'], ['left', 'elimination'],
  ['left', 'elimination'], ['right', 'detonation'],
].map(([winner, condition]) => ({ winner, condition }));

export const DEFAULT_BREAKDOWN = {
  accent: '#d93644',
  accent2: '#ff5f6d',
  statIconColor: '#fffbd3',
  timelineLineColor: '#ffffff',
  accentTexture: '',
  showBackground: true,
  mapName: 'ASCENT',
  mapImage: '/maps/tall/Ascent.webp',
  centerLogo: '',
  brandingLogo: '',
  leftTeam: {
    tag: 'VLR',
    logo: '',
    score: 13,
    status: 'WIN',
    mvpIndex: 4,
    players: [
      { name: 'IZU', agent: 'Omen', kda: '18/12/6', acs: '245', firstKills: '4' },
      { name: 'STAX', agent: 'Viper', kda: '15/11/9', acs: '201', firstKills: '2' },
      { name: 'BUZZ', agent: 'Raze', kda: '21/14/3', acs: '268', firstKills: '5' },
      { name: 'CRASHIES', agent: 'Sova', kda: '12/13/11', acs: '178', firstKills: '1' },
      { name: 'TENZ', agent: 'Jett', kda: '24/15/4', acs: '301', firstKills: '6' },
    ],
  },
  rightTeam: {
    tag: 'PRX',
    logo: '',
    score: 9,
    status: 'LOSS',
    mvpIndex: 0,
    players: [
      { name: 'F0RSAKEN', agent: 'Reyna', kda: '22/16/2', acs: '289', firstKills: '5' },
      { name: 'SOMETHING', agent: 'Sova', kda: '14/15/10', acs: '190', firstKills: '2' },
      { name: 'D4V41', agent: 'Killjoy', kda: '11/14/8', acs: '165', firstKills: '1' },
      { name: 'INVY', agent: 'Omen', kda: '13/15/9', acs: '174', firstKills: '2' },
      { name: 'PRIMMIE', agent: 'Jett', kda: '19/17/3', acs: '251', firstKills: '4' },
    ],
  },
  mapStats: {
    left: { firstKills: '12', thrifties: '3', postPlants: '4', postPlantsTotal: '7', clutches: '2' },
    right: { firstKills: '9', thrifties: '2', postPlants: '3', postPlantsTotal: '6', clutches: '1' },
  },
  rounds: DEFAULT_ROUNDS,
  bdRev: 0,
};
