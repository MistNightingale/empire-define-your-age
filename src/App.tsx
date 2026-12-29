import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Search,
  LayoutGrid,
  List,
  Image as ImageIcon,
  RotateCcw,
  Share2,
  BookOpen,
  Dices,
  Library,
  Check,
  Sparkles,
  AlertTriangle,
  BarChart3,
  Download,
  GitCompare,
  Trash2,
  X,
} from 'lucide-react';
import rawCards from './data/cards.json';
import rawBoardRules from './data/board_rules.json';
import type { BoardRulesData, EmpireCard } from './types/card';
import { PdfVisualCard, ProgrammaticCard, CardListRow } from './components/ProgrammaticCard';
import { CardModal } from './components/CardModal';
import { CardCompareModal } from './components/CardCompareModal';
import { parseCombatStats } from './utils/combatStats';
import { TagIcon } from './components/EmpireIcons';
import { HeroBanner } from './components/HeroBanner';

const DrawSimulator = lazy(() =>
  import('./components/DrawSimulator').then((m) => ({ default: m.DrawSimulator }))
);
const BoardReference = lazy(() =>
  import('./components/BoardReference').then((m) => ({ default: m.BoardReference }))
);
const BalanceAnalytics = lazy(() =>
  import('./components/BalanceAnalytics').then((m) => ({ default: m.BalanceAnalytics }))
);

const TabFallback = () => (
  <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm font-semibold text-slate-500">
    載入分頁模組中...
  </div>
);

const ALL_CARDS = rawCards as EmpireCard[];
const BASE_COUNT = ALL_CARDS.filter((c) => !c.is_expansion).length;
const EXP_COUNT = ALL_CARDS.filter((c) => c.is_expansion).length;
const BOARD_RULES = rawBoardRules as BoardRulesData;
const CAT_DISPLAY: Record<string, { label: string; title?: string }> = {
  '起始牌 A_E': {
    label: '時代 A (A_E)',
    title: '遠古時期（Age I 之前），不進時代牌列；開局選取文明時隨機各拿 2 張加入牌庫',
  },
  '起始牌 B': {
    label: '基礎起始牌 (B)',
    title: 'W-1～W-20 起始基本牌與《斥候》',
  },
};

const CIV_FAMILY_CATS = new Set(['文明', '文明專屬卡', '文明專屬地形', '文明專屬軌']);
const CS_FAMILY_CATS = new Set(['城邦', '城邦單位']);
const CIV_FACTION_LIST = ALL_CARDS.filter((c) => c.category === '文明').map((c) => c.card_name);
const CS_FACTION_LIST = ALL_CARDS.filter((c) => c.category === '城邦').map((c) => c.card_name);
const CIV_STAR_BY_NAME: Record<string, string> = {};
ALL_CARDS.forEach((c) => {
  if (c.category === '文明') {
    const m = (c.restrictions || '').match(/難度[：:]\s*(\d+)\s*星/);
    if (m) CIV_STAR_BY_NAME[c.card_name] = m[1];
  }
});

type EffectOpt = { key: string; label: string; test: (c: EmpireCard) => boolean };

const cardRuleText = (c: EmpireCard) => `${c.upper_effect} ${c.set_income} ${c.set_passive}`;
const cardFullText = (c: EmpireCard) =>
  `${c.upper_effect} ${c.set_income} ${c.set_passive} ${c.set_scoring} ${c.restrictions}`;

const RESOURCE_EFFECT_OPTIONS: EffectOpt[] = [
  { key: 'inc_civil', label: '+內政產出', test: (c) => /\+\d*內政點產出/.test(cardRuleText(c)) },
  { key: 'inc_mil', label: '+軍工產出', test: (c) => /\+\d*軍工點產出/.test(cardRuleText(c)) },
  { key: 'inc_wild', label: '+任選產出', test: (c) => /\+\d*任選點產出/.test(cardRuleText(c)) },
  { key: 'inc_cmd', label: '+號令產出', test: (c) => /\+\d*號令點產出/.test(cardRuleText(c)) },
  { key: 'inc_vp', label: '+VP產出', test: (c) => /\+\d*VP產出/.test(cardRuleText(c)) },
  { key: 'inc_trade', label: '+貿易等級', test: (c) => /\+\d*貿易等級/.test(cardRuleText(c)) },
  { key: 'inc_reserve', label: '+儲備等級(資源)', test: (c) => /\+\d*儲備等級/.test(cardRuleText(c)) },
  {
    key: 'inc_card_storage',
    label: '+卡牌儲備(手牌)',
    test: (c) =>
      /(?:卡牌儲備|手牌儲存)\s*\+?\s*\d+|\+\d*\s*(?:卡牌儲備|手牌儲存)/.test(cardRuleText(c)),
  },
  {
    key: 'inc_draw',
    label: '+抽牌產出',
    test: (c) => /\+\d*(?:內政|軍工|任選)卡產出/.test(cardRuleText(c)),
  },
  {
    key: 'dec_prod',
    label: '產出下降 (-)',
    test: (c) =>
      /(?:^|[^\d-])-\d*(?:內政點產出|軍工點產出|任選點產出|號令點產出|VP產出|內政卡產出|軍工卡產出|貿易等級|儲備等級)/.test(
        cardRuleText(c)
      ),
  },
  { key: 'gain_civil', label: '得內政點', test: (c) => /獲得[^。；]*內政點/.test(cardFullText(c)) },
  { key: 'gain_mil', label: '得軍工點', test: (c) => /獲得[^。；]*軍工點/.test(cardFullText(c)) },
  { key: 'gain_wild', label: '得任選點', test: (c) => /獲得[^。；]*任選點/.test(cardFullText(c)) },
  { key: 'gain_cmd', label: '得號令點', test: (c) => /獲得[^。；]*號令點/.test(cardFullText(c)) },
  {
    key: 'gain_draw',
    label: '立即抽牌',
    test: (c) => /抽\d*張?(?:內政|軍工|任意|任選|剩餘)/.test(cardFullText(c)),
  },
  {
    key: 'wonder_prog',
    label: '奇觀進度',
    test: (c) => /奇觀建造進度|奇觀進度|建造進度/.test(cardFullText(c)),
  },
];

