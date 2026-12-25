export function syncedAgent(agentState, side, index) {
  const team = side === 'left' ? agentState?.leftTeam : agentState?.rightTeam;
  const player = team?.players?.[index];
  return player && player.agent ? String(player.agent) : '';
}
