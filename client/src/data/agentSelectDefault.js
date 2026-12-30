export const DEFAULT_AGENT_SELECT = {
  leftTeam: {
    name: 'VARREL',
    side: 'DEF',
    players: [
      { name: 'IZU', agent: '' },
      { name: 'STAX', agent: '' },
      { name: 'BUZZ', agent: '' },
      { name: 'CRASHIES', agent: '' },
      { name: 'TENZ', agent: '' },
    ],
  },
  rightTeam: {
    name: 'PAPER REX',
    side: 'ATK',
    players: [
      { name: 'F0RSAKEN', agent: '' },
      { name: 'SOMETHING', agent: '' },
      { name: 'D4V41', agent: '' },
      { name: 'INVY', agent: '' },
      { name: 'PRIMMIE', agent: '' },
    ],
  },
  mapName: 'SPLIT',
};

export const AGENTS = ['RAZE', 'FADE', 'OMEN', 'VIPER', 'SAGE', 'WAYLAY', 'JETT', 'REYNA', 'SOVA', 'KILLJOY', 'BREACH', 'CYPHER', 'SKYE', 'ASTRA', 'HARBOR', 'GEKKO', 'DEADLOCK', 'ISO', 'CLOVE', 'TEJO', 'VYSE', 'HUSH']
  .slice()
  .sort((a, b) => a.localeCompare(b));
export const SIDES = ['DEF', 'ATK'];
