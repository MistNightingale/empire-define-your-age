import React from 'react';
import { GitCompare, Plus } from 'lucide-react';
import type { EmpireCard } from '../types/card';
import { HexResourceIcon, TagBadge, TriggerBadge } from './EmpireIcons';

const isDeckEligible = (c: EmpireCard) =>
  ['civil', 'military', 'wild', 'crisis', 'public'].includes(c.deck_eligibility);

const FRAME_STYLES: Record<
  string,
  { border: string; headerBg: string; headerText: string; badgeBg: string; accent: string }
> = {
  '內政卡(藍)': {
    border: 'border-blue-600',
    headerBg: 'bg-blue-700',
    headerText: 'text-white',
    badgeBg: 'bg-blue-100 text-blue-800',
    accent: 'bg-blue-50/70',
  },
  '軍工卡(紅)': {
    border: 'border-red-600',
    headerBg: 'bg-red-700',
    headerText: 'text-white',
    badgeBg: 'bg-red-100 text-red-800',
    accent: 'bg-red-50/70',
  },
  '通用卡(紫)': {
    border: 'border-purple-600',
    headerBg: 'bg-purple-700',
    headerText: 'text-white',
    badgeBg: 'bg-purple-100 text-purple-800',
    accent: 'bg-purple-50/70',
  },
  奇觀: {
    border: 'border-amber-500',
    headerBg: 'bg-amber-600',
    headerText: 'text-white',
    badgeBg: 'bg-amber-100 text-amber-900',
    accent: 'bg-amber-50/70',
  },
  完結競逐卡: {
    border: 'border-yellow-600',
    headerBg: 'bg-yellow-600',
    headerText: 'text-white',
    badgeBg: 'bg-yellow-100 text-yellow-900',
    accent: 'bg-yellow-50/70',
  },
  文明: {
    border: 'border-teal-600',
    headerBg: 'bg-teal-700',
    headerText: 'text-white',
    badgeBg: 'bg-teal-100 text-teal-900',
    accent: 'bg-teal-50/70',
  },
  城邦: {
    border: 'border-orange-500',
    headerBg: 'bg-orange-600',
    headerText: 'text-white',
    badgeBg: 'bg-orange-100 text-orange-900',
    accent: 'bg-orange-50/70',
  },
  城邦單位: {
    border: 'border-red-500',
    headerBg: 'bg-red-600',
    headerText: 'text-white',
    badgeBg: 'bg-orange-100 text-red-900',
    accent: 'bg-red-50/70',
  },
  地形: {
    border: 'border-emerald-600',
    headerBg: 'bg-emerald-700',
    headerText: 'text-white',
    badgeBg: 'bg-emerald-100 text-emerald-900',
    accent: 'bg-emerald-50/70',
  },
  公共卡: {
    border: 'border-fuchsia-700',
    headerBg: 'bg-fuchsia-800',
    headerText: 'text-white',
    badgeBg: 'bg-fuchsia-100 text-fuchsia-900',
    accent: 'bg-fuchsia-50/70',
  },
  特殊危機卡: {
    border: 'border-rose-800',
    headerBg: 'bg-rose-900',
    headerText: 'text-white',
    badgeBg: 'bg-rose-100 text-rose-900',
    accent: 'bg-rose-50/70',
  },
};

/** Frame-tinted hover glow for card tiles. */
const FRAME_GLOW: Record<string, string> = {
  '內政卡(藍)': 'hover:shadow-[0_16px_40px_-12px_rgba(37,99,235,0.65)]',
  '軍工卡(紅)': 'hover:shadow-[0_16px_40px_-12px_rgba(220,38,38,0.65)]',
  '通用卡(紫)': 'hover:shadow-[0_16px_40px_-12px_rgba(147,51,234,0.65)]',
  奇觀: 'hover:shadow-[0_16px_40px_-12px_rgba(245,158,11,0.7)]',
  完結競逐卡: 'hover:shadow-[0_16px_40px_-12px_rgba(202,138,4,0.7)]',
  文明: 'hover:shadow-[0_16px_40px_-12px_rgba(13,148,136,0.65)]',
  城邦: 'hover:shadow-[0_16px_40px_-12px_rgba(234,88,12,0.65)]',
  城邦單位: 'hover:shadow-[0_16px_40px_-12px_rgba(220,38,38,0.6)]',
  地形: 'hover:shadow-[0_16px_40px_-12px_rgba(5,150,105,0.65)]',
  公共卡: 'hover:shadow-[0_16px_40px_-12px_rgba(192,38,211,0.65)]',
  特殊危機卡: 'hover:shadow-[0_16px_40px_-12px_rgba(159,18,57,0.65)]',
};
const glowFor = (frame: string) => FRAME_GLOW[frame] || FRAME_GLOW['通用卡(紫)'];

