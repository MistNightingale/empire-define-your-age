import React, { useMemo, useState } from 'react';
import { BarChart3, ShieldAlert, Swords, Layers, Coins, Download } from 'lucide-react';
import type { EmpireCard } from '../types/card';
import { TagIcon } from './EmpireIcons';

const MAIN_VICTORY_TAGS = new Set(['農業', '商業', '科技', '軍略', '單位', '建築']);
const ORDERED_TAGS = [
  '文化',
  '軍略',
  '單位',
  '農業',
  '科技',
  '商業',
  '建築',
  '偉人',
  '貿易品',
  '步兵',
  '弓兵',
  '騎兵',
  '攻城單位',
  '城市',
  '奇觀',
];

function parseStatNum(stats: string, pattern: RegExp): number | null {
  const m = (stats || '').match(pattern);
  return m ? Number(m[1]) : null;
}

function getReplacementTargetName(card: EmpireCard): string | null {
  const txt = `${card.restrictions || ''} ${card.upper_effect || ''}`.replace(/不可取代/g, '');
  const m = txt.match(/取代\s*1?\s*([^\s；;（，,｜|]+)/);
  return m ? m[1] : null;
}

export const BalanceAnalytics: React.FC<{
  cards: EmpireCard[];
  onInspectCard: (c: EmpireCard) => void;
}> = ({ cards, onInspectCard }) => {
  const [civGroupFilter, setCivGroupFilter] = useState<'all' | 'has_a1' | 'no_a1'>('all');
  const [civSort, setCivSort] = useState<'age1_desc' | 'total_desc' | 'page'>('age1_desc');

  const ageData = useMemo(() => {
    const ages = ['時代I', '時代II', '時代III'] as const;
    const ageCards = cards.filter((c) => (ages as readonly string[]).includes(c.category));

    const summaryCols = ages.map((ag) => {
      const sub = ageCards.filter((c) => c.category === ag);
      const blue = sub.filter((c) => c.card_frame === '內政卡(藍)').length;
      const red = sub.filter((c) => c.card_frame === '軍工卡(紅)').length;
      const purple = sub.filter((c) => c.card_frame === '通用卡(紫)').length;
      const drawPlus = sub.filter((c) => c.trigger_flags.includes('draw_plus')).length;
      const subAct = sub.filter((c) => c.trigger_flags.includes('upper_subaction')).length;
      const tact = sub.filter((c) => c.trigger_flags.includes('tactical')).length;
      const noUpper = sub.filter((c) => !c.upper_trigger).length;
      const eraScore = sub.filter((c) => c.trigger_flags.includes('era_scoring')).length;
      const endScore = sub.filter((c) => c.trigger_flags.includes('endgame_scoring')).length;
      const promote = sub.filter((c) => c.trigger_flags.includes('promote')).length;
      const costs = sub.map((c) => c.cost_num).filter((x): x is number => x !== null);
      const avgCost = costs.length ? costs.reduce((a, b) => a + b, 0) / costs.length : 0;
      const minCost = costs.length ? Math.min(...costs) : 0;
      const maxCost = costs.length ? Math.max(...costs) : 0;

      return {
        age: ag,
        total: sub.length,
        blue,
        red,
        purple,
        drawPlus,
        subAct,
        tact,
        noUpper,
        eraScore,
        endScore,
        promote,
        avgCost,
        minCost,
        maxCost,
      };
    });

    const tagRows = ORDERED_TAGS.map((tag) => {
      const a1 = ageCards.filter((c) => c.category === '時代I' && c.tags.includes(tag)).length;
      const a2 = ageCards.filter((c) => c.category === '時代II' && c.tags.includes(tag)).length;
      const a3 = ageCards.filter((c) => c.category === '時代III' && c.tags.includes(tag)).length;
      const totalCards = a1 + a2 + a3;
      const totalIcons = ageCards.reduce(
        (acc, c) => acc + c.tags.filter((t) => t === tag).length,
        0
      );
      const blue = ageCards.filter(
        (c) => c.card_frame === '內政卡(藍)' && c.tags.includes(tag)
      ).length;
      const red = ageCards.filter(
        (c) => c.card_frame === '軍工卡(紅)' && c.tags.includes(tag)
      ).length;
      const purple = ageCards.filter(
        (c) => c.card_frame === '通用卡(紫)' && c.tags.includes(tag)
      ).length;
      return {
        tag,
        isVictory: MAIN_VICTORY_TAGS.has(tag),
        a1,
        a2,
        a3,
        totalCards,
        totalIcons,
        blue,
        red,
        purple,
      };
    });

    const combatCurve = ages.map((ag) => {
      const sub = ageCards.filter((c) => c.category === ag);
      const units = sub.filter((c) => c.tags.includes('單位') && c.combat_stats);
      const bldgs = sub.filter((c) => c.tags.includes('建築') && c.combat_stats);

      const avgStat = (list: EmpireCard[], rx: RegExp) => {
        const vals = list
          .map((c) => parseStatNum(c.combat_stats, rx))
          .filter((v): v is number => v !== null);
        return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
      };

      const avgPenalty = (list: EmpireCard[], rx: RegExp) => {
        const vals = list
          .map((c) => parseStatNum(c.destruction_penalty, rx))
          .filter((v): v is number => v !== null);
        return {
          count: vals.length,
          avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0,
        };
      };

      return {
        age: ag,
        unitCount: units.length,
        unitAtt: avgStat(units, /攻擊\s*(\d+)/),
        unitDef: avgStat(units, /防禦\s*(\d+)/),
        unitSpd: avgStat(units, /移速\s*(\d+)/),
        scars: avgPenalty(units, /(\d+)\s*張?創傷/),
        debts: avgPenalty(units, /(\d+)\s*(?:張)?債務/),
        bldgCount: bldgs.length,
        bldgAtt: avgStat(bldgs, /攻擊\s*(\d+)/),
        bldgDef: avgStat(bldgs, /防禦\s*(\d+)/),
        bldgGar: avgStat(bldgs, /屯兵上限\+?(\d+)/),
      };
    });

    return { total: ageCards.length, summaryCols, tagRows, combatCurve };
  }, [cards]);

  const deckValueData = useMemo(() => {
    const wCosts: Record<string, number> = {};
    cards
      .filter((c) => c.category === '起始牌 B')
      .forEach((c) => {
        wCosts[c.card_name] = c.cost_num || 0;
      });

    const baseCivil =
      5 * (wCosts['耕種'] ?? 2) +
      1 * (wCosts['聚居地(耕種)'] ?? 4) +
      2 * (wCosts['人文發展'] ?? 4) +
      1 * (wCosts['出口貿易'] ?? 5) +
      1 * (wCosts['遷徙'] ?? 4);
    const baseMil =
      2 * (wCosts['工具製作'] ?? 2) +
      2 * (wCosts['防患未然'] ?? 1) +
      1 * (wCosts['聚居地(漁獵)'] ?? 4) +
      1 * (wCosts['軍事演練'] ?? 4) +
      1 * (wCosts['軍事行動'] ?? 2) +
      1 * (wCosts['蠻族戰士'] ?? 3) +
      1 * (wCosts['弓箭手'] ?? 3) +
      1 * (wCosts['騎兵'] ?? 5);
    const baseTotal = baseCivil + baseMil;

    const ageAs = cards.filter((c) => c.category === '起始牌 A_E');
    const ageASum = ageAs.reduce((acc, c) => acc + (c.cost_num || 0), 0);
    const avg2Raw = ageAs.length ? (2 * ageASum) / ageAs.length : 0;
    // Account for 貝幣 replacing 1 耕種 when drawn among 2 random A_E cards
    let repAdjust = 0;
    if (ageAs.length >= 2) {
      ageAs.forEach((c) => {
        const rep = getReplacementTargetName(c);
        if (rep && wCosts[rep]) {
          repAdjust += (2 / ageAs.length) * wCosts[rep];
        }
      });
    }
    const avg2Net = avg2Raw - repAdjust;

    const civs = cards.filter((c) => c.category === '文明');
    const civRows = civs.map((civ) => {
      const name = civ.card_name;
      const excl = cards.filter((c) => c.affiliation === name && c.category === '文明專屬卡');
      const extras = cards
        .filter(
          (c) =>
            c.affiliation === name &&
            (c.category === '文明專屬地形' || c.category === '文明專屬軌')
        )
        .map((c) => c.card_name);

      let a1Count = 0;
      let a1Raw = 0;
      let repDed = 0;
      const repNames: string[] = [];
      let a2Count = 0;
      let a2Sum = 0;
      let a3Count = 0;
      let a3Sum = 0;

      excl.forEach((c) => {
        const cost = c.cost_num || 0;
        if (c.age_code.includes('III_F')) {
          a3Count += 1;
          a3Sum += cost;
        } else if (c.age_code.includes('II_F')) {
          a2Count += 1;
          a2Sum += cost;
        } else {
          a1Count += 1;
          a1Raw += cost;
          const rt = getReplacementTargetName(c);
          if (rt && wCosts[rt]) {
            repDed += wCosts[rt];
            repNames.push(`${rt}(-${wCosts[rt]})`);
          }
        }
      });

      const a1Net = a1Raw - repDed;
      const startDeck = baseTotal + a1Net;
      const startWith2A = startDeck + avg2Net;
      const allAgesTotal = startDeck + a2Sum + a3Sum;

      return {
        civ,
        name,
        a1Count,
        a1Raw,
        repDed,
        repNames,
        a1Net,
        startDeck,
        startWith2A,
        a2Count,
        a2Sum,
        a3Count,
        a3Sum,
        allAgesTotal,
        extras,
      };
    });

    return { baseCivil, baseMil, baseTotal, avg2Raw, avg2Net, ageACount: ageAs.length, civRows };
  }, [cards]);

  const displayedCivRows = useMemo(() => {
    const filtered = deckValueData.civRows.filter((r) => {
      if (civGroupFilter === 'has_a1') return r.a1Count > 0;
      if (civGroupFilter === 'no_a1') return r.a1Count === 0;
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (civSort === 'age1_desc') {
        return b.a1Net - a.a1Net || b.allAgesTotal - a.allAgesTotal || a.civ.pdf_page - b.civ.pdf_page;
      }
      if (civSort === 'total_desc') {
        return b.allAgesTotal - a.allAgesTotal || b.a1Net - a.a1Net || a.civ.pdf_page - b.civ.pdf_page;
      }
      return a.civ.pdf_page - b.civ.pdf_page;
    });
  }, [deckValueData.civRows, civGroupFilter, civSort]);

  const maxTagCount = Math.max(...ageData.tagRows.map((r) => r.totalCards), 1);

  return (
    <div className="space-y-6">
      {/* Section 1: Age Row Structure */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <Layers className="h-4 w-4 text-blue-600" />
            一、時代牌列結構統計（時代 I–III · 共 {ageData.total} 張）
          </h2>
          <span className="text-xs text-slate-500">依當前 cards.json 即時統計（不含遠古時代 A / 傳承 / 起始 / 專屬 / 奇觀）</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b-2 border-slate-300 bg-slate-900 text-white">
                <th className="px-3 py-2">統計指標</th>
                {ageData.summaryCols.map((col) => (
                  <th key={col.age} className="px-3 py-2 text-center">
                    {col.age}
                  </th>
                ))}
                <th className="px-3 py-2 text-center">全時代合計</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {[
                { label: '總張數', val: (c: (typeof ageData.summaryCols)[0]) => c.total, sum: ageData.total },
                { label: '內政卡 (藍框)', val: (c: (typeof ageData.summaryCols)[0]) => c.blue, sum: ageData.summaryCols.reduce((a, b) => a + b.blue, 0) },
                { label: '軍工卡 (紅框)', val: (c: (typeof ageData.summaryCols)[0]) => c.red, sum: ageData.summaryCols.reduce((a, b) => a + b.red, 0) },
                { label: '通用卡 (紫框，皆為建築)', val: (c: (typeof ageData.summaryCols)[0]) => c.purple, sum: ageData.summaryCols.reduce((a, b) => a + b.purple, 0) },
                { label: '抽到時打出 (+)', val: (c: (typeof ageData.summaryCols)[0]) => c.drawPlus, sum: ageData.summaryCols.reduce((a, b) => a + b.drawPlus, 0) },
                { label: '副行動打出 (⚡)', val: (c: (typeof ageData.summaryCols)[0]) => c.subAct, sum: ageData.summaryCols.reduce((a, b) => a + b.subAct, 0) },
                { label: '戰術（戰鬥中打出）', val: (c: (typeof ageData.summaryCols)[0]) => c.tact, sum: ageData.summaryCols.reduce((a, b) => a + b.tact, 0) },
                { label: '無上半部（純設置建築）', val: (c: (typeof ageData.summaryCols)[0]) => c.noUpper, sum: ageData.summaryCols.reduce((a, b) => a + b.noUpper, 0) },
                { label: '時代結束計分 (沙漏時代)', val: (c: (typeof ageData.summaryCols)[0]) => c.eraScore, sum: ageData.summaryCols.reduce((a, b) => a + b.eraScore, 0) },
                { label: '遊戲結束計分 (沙漏結束)', val: (c: (typeof ageData.summaryCols)[0]) => c.endScore, sum: ageData.summaryCols.reduce((a, b) => a + b.endScore, 0) },
                { label: '可進階單位 (>>>)', val: (c: (typeof ageData.summaryCols)[0]) => c.promote, sum: ageData.summaryCols.reduce((a, b) => a + b.promote, 0) },
                {
                  label: '費用範圍 (平均)',
                  val: (c: (typeof ageData.summaryCols)[0]) => `${c.minCost}–${c.maxCost} (${c.avgCost.toFixed(2)})`,
                  sum: '—',
                },
              ].map((row, i) => (
                <tr key={row.label} className={i % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                  <td className="px-3 py-2 font-bold text-slate-800">{row.label}</td>
                  {ageData.summaryCols.map((c) => (
                    <td key={c.age} className="px-3 py-2 text-center font-medium text-slate-700">
                      {row.val(c)}
                    </td>
                  ))}
                  <td className="px-3 py-2 text-center font-extrabold text-slate-900">{row.sum}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: Tag Distribution & Color Lock */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <BarChart3 className="h-4 w-4 text-purple-600" />
            二、時代牌列標誌 (Tags) 分布與藍/紅/紫偏態
          </h2>
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
            標註★為 6 項「勝利標誌」候選（建築僅 24 張且全鎖在紫框；農業/商業在紅卡為 0）
          </span>
        </div>
        <div className="space-y-2">
          {ageData.tagRows.map((tr) => (
            <div
              key={tr.tag}
              className={`grid grid-cols-12 items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                tr.isVictory ? 'bg-slate-50 ring-1 ring-slate-200' : 'bg-white'
              }`}
            >
              <div className="col-span-4 flex items-center gap-2 sm:col-span-3">
                <TagIcon tag={tr.tag} size={22} />
                <span className="font-bold text-slate-900">
                  {tr.tag}
                  {tr.isVictory && <span className="ml-1 text-amber-600">★</span>}
                </span>
              </div>
              <div className="col-span-5 sm:col-span-5">
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="bg-blue-600"
                    style={{ width: `${(tr.blue / maxTagCount) * 100}%` }}
                    title={`內政卡(藍): ${tr.blue}`}
                  />
                  <div
                    className="bg-red-600"
                    style={{ width: `${(tr.red / maxTagCount) * 100}%` }}
                    title={`軍工卡(紅): ${tr.red}`}
                  />
                  <div
                    className="bg-purple-600"
                    style={{ width: `${(tr.purple / maxTagCount) * 100}%` }}
                    title={`通用卡(紫): ${tr.purple}`}
                  />
                </div>
              </div>
              <div className="col-span-3 flex items-center justify-end gap-2 text-[11px] sm:col-span-4">
                <span className="hidden text-slate-500 md:inline">
                  I:{tr.a1} / II:{tr.a2} / III:{tr.a3}
                </span>
                <span className="hidden text-[10px] text-slate-500 lg:inline">
                  (藍{tr.blue}/紅{tr.red}/紫{tr.purple})
                </span>
                <span className="font-extrabold text-slate-900">
                  {tr.totalCards}張{tr.totalIcons !== tr.totalCards ? ` (${tr.totalIcons}枚)` : ''}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Combat Curve */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <Swords className="h-4 w-4 text-red-600" />
            三、單位 vs. 防禦建築戰鬥成長曲線
          </h2>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700">
            <ShieldAlert className="h-3.5 w-3.5" /> 時代 III 單位平均攻擊 (4.53) 高於時代 III 建築平均防禦 (3.25)
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {ageData.combatCurve.map((cc) => (
            <div key={cc.age} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <div className="mb-2 flex items-center justify-between border-b border-slate-200 pb-1.5">
                <span className="text-sm font-extrabold text-slate-900">{cc.age}</span>
                <span className="text-[11px] text-slate-500">
                  單位 {cc.unitCount} 張 ｜ 建築 {cc.bldgCount} 張
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold text-red-800">單位平均 攻 / 防 / 移速</span>
                  <span className="font-extrabold text-slate-900">
                    {cc.unitAtt.toFixed(2)} / {cc.unitDef.toFixed(2)} / {cc.unitSpd.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-purple-800">建築平均 攻 / 防 / 屯兵</span>
                  <span className="font-extrabold text-slate-900">
                    {cc.bldgAtt.toFixed(2)} / {cc.bldgDef.toFixed(2)} / +{cc.bldgGar.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>單位破壞懲罰均值</span>
                  <span>
                    創傷 {cc.scars.avg.toFixed(2)} ({cc.scars.count}張) · 債務 {cc.debts.avg.toFixed(2)} ({cc.debts.count}張)
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: 32 Civ Deck Cost Breakdown */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Coins className="h-4 w-4 text-amber-600" />
              四、全 32 文明牌庫價值（費用總和）分時代比較表
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              基礎牌庫 W-1–X-20 共 <strong>{deckValueData.baseTotal}</strong> 費（內政 {deckValueData.baseCivil} ＋ 軍工 {deckValueData.baseMil}，不含首都預先設置《斥候》）；時代 A（Age A / A_E，開局前加入之遠古牌）2 張平均淨增{' '}
              <strong>+{deckValueData.avg2Net.toFixed(2)}</strong>（原始平均 +{deckValueData.avg2Raw.toFixed(2)}，已計入 1/12 機率抽中《貝幣》取代 1《耕種》）。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                const headers = ['文明', '時代I專屬數', '時代I原始費', '取代扣除', '時代I淨增', '開局總值', '含2張時代A均值', '時代II專屬費', '時代III專屬費', '全時代總值'];
                const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
                const lines = [
                  headers.map(esc).join(','),
                  ...displayedCivRows.map((r) =>
                    [r.name, r.a1Count, r.a1Raw, r.repDed, r.a1Net, r.startDeck, r.startWith2A.toFixed(2), r.a2Sum, r.a3Sum, r.allAgesTotal].map(esc).join(',')
                  ),
                ];
                const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'empire_civ_deck_values.csv';
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> 匯出 CSV
            </button>
            <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 font-bold">
              {[
                { k: 'all', lbl: `全部 (${deckValueData.civRows.length})` },
                { k: 'has_a1', lbl: `含時代I專屬 (${deckValueData.civRows.filter((r) => r.a1Count > 0).length})` },
                { k: 'no_a1', lbl: `無時代I專屬 (${deckValueData.civRows.filter((r) => r.a1Count === 0).length})` },
              ].map((tab) => (
                <button
                  key={tab.k}
                  onClick={() => setCivGroupFilter(tab.k as typeof civGroupFilter)}
                  className={`rounded-md px-2.5 py-1 ${
                    civGroupFilter === tab.k ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {tab.lbl}
                </button>
              ))}
            </div>
            <select
              value={civSort}
              onChange={(e) => setCivSort(e.target.value as typeof civSort)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-700"
            >
              <option value="age1_desc">排序：時代 I 淨值高 → 低</option>
              <option value="total_desc">排序：全時代總值高 → 低</option>
              <option value="page">排序：PDF 頁碼</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b-2 border-slate-300 bg-slate-900 text-white">
                <th className="px-2.5 py-2">文明（點擊看卡組）</th>
                <th className="px-2.5 py-2 text-center">時代 I 專屬 (原始)</th>
                <th className="px-2.5 py-2 text-center">取代扣除</th>
                <th className="px-2.5 py-2 text-center">時代 I 淨增</th>
                <th className="px-2.5 py-2 text-center">開局總值 (58+I淨)</th>
                <th className="px-2.5 py-2 text-center bg-indigo-950">+2 張時代 A 後均值</th>
                <th className="px-2.5 py-2 text-center">時代 II 專屬</th>
                <th className="px-2.5 py-2 text-center">時代 III 專屬</th>
                <th className="px-2.5 py-2 text-center">全時代累積總值</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {displayedCivRows.map((r, idx) => (
                <tr key={r.civ.id} className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                  <td className="px-2.5 py-2 font-bold">
                    <button
                      onClick={() => onInspectCard(r.civ)}
                      className="text-left text-blue-700 hover:underline"
                    >
                      {r.name}
                    </button>
                    {r.extras.length > 0 && (
                      <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                        +{r.extras.join('、')}
                      </span>
                    )}
                  </td>
                  <td className="px-2.5 py-2 text-center text-slate-700">
                    {r.a1Count > 0 ? `${r.a1Count}張 (${r.a1Raw})` : '0'}
                  </td>
                  <td className="px-2.5 py-2 text-center text-rose-700">
                    {r.repDed > 0 ? r.repNames.join('、') : '—'}
                  </td>
                  <td className="px-2.5 py-2 text-center font-extrabold text-slate-900">
                    {r.a1Net > 0 ? `+${r.a1Net}` : '0'}
                  </td>
                  <td className="px-2.5 py-2 text-center font-semibold text-slate-800">
                    {r.startDeck}
                  </td>
                  <td className="px-2.5 py-2 text-center font-extrabold text-indigo-800 bg-indigo-50/50">
                    {r.startWith2A.toFixed(2)}
                  </td>
                  <td className="px-2.5 py-2 text-center text-slate-700">
                    {r.a2Count > 0 ? `${r.a2Count}張 (+${r.a2Sum})` : '0'}
                  </td>
                  <td className="px-2.5 py-2 text-center text-slate-700">
                    {r.a3Count > 0 ? `${r.a3Count}張 (+${r.a3Sum})` : '0'}
                  </td>
                  <td className="px-2.5 py-2 text-center font-extrabold text-slate-900">
                    {r.allAgesTotal}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
