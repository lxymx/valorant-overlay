export const AGENT_PORTRAITS = {
  RAZE: 'ClayPortrait',
  VIPER: 'PandemicPortrait',
  OMEN: 'WraithPortrait',
  SOVA: 'HunterPortrait',
  SAGE: 'ThornePortrait',
  PHOENIX: 'PhoenixPortrait',
  JETT: 'WushuPortrait',
  CYPHER: 'GumshoePortrait',
  BRIMSTONE: 'SargePortrait',
  BREACH: 'BreachPortrait',
  REYNA: 'VampirePortrait',
  KILLJOY: 'KilljoyPortrait',
  SKYE: 'GuidePortrait',
  YORU: 'StealthPortrait',
  ASTRA: 'RiftPortrait',
  'KAY/O': 'GrenadierPortrait',
  CHAMBER: 'DeadeyePortrait',
  NEON: 'SprinterPortrait',
  FADE: 'BountyHunterPortrait',
  HARBOR: 'MagePortrait',
  GEKKO: 'AggrobotPortrait',
  DEADLOCK: 'CablePortrait',
  ISO: 'SequoiaPortrait',
  CLOVE: 'SmonkPortrait',
  VYSE: 'NoxPortrait',
  TEJO: 'CashewPortrait',
  WAYLAY: 'TerraPortrait',
  HUSH: 'PaprikaPortrait',
};

export function portraitSrc(agent) {
  const name = AGENT_PORTRAITS[String(agent || '').toUpperCase()];
  return name ? `/agent-portraits/${name}.webp` : null;
}

export function agentIconSrc(agent) {
  const name = AGENT_PORTRAITS[String(agent || '').toUpperCase()];
  if (!name) return null;
  return `/agents/${name.replace(/Portrait$/, 'Icon')}.webp`;
}