/** Terraforming-Mars-inspired picture-first card tile showing the crisp PDF card crop. */
export const PdfVisualCard: React.FC<{
  card: EmpireCard;
  onSelect: (card: EmpireCard) => void;
  onAddToSim?: (card: EmpireCard) => void;
  isComparing?: boolean;
  onToggleCompare?: (card: EmpireCard) => void;
}> = ({ card, onSelect, onAddToSim, isComparing, onToggleCompare }) => {
  const st = FRAME_STYLES[card.card_frame] || FRAME_STYLES['通用卡(紫)'];
  const simOk = Boolean(onAddToSim && isDeckEligible(card));

  return (
    <article
      onClick={() => onSelect(card)}
      className={`animate-fade-up group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border-2 bg-slate-900 shadow-sm transition-all duration-200 hover:-translate-y-1.5 ${glowFor(card.card_frame)} ${st.border}`}
    >
      {/* Full PDF card image showcase (supports both portrait cards and landscape wonders/terrains) */}
      <div className="card-sheen relative flex h-[340px] w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,#334155_0%,#0f172a_58%,#020617_100%)] p-1.5 sm:h-[360px]">
        <img
          src={`./cards_ref/${card.ref_file}`}
          alt={card.card_name}
          loading="lazy"
          className="max-h-full max-w-full rounded-lg object-contain shadow-md transition-transform duration-300 group-hover:scale-[1.03]"
        />

        {/* Quick actions top-left */}
        {(onToggleCompare || simOk) && (
          <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1 opacity-90 transition-opacity group-hover:opacity-100">
            {onToggleCompare && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleCompare(card);
                }}
                title={isComparing ? '取消比較' : '加入並排比較（最多 3 張）'}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold shadow ring-1 transition ${
                  isComparing
                    ? 'bg-amber-400 text-slate-950 ring-amber-200'
                    : 'bg-slate-900/85 text-slate-100 ring-white/20 hover:bg-slate-800'
                }`}
              >
                <GitCompare className="h-3 w-3" />
                {isComparing ? '已選比較' : '比較'}
              </button>
            )}
            {simOk && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToSim?.(card);
                }}
                title="加入抽牌模擬器測試牌庫"
                className="inline-flex items-center gap-0.5 rounded-lg bg-emerald-600/90 px-2 py-1 text-[10px] font-bold text-white shadow ring-1 ring-emerald-300/40 transition hover:bg-emerald-500"
              >
                <Plus className="h-3 w-3" /> 模擬
              </button>
            )}
          </div>
        )}

        {/* Subtle status flags top-right */}
        {(card.is_expansion || card.v85_change || card.has_real_diff) && (
          <div className="absolute top-2.5 right-2.5 flex flex-col items-end gap-1">
            <div className="flex items-center gap-1">
              {card.is_expansion && (
                <span className="rounded bg-amber-500/95 px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
                  擴充
                </span>
              )}
              {card.v85_change && (
                <span className="rounded bg-emerald-600/95 px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
                  V8.5
                </span>
              )}
            </div>
            {card.has_real_diff && (
              <span
                className="rounded border border-amber-300 bg-amber-100/95 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-950 shadow"
                title={card.diff_note}
              >
                符號≠舊文
              </span>
            )}
          </div>
        )}

        {/* Hover inspect affordance */}
        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <span className="rounded-full bg-slate-900/90 px-3 py-1 text-[11px] font-bold text-amber-300 shadow-lg ring-1 ring-white/20">
            點擊放大與檢視符號校正 →
          </span>
        </div>
      </div>

      {/* Compact Visual Meta Footer with actual PDF Tag Circles */}
      <div className="flex items-center justify-between gap-2 border-t border-amber-500/25 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 px-3 py-2 text-white">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] text-amber-300">{card.id}</span>
            {(card.copies ?? 1) > 1 && (
              <span className="rounded bg-emerald-700/80 px-1 py-0.5 font-mono text-[9px] font-bold text-emerald-100">
                ×{card.copies}
              </span>
            )}
            {(card.variants?.length ?? 0) > 1 && (
              <span className="rounded bg-amber-500/90 px-1 py-0.5 text-[9px] font-bold text-slate-950">
                {card.variants!.length}異畫
              </span>
            )}
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${st.badgeBg}`}>
              {card.age_code || card.category}
            </span>
            {card.affiliation && card.affiliation !== card.card_name && (
              <span className="truncate text-[10px] text-slate-300">· {card.affiliation}</span>
            )}
          </div>
          <h3 className="font-display mt-0.5 truncate text-[13px] font-black tracking-wide text-amber-50">{card.card_name}</h3>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {card.tags.map((t, idx) => (
            <TagBadge key={`${t}-${idx}`} tag={t} iconOnly size={22} />
          ))}
        </div>
      </div>
    </article>
  );
};