const MECHANIC_EFFECT_OPTIONS: EffectOpt[] = [
  {
    key: 'discard_commerce',
    label: '棄置商業卡',
    test: (c) => /棄置[^。；，,]*商業/.test(cardRuleText(c)),
  },
  {
    key: 'discard_strategy',
    label: '棄置軍略卡',
    test: (c) => /棄置[^。；，,]*軍略/.test(cardRuleText(c)),
  },
  {
    key: 'discard_any',
    label: '棄置任意/任選卡',
    test: (c) => /棄置[^。；，,]*(?:任意|任選)/.test(cardRuleText(c)),
  },
  {
    key: 'counter_reaction',
    label: '消除／反制戰術',
    test: (c) => /消除[^。；]*戰術/.test(`${c.upper_effect} ${c.set_passive} ${c.upper_old_text}`),
  },
  {
    key: 'any_reaction',
    label: '戰術反應(手牌/設置)',
    test: (c) =>
      c.trigger_flags.includes('tactical') || c.trigger_flags.includes('set_tactical'),
  },
  {
    key: 'trash',
    label: '移除卡 (X卡)',
    test: (c) => /移除\d*張?卡|X卡|移除此卡/.test(cardRuleText(c)),
  },
  {
    key: 'non_combat',
    label: '非戰鬥傷害',
    test: (c) => `${c.upper_effect} ${c.set_passive}`.includes('非戰鬥傷害'),
  },
  {
    key: 'debt',
    label: '債務',
    test: (c) => /債務/.test(`${c.upper_effect} ${c.set_passive} ${c.set_income} ${c.destruction_penalty} ${c.card_name}`),
  },
  {
    key: 'scar',
    label: '創傷',
    test: (c) => /創傷/.test(`${c.upper_effect} ${c.set_passive} ${c.set_income} ${c.destruction_penalty} ${c.card_name}`),
  },
  {
    key: 'combat_buff',
    label: '攻防強化 (+攻/+防)',
    test: (c) => /(?:\+\d+|X)常駐?(?:攻擊|防禦)|攻擊\+|防禦\+/.test(cardFullText(c)),
  },
  { key: 'reset_unit', label: '重置單位', test: (c) => cardFullText(c).includes('重置') },
  {
    key: 'play_on_discard',
    label: '棄置視為打出 (!)',
    test: (c) =>
      c.upper_trigger.includes('棄置時') || c.upper_effect.includes('棄置時視為打出'),
  },
  {
    key: 'swift',
    label: '迅捷 (忽略盯防)',
    test: (c) => cardFullText(c).includes('迅捷'),
  },
  {
    key: 'first_strike',
    label: '先攻',
    test: (c) => cardFullText(c).includes('先攻'),
  },
  {
    key: 'speed_buff',
    label: '移速 / 先攻 / 忽略盯防',
    test: (c) => /\+?\d*移速|先攻|忽略盯防/.test(cardFullText(c)),
  },
  {
    key: 'discount',
    label: '減費 / 忽略超前',
    test: (c) => /費用-|忽略超前|減少.*費用/.test(cardFullText(c)),
  },
  { key: 'cannot_set', label: '不能設置', test: (c) => !c.can_set },
  { key: 'capture_raze', label: '含攻陷/夷平', test: (c) => Boolean(c.capture_raze) },
];

// Endgame Scoring Cards are off-board objectives and should not be counted under playable game-mechanic filters.
const EFFECT_OPTIONS: EffectOpt[] = [...RESOURCE_EFFECT_OPTIONS, ...MECHANIC_EFFECT_OPTIONS].map(
  (o) => ({
    ...o,
    test: (c) => c.category !== '完結競逐卡' && o.test(c),
  })
);

const AGE_ROW_CATS = new Set(['時代I', '時代II', '時代III']);

const CATEGORY_GROUPS = [
  {
    id: 'age_row',
    label: '① 時代牌列',
    desc: '進入市場供拿取',
    accent: 'border-blue-300 bg-blue-50/70 text-blue-900',
    cats: ['時代I', '時代II', '時代III'],
  },
  {
    id: 'other_deck',
    label: '② 可入牌庫其他卡',
    desc: '含公共/城邦單位/專屬/傳承/起始/擴充',
    accent: 'border-indigo-300 bg-indigo-50/70 text-indigo-900',
    cats: [
      '傳承(時代I)',
      '傳承(時代II)',
      '起始牌 A_E',
      '起始牌 B',
      '公共卡',
      '特殊危機卡',
      '文明專屬卡',
      '城邦單位',
      '擴充偉人',
    ],
  },
  {
    id: 'board_terrain',
    label: '③ 版圖與地形據點',
    desc: '地形/奇觀/城邦/首都（不入牌庫）',
    accent: 'border-emerald-300 bg-emerald-50/70 text-emerald-900',
    cats: ['文明', '文明專屬地形', '地形', '奇觀', '城邦'],
  },
  {
    id: 'outside_game',
    label: '④ 場外終局與專屬軌',
    desc: '完結競逐卡＋納巴泰專屬軌',
    accent: 'border-amber-300 bg-amber-50/70 text-amber-950',
    cats: ['完結競逐卡', '文明專屬軌'],
  },
];

const FRAMES: { key: string; dot: string }[] = [
  { key: '內政卡(藍)', dot: 'bg-blue-600' },
  { key: '軍工卡(紅)', dot: 'bg-red-600' },
  { key: '通用卡(紫)', dot: 'bg-purple-600' },
  { key: '奇觀', dot: 'bg-amber-500' },
  { key: '完結競逐卡', dot: 'bg-yellow-500' },
  { key: '文明', dot: 'bg-teal-600' },
  { key: '地形', dot: 'bg-emerald-600' },
  { key: '城邦', dot: 'bg-orange-500' },
  { key: '城邦單位', dot: 'bg-rose-600' },
  { key: '公共卡', dot: 'bg-fuchsia-700' },
  { key: '特殊危機卡', dot: 'bg-rose-900' },
];

const ALL_TAGS = [
  '農業',
  '商業',
  '科技',
  '軍略',
  '單位',
  '建築',
  '文化',
  '奇觀',
  '貿易品',
  '偉人',
  '城市',
  '步兵',
  '弓兵',
  '騎兵',
  '攻城單位',
];

