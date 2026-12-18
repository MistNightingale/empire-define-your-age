export interface ParsedCombatStats {
  atk: number | null;
  def: number | null;
  spd: number | null;
  stack: number | null;
}

export function parseCombatStats(stats: string): ParsedCombatStats {
  if (!stats) return { atk: null, def: null, spd: null, stack: null };
  const atkM = stats.match(/(?:攻(?:擊)?\s*(\d+)|(\d+)\s*攻(?:擊)?)/);
  const defM = stats.match(/(?:防(?:禦)?\s*(\d+)|(\d+)\s*防(?:禦)?)/);
  const spdM = stats.match(/(?:移速\s*(\d+)|(\d+)\s*移速)/);
  const stkM = stats.match(/屯兵上限\s*\+?\s*(\d+)/);
  return {
    atk: atkM ? Number(atkM[1] ?? atkM[2]) : null,
    def: defM ? Number(defM[1] ?? defM[2]) : null,
    spd: spdM ? Number(spdM[1] ?? spdM[2]) : null,
    stack: stkM ? Number(stkM[1]) : null,
  };
}
