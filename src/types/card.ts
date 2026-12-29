export interface ResourceGains {
  civil: number;
  military: number;
  wild: number;
  command: number;
  vp: number;
  debt: number;
  scars: number;
  draw_civil: number;
  draw_military: number;
  draw_wild: number;
  trade_level: number;
}

export interface DrawPlusConditional {
  label: string;
  gains: ResourceGains;
}

export interface DrawPlusData {
  base: ResourceGains;
  requires_cost_or_discard: boolean;
  has_condition: boolean;
  conditionals: DrawPlusConditional[];
  raw_text: string;
}

export interface V85ChangeInfo {
  type: string;
  v80_page: number | string;
  old_name: string;
  summary: string;
}

export interface CardArtVariant {
  label: string;
  legacy_id: string;
  ref_file: string;
  art_file: string;
  pdf_page?: number;
  slot?: string;
}

export interface EmpireCard {
  id: string;
  canonical_id?: string;
  legacy_id?: string;
  copies?: number;
  variants?: CardArtVariant[];
  oracle_en?: string;
  is_expansion: boolean;
  pdf_page: number;
  slot: string;
  category: string;
  age_code: string;
  card_frame: string;
  deck_eligibility: 'civil' | 'military' | 'wild' | 'crisis' | 'public' | 'none';
  affiliation: string;
  card_name: string;
  en_name?: string;
  cost: string;
  cost_num: number | null;
  cost_type: 'civil' | 'military' | 'wild_nomix' | 'wild_mix' | 'other' | 'none';
  promote_badge: string;
  restrictions: string;
  tags: string[];
  upper_trigger: string;
  upper_effect: string;
  upper_old_text: string;
  can_set: boolean;
  set_income: string;
  set_passive: string;
  set_scoring: string;
  set_old_text: string;
  combat_stats: string;
  destruction_penalty: string;
  capture_raze: string;
  diff_note: string;
  has_real_diff: boolean;
  trigger_flags: string[];
  draw_plus: DrawPlusData | null;
  v85_change: V85ChangeInfo | null;
  art_file: string;
  ref_file: string;
  search_blob: string;
}

export interface BoardRuleRow {
  source: string;
  section: string;
  item: string;
  trigger: string;
  content: string;
  notes: string;
}

export interface LegendRow {
  group: string;
  appearance: string;
  name: string;
  rule: string;
  note: string;
}

export interface BoardRulesData {
  board: BoardRuleRow[];
  legend: LegendRow[];
}
