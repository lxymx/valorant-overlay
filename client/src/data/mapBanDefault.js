import { MAP_OPTIONS } from './breakdownDefault';

export const MB_MAP_OPTIONS = MAP_OPTIONS;

export const MB_TEAM_OPTIONS = [
  { value: 'team1', label: 'Team 1' },
  { value: 'team2', label: 'Team 2' },
];

export const MB_SIDE_OPTIONS = [
  { value: 'ATTACK', label: 'Attack' },
  { value: 'DEFENSE', label: 'Defense' },
];

export const MB_COLUMN_COUNT = 7;

export const MB_COLUMN_TYPES = ['veto', 'veto', 'select', 'select', 'veto', 'veto', 'decider'];

export const DEFAULT_MAP_BAN = {
  team1: { tag: 'LEV' },
  team2: { tag: 'XLG' },
  accent: '#7000ff',
  backgroundImage: '',
  sponsorLogos: [],
  sponsorIntervalSec: 4,
  columns: [
    { map: 'BREEZE', mapImage: '', type: 'veto', action: 'VETO MAP', team: 'team1', side: 'ATTACK', pickLabel: '' },
    { map: 'PEARL', mapImage: '', type: 'veto', action: 'VETO MAP', team: 'team2', side: 'ATTACK', pickLabel: '' },
    { map: 'HAVEN', mapImage: '', type: 'select', action: 'SELECT MAP', team: 'team1', side: 'ATTACK', pickLabel: '' },
    { map: 'LOTUS', mapImage: '', type: 'select', action: 'SELECT MAP', team: 'team2', side: 'ATTACK', pickLabel: '' },
    { map: 'FRACTURE', mapImage: '', type: 'veto', action: 'VETO MAP', team: 'team1', side: 'ATTACK', pickLabel: '' },
    { map: 'ASCENT', mapImage: '', type: 'veto', action: 'VETO MAP', team: 'team2', side: 'ATTACK', pickLabel: '' },
    { map: 'SPLIT', mapImage: '', type: 'decider', action: 'MAP', team: 'team1', side: 'ATTACK', pickLabel: '' },
  ],
  animationTrigger: 0,
  introDelayMs: 0,
  mbRev: 0,
};

export function defaultMapBan() {
  return DEFAULT_MAP_BAN;
}