const TRIGGER_OPTIONS = [
  { key: 'draw_plus', label: '抽到打出 (+)' },
  { key: 'upper_subaction', label: '副行動 (⚡)' },
  { key: 'tactical', label: '⚔ 戰術反應 (手牌)' },
  { key: 'set_tactical', label: '⚔ 戰術反應 (已設置)' },
  { key: 'set_perm_income', label: '設置 ⚡↑ 永久產出' },
  { key: 'set_income', label: '設置產出/等級' },
  { key: 'set_instant', label: '設置立即觸發 (⚡)' },
  { key: 'set_round_action', label: '每輪副行動 (方塊↓)' },
  { key: 'set_age_action', label: '每時代副行動' },
  { key: 'era_scoring', label: '時代結束計分' },
  { key: 'endgame_scoring', label: '遊戲結束計分' },
  { key: 'promote', label: '可進階 (>>>)' },
];

function getInitialParam(key: string, fallback = ''): string {
  const params = new URLSearchParams(window.location.search);
  return params.get(key) ?? fallback;
}

function getInitialList(key: string): string[] {
  const v = getInitialParam(key);
  return v ? v.split(',').filter(Boolean) : [];
}

export function App() {
  const [activeTab, setActiveTab] = useState<'browser' | 'simulator' | 'reference' | 'analytics'>(() => {
    const t = getInitialParam('tab', 'browser');
    return t === 'simulator' || t === 'reference' || t === 'analytics' ? t : 'browser';
  });

  // Filter states (synced to URL)
  const [query, setQuery] = useState(() => getInitialParam('q'));
  const [scope, setScope] = useState<'all' | 'base' | 'exp'>(() => {
    const s = getInitialParam('scope', 'all');
    return s === 'base' || s === 'exp' ? s : 'all';
  });
  const [selectedFaction, setSelectedFaction] = useState<string>(() => getInitialParam('fac'));
  const [selectedCats, setSelectedCats] = useState<string[]>(() => getInitialList('cat'));
  const [selectedFrames, setSelectedFrames] = useState<string[]>(() => getInitialList('frame'));
  const [selectedTags, setSelectedTags] = useState<string[]>(() => getInitialList('tags'));
  const [tagMode, setTagMode] = useState<'and' | 'or' | 'not'>(() => {
    const m = getInitialParam('mode');
    return m === 'or' || m === 'not' ? m : 'and';
  });
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>(() => getInitialList('trig'));
  const [selectedEffects, setSelectedEffects] = useState<string[]>(() => getInitialList('eff'));
  const [minCost, setMinCost] = useState<number>(() => Number(getInitialParam('min', '0')) || 0);
  const [maxCost, setMaxCost] = useState<number>(() => Number(getInitialParam('max', '24')) || 24);
  const [onlyV85Changed, setOnlyV85Changed] = useState(() => getInitialParam('v85') === '1');
  const [onlyDiff, setOnlyDiff] = useState(() => getInitialParam('diff') === '1');
  const [civStar, setCivStar] = useState<'off' | 'all' | '1' | '2' | '3' | '4'>(() => {
    const s = getInitialParam('star', 'off');
    return s === 'all' || s === '1' || s === '2' || s === '3' || s === '4' ? s : 'off';
  });
  const [sortBy, setSortBy] = useState<
    'default' | 'cost_asc' | 'cost_desc' | 'name' | 'atk_desc' | 'def_desc' | 'spd_desc' | 'stack_desc'
  >(() => {
    const s = getInitialParam('sort', 'default');
    return s === 'cost_asc' ||
      s === 'cost_desc' ||
      s === 'name' ||
      s === 'atk_desc' ||
      s === 'def_desc' ||
      s === 'spd_desc' ||
      s === 'stack_desc'
      ? s
      : 'default';
  });
  const [viewMode, setViewMode] = useState<'gallery' | 'grid' | 'list'>(() => {
    const v = getInitialParam('view');
    return v === 'grid' || v === 'list' ? v : 'gallery';
  });
  const [renderLimit, setRenderLimit] = useState<number>(60);
  const [modalCard, setModalCard] = useState<EmpireCard | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Simulator bridge & Side-by-side comparison state
  const [simMounted, setSimMounted] = useState(() => getInitialParam('tab', 'browser') === 'simulator');
  const [simQueue, setSimQueue] = useState<EmpireCard[]>([]);
  const [simNotice, setSimNotice] = useState<string>('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  // Sync URL query params
  useEffect(() => {
    const params = new URLSearchParams();
    if (activeTab !== 'browser') params.set('tab', activeTab);
    if (query) params.set('q', query);
    if (scope !== 'all') params.set('scope', scope);
    if (selectedFaction) params.set('fac', selectedFaction);
    if (selectedCats.length) params.set('cat', selectedCats.join(','));
    if (selectedFrames.length) params.set('frame', selectedFrames.join(','));
    if (selectedTags.length) params.set('tags', selectedTags.join(','));
    if (tagMode !== 'and') params.set('mode', tagMode);
    if (selectedTriggers.length) params.set('trig', selectedTriggers.join(','));
    if (selectedEffects.length) params.set('eff', selectedEffects.join(','));
    if (minCost > 0) params.set('min', String(minCost));
    if (maxCost < 24) params.set('max', String(maxCost));
    if (onlyV85Changed) params.set('v85', '1');
    if (onlyDiff) params.set('diff', '1');
    if (civStar !== 'off') params.set('star', civStar);
    if (sortBy !== 'default') params.set('sort', sortBy);
    if (viewMode !== 'gallery') params.set('view', viewMode);

    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [
    activeTab,
    query,
    scope,
    selectedFaction,
    selectedCats,
    selectedFrames,
    selectedTags,
    tagMode,
    selectedTriggers,
    selectedEffects,
    minCost,
    maxCost,
    onlyV85Changed,
    onlyDiff,
    civStar,
    sortBy,
    viewMode,
  ]);

  const toggleItem = (list: string[], val: string, setter: (v: string[]) => void) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
    setRenderLimit(60);
  };

  const toggleGroup = (groupCats: string[]) => {
    const allSelected = groupCats.every((c) => selectedCats.includes(c));
    if (allSelected) {
      setSelectedCats(selectedCats.filter((c) => !groupCats.includes(c)));
    } else {
      const merged = Array.from(new Set([...selectedCats, ...groupCats]));
      setSelectedCats(merged);
    }
    setRenderLimit(60);
  };

  const resetFilters = () => {
    setQuery('');
    setScope('all');
    setSelectedFaction('');
    setSelectedCats([]);
    setSelectedFrames([]);
    setSelectedTags([]);
    setTagMode('and');
    setSelectedTriggers([]);
    setSelectedEffects([]);
    setMinCost(0);
    setMaxCost(24);
    setOnlyV85Changed(false);
    setOnlyDiff(false);
    setCivStar('off');
    setSortBy('default');
    setRenderLimit(60);
  };

  const handleAddToSim = (card: EmpireCard) => {
    setSimMounted(true);
    setSimQueue((prev) => [...prev, card]);
    setSimNotice(`已將《${card.card_name}》加入抽牌模擬器`);
    window.setTimeout(() => setSimNotice(''), 2400);
  };

  const handleToggleCompare = (card: EmpireCard) => {
    setCompareIds((prev) => {
      if (prev.includes(card.id)) return prev.filter((id) => id !== card.id);
      if (prev.length >= 3) return [...prev.slice(1), card.id];
      return [...prev, card.id];
    });
  };

  const compareCards = useMemo(
    () =>
      compareIds
        .map((id) => ALL_CARDS.find((c) => c.id === id))
        .filter((c): c is EmpireCard => Boolean(c)),
    [compareIds]
  );

  const qTokens = useMemo(
    () => query.trim().toLowerCase().split(/\s+/).filter(Boolean),
    [query]
  );

  const matchesWithSkip = (
    c: EmpireCard,
    skip: 'none' | 'cat' | 'frame' | 'tags'
  ): boolean => {
    if (scope === 'base' && c.is_expansion) return false;
    if (scope === 'exp' && !c.is_expansion) return false;
    if (onlyV85Changed && !c.v85_change) return false;
    if (onlyDiff && !c.has_real_diff) return false;
    if (civStar !== 'off') {
      if (c.category !== '文明') return false;
      if (civStar !== 'all' && CIV_STAR_BY_NAME[c.card_name] !== civStar) return false;
    }

    if (selectedFaction) {
      if (selectedFaction.startsWith('civ:')) {
        const facName = selectedFaction.slice(4);
        if (c.affiliation !== facName || !CIV_FAMILY_CATS.has(c.category)) return false;
      } else if (selectedFaction.startsWith('cs:')) {
        const facName = selectedFaction.slice(3);
        if (c.affiliation !== facName || !CS_FAMILY_CATS.has(c.category)) return false;
      }
    }

    if (skip !== 'cat' && selectedCats.length && !selectedCats.includes(c.category)) return false;
    if (skip !== 'frame' && selectedFrames.length && !selectedFrames.includes(c.card_frame)) return false;

    if (skip !== 'tags' && selectedTags.length) {
      if (tagMode === 'and') {
        if (!selectedTags.every((t) => c.tags.includes(t))) return false;
      } else if (tagMode === 'or') {
        if (!selectedTags.some((t) => c.tags.includes(t))) return false;
      } else {
        if (selectedTags.some((t) => c.tags.includes(t))) return false;
      }
    }

    if (selectedTriggers.length) {
      if (!selectedTriggers.every((tf) => c.trigger_flags.includes(tf))) return false;
    }

    if (selectedEffects.length) {
      for (const ek of selectedEffects) {
        const opt = EFFECT_OPTIONS.find((o) => o.key === ek);
        if (opt && !opt.test(c)) return false;
      }
    }

    if (minCost > 0 || maxCost < 24) {
      if (c.cost_num === null) return false;
      if (c.cost_num < minCost || c.cost_num > maxCost) return false;
    }

    if (qTokens.length) {
      if (!qTokens.every((tk) => c.search_blob.includes(tk))) return false;
    }

    return true;
  };

  const filteredCards = useMemo(() => {
    const res = ALL_CARDS.filter((c) => matchesWithSkip(c, 'none'));

    if (sortBy === 'cost_asc') {
      res.sort((a, b) => (a.cost_num ?? 999) - (b.cost_num ?? 999) || a.pdf_page - b.pdf_page);
    } else if (sortBy === 'cost_desc') {
      res.sort((a, b) => (b.cost_num ?? -1) - (a.cost_num ?? -1) || a.pdf_page - b.pdf_page);
    } else if (sortBy === 'name') {
      res.sort((a, b) => a.card_name.localeCompare(b.card_name, 'zh-Hant'));
    } else if (sortBy === 'atk_desc') {
      res.sort(
        (a, b) =>
          (parseCombatStats(b.combat_stats).atk ?? -1) -
            (parseCombatStats(a.combat_stats).atk ?? -1) || a.pdf_page - b.pdf_page
      );
    } else if (sortBy === 'def_desc') {
      res.sort(
        (a, b) =>
          (parseCombatStats(b.combat_stats).def ?? -1) -
            (parseCombatStats(a.combat_stats).def ?? -1) || a.pdf_page - b.pdf_page
      );
    } else if (sortBy === 'spd_desc') {
      res.sort(
        (a, b) =>
          (parseCombatStats(b.combat_stats).spd ?? -1) -
            (parseCombatStats(a.combat_stats).spd ?? -1) || a.pdf_page - b.pdf_page
      );
    } else if (sortBy === 'stack_desc') {
      res.sort(
        (a, b) =>
          (parseCombatStats(b.combat_stats).stack ?? -1) -
            (parseCombatStats(a.combat_stats).stack ?? -1) || a.pdf_page - b.pdf_page
      );
    }

    return res;
  }, [
    qTokens,
    scope,
    selectedFaction,
    onlyV85Changed,
    onlyDiff,
    civStar,
    selectedCats,
    selectedFrames,
    selectedTags,
    tagMode,
    selectedTriggers,
    selectedEffects,
    minCost,
    maxCost,
    sortBy,
  ]);

  // Dynamic contextual counts for filter pills
  const facetCounts = useMemo(() => {
    const catBase = ALL_CARDS.filter((c) => matchesWithSkip(c, 'cat'));
    const frameBase = ALL_CARDS.filter((c) => matchesWithSkip(c, 'frame'));
    const tagPool =
      tagMode === 'and' && selectedTags.length > 0
        ? filteredCards
        : ALL_CARDS.filter((c) => matchesWithSkip(c, 'tags'));

    const cats: Record<string, number> = {};
    const catTypes: Record<string, number> = {};
    catBase.forEach((c) => {
      catTypes[c.category] = (catTypes[c.category] || 0) + 1;
      cats[c.category] = (cats[c.category] || 0) + (AGE_ROW_CATS.has(c.category) ? (c.copies ?? 1) : 1);
    });

    const frames: Record<string, number> = {};
    frameBase.forEach((c) => {
      frames[c.card_frame] = (frames[c.card_frame] || 0) + 1;
    });

    const tags: Record<string, number> = {};
    tagPool.forEach((c) => {
      new Set(c.tags).forEach((t) => {
        tags[t] = (tags[t] || 0) + 1;
      });
    });

    const trigs: Record<string, number> = {};
    filteredCards.forEach((c) => {
      c.trigger_flags.forEach((tf) => {
        trigs[tf] = (trigs[tf] || 0) + 1;
      });
    });

    const effs: Record<string, number> = {};
    EFFECT_OPTIONS.forEach((eo) => {
      effs[eo.key] = filteredCards.filter((c) => eo.test(c)).length;
    });

    return { cats, catTypes, frames, tags, trigs, effs };
  }, [filteredCards, qTokens, scope, selectedFaction, onlyV85Changed, onlyDiff, civStar, selectedCats, selectedFrames, selectedTags, tagMode, selectedTriggers, selectedEffects, minCost, maxCost]);

  const displayedCards = filteredCards.slice(0, renderLimit);

  const exportFilteredCsv = () => {
    const headers = [
      'ID',
      'Legacy_ID',
      'Copies',
      'Expansion',
      'Category',
      'AgeCode',
      'Frame',
      'Affiliation',
      'Name_ZH',
      'Name_EN',
      'Cost',
      'Tags',
      'UpperTrigger',
      'UpperEffect',
      'SetIncome',
      'SetPassive',
      'SetScoring',
      'CombatStats',
      'DestructionPenalty',
      'CaptureRaze',
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredCards.map((c) =>
      [
        c.id,
        c.legacy_id || '',
        c.copies ?? 1,
        c.is_expansion ? 'Yes' : 'No',
        c.category,
        c.age_code,
        c.card_frame,
        c.affiliation,
        c.card_name,
        c.en_name || '',
        c.cost,
        c.tags.join(' | '),
        c.upper_trigger,
        c.upper_effect,
        c.set_income,
        c.set_passive,
        c.set_scoring,
        c.combat_stats,
        c.destruction_penalty,
        c.capture_raze,
      ]
        .map(esc)
        .join(',')
    );
    const blob = new Blob(['\ufeff' + [headers.map(esc).join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `empire_cards_filtered_${filteredCards.length}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const shareCurrentUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="empire-bg min-h-screen text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-amber-500/30 bg-gradient-to-r from-slate-950 via-[#151b2f] to-slate-950 text-white shadow-[0_4px_24px_-6px_rgba(0,0,0,0.6)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded-xl bg-[#f6ebd3] p-1 shadow-[0_0_16px_-2px_rgba(245,158,11,0.55)] ring-1 ring-amber-300/70">
              <img
                src="./empire_crest.png"
                alt="EMPIRE Official Crest"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h1 className="font-display text-base font-black tracking-wider sm:text-lg">
                <span className="gold-text">EMPIRE</span>{' '}
                <span className="font-semibold text-amber-100/90">V8.5 卡牌圖鑑</span>
              </h1>
              <p className="text-[11px] text-slate-400">
                符號優先校對版 · 全 {ALL_CARDS.length} 張實體卡牌（基本版 {BASE_COUNT} ＋ 擴充偉人 {EXP_COUNT}）
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 rounded-xl bg-white/5 p-1 text-xs font-bold ring-1 ring-white/10">
            <button
              onClick={() => setActiveTab('browser')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                activeTab === 'browser'
                  ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-slate-950 shadow-[0_0_14px_-2px_rgba(245,158,11,0.7)]'
                  : 'text-slate-300 hover:bg-white/10 hover:text-amber-100'
              }`}
            >
              <Library className="h-3.5 w-3.5" /> 卡牌資料庫
            </button>
            <button
              onClick={() => {
                setSimMounted(true);
                setActiveTab('simulator');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                activeTab === 'simulator'
                  ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-slate-950 shadow-[0_0_14px_-2px_rgba(245,158,11,0.7)]'
                  : 'text-slate-300 hover:bg-white/10 hover:text-amber-100'
              }`}
            >
              <Dices className="h-3.5 w-3.5" /> 抽牌模擬器
              {simQueue.length > 0 && (
                <span className="rounded-full bg-emerald-500 px-1.5 py-0.2 text-[10px] font-black text-white">
                  +{simQueue.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('reference')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                activeTab === 'reference'
                  ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-slate-950 shadow-[0_0_14px_-2px_rgba(245,158,11,0.7)]'
                  : 'text-slate-300 hover:bg-white/10 hover:text-amber-100'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" /> 圖板與符號圖例
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                activeTab === 'analytics'
                  ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-slate-950 shadow-[0_0_14px_-2px_rgba(245,158,11,0.7)]'
                  : 'text-slate-300 hover:bg-white/10 hover:text-amber-100'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" /> 統計分析
            </button>
          </nav>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-7xl px-4 py-5">
        {activeTab === 'browser' && (
          <div className="space-y-4">
            <HeroBanner cards={ALL_CARDS} />

            {/* Multi-Facet Filter Box (ssimeonoff style) */}
            <section className="space-y-3 rounded-2xl border border-amber-900/10 bg-white/90 p-4 shadow-[0_6px_24px_-14px_rgba(15,23,42,0.35)] backdrop-blur-sm">
              {/* Row 1: Search + Scope + Sort + View + Actions */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[240px] flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setRenderLimit(60);
                    }}
                    placeholder="即時搜尋卡名、效果、舊文字、文明（支援繁體、簡體中文與英文卡名／關鍵字）..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Scope pills */}
                <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold">
                  {[
                    { k: 'all', lbl: `全部 (${ALL_CARDS.length})` },
                    { k: 'base', lbl: `基本版 (${BASE_COUNT})` },
                    { k: 'exp', lbl: `擴充 (${EXP_COUNT})` },
                  ].map((s) => (
                    <button
                      key={s.k}
                      onClick={() => {
                        setScope(s.k as 'all' | 'base' | 'exp');
                        setRenderLimit(60);
                      }}
                      className={`rounded-lg px-2.5 py-1.5 ${
                        scope === s.k ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {s.lbl}
                    </button>
                  ))}
                </div>

                <select
                  value={selectedFaction}
                  onChange={(e) => {
                    setSelectedFaction(e.target.value);
                    setRenderLimit(60);
                  }}
                  className="max-w-[200px] rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700"
                  title="快速篩選特定文明（含專屬卡）或城邦（含單位）"
                >
                  <option value="">勢力：全部文明 / 城邦</option>
                  <optgroup label={`文明（${CIV_FACTION_LIST.length}）`}>
                    {CIV_FACTION_LIST.map((cv) => (
                      <option key={`civ:${cv}`} value={`civ:${cv}`}>
                        {cv}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={`城邦（${CS_FACTION_LIST.length}）`}>
                    {CS_FACTION_LIST.map((cs) => (
                      <option key={`cs:${cs}`} value={`cs:${cs}`}>
                        {cs}
                      </option>
                    ))}
                  </optgroup>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700"
                >
                  <option value="default">排序：預設頁碼</option>
                  <option value="cost_asc">排序：費用低 → 高</option>
                  <option value="cost_desc">排序：費用高 → 低</option>
                  <option value="name">排序：卡牌名稱</option>
                  <option value="atk_desc">排序：攻擊力高 → 低</option>
                  <option value="def_desc">排序：防禦力高 → 低</option>
                  <option value="spd_desc">排序：移速高 → 低</option>
                  <option value="stack_desc">排序：屯兵上限高 → 低</option>
                </select>

                <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold">
                  <button
                    onClick={() => setViewMode('gallery')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition-colors ${
                      viewMode === 'gallery' ? 'bg-slate-900 text-amber-300 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="PDF 原卡圖片網格檢視（推薦）"
                  >
                    <ImageIcon className="h-3.5 w-3.5" /> 圖片卡面
                  </button>
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition-colors ${
                      viewMode === 'grid' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="重繪文字圖示卡表"
                  >
                    <LayoutGrid className="h-3.5 w-3.5" /> 文字重繪
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition-colors ${
                      viewMode === 'list' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="精簡縮圖列表檢視"
                  >
                    <List className="h-3.5 w-3.5" /> 列表
                  </button>
                </div>

                <button
                  onClick={shareCurrentUrl}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
                  {copiedUrl ? '已複製連結' : '分享篩選'}
                </button>

                <button
                  onClick={exportFilteredCsv}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  title="匯出目前篩選結果為 CSV 試算表"
                >
                  <Download className="h-3.5 w-3.5" /> 匯出 CSV
                </button>

                <button
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> 重置
                </button>
              </div>

              {/* Row 2: 4 Functional Type Groups */}
              <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-2.5 md:grid-cols-2">
                {CATEGORY_GROUPS.map((grp) => {
                  const allOn = grp.cats.every((c) => selectedCats.includes(c));
                  const someOn = grp.cats.some((c) => selectedCats.includes(c));
                  return (
                    <div
                      key={grp.id}
                      className={`flex flex-wrap items-center gap-1.5 rounded-xl border p-2 text-xs ${grp.accent}`}
                    >
                      <button
                        onClick={() => toggleGroup(grp.cats)}
                        title={grp.desc}
                        className={`rounded-lg px-2 py-1 text-[11px] font-extrabold transition-colors ${
                          allOn
                            ? 'bg-slate-900 text-white shadow-xs'
                            : someOn
                              ? 'bg-slate-700 text-white'
                              : 'bg-white/90 text-slate-800 hover:bg-slate-900 hover:text-white'
                        }`}
                      >
                        {grp.label}
                      </button>
                      {grp.cats.map((cat) => {
                        const active = selectedCats.includes(cat);
                        const cnt = facetCounts.cats[cat] || 0;
                        const typeCnt = facetCounts.catTypes[cat] || 0;
                        const disp = CAT_DISPLAY[cat];
                        const isAgeRow = AGE_ROW_CATS.has(cat);
                        return (
                          <button
                            key={cat}
                            onClick={() => toggleItem(selectedCats, cat, setSelectedCats)}
                            title={
                              isAgeRow
                                ? `實際牌庫共 ${cnt} 張（${typeCnt} 款獨特卡）`
                                : disp?.title
                            }
                            className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                              active
                                ? 'border-slate-900 bg-slate-900 text-white shadow-2xs'
                                : cnt === 0
                                  ? 'border-white/50 bg-white/50 text-slate-400'
                                  : 'border-white/80 bg-white/85 text-slate-700 hover:bg-white'
                            }`}
                          >
                            {disp?.label ?? cat}{' '}
                            <span className={active ? 'text-slate-300' : 'text-slate-400'}>({cnt})</span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Row 3: ⑤ Card Color + Cost Range + Quick Flags */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 font-extrabold text-slate-700">⑤ 依卡牌顏色：</span>
                  {FRAMES.map((fr) => {
                    const active = selectedFrames.includes(fr.key);
                    const cnt = facetCounts.frames[fr.key] || 0;
                    return (
                      <button
                        key={fr.key}
                        onClick={() => toggleItem(selectedFrames, fr.key, setSelectedFrames)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                            : cnt === 0
                              ? 'border-slate-200 bg-slate-50 text-slate-400'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className={`h-2.5 w-2.5 rounded-full ring-1 ring-white/80 ${fr.dot}`} />
                        {fr.key}
                        <span className={active ? 'text-blue-100' : 'text-slate-400'}>({cnt})</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1">
                    <span className="font-bold text-slate-600">費用：</span>
                    <input
                      type="number"
                      min={0}
                      max={24}
                      value={minCost}
                      onChange={(e) => setMinCost(Math.max(0, Number(e.target.value) || 0))}
                      className="w-12 rounded border border-slate-300 bg-white px-1 text-center font-bold"
                    />
                    <span>–</span>
                    <input
                      type="number"
                      min={0}
                      max={24}
                      value={maxCost}
                      onChange={(e) => setMaxCost(Math.min(24, Number(e.target.value) || 24))}
                      className="w-12 rounded border border-slate-300 bg-white px-1 text-center font-bold"
                    />
                  </div>

                  <button
                    onClick={() => setOnlyV85Changed(!onlyV85Changed)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-bold ${
                      onlyV85Changed
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" /> V8.5 變更卡
                  </button>
                  <button
                    onClick={() => setOnlyDiff(!onlyDiff)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-bold ${
                      onlyDiff
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-amber-300 bg-amber-50 text-amber-900'
                    }`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" /> 符號與舊文有差異
                  </button>

                  <div
                    className="flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50/70 px-1.5 py-0.5 font-bold"
                    title="只顯示文明首都卡（再次點擊已選項目或按 × 可清除篩選）"
                  >
                    <span className="text-[11px] text-teal-900">文明難度：</span>
                    {(['all', '1', '2', '3', '4'] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => {
                          setCivStar(civStar === st ? 'off' : st);
                          setRenderLimit(60);
                        }}
                        className={`rounded px-1.5 py-0.5 text-[11px] transition-colors ${
                          civStar === st
                            ? 'bg-teal-700 text-white'
                            : 'text-teal-800 hover:bg-teal-100'
                        }`}
                      >
                        {st === 'all' ? '全部文明' : `${st}★`}
                      </button>
                    ))}
                    {civStar !== 'off' && (
                      <button
                        onClick={() => {
                          setCivStar('off');
                          setRenderLimit(60);
                        }}
                        className="ml-0.5 rounded px-1 py-0.5 text-[11px] text-teal-700 hover:bg-teal-200/70"
                        title="清除文明難度篩選"
                        aria-label="清除文明難度篩選"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Row 4: Visual PDF Tag Icons Filter (Terraforming Mars cards-list style) */}
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-500">標誌：</span>
                  <div className="flex rounded border border-slate-300 bg-slate-100 p-0.5 text-[10px] font-extrabold">
                    <button
                      onClick={() => {
                        setTagMode('and');
                        setRenderLimit(60);
                      }}
                      className={`rounded px-1.5 py-0.5 ${
                        tagMode === 'and' ? 'bg-slate-800 text-white' : 'text-slate-600'
                      }`}
                      title="必須同時包含所選全部標誌"
                    >
                      AND
                    </button>
                    <button
                      onClick={() => {
                        setTagMode('or');
                        setRenderLimit(60);
                      }}
                      className={`rounded px-1.5 py-0.5 ${
                        tagMode === 'or' ? 'bg-slate-800 text-white' : 'text-slate-600'
                      }`}
                      title="包含任一所選標誌即可"
                    >
                      OR
                    </button>
                    <button
                      onClick={() => {
                        setTagMode('not');
                        setRenderLimit(60);
                      }}
                      className={`rounded px-1.5 py-0.5 ${
                        tagMode === 'not' ? 'bg-rose-700 text-white' : 'text-slate-600'
                      }`}
                      title="排除含有任一所選標誌的卡牌"
                    >
                      NOT
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {ALL_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    const hasAnyActive = selectedTags.length > 0;
                    const isNot = tagMode === 'not';
                    const cnt = facetCounts.tags[tag] || 0;
                    return (
                      <button
                        key={tag}
                        onClick={() => toggleItem(selectedTags, tag, setSelectedTags)}
                        title={isNot ? `排除「${tag}」標誌` : `篩選「${tag}」標誌`}
                        className={`group flex items-center gap-1.5 rounded-full border py-1 pr-2.5 pl-1 transition-all duration-150 ${
                          active
                            ? isNot
                              ? 'scale-105 border-rose-600 bg-rose-50 text-rose-900 ring-2 ring-rose-500/70 shadow-sm'
                              : 'scale-105 border-blue-600 bg-blue-50 text-blue-950 ring-2 ring-blue-500/70 shadow-sm'
                            : hasAnyActive
                              ? 'border-slate-200 bg-white text-slate-600 opacity-65 hover:scale-105 hover:opacity-100'
                              : 'border-slate-200 bg-slate-50 text-slate-800 hover:scale-105 hover:border-slate-300 hover:bg-white hover:shadow-xs'
                        }`}
                      >
                        <TagIcon tag={tag} size={26} />
                        <span className={`text-[11px] font-bold ${active && isNot ? 'line-through' : ''}`}>
                          {tag}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400">({cnt})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 5: Triggers & Effects */}
              <div className="space-y-2 border-t border-slate-100 pt-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 font-bold text-slate-500">觸發/機制：</span>
                  {TRIGGER_OPTIONS.map((tr) => {
                    const active = selectedTriggers.includes(tr.key);
                    const cnt = facetCounts.trigs[tr.key] || 0;
                    return (
                      <button
                        key={tr.key}
                        onClick={() => toggleItem(selectedTriggers, tr.key, setSelectedTriggers)}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : cnt === 0
                              ? 'border-slate-200 bg-slate-50 text-slate-400'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {tr.label}{' '}
                        <span className={active ? 'text-indigo-200' : 'text-slate-400'}>({cnt})</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 font-bold text-slate-500">產出與資源獲取：</span>
                  {RESOURCE_EFFECT_OPTIONS.map((ef) => {
                    const active = selectedEffects.includes(ef.key);
                    const cnt = facetCounts.effs[ef.key] || 0;
                    return (
                      <button
                        key={ef.key}
                        onClick={() => toggleItem(selectedEffects, ef.key, setSelectedEffects)}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                          active
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : cnt === 0
                              ? 'border-slate-200 bg-slate-50 text-slate-400'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-teal-50'
                        }`}
                      >
                        {ef.label}{' '}
                        <span className={active ? 'text-teal-100' : 'text-slate-400'}>({cnt})</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 font-bold text-slate-500">棄牌、戰術反制與機制：</span>
                  {MECHANIC_EFFECT_OPTIONS.map((ef) => {
                    const active = selectedEffects.includes(ef.key);
                    const cnt = facetCounts.effs[ef.key] || 0;
                    return (
                      <button
                        key={ef.key}
                        onClick={() => toggleItem(selectedEffects, ef.key, setSelectedEffects)}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                          active
                            ? 'border-rose-600 bg-rose-600 text-white'
                            : cnt === 0
                              ? 'border-slate-200 bg-slate-50 text-slate-400'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-rose-50'
                        }`}
                      >
                        {ef.label}{' '}
                        <span className={active ? 'text-rose-100' : 'text-slate-400'}>({cnt})</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Count Status Bar */}
            {(() => {
              const filteredPhysicalCount = filteredCards.reduce((sum, c) => sum + (c.copies ?? 1), 0);
              return (
                <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-bold text-slate-600">
                  <span>
                    符合條件：<strong className="text-base text-slate-900">{filteredCards.length}</strong> 款（共{' '}
                    <strong className="text-slate-900">{filteredPhysicalCount}</strong> 張實體卡） /{' '}
                    {ALL_CARDS.length} 款（點擊任一卡牌可查看 V8.5 PDF 原圖對照）
                  </span>
                  {filteredCards.length > renderLimit && (
                    <button
                      onClick={() => setRenderLimit(filteredCards.length)}
                      className="text-blue-700 hover:underline"
                    >
                      一次展開全部 {filteredCards.length} 張
                    </button>
                  )}
                </div>
              );
            })()}

            {/* Results */}
            {filteredCards.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
                找不到符合條件的卡牌，請嘗試放寬篩選條件或點擊「重置」。
              </div>
            ) : viewMode === 'gallery' ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {displayedCards.map((card) => (
                  <PdfVisualCard
                    key={card.id}
                    card={card}
                    onSelect={setModalCard}
                    onAddToSim={handleAddToSim}
                    isComparing={compareIds.includes(card.id)}
                    onToggleCompare={handleToggleCompare}
                  />
                ))}
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {displayedCards.map((card) => (
                  <ProgrammaticCard
                    key={card.id}
                    card={card}
                    onSelect={setModalCard}
                    onAddToSim={handleAddToSim}
                    isComparing={compareIds.includes(card.id)}
                    onToggleCompare={handleToggleCompare}
                  />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-300 bg-slate-900 text-[11px] font-bold text-white">
                      <th className="px-2 py-2">原圖</th>
                      <th className="px-2.5 py-2">序號</th>
                      <th className="px-2.5 py-2">類別</th>
                      <th className="px-2.5 py-2">卡牌名稱</th>
                      <th className="px-2.5 py-2">費用</th>
                      <th className="px-2.5 py-2">標誌</th>
                      <th className="px-2.5 py-2">上半部效果</th>
                      <th className="px-2.5 py-2">下半部設置效果</th>
                      <th className="px-2.5 py-2">數值</th>
                      <th className="px-2.5 py-2">標記 / 操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedCards.map((card) => (
                      <CardListRow
                        key={card.id}
                        card={card}
                        onSelect={setModalCard}
                        onAddToSim={handleAddToSim}
                        isComparing={compareIds.includes(card.id)}
                        onToggleCompare={handleToggleCompare}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Load More */}
            {filteredCards.length > displayedCards.length && (
              <div className="flex justify-center gap-3 pt-2">
                <button
                  onClick={() => setRenderLimit((l) => l + 60)}
                  className="rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-[0_6px_18px_-6px_rgba(217,119,6,0.7)] transition hover:brightness-110"
                >
                  顯示更多（還有 {filteredCards.length - displayedCards.length} 張）
                </button>
                <button
                  onClick={() => setRenderLimit(filteredCards.length)}
                  className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  全部展開
                </button>
              </div>
            )}
          </div>
        )}

        {simMounted && (
          <div className={activeTab === 'simulator' ? '' : 'hidden'}>
            <Suspense fallback={<TabFallback />}>
              <DrawSimulator
                cards={ALL_CARDS}
                onInspectCard={setModalCard}
                queuedCards={simQueue}
                onConsumeQueuedCards={() => setSimQueue([])}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'reference' && (
          <Suspense fallback={<TabFallback />}>
            <BoardReference data={BOARD_RULES} />
          </Suspense>
        )}

        {activeTab === 'analytics' && (
          <Suspense fallback={<TabFallback />}>
            <BalanceAnalytics cards={ALL_CARDS} onInspectCard={setModalCard} />
          </Suspense>
        )}
      </main>

      {/* Simulator Toast Notice */}
      {simNotice && (
        <div className="fixed right-4 bottom-20 z-40 rounded-xl border border-emerald-300 bg-emerald-900/95 px-4 py-2.5 text-xs font-bold text-white shadow-xl backdrop-blur-xs">
          {simNotice}{' '}
          <button
            type="button"
            onClick={() => {
              setSimMounted(true);
              setActiveTab('simulator');
            }}
            className="ml-2 underline text-amber-300"
          >
            前往模擬器 →
          </button>
        </div>
      )}

      {/* Floating Comparison Tray */}
      {compareCards.length > 0 && (
        <div className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-amber-400/60 bg-slate-950/95 px-3.5 py-2 text-xs text-white shadow-2xl backdrop-blur-sm">
          <GitCompare className="h-4 w-4 shrink-0 text-amber-300" />
          <div className="flex flex-wrap items-center gap-1.5">
            {compareCards.map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 font-bold text-amber-100"
              >
                {c.card_name}
                <button
                  type="button"
                  onClick={() => setCompareIds((prev) => prev.filter((id) => id !== c.id))}
                  className="text-slate-400 hover:text-rose-400"
                  aria-label={`移除 ${c.card_name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="ml-1 shrink-0 rounded-lg bg-amber-400 px-3 py-1 font-extrabold text-slate-950 hover:bg-amber-300"
          >
            並排比較 ({compareCards.length}/3)
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-rose-300"
            title="清空比較"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Footer */}
      <footer className="relative mt-12 bg-gradient-to-r from-slate-950 via-[#151b2f] to-slate-950 py-6 text-center text-xs text-slate-400">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent" />
        <div className="font-display mb-1 text-sm font-black tracking-[0.3em]">
          <span className="gold-text">EMPIRE · 帝國</span>
        </div>
        EMPIRE V8.5 卡牌圖鑑與抽牌模擬器 · 僅供桌遊規則查閱與單機測試使用 · 資料來源：Empire_V8.5_Cards.xlsx
      </footer>

      <CardModal
        card={modalCard}
        allCards={ALL_CARDS}
        navCards={filteredCards}
        onSelectCard={setModalCard}
        onAddToSim={handleAddToSim}
        isComparing={modalCard ? compareIds.includes(modalCard.id) : false}
        onToggleCompare={handleToggleCompare}
        onClose={() => setModalCard(null)}
      />

      <CardCompareModal
        cards={compareCards}
        open={compareOpen}
        onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
        onClear={() => setCompareIds([])}
        onInspect={setModalCard}
        onClose={() => setCompareOpen(false)}
      />
    </div>
  );
}

export default App;
