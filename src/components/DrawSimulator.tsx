import React, { useMemo, useRef, useState } from 'react';
import { Shuffle, Plus, Trash2, RotateCcw, Sparkles, AlertCircle, Play, BarChart3, Download, Copy, Check, Upload } from 'lucide-react';
import type { EmpireCard, ResourceGains } from '../types/card';
import { HexResourceIcon, TagBadge, TriggerBadge, VpDiamondIcon } from './EmpireIcons';

interface DeckItem {
  uid: string;
  card: EmpireCard;
}

interface DrawnItem extends DeckItem {
  deckSource: 'civil' | 'military';
  resolvePlus: boolean;
  activeConds: Record<number, boolean>;
}

const EMPTY_GAINS: ResourceGains = {
  civil: 0,
  military: 0,
  wild: 0,
  command: 0,
  vp: 0,
  debt: 0,
  scars: 0,
  draw_civil: 0,
  draw_military: 0,
  draw_wild: 0,
  trade_level: 0,
};

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const DrawSimulator: React.FC<{
  cards: EmpireCard[];
  onInspectCard: (c: EmpireCard) => void;
  queuedCards?: EmpireCard[];
  onConsumeQueuedCards?: () => void;
}> = ({ cards, onInspectCard, queuedCards, onConsumeQueuedCards }) => {
  const civilizations = useMemo(
    () => cards.filter((c) => c.category === '文明'),
    [cards]
  );

  const deckEligibleCards = useMemo(
    () =>
      cards.filter((c) =>
        ['civil', 'military', 'wild', 'crisis', 'public'].includes(c.deck_eligibility)
      ),
    [cards]
  );

  const findByName = (name: string) => cards.find((c) => c.card_name === name);

  const getReplacementTargetName = (card: EmpireCard): string | null => {
    const txt = `${card.restrictions || ''} ${card.upper_effect || ''}`.replace(/不可取代/g, '');
    const m = txt.match(/取代\s*1?\s*([^\s；;（，,｜|]+)/);
    return m ? m[1] : null;
  };

  const removeOneNamed = (list: DeckItem[], targetName: string): boolean => {
    const idx = list.findIndex((it) => it.card.card_name === targetName);
    if (idx >= 0) {
      list.splice(idx, 1);
      return true;
    }
    return false;
  };

  const insertCardApplyingReplacement = (
    civilList: DeckItem[],
    milList: DeckItem[],
    item: DeckItem,
    preferredTarget: 'civil' | 'military'
  ): string | null => {
    const targetName = getReplacementTargetName(item.card);
    let replacedName: string | null = null;
    if (targetName) {
      const removed =
        preferredTarget === 'military'
          ? removeOneNamed(milList, targetName) || removeOneNamed(civilList, targetName)
          : removeOneNamed(civilList, targetName) || removeOneNamed(milList, targetName);
      if (removed) replacedName = targetName;
    }
    if (preferredTarget === 'civil') civilList.push(item);
    else milList.push(item);
    return replacedName;
  };

  const buildStandardDecks = (civName: string, includeAge2Excl = false, includeAge3Excl = false) => {
    let uidSeq = 1;
    const mk = (c: EmpireCard): DeckItem => ({ uid: `${c.id}_${uidSeq++}_${Math.random().toString(36).slice(2, 6)}`, card: c });

    const civilList: DeckItem[] = [];
    const milList: DeckItem[] = [];
    const replacedList: string[] = [];

    // W-1..W-10 Civil starting deck
    const cultivate = findByName('耕種');
    const setAgri = findByName('聚居地(耕種)');
    const hum = findByName('人文發展');
    const expTrade = findByName('出口貿易');
    const migrate = findByName('遷徙');
    if (cultivate) for (let i = 0; i < 5; i++) civilList.push(mk(cultivate));
    if (setAgri) civilList.push(mk(setAgri));
    if (hum) for (let i = 0; i < 2; i++) civilList.push(mk(hum));
    if (expTrade) civilList.push(mk(expTrade));
    if (migrate) civilList.push(mk(migrate));

    // W-11..W-20 Military starting deck
    const tools = findByName('工具製作');
    const prep = findByName('防患未然');
    const setFish = findByName('聚居地(漁獵)');
    const milDrill = findByName('軍事演練');
    const milAct = findByName('軍事行動');
    const barb = findByName('蠻族戰士');
    const archer = findByName('弓箭手');
    const cav = findByName('騎兵');
    if (tools) for (let i = 0; i < 2; i++) milList.push(mk(tools));
    if (prep) for (let i = 0; i < 2; i++) milList.push(mk(prep));
    if (setFish) milList.push(mk(setFish));
    if (milDrill) milList.push(mk(milDrill));
    if (milAct) milList.push(mk(milAct));
    if (barb) milList.push(mk(barb));
    if (archer) milList.push(mk(archer));
    if (cav) milList.push(mk(cav));

    // Add selected Civilization's exclusive cards (applying any "取代..." rules automatically)
    if (civName && civName !== '無（純基礎 10+10）') {
      const excl = cards.filter(
        (c) => c.category === '文明專屬卡' && c.affiliation === civName
      );
      excl.forEach((c) => {
        const isAge1 =
          (c.age_code.includes('I_F') || c.age_code === 'I_A') &&
          !c.age_code.includes('II') &&
          !c.age_code.includes('III');
        const isAge2 = c.age_code.includes('II_F') && !c.age_code.includes('III');
        const isAge3 = c.age_code.includes('III_F');
        if (isAge1 || (includeAge2Excl && isAge2) || (includeAge3Excl && isAge3)) {
          let targetDeck: 'civil' | 'military' | null = null;
          if (c.deck_eligibility === 'civil') targetDeck = 'civil';
          else if (c.deck_eligibility === 'military') targetDeck = 'military';
          else if (c.deck_eligibility === 'wild') {
            // Default purple card to the deck of the card it replaces (if in military), otherwise civil
            const repTarget = getReplacementTargetName(c);
            const repInMil = repTarget ? milList.some((x) => x.card.card_name === repTarget) : false;
            targetDeck = repInMil ? 'military' : 'civil';
          }
          if (targetDeck) {
            for (let k = 0; k < (c.copies || 1); k++) {
              const rep = insertCardApplyingReplacement(civilList, milList, mk(c), targetDeck);
              if (rep) replacedList.push(`${c.card_name}→取代「${rep}」`);
            }
          }
        }
      });
    }

    return { civilList, milList, replacedList };
  };

  const [selectedCiv, setSelectedCiv] = useState<string>('秦帝國');
  const [incAge2Excl, setIncAge2Excl] = useState(false);
  const [incAge3Excl, setIncAge3Excl] = useState(false);

  const init = useMemo(() => buildStandardDecks('秦帝國', false, false), []);
  const [civilDeck, setCivilDeck] = useState<DeckItem[]>(init.civilList);
  const [milDeck, setMilDeck] = useState<DeckItem[]>(init.milList);

  const [civilDrawCount, setCivilDrawCount] = useState<number>(4);
  const [milDrawCount, setMilDrawCount] = useState<number>(4);

  // Remaining & Discard piles for multi-draw continuity
  const [civilPile, setCivilPile] = useState<DeckItem[]>(() => shuffleArr(init.civilList));
  const [milPile, setMilPile] = useState<DeckItem[]>(() => shuffleArr(init.milList));
  const [civilDiscard, setCivilDiscard] = useState<DeckItem[]>([]);
  const [milDiscard, setMilDiscard] = useState<DeckItem[]>([]);
  const [drawnHand, setDrawnHand] = useState<DrawnItem[]>([]);
  const [drawLog, setDrawLog] = useState<string>('');

  // Picker state
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerDeckTarget, setPickerDeckTarget] = useState<'civil' | 'military'>('civil');
  const [wildToCivil, setWildToCivil] = useState<number>(0);

  // Monte Carlo Round-1 Benchmark state
  const [benchInclude2A, setBenchInclude2A] = useState<boolean>(true);
  const [benchResult, setBenchResult] = useState<{
    trials: number;
    civLabel: string;
    avgCivil: number;
    avgMil: number;
    avgWild: number;
    avgCmd: number;
    avgVp: number;
    avgPlusCards: number;
    exclHitPct: number;
  } | null>(null);

  const applyPreset = (civName: string, a2: boolean, a3: boolean) => {
    const { civilList, milList, replacedList } = buildStandardDecks(civName, a2, a3);
    const repNote = replacedList.length ? `（已自動執行取代：${replacedList.join('、')}）` : '';
    setCivilDeck(civilList);
    setMilDeck(milList);
    setCivilPile(shuffleArr(civilList));
    setMilPile(shuffleArr(milList));
    setCivilDiscard([]);
    setMilDiscard([]);
    setDrawnHand([]);
    setWildToCivil(0);
    setBenchResult(null);
    if (civName === '威尼斯共和國') {
      setCivilDrawCount(5);
      setMilDrawCount(3);
      setDrawLog(`已套用《威尼斯共和國》開局修正：內政抽 5 張＋軍工抽 3 張；《斥候》設置於首都。${repNote}`);
    } else if (civName === '新亞述帝國') {
      setCivilDrawCount(8);
      setMilDrawCount(0);
      setDrawLog(`已套用《新亞述帝國》開局修正：從單一自選牌庫抽 8 張（預設內政 8，可改為軍工 8）；《斥候》設置於首都。${repNote}`);
    } else {
      setCivilDrawCount(4);
      setMilDrawCount(4);
      setDrawLog(`已套用「${civName}」起始牌庫（含時代I專屬卡；《斥候》設置於首都）。${repNote}`);
    }
  };

  const add2RandomAgeA = () => {
    const ageAs = cards.filter((c) => c.category === '起始牌 A_E');
    const picked = shuffleArr(ageAs).slice(0, 2);
    const nc = [...civilDeck];
    const nm = [...milDeck];
    const replaced: string[] = [];
    picked.forEach((c) => {
      const item: DeckItem = {
        uid: `${c.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        card: c,
      };
      const target: 'civil' | 'military' = c.deck_eligibility === 'military' ? 'military' : 'civil';
      const rep = insertCardApplyingReplacement(nc, nm, item, target);
      if (rep) replaced.push(`${c.card_name}→取代「${rep}」`);
    });
    setCivilDeck(nc);
    setMilDeck(nm);
    setCivilPile(shuffleArr(nc));
    setMilPile(shuffleArr(nm));
    const repMsg = replaced.length ? `；已自動執行取代：${replaced.join('、')}` : '';
    setDrawLog(`已隨機加入 2 張時代 A（遠古 A_E）：${picked.map((p) => p.card_name).join('、')}（紫卡可手動移至軍工牌庫${repMsg}）。`);
  };

  const addCardToDeck = (card: EmpireCard, target: 'civil' | 'military') => {
    const item: DeckItem = {
      uid: `${card.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      card,
    };
    const actualTarget =
      card.deck_eligibility === 'civil'
        ? 'civil'
        : card.deck_eligibility === 'military'
          ? 'military'
          : target;
    const nc = [...civilDeck];
    const nm = [...milDeck];
    const rep = insertCardApplyingReplacement(nc, nm, item, actualTarget);
    setCivilDeck(nc);
    setMilDeck(nm);
    setCivilPile(shuffleArr(nc));
    setMilPile(shuffleArr(nm));
    if (rep) {
      setDrawLog(`已將《${card.card_name}》加入${actualTarget === 'civil' ? '內政' : '軍工'}牌庫，並自動取代 1 張《${rep}》。`);
    }
  };

  const importQueuedCards = (wildPref: 'civil' | 'military') => {
    if (!queuedCards || queuedCards.length === 0) return;
    const nc = [...civilDeck];
    const nm = [...milDeck];
    const addedNames: string[] = [];
    const replacedNames: string[] = [];
    queuedCards.forEach((card) => {
      const item: DeckItem = {
        uid: `${card.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        card,
      };
      const target: 'civil' | 'military' =
        card.deck_eligibility === 'civil'
          ? 'civil'
          : card.deck_eligibility === 'military'
            ? 'military'
            : wildPref;
      const rep = insertCardApplyingReplacement(nc, nm, item, target);
      addedNames.push(card.card_name);
      if (rep) replacedNames.push(`${card.card_name}→取代「${rep}」`);
    });
    setCivilDeck(nc);
    setMilDeck(nm);
    setCivilPile(shuffleArr(nc));
    setMilPile(shuffleArr(nm));
    const repMsg = replacedNames.length ? `（已執行取代：${replacedNames.join('、')}）` : '';
    setDrawLog(`已從圖鑑匯入 ${addedNames.length} 張卡牌：${addedNames.join('、')}${repMsg}。`);
    onConsumeQueuedCards?.();
  };

  const removeFromDeck = (uid: string, target: 'civil' | 'military') => {
    if (target === 'civil') {
      const next = civilDeck.filter((x) => x.uid !== uid);
      setCivilDeck(next);
      setCivilPile(shuffleArr(next));
    } else {
      const next = milDeck.filter((x) => x.uid !== uid);
      setMilDeck(next);
      setMilPile(shuffleArr(next));
    }
  };

  const movePurpleItem = (item: DeckItem, from: 'civil' | 'military') => {
    if (from === 'civil') {
      const nc = civilDeck.filter((x) => x.uid !== item.uid);
      const nm = [...milDeck, item];
      setCivilDeck(nc);
      setMilDeck(nm);
      setCivilPile(shuffleArr(nc));
      setMilPile(shuffleArr(nm));
    } else {
      const nm = milDeck.filter((x) => x.uid !== item.uid);
      const nc = [...civilDeck, item];
      setMilDeck(nm);
      setCivilDeck(nc);
      setMilPile(shuffleArr(nm));
      setCivilPile(shuffleArr(nc));
    }
  };

  const drawFromPile = (
    count: number,
    pile: DeckItem[],
    discard: DeckItem[],
    allowReshuffle: boolean
  ): { drawn: DeckItem[]; nextPile: DeckItem[]; nextDiscard: DeckItem[]; reshuffled: boolean } => {
    let curPile = [...pile];
    let curDiscard = [...discard];
    const drawn: DeckItem[] = [];
    let reshuffled = false;

    for (let i = 0; i < count; i++) {
      if (curPile.length === 0) {
        if (!allowReshuffle || curDiscard.length === 0) break;
        curPile = shuffleArr(curDiscard);
        curDiscard = [];
        reshuffled = true;
      }
      const top = curPile.shift()!;
      drawn.push(top);
    }
    return { drawn, nextPile: curPile, nextDiscard: curDiscard, reshuffled };
  };

  const toDrawnItem = (it: DeckItem, src: 'civil' | 'military'): DrawnItem => {
    const dp = it.card.draw_plus;
    return {
      ...it,
      deckSource: src,
      resolvePlus: dp ? !dp.requires_cost_or_discard : false,
      activeConds: {},
    };
  };

  const runFreshDraw = () => {
    const cShuf = shuffleArr(civilDeck);
    const mShuf = shuffleArr(milDeck);
    const cRes = drawFromPile(civilDrawCount, cShuf, [], true);
    const mRes = drawFromPile(milDrawCount, mShuf, [], true);
    const hand = [
      ...cRes.drawn.map((x) => toDrawnItem(x, 'civil')),
      ...mRes.drawn.map((x) => toDrawnItem(x, 'military')),
    ];
    setCivilPile(cRes.nextPile);
    setMilPile(mRes.nextPile);
    setCivilDiscard(cRes.drawn);
    setMilDiscard(mRes.drawn);
    setDrawnHand(hand);
    setWildToCivil(0);
    setDrawLog(`已洗牌並抽取 ${cRes.drawn.length} 張內政卡 ＋ ${mRes.drawn.length} 張軍工卡。`);
  };

  const runNextRoundDraw = () => {
    const cRes = drawFromPile(civilDrawCount, civilPile, civilDiscard, true);
    const mRes = drawFromPile(milDrawCount, milPile, milDiscard, true);
    const hand = [
      ...cRes.drawn.map((x) => toDrawnItem(x, 'civil')),
      ...mRes.drawn.map((x) => toDrawnItem(x, 'military')),
    ];
    setCivilPile(cRes.nextPile);
    setMilPile(mRes.nextPile);
    setCivilDiscard([...cRes.nextDiscard, ...cRes.drawn]);
    setMilDiscard([...mRes.nextDiscard, ...mRes.drawn]);
    setDrawnHand(hand);
    setWildToCivil(0);
    const notes = [];
    if (cRes.reshuffled) notes.push('內政牌庫已重洗棄牌堆');
    if (mRes.reshuffled) notes.push('軍工牌庫已重洗棄牌堆');
    setDrawLog(
      `下一輪抽取 ${cRes.drawn.length} 張內政卡 ＋ ${mRes.drawn.length} 張軍工卡` +
        (notes.length ? `（${notes.join('、')}）` : '。')
    );
  };

  const drawTradeLevel5Civil = () => {
    const cRes = drawFromPile(2, civilPile, civilDiscard, true);
    const extra = cRes.drawn.map((x) => toDrawnItem(x, 'civil'));
    setCivilPile(cRes.nextPile);
    setCivilDiscard([...cRes.nextDiscard, ...cRes.drawn]);
    setDrawnHand((prev) => [...prev, ...extra]);
    setDrawLog(
      `貿易等級 5* 獎勵：從內政牌庫抽取 ${cRes.drawn.length} 張內政卡` +
        (cRes.reshuffled ? '（內政牌庫已重洗棄牌堆）。' : '。')
    );
  };

  const drawRemainingMilitary = (n: number) => {
    const mRes = drawFromPile(n, milPile, milDiscard, false);
    const extra = mRes.drawn.map((x) => toDrawnItem(x, 'military'));
    setMilPile(mRes.nextPile);
    setMilDiscard([...milDiscard, ...mRes.drawn]);
    setDrawnHand((prev) => [...prev, ...extra]);
    setDrawLog(
      mRes.drawn.length < n
        ? `抽「剩餘」軍工卡：牌庫僅剩 ${mRes.drawn.length} 張（依規則牌庫不足不重洗）。`
        : `從軍工牌庫抽了 ${mRes.drawn.length} 張剩餘軍工卡。`
    );
  };

  const extraDrawOne = (src: 'civil' | 'military') => {
    if (src === 'civil') {
      const res = drawFromPile(1, civilPile, civilDiscard, true);
      if (res.drawn.length === 0) return;
      setCivilPile(res.nextPile);
      setCivilDiscard([...res.nextDiscard, ...res.drawn]);
      setDrawnHand((prev) => [...prev, toDrawnItem(res.drawn[0], 'civil')]);
    } else {
      const res = drawFromPile(1, milPile, milDiscard, true);
      if (res.drawn.length === 0) return;
      setMilPile(res.nextPile);
      setMilDiscard([...res.nextDiscard, ...res.drawn]);
      setDrawnHand((prev) => [...prev, toDrawnItem(res.drawn[0], 'military')]);
    }
  };

  const runMonteCarloBenchmark = () => {
    const TRIALS = 1000;
    const ageAs = cards.filter((c) => c.category === '起始牌 A_E');
    let sumCivil = 0;
    let sumMil = 0;
    let sumWild = 0;
    let sumCmd = 0;
    let sumVp = 0;
    let sumPlus = 0;
    let exclHits = 0;

    for (let t = 0; t < TRIALS; t++) {
      const nc = [...civilDeck];
      const nm = [...milDeck];
      if (benchInclude2A && ageAs.length >= 2) {
        const picked = shuffleArr(ageAs).slice(0, 2);
        picked.forEach((c, pi) => {
          const item: DeckItem = { uid: `mc_${t}_${pi}_${c.id}`, card: c };
          const target: 'civil' | 'military' = c.deck_eligibility === 'military' ? 'military' : 'civil';
          insertCardApplyingReplacement(nc, nm, item, target);
        });
      }
      const cDrawn = shuffleArr(nc).slice(0, civilDrawCount);
      const mDrawn = shuffleArr(nm).slice(0, milDrawCount);
      const hand = [...cDrawn, ...mDrawn];

      let hitExcl = false;
      for (const it of hand) {
        if (it.card.category === '文明專屬卡') hitExcl = true;
        const dp = it.card.draw_plus;
        if (dp && !dp.requires_cost_or_discard) {
          sumPlus += 1;
          sumCivil += dp.base.civil || 0;
          sumMil += dp.base.military || 0;
          sumWild += dp.base.wild || 0;
          sumCmd += dp.base.command || 0;
          sumVp += dp.base.vp || 0;
        }
      }
      if (hitExcl) exclHits += 1;
    }

    setBenchResult({
      trials: TRIALS,
      civLabel: selectedCiv + (benchInclude2A ? ' (+隨機 2 張時代 A)' : ' (不含時代 A)'),
      avgCivil: sumCivil / TRIALS,
      avgMil: sumMil / TRIALS,
      avgWild: sumWild / TRIALS,
      avgCmd: sumCmd / TRIALS,
      avgVp: sumVp / TRIALS,
      avgPlusCards: sumPlus / TRIALS,
      exclHitPct: (exclHits / TRIALS) * 100,
    });
  };

  const [copiedDeck, setCopiedDeck] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const summarizeDeckList = (list: DeckItem[]) => {
    const counts = new Map<string, { name: string; id: string; count: number }>();
    list.forEach((it) => {
      const k = it.card.id;
      const cur = counts.get(k);
      if (cur) cur.count += 1;
      else counts.set(k, { name: it.card.card_name, id: it.card.id, count: 1 });
    });
    return Array.from(counts.values()).map((x) => `${x.name} (${x.id})${x.count > 1 ? ` ×${x.count}` : ''}`);
  };

  const copyDeckText = async () => {
    const text = [
      `EMPIRE V8.5 模擬牌庫匯出 — 文明：${selectedCiv}`,
      `每輪抽牌數：內政 ${civilDrawCount} 張 / 軍工 ${milDrawCount} 張`,
      ``,
      `【內政牌庫 (${civilDeck.length} 張)】`,
      ...summarizeDeckList(civilDeck),
      ``,
      `【軍工牌庫 (${milDeck.length} 張)】`,
      ...summarizeDeckList(milDeck),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDeck(true);
      setTimeout(() => setCopiedDeck(false), 2000);
      setDrawLog('已複製當前內政與軍工牌庫文字清單至剪貼簿。');
    } catch {
      setDrawLog('無法寫入剪貼簿，請改用「匯出 JSON」下載牌庫檔。');
    }
  };

  const exportDeckJson = () => {
    const payload = {
      version: 'V8.5',
      exportedAt: new Date().toISOString(),
      civilization: selectedCiv,
      civilDrawCount,
      milDrawCount,
      civilCards: civilDeck.map((d) => ({ id: d.card.id, name: d.card.card_name })),
      milCards: milDeck.map((d) => ({ id: d.card.id, name: d.card.card_name })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `empire-deck-${selectedCiv.replace(/[^\w\u4e00-\u9fff-]+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDrawLog(`已匯出「${selectedCiv}」牌庫設定 JSON 檔。`);
  };

  const handleImportDeckJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const byId = new Map<string, EmpireCard>();
      cards.forEach((c) => {
        byId.set(c.id, c);
        if (c.legacy_id) {
          c.legacy_id.split(',').forEach((part) => {
            const p = part.trim();
            if (p) byId.set(p, c);
          });
        }
      });
      const byName = new Map(cards.map((c) => [c.card_name, c]));
      const resolveList = (arr: { id?: string; name?: string }[] = []): DeckItem[] =>
        arr
          .map((entry, idx) => {
            const card = (entry.id && byId.get(entry.id)) || (entry.name && byName.get(entry.name));
            return card
              ? { uid: `${card.id}_imp_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`, card }
              : null;
          })
          .filter((x): x is DeckItem => x !== null);

      const nextCivil = resolveList(data.civilCards);
      const nextMil = resolveList(data.milCards);
      if (nextCivil.length === 0 && nextMil.length === 0) {
        setDrawLog('匯入失敗：JSON 中找不到有效的卡牌資料。');
        return;
      }
      if (typeof data.civilization === 'string') setSelectedCiv(data.civilization);
      if (typeof data.civilDrawCount === 'number') setCivilDrawCount(data.civilDrawCount);
      if (typeof data.milDrawCount === 'number') setMilDrawCount(data.milDrawCount);
      setCivilDeck(nextCivil);
      setMilDeck(nextMil);
      setCivilPile(shuffleArr(nextCivil));
      setMilPile(shuffleArr(nextMil));
      setCivilDiscard([]);
      setMilDiscard([]);
      setDrawnHand([]);
      setBenchResult(null);
      setDrawLog(`已匯入牌庫：內政 ${nextCivil.length} 張 ＋ 軍工 ${nextMil.length} 張。`);
    } catch {
      setDrawLog('匯入失敗：JSON 格式不正確。');
    }
  };

  const totals = useMemo(() => {
    const sum: ResourceGains = { ...EMPTY_GAINS };
    for (const item of drawnHand) {
      const dp = item.card.draw_plus;
      if (!dp || !item.resolvePlus) continue;
      (Object.keys(sum) as (keyof ResourceGains)[]).forEach((k) => {
        sum[k] += dp.base[k] || 0;
      });
      dp.conditionals.forEach((cond, idx) => {
        if (item.activeConds[idx]) {
          (Object.keys(sum) as (keyof ResourceGains)[]).forEach((k) => {
            sum[k] += cond.gains[k] || 0;
          });
        }
      });
    }
    return sum;
  }, [drawnHand]);

  const pickerResults = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return deckEligibleCards
      .filter((c) => !q || c.search_blob.includes(q))
      .slice(0, 24);
  }, [deckEligibleCards, pickerQuery]);

  const clampedWildCivil = Math.min(totals.wild, Math.max(0, wildToCivil));
  const wildToMil = Math.max(0, totals.wild - clampedWildCivil);

  return (
    <div className="space-y-4">
      {queuedCards && queuedCards.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50/90 px-4 py-3 shadow-xs">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-900">
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>從圖鑑待匯入的卡牌（共 {queuedCards.length} 張）</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {queuedCards.map((c, idx) => (
                <span
                  key={`${c.id}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700"
                >
                  <span className="font-mono text-[10px] text-slate-400">{c.id}</span>
                  <span>{c.card_name}</span>
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => importQueuedCards('civil')}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              自動依卡色匯入（紫卡入內政）
            </button>
            <button
              type="button"
              onClick={() => importQueuedCards('military')}
              className="rounded-lg border border-emerald-400 bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 shadow-xs transition hover:bg-emerald-100"
            >
              自動依卡色匯入（紫卡入軍工）
            </button>
            <button
              type="button"
              onClick={() => onConsumeQueuedCards?.()}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              清空待匯入
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Deck Configuration */}
      <div className="space-y-4 lg:col-span-5">
        {/* Preset Selector */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-slate-900">
            <Sparkles className="h-4 w-4 text-amber-500" />
            1. 開局文明與起始牌庫預設
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-bold text-slate-700">選擇文明（自動載入起始 10+10 與專屬卡）</label>
              <select
                value={selectedCiv}
                onChange={(e) => {
                  setSelectedCiv(e.target.value);
                  applyPreset(e.target.value, incAge2Excl, incAge3Excl);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                <option value="無（純基礎 10+10）">無（僅 W-1~W-20 基礎 10+10）</option>
                {civilizations.map((civ) => (
                  <option key={civ.id} value={civ.card_name}>
                    {civ.card_name}（{civ.id} · p.{civ.pdf_page}）
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={incAge2Excl}
                  onChange={(e) => {
                    setIncAge2Excl(e.target.checked);
                    applyPreset(selectedCiv, e.target.checked, incAge3Excl);
                  }}
                  className="rounded border-slate-300 text-blue-600"
                />
                含時代 II 專屬卡
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={incAge3Excl}
                  onChange={(e) => {
                    setIncAge3Excl(e.target.checked);
                    applyPreset(selectedCiv, incAge2Excl, e.target.checked);
                  }}
                  className="rounded border-slate-300 text-blue-600"
                />
                含時代 III 專屬卡
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={add2RandomAgeA}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-1.5 font-bold text-indigo-800 transition-colors hover:bg-indigo-100"
                title="時代 A（遠古時期 A_E）為開局前直接加入牌庫，不進入時代牌列"
              >
                <Shuffle className="h-3.5 w-3.5" /> 隨機加入 2 張時代 A 卡
              </button>
              <button
                onClick={() => {
                  const scar = findByName('創傷');
                  if (scar) addCardToDeck(scar, 'civil');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 font-bold text-rose-800 hover:bg-rose-100"
              >
                +1 創傷至內政
              </button>
              <button
                onClick={() => {
                  const scar = findByName('創傷');
                  if (scar) addCardToDeck(scar, 'military');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 font-bold text-rose-800 hover:bg-rose-100"
              >
                +1 創傷至軍工
              </button>
            </div>
          </div>
        </div>

        {/* Add Custom Cards */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <h3 className="mb-2 text-sm font-extrabold text-slate-900">2. 自由選牌加入牌庫</h3>
          <div className="mb-2 flex gap-2">
            <input
              type="text"
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder="搜尋卡名 / 標誌（支援繁簡中文）..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
            />
            <select
              value={pickerDeckTarget}
              onChange={(e) => setPickerDeckTarget(e.target.value as 'civil' | 'military')}
              className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-semibold"
              title="紫卡 / 公共卡 / 創傷加入目標牌庫"
            >
              <option value="civil">紫卡→內政</option>
              <option value="military">紫卡→軍工</option>
            </select>
          </div>
          <div className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
            {pickerResults.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs hover:bg-slate-50"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        c.deck_eligibility === 'civil'
                          ? 'bg-blue-600'
                          : c.deck_eligibility === 'military'
                            ? 'bg-red-600'
                            : c.deck_eligibility === 'wild'
                              ? 'bg-purple-600'
                              : 'bg-slate-600'
                      }`}
                    />
                    <span className="truncate font-bold text-slate-800">{c.card_name}</span>
                    <span className="shrink-0 text-[10px] text-slate-400">{c.category}</span>
                  </div>
                  {c.upper_trigger && (
                    <div className="truncate text-[10px] text-slate-500">
                      {c.upper_trigger} · {c.upper_effect}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => addCardToDeck(c, pickerDeckTarget)}
                  className="inline-flex shrink-0 items-center gap-0.5 rounded bg-blue-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-blue-700"
                >
                  <Plus className="h-3 w-3" /> 加入
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Deck Export / Import Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-xs">
          <span className="font-extrabold text-slate-700">3. 牌庫匯出 / 載入</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={copyDeckText}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-100"
              title="複製目前內政與軍工牌庫清單"
            >
              {copiedDeck ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedDeck ? '已複製牌表' : '複製牌表'}
            </button>
            <button
              onClick={exportDeckJson}
              className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-blue-50 px-2.5 py-1 font-bold text-blue-800 hover:bg-blue-100"
              title="下載 JSON 牌庫設定檔"
            >
              <Download className="h-3.5 w-3.5" /> 匯出 JSON
            </button>
            <button
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-50"
              title="從先前的 JSON 檔還原牌庫"
            >
              <Upload className="h-3.5 w-3.5" /> 匯入
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportDeckJson}
              className="hidden"
            />
          </div>
        </div>

        {/* Two Deck Lists */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Civil Deck */}
          <div className="rounded-xl border-2 border-blue-200 bg-white p-3 shadow-xs">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-extrabold text-blue-800">
                內政牌庫（{civilDeck.length} 張）
              </span>
              <span className="text-[10px] text-slate-500">剩 {civilPile.length}</span>
            </div>
            <div className="max-h-60 space-y-1 overflow-y-auto pr-1 text-[11px]">
              {civilDeck.map((it) => (
                <div
                  key={it.uid}
                  className="flex items-center justify-between gap-1 rounded bg-blue-50/60 px-2 py-1"
                >
                  <button
                    onClick={() => onInspectCard(it.card)}
                    className="truncate text-left font-medium text-slate-800 hover:underline"
                  >
                    {it.card.card_name}
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    {it.card.deck_eligibility === 'wild' && (
                      <button
                        onClick={() => movePurpleItem(it, 'civil')}
                        className="rounded bg-purple-100 px-1 text-[10px] font-bold text-purple-800 hover:bg-purple-200"
                        title="改放入軍工牌庫"
                      >
                        →軍
                      </button>
                    )}
                    <button
                      onClick={() => removeFromDeck(it.uid, 'civil')}
                      className="text-slate-400 hover:text-red-600"
                      title="移除"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Military Deck */}
          <div className="rounded-xl border-2 border-red-200 bg-white p-3 shadow-xs">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-extrabold text-red-800">
                軍工牌庫（{milDeck.length} 張）
              </span>
              <span className="text-[10px] text-slate-500">剩 {milPile.length}</span>
            </div>
            <div className="max-h-60 space-y-1 overflow-y-auto pr-1 text-[11px]">
              {milDeck.map((it) => (
                <div
                  key={it.uid}
                  className="flex items-center justify-between gap-1 rounded bg-red-50/60 px-2 py-1"
                >
                  <button
                    onClick={() => onInspectCard(it.card)}
                    className="truncate text-left font-medium text-slate-800 hover:underline"
                  >
                    {it.card.card_name}
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    {it.card.deck_eligibility === 'wild' && (
                      <button
                        onClick={() => movePurpleItem(it, 'military')}
                        className="rounded bg-purple-100 px-1 text-[10px] font-bold text-purple-800 hover:bg-purple-200"
                        title="改放入內政牌庫"
                      >
                        →內
                      </button>
                    )}
                    <button
                      onClick={() => removeFromDeck(it.uid, 'military')}
                      className="text-slate-400 hover:text-red-600"
                      title="移除"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right: Draw Controls & Resource Calculator */}
      <div className="space-y-4 lg:col-span-7">
        {/* Controls */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-blue-800">內政抽牌數</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={civilDrawCount}
                  onChange={(e) => setCivilDrawCount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-20 rounded-lg border border-blue-300 px-2.5 py-1.5 text-center text-sm font-bold text-blue-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-red-800">軍工抽牌數</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={milDrawCount}
                  onChange={(e) => setMilDrawCount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-20 rounded-lg border border-red-300 px-2.5 py-1.5 text-center text-sm font-bold text-red-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={runFreshDraw}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-extrabold text-white shadow hover:bg-slate-800"
              >
                <Shuffle className="h-4 w-4" /> 洗牌並模擬抽牌
              </button>
              <button
                onClick={runNextRoundDraw}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-blue-700"
              >
                <Play className="h-4 w-4" /> 續抽下一輪
              </button>
              <button
                onClick={drawTradeLevel5Civil}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100"
                title="模擬貿易等級第 5 格(*)獎勵：抽取 2 張內政卡（牌庫空時自動重洗）"
              >
                抽2張內政卡 (貿易Lv5*)
              </button>
              <button
                onClick={() => drawRemainingMilitary(2)}
                className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-800 hover:bg-red-100"
                title="模擬《傭兵》效果：僅抽牌庫剩餘軍工卡，不足不洗牌"
              >
                抽2張剩餘軍工卡
              </button>
              <button
                onClick={() => applyPreset(selectedCiv, incAge2Excl, incAge3Excl)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" /> 重設
              </button>
            </div>
          </div>

          {drawLog && (
            <div className="mt-3 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
              {drawLog}
            </div>
          )}
        </div>

        {/* Resource Summary Panel */}
        <div className="rounded-xl border-2 border-slate-800 bg-slate-900 p-4 text-white shadow">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-amber-300">
              本輪抽牌 (+) 觸發獲得資源總計
            </h3>
            <span className="text-[11px] text-slate-300">
              抽牌階段觸發「+」效果；若保留手牌準備「設置」可取消勾選該卡
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            <div className="flex flex-col items-center rounded-lg bg-slate-800 p-2.5">
              <HexResourceIcon kind="civil" value={totals.civil + clampedWildCivil} size={34} />
              <span className="mt-1 text-[11px] text-blue-200">內政點</span>
            </div>
            <div className="flex flex-col items-center rounded-lg bg-slate-800 p-2.5">
              <HexResourceIcon kind="military" value={totals.military + wildToMil} size={34} />
              <span className="mt-1 text-[11px] text-red-200">軍工點</span>
            </div>
            <div className="flex flex-col items-center rounded-lg bg-slate-800 p-2.5">
              <HexResourceIcon kind="wild_nomix" value={totals.wild} size={34} />
              <span className="mt-1 text-[11px] text-purple-200">未分配任選</span>
            </div>
            <div className="flex flex-col items-center rounded-lg bg-slate-800 p-2.5">
              <div className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-slate-700 text-base font-extrabold text-white">
                {totals.command}
              </div>
              <span className="mt-1 text-[11px] text-slate-300">號令點</span>
            </div>
            <div className="flex flex-col items-center rounded-lg bg-slate-800 p-2.5">
              <VpDiamondIcon value={totals.vp} size={34} />
              <span className="mt-1 text-[11px] text-purple-200">VP (分數)</span>
            </div>
            <div className="flex flex-col items-center rounded-lg bg-slate-800 p-2.5">
              <HexResourceIcon kind="debt" value={totals.debt} size={34} />
              <span className="mt-1 text-[11px] text-slate-300">債務 / 創傷:{totals.scars}</span>
            </div>
          </div>

          {totals.wild > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-slate-800/80 px-3 py-2 text-xs">
              <span className="font-bold text-purple-300">分配 {totals.wild} 點任選點：</span>
              <input
                type="range"
                min={0}
                max={totals.wild}
                value={clampedWildCivil}
                onChange={(e) => setWildToCivil(Number(e.target.value))}
                className="w-32 accent-purple-500"
              />
              <span>
                內政 +{clampedWildCivil} ／ 軍工 +{wildToMil}
              </span>
            </div>
          )}

          {(totals.draw_civil > 0 || totals.draw_military > 0 || totals.draw_wild > 0 || totals.trade_level > 0) && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-950/50 px-3 py-2 text-xs">
              <span className="font-bold text-blue-200">連鎖額外抽牌／等級提升：</span>
              {totals.draw_civil > 0 && (
                <button
                  onClick={() => extraDrawOne('civil')}
                  className="rounded bg-blue-600 px-2 py-0.5 font-bold hover:bg-blue-500"
                >
                  應抽 {totals.draw_civil} 內政卡（點此補抽1張）
                </button>
              )}
              {totals.draw_military > 0 && (
                <button
                  onClick={() => extraDrawOne('military')}
                  className="rounded bg-red-600 px-2 py-0.5 font-bold hover:bg-red-500"
                >
                  應抽 {totals.draw_military} 軍工卡（點此補抽1張）
                </button>
              )}
              {totals.draw_wild > 0 && (
                <span className="rounded bg-purple-700 px-2 py-0.5 font-bold">
                  應抽 {totals.draw_wild} 任意卡
                </span>
              )}
              {totals.trade_level > 0 && (
                <span className="rounded bg-amber-600 px-2 py-0.5 font-bold">
                  +{totals.trade_level} 貿易等級
                </span>
              )}
            </div>
          )}
        </div>

        {/* Monte Carlo Opening Hand Benchmark */}
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-indigo-950">
                <BarChart3 className="h-4 w-4 text-indigo-600" />
                開局期望收益評測（Monte Carlo · 1,000 次模擬）
              </h3>
              <p className="text-[11px] text-indigo-800/80">
                統計首輪直接觸發之無條件「+」均值（內政 {civilDrawCount} ＋ 軍工 {milDrawCount} 張）與首輪見到專屬卡機率
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-indigo-900">
                <input
                  type="checkbox"
                  checked={benchInclude2A}
                  onChange={(e) => setBenchInclude2A(e.target.checked)}
                  className="rounded border-indigo-300 text-indigo-600"
                />
                每次洗入隨機 2 張時代 A (A_E)
              </label>
              <button
                onClick={runMonteCarloBenchmark}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3 py-1.5 font-bold text-white shadow-xs transition-colors hover:bg-indigo-800"
              >
                <BarChart3 className="h-3.5 w-3.5" /> 模擬 1,000 次開局
              </button>
            </div>
          </div>

          {benchResult && (
            <div className="mt-3 space-y-2 border-t border-indigo-200/80 pt-3">
              <div className="text-[11px] font-bold text-indigo-900">
                對象：{benchResult.civLabel}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs sm:grid-cols-7">
                <div className="rounded-lg bg-white p-2 ring-1 ring-blue-200">
                  <div className="text-[10px] font-bold text-blue-700">平均內政</div>
                  <div className="text-sm font-extrabold text-slate-900">{benchResult.avgCivil.toFixed(2)}</div>
                </div>
                <div className="rounded-lg bg-white p-2 ring-1 ring-red-200">
                  <div className="text-[10px] font-bold text-red-700">平均軍工</div>
                  <div className="text-sm font-extrabold text-slate-900">{benchResult.avgMil.toFixed(2)}</div>
                </div>
                <div className="rounded-lg bg-white p-2 ring-1 ring-purple-200">
                  <div className="text-[10px] font-bold text-purple-700">平均任選</div>
                  <div className="text-sm font-extrabold text-slate-900">{benchResult.avgWild.toFixed(2)}</div>
                </div>
                <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200">
                  <div className="text-[10px] font-bold text-slate-600">平均號令</div>
                  <div className="text-sm font-extrabold text-slate-900">{benchResult.avgCmd.toFixed(2)}</div>
                </div>
                <div className="rounded-lg bg-white p-2 ring-1 ring-fuchsia-200">
                  <div className="text-[10px] font-bold text-fuchsia-700">平均 VP</div>
                  <div className="text-sm font-extrabold text-slate-900">{benchResult.avgVp.toFixed(2)}</div>
                </div>
                <div className="rounded-lg bg-white p-2 ring-1 ring-emerald-200">
                  <div className="text-[10px] font-bold text-emerald-700">平均 +卡</div>
                  <div className="text-sm font-extrabold text-slate-900">{benchResult.avgPlusCards.toFixed(2)}</div>
                </div>
                <div className="rounded-lg bg-white p-2 ring-1 ring-amber-300">
                  <div className="text-[10px] font-bold text-amber-800">見到專屬卡</div>
                  <div className="text-sm font-extrabold text-amber-900">{benchResult.exclHitPct.toFixed(1)}%</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drawn Hand List */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">
              本輪抽到手牌（{drawnHand.length} 張）
            </h3>
            <span className="text-xs text-slate-500">
              牌庫剩餘：內政 {civilPile.length} 張（棄 {civilDiscard.length}）｜軍工 {milPile.length} 張（棄 {milDiscard.length}）
            </span>
          </div>

          {drawnHand.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 py-10 text-center text-xs text-slate-500">
              點擊上方「洗牌並模擬抽牌」開始模擬抽牌與資源試算。
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {drawnHand.map((item) => {
                const dp = item.card.draw_plus;
                return (
                  <div
                    key={item.uid}
                    className={`flex flex-col rounded-xl border-2 p-3 text-xs transition-colors ${
                      item.deckSource === 'civil'
                        ? 'border-blue-200 bg-blue-50/30'
                        : 'border-red-200 bg-red-50/30'
                    }`}
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={`./cards_art/${item.card.art_file}`}
                          alt={item.card.card_name}
                          className="h-10 w-10 shrink-0 rounded-md object-cover shadow-xs"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span
                              className={`rounded px-1 py-0.5 text-[9px] font-bold text-white ${
                                item.deckSource === 'civil' ? 'bg-blue-600' : 'bg-red-600'
                              }`}
                            >
                              {item.deckSource === 'civil' ? '內政抽' : '軍工抽'}
                            </span>
                            <button
                              onClick={() => onInspectCard(item.card)}
                              className="truncate font-extrabold text-slate-900 hover:underline"
                            >
                              {item.card.card_name}
                            </button>
                          </div>
                          <div className="mt-0.5 flex flex-wrap gap-1">
                            {item.card.tags.map((t, ti) => (
                              <TagBadge key={`${t}-${ti}`} tag={t} compact />
                            ))}
                          </div>
                        </div>
                      </div>
                      <TriggerBadge trigger={item.card.upper_trigger} />
                    </div>

                    {dp ? (
                      <div className="mt-auto space-y-1.5 rounded-lg border border-slate-200 bg-white p-2">
                        <label className="flex cursor-pointer items-center justify-between gap-2 font-bold text-slate-800">
                          <span className="flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={item.resolvePlus}
                              onChange={(e) =>
                                setDrawnHand((prev) =>
                                  prev.map((d) =>
                                    d.uid === item.uid ? { ...d, resolvePlus: e.target.checked } : d
                                  )
                                )
                              }
                              className="rounded border-slate-300 text-blue-600"
                            />
                            結算「+」抽牌效果
                          </span>
                          {dp.requires_cost_or_discard && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                              <AlertCircle className="h-3 w-3" /> 需棄置/支付
                            </span>
                          )}
                        </label>
                        <div className="text-[11px] text-slate-600">{dp.raw_text}</div>

                        {item.resolvePlus && dp.conditionals.length > 0 && (
                          <div className="space-y-1 border-t border-slate-100 pt-1.5">
                            {dp.conditionals.map((cond, ci) => (
                              <label
                                key={ci}
                                className="flex cursor-pointer items-start gap-1.5 text-[11px] font-medium text-indigo-800"
                              >
                                <input
                                  type="checkbox"
                                  checked={!!item.activeConds[ci]}
                                  onChange={(e) =>
                                    setDrawnHand((prev) =>
                                      prev.map((d) =>
                                        d.uid === item.uid
                                          ? {
                                              ...d,
                                              activeConds: { ...d.activeConds, [ci]: e.target.checked },
                                            }
                                          : d
                                      )
                                    )
                                  }
                                  className="mt-0.5 rounded border-indigo-300 text-indigo-600"
                                />
                                <span>滿足條件：{cond.label}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="mt-auto rounded-lg bg-white/80 p-2 text-[11px] text-slate-600">
                        {item.card.upper_effect || '無「+」抽牌效果（可保留於手牌於回合中使用或設置）'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};