export const ProgrammaticCard: React.FC<{
  card: EmpireCard;
  onSelect: (card: EmpireCard) => void;
  showOriginalToggle?: boolean;
  onAddToSim?: (card: EmpireCard) => void;
  isComparing?: boolean;
  onToggleCompare?: (card: EmpireCard) => void;
}> = ({ card, onSelect, showOriginalToggle = true, onAddToSim, isComparing, onToggleCompare }) => {
  const st = FRAME_STYLES[card.card_frame] || FRAME_STYLES['通用卡(紫)'];
  const simOk = Boolean(onAddToSim && isDeckEligible(card));

  return (
    <article
      onClick={() => onSelect(card)}
      className={`animate-fade-up group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border-2 bg-white shadow-sm transition-all hover:-translate-y-1 ${glowFor(card.card_frame)} ${st.border}`}
    >
      {/* Top Bar: Artwork showcase */}
      <div className="card-sheen relative h-44 w-full overflow-hidden bg-slate-200">
        <img
          src={`./cards_art/${card.art_file}`}
          alt={card.card_name}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25" />

        {/* Cost Hex + Promote */}
        <div className="absolute top-2 left-2 flex items-center gap-1">
          {card.cost_num !== null && card.cost_type !== 'none' && (
            <div className="rounded-lg bg-white/90 p-0.5 shadow-sm backdrop-blur-xs" title={`費用：${card.cost}`}>
              <HexResourceIcon kind={card.cost_type} value={card.cost_num} size={28} />
            </div>
          )}
          {card.promote_badge && (
            <span className="rounded bg-sky-600/95 px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
              進階
            </span>
          )}
        </div>

        {/* Age & Flags */}
        <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
          <div className="flex items-center gap-1">
            {card.is_expansion && (
              <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
                擴充
              </span>
            )}
            {card.v85_change && (
              <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
                V8.5
              </span>
            )}
            <span className={`rounded px-1.5 py-0.5 text-[11px] font-extrabold shadow ${st.headerBg} ${st.headerText}`}>
              {card.age_code || card.category}
            </span>
          </div>
          {card.has_real_diff && (
            <span
              className="rounded border border-amber-400 bg-amber-100/95 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 shadow"
              title="圖示與舊文字有差異，本卡面已依圖示修正"
            >
              符號已校正
            </span>
          )}
        </div>

        {/* Title Banner */}
        <div className="absolute right-2 bottom-1.5 left-2 flex items-end justify-between gap-2">
          <div className="min-w-0">
            {card.affiliation && card.affiliation !== card.card_name && (
              <div className="truncate text-[10px] font-semibold text-amber-200 drop-shadow">
                {card.affiliation}
              </div>
            )}
            <h3 className="truncate text-base font-extrabold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              {card.card_name}
            </h3>
          </div>
          <span className="flex shrink-0 items-center gap-1">
            <span className="rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
              {card.id}{(card.copies ?? 1) > 1 ? ` ×${card.copies}` : ''}
            </span>
            {(card.variants?.length ?? 0) > 1 && (
              <span className="rounded bg-amber-500/90 px-1 py-0.5 text-[9px] font-bold text-slate-950">
                {card.variants!.length}異畫
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Tags & Restrictions Row */}
      <div className={`flex flex-wrap items-center gap-1 border-b border-slate-200 px-2.5 py-1.5 ${st.accent}`}>
        {card.tags.length > 0 ? (
          card.tags.map((t, idx) => <TagBadge key={`${t}-${idx}`} tag={t} />)
        ) : (
          <span className="text-[11px] text-slate-500">{card.category}</span>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col gap-1.5 p-2.5 text-xs leading-relaxed text-slate-800">
        {card.restrictions && (
          <div className="rounded bg-slate-100 px-2 py-1 text-[11px] text-slate-600">
            {card.restrictions}
          </div>
        )}

        {/* Upper Play Effect */}
        {(card.upper_trigger || card.upper_effect) && (
          <div className="rounded-md border border-slate-200 bg-slate-50 p-2">
            <div className="mb-1 flex items-center justify-between gap-1">
              <TriggerBadge trigger={card.upper_trigger} />
              <span className="text-[10px] font-medium text-slate-400">打出效果</span>
            </div>
            <p className="whitespace-pre-line text-slate-800">{card.upper_effect || '—'}</p>
          </div>
        )}

        {/* Lower Set Effect */}
        <div className="flex flex-1 flex-col gap-1 rounded-md border border-slate-200 bg-white p-2">
          {card.category === '完結競逐卡' ? (
            <div className="rounded border border-purple-200 bg-purple-50 px-1.5 py-1 text-[11.5px] font-medium text-purple-950">
              {card.set_scoring || '—'}
            </div>
          ) : !card.can_set ? (
            <div className="text-center text-[11px] font-semibold text-slate-400">不能設置此卡</div>
          ) : (
            <>
              {card.set_income && (
                <div
                  className={`rounded px-1.5 py-1 text-[11.5px] font-semibold ${
                    card.set_income.includes('永久產出') || card.set_income.includes('⚡↑')
                      ? 'border border-amber-300 bg-amber-50 text-amber-950'
                      : card.set_income.includes('產出') ||
                          card.set_income.includes('貿易等級') ||
                          card.set_income.includes('儲備等級')
                        ? 'border border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border border-yellow-200 bg-yellow-50 text-slate-800'
                  }`}
                >
                  {card.set_income}
                </div>
              )}
              {card.set_passive && (
                <div className="rounded border border-orange-200 bg-orange-50/70 px-1.5 py-1 text-[11.5px] text-slate-800">
                  {card.set_passive}
                </div>
              )}
              {card.set_scoring && (
                <div className="rounded border border-purple-200 bg-purple-50 px-1.5 py-1 text-[11.5px] font-medium text-purple-950">
                  {card.set_scoring}
                </div>
              )}
              {!card.set_income && !card.set_passive && !card.set_scoring && (
                <div className="text-[11px] text-slate-400">可設置（獲得標誌／數值）</div>
              )}
            </>
          )}
        </div>

        {/* Bottom Combat / Destruction / Capture Bar */}
        {(card.combat_stats || card.destruction_penalty || card.capture_raze) && (
          <div className="flex flex-col gap-0.5 rounded bg-slate-900 px-2 py-1.5 text-[11px] text-white">
            {card.combat_stats && <div className="font-bold text-amber-300">{card.combat_stats}</div>}
            {card.destruction_penalty && (
              <div className="text-rose-300">破壞：{card.destruction_penalty}</div>
            )}
            {card.capture_raze && <div className="text-purple-200">{card.capture_raze}</div>}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-500">
        <span>
          p.{card.pdf_page} ({card.slot})
        </span>
        <div className="flex items-center gap-1.5">
          {onToggleCompare && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCompare(card);
              }}
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                isComparing
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
            >
              {isComparing ? '已比較' : '比較'}
            </button>
          )}
          {simOk && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddToSim?.(card);
              }}
              className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-500"
            >
              +模擬
            </button>
          )}
          {showOriginalToggle && (
            <span className="font-semibold text-blue-700 group-hover:underline">詳情 →</span>
          )}
        </div>
      </div>
    </article>
  );
};

export const CardListRow: React.FC<{
  card: EmpireCard;
  onSelect: (card: EmpireCard) => void;
  onAddToSim?: (card: EmpireCard) => void;
  isComparing?: boolean;
  onToggleCompare?: (card: EmpireCard) => void;
}> = ({ card, onSelect, onAddToSim, isComparing, onToggleCompare }) => {
  const st = FRAME_STYLES[card.card_frame] || FRAME_STYLES['通用卡(紫)'];
  const simOk = Boolean(onAddToSim && isDeckEligible(card));
  return (
    <tr
      onClick={() => onSelect(card)}
      className="cursor-pointer border-b border-slate-200 bg-white text-xs transition-colors hover:bg-blue-50/50"
    >
      <td className="px-2 py-1.5 whitespace-nowrap">
        <img
          src={`./cards_ref/${card.ref_file}`}
          alt={card.card_name}
          loading="lazy"
          className="h-14 w-10 rounded border border-slate-300 bg-slate-900 object-contain shadow-2xs"
        />
      </td>
      <td className="px-2.5 py-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
        <div className="font-bold text-slate-700">{card.id}</div>
        {card.legacy_id && <div className="text-[9px] text-slate-400">{card.legacy_id}</div>}
        {(card.copies ?? 1) > 1 && (
          <div className="mt-0.5 flex items-center gap-1">
            <span className="text-[9px] font-bold text-emerald-700">×{card.copies} 張</span>
            {(card.variants?.length ?? 0) > 1 && (
              <span className="rounded bg-amber-100 px-1 py-0.5 text-[9px] font-bold text-amber-900">
                {card.variants!.length}異畫
              </span>
            )}
          </div>
        )}
      </td>
      <td className="px-2.5 py-2 whitespace-nowrap">
        <span className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-bold ${st.badgeBg}`}>
          {card.category}
        </span>
      </td>
      <td className="px-2.5 py-2 font-bold text-slate-900">
        <div>{card.card_name}</div>
        {card.affiliation && card.affiliation !== card.card_name && (
          <div className="text-[10px] font-normal text-slate-500">{card.affiliation}</div>
        )}
      </td>
      <td className="px-2.5 py-2 whitespace-nowrap">
        {card.cost_num !== null && card.cost_type !== 'none' ? (
          <div className="flex items-center gap-1">
            <HexResourceIcon kind={card.cost_type} value={card.cost_num} size={22} />
            <span className="text-[11px] text-slate-600">{card.cost}</span>
          </div>
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </td>
      <td className="px-2.5 py-2">
        <div className="flex flex-wrap gap-1">
          {card.tags.map((t, i) => (
            <TagBadge key={`${t}-${i}`} tag={t} iconOnly size={22} />
          ))}
        </div>
      </td>
      <td className="max-w-xs px-2.5 py-2 text-slate-700">
        {card.upper_trigger && <TriggerBadge trigger={card.upper_trigger} />}
        {card.upper_effect && <div className="mt-1 line-clamp-2">{card.upper_effect}</div>}
      </td>
      <td className="max-w-sm px-2.5 py-2 text-slate-700">
        {card.category === '完結競逐卡' ? (
          <div className="text-purple-800">{card.set_scoring || '—'}</div>
        ) : !card.can_set ? (
          <span className="text-slate-400">不能設置</span>
        ) : (
          <div className="space-y-0.5">
            {card.set_income && <div className="font-semibold text-emerald-800">{card.set_income}</div>}
            {card.set_passive && <div className="line-clamp-2">{card.set_passive}</div>}
            {card.set_scoring && <div className="text-purple-800">{card.set_scoring}</div>}
          </div>
        )}
      </td>
      <td className="px-2.5 py-2 text-[11px] text-slate-700 whitespace-nowrap">
        {card.combat_stats || '—'}
      </td>
      <td className="px-2.5 py-2 whitespace-nowrap">
        <div className="flex flex-wrap items-center gap-1">
          {card.v85_change && (
            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
              V8.5
            </span>
          )}
          {card.has_real_diff && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
              差異
            </span>
          )}
          {onToggleCompare && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCompare(card);
              }}
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                isComparing ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
            >
              {isComparing ? '已比較' : '比較'}
            </button>
          )}
          {simOk && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddToSim?.(card);
              }}
              className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-500"
            >
              +模擬
            </button>
          )}
        </div>
      </td>
    </tr>
  );
};
