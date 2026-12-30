const weaponFiles = import.meta.glob('../../public/weapons/*Killfeed.webp', { eager: true, query: '?url', import: 'default' });
const weaponNames = Object.keys(weaponFiles)
  .map((path) => path.split('/').pop().replace(/Killfeed\.webp$/i, ''))
  .filter((name) => name.length > 0)
  .map((name) => name.toUpperCase());

export const SK_WEAPONS = Array.from(new Set(weaponNames)).sort((a, b) => {
  if (a === 'UNKNOWN') return 1;
  if (b === 'UNKNOWN') return -1;
  return a.localeCompare(b);
});

export const SK_SIDE_OPTIONS = [
  { value: 'ATK', label: 'ATK' },
  { value: 'DEF', label: 'DEF' },
];

export const DEFAULT_SKIRMISH = {
  team1: {
    name: 'Team 1',
    tag: 'T1',
    region: 'GROUP A',
    logo: '',
    side: 'DEF',
    score: 0,
    pips: 0,
    players: [],
  },
  team2: {
    name: 'Team 2',
    tag: 'T2',
    region: 'GROUP B',
    logo: '',
    side: 'ATK',
    score: 0,
    pips: 0,
    players: [],
  },
  round: 1,
  timerSeconds: 100,
  timerBase: 100,
  timerRunning: false,
  timerEndsAt: 0,
  spikePlanted: false,
  overtime: false,
  currentMap: 'ASCENT',
  nextMap: 'LOTUS',
  deciderMap: 'SUNSET',
  stage: 'VCT STAGE 1',
  sponsorLogo: '',
  sponsors: [],
  sponsorDuration: 5,
  sponsorGap: 1,
  showSponsors: true,
  cleanFeed: false,
  roundWinWidth: 740,
  roundWinHeight: 170,
  roundWinBackdrop: true,
  roundWinBackdropOpacity: 75,
  roundWinBackdropBlur: 10,
  roundWinBackdropImage: '',
  roundWinDuration: 6,
  roundWinLogo: '',
  roundWinVctLogoSize: 72,
  roundWinFontSize: 60,
  roundWinTagLogoSize: 28,
  roundWinTagFontSize: 24,
  skRev: 0,
};
