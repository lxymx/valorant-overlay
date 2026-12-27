import { mapArtPath } from './breakdownDefault';

export const MP_MAP_OPTIONS = [
  'ABYSS', 'ASCENT', 'BIND', 'BREEZE', 'CORRODE', 'FRACTURE',
  'HAVEN', 'ICEBOX', 'LOTUS', 'PEARL', 'SPLIT', 'SUMMIT', 'SUNSET',
];

export const MP_TEAM_OPTIONS = [
  { value: 'team1', label: 'Team 1' },
  { value: 'team2', label: 'Team 2' },
];

export const DEFAULT_MAP_BAN_STYLE = {
  accent: '#7000ff',
  headerBg: '#181920',
  boxBg: '#1c1d24',
  dimColor: '#0f1016',
  dimOpacity: 0.55,
  sponsorBarBg: '#14151c',
  mapNameColor: '#ffffff',
  backgroundImage: '',
  headerTexture: '',
  headerTextureOpacity: 0.35,
  emptyBackgroundImage: '',
  sponsorBarImage: '',
  deciderLogo: '/assets/decider-vct.png',
  sponsorLogos: [],
  sponsorIntervalSec: 4,
};

export const DEFAULT_MAP_PICK = {
  seriesFormat: 'bo3',
  accent: '#d93644',
  accent2: '#ff5f6d',
  subtitle: 'MAP RESULT',
  showBackground: true,
  style: { ...DEFAULT_MAP_BAN_STYLE },
  team1: { tag: 'VLR', logo: '' },
  team2: { tag: 'PRX', logo: '' },
  bans: [
    { team: 'team1', map: 'SPLIT' },
    { team: 'team2', map: 'ICEBOX' },
    { team: 'team1', map: 'HAVEN' },
    { team: 'team2', map: 'BIND' },
  ],
  maps: [
    { map: 'ASCENT', def: 'team1', pick: 'team2', finished: true, score1: '13', score2: '9', winner: 'team1' },
    { map: 'LOTUS', def: 'team2', pick: 'team1', finished: true, score1: '10', score2: '13', winner: 'team2' },
    { map: 'SUNSET', def: 'team1', pick: 'decider', finished: false, score1: '', score2: '', winner: 'team1' },
  ],
  animationTrigger: 0,
  introDelayMs: 0,
  mpRev: 0,
};

export const DEFAULT_MAP_PICK_BO5 = {
  seriesFormat: 'bo5',
  accent: '#d93644',
  accent2: '#ff5f6d',
  subtitle: 'MAP RESULT',
  showBackground: true,
  style: { ...DEFAULT_MAP_BAN_STYLE },
  team1: { tag: 'VLR', logo: '' },
  team2: { tag: 'PRX', logo: '' },
  bans: [
    { team: 'team1', map: 'SPLIT' },
    { team: 'team2', map: 'ICEBOX' },
  ],
  maps: [
    { map: 'ASCENT', def: 'team1', pick: 'team2', finished: true, score1: '13', score2: '9', winner: 'team1' },
    { map: 'LOTUS', def: 'team2', pick: 'team1', finished: true, score1: '10', score2: '13', winner: 'team2' },
    { map: 'SUNSET', def: 'team1', pick: 'decider', finished: false, score1: '', score2: '', winner: 'team1' },
    { map: 'BIND', def: 'team2', pick: 'team1', finished: false, score1: '', score2: '', winner: 'team1' },
    { map: 'ICEBOX', def: 'team1', pick: 'decider', finished: false, score1: '', score2: '', winner: 'team1' },
  ],
  animationTrigger: 0,
  introDelayMs: 0,
  mpRev: 0,
};

export function defaultMapPick(seriesFormat) {
  return seriesFormat === 'bo5' ? DEFAULT_MAP_PICK_BO5 : DEFAULT_MAP_PICK;
}

export function banArtPath(ban) {
  return mapArtPath(ban?.map);
}