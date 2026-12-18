import React, { useEffect } from 'react';
import { X, Trash2, GitCompare } from 'lucide-react';
import type { EmpireCard } from '../types/card';
import { HexResourceIcon, TagBadge, TriggerBadge } from './EmpireIcons';
import { parseCombatStats } from '../utils/combatStats';

export const CardCompareModal: React.FC<{
  cards: EmpireCard[];
  open: boolean;
  onRemove: (id: string) => void;
  onClear: () => void;
  onInspect: (card: EmpireCard) => void;
  onClose: () => void;
}> = ({ cards, open, onRemove, onClear, onInspect, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || cards.length === 0) return null;

  const colCls =
    cards.length === 1
      ? 'grid-cols-1 max-w-md mx-auto'
      : cards.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-3';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-3 text-white">
          <div className="flex items-center gap-2.5">
            <GitCompare className="h-5 w-5 text-amber-300" />
            <h2 className="text-base font-extrabold">並排比較模式（{cards.length} / 3 張）</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClear();
                onClose();
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-rose-700 hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" /> 清空全部
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              aria-label="關閉比較"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Comparison Grid */}
        <div className="overflow-y-auto bg-slate-50 p-4 sm:p-5">
          <div className={`grid gap-4 ${colCls}`}>
            {cards.map((c) => {
              const st = parseCombatStats(c.combat_stats);
              return (
                <div
                  key={c.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 bg-slate-900 px-3.5 py-2.5 text-white">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px]">
                        <span className="font-mono font-bold text-amber-300">{c.id}</span>
                        <span className="rounded bg-white/10 px-1.5 py-0.5 font-semibold text-slate-200">
                          {c.category} {c.age_code ? `· ${c.age_code}` : ''}
                        </span>
                      </div>
                      <h3 className="truncate text-sm font-extrabold">{c.card_name}</h3>
                      {c.en_name && (
                        <div className="truncate text-[11px] font-medium text-amber-200/80">{c.en_name}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(c.id)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                      title="移除此張"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Card preview */}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onInspect(c);
                    }}
                    className="flex h-56 items-center justify-center bg-slate-950 p-2 hover:bg-slate-900"
                    title="點擊開啟完整卡面詳情"
                  >
                    <img
                      src={`./cards_ref/${c.ref_file}`}
                      alt={c.card_name}
                      className="max-h-full max-w-full rounded object-contain"
                    />
                  </button>

                  {/* Structured stats rows */}
                  <div className="flex flex-1 flex-col gap-2 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-100 px-2.5 py-1.5">
                      <span className="font-bold text-slate-600">費用 / 顏色</span>
                      <div className="flex items-center gap-1.5 font-bold text-slate-900">
                        {c.cost_num !== null && c.cost_type !== 'none' && (
                          <HexResourceIcon kind={c.cost_type} value={c.cost_num} size={20} />
                        )}
                        <span>{c.cost || c.card_frame}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      {c.tags.length > 0 ? (
                        c.tags.map((t, i) => <TagBadge key={`${t}-${i}`} tag={t} />)
                      ) : (
                        <span className="text-[11px] text-slate-400">無標誌</span>
                      )}
                    </div>

                    {(st.atk !== null || st.def !== null || st.spd !== null || st.stack !== null) && (
                      <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-900 p-2 text-center text-[11px] text-white">
                        <div>
                          <div className="text-[10px] text-slate-400">攻擊</div>
                          <div className="font-extrabold text-amber-300">{st.atk ?? '—'}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400">防禦</div>
                          <div className="font-extrabold text-sky-300">{st.def ?? '—'}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400">移速</div>
                          <div className="font-extrabold text-emerald-300">{st.spd ?? '—'}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400">屯兵</div>
                          <div className="font-extrabold text-purple-300">
                            {st.stack !== null ? `+${st.stack}` : '—'}
                          </div>
                        </div>
                      </div>
                    )}

                    {c.restrictions && (
                      <div className="rounded bg-slate-100 px-2 py-1 text-[11px] text-slate-700">
                        {c.restrictions}
                      </div>
                    )}

                    {(c.upper_trigger || c.upper_effect) && (
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                        <div className="mb-1 flex items-center justify-between">
                          <TriggerBadge trigger={c.upper_trigger} />
                          <span className="text-[10px] text-slate-400">上半部打出</span>
                        </div>
                        <p className="leading-relaxed text-slate-800">{c.upper_effect || '—'}</p>
                      </div>
                    )}

                    <div className="rounded-lg border border-slate-200 bg-white p-2">
                      <div className="mb-1 text-[10px] font-bold text-slate-400">
                        {c.category === '完結競逐卡' ? '完結計分規則' : '下半部設置效果'}
                      </div>
                      {c.category === '完結競逐卡' ? (
                        <div className="font-medium text-purple-900">{c.set_scoring || '—'}</div>
                      ) : !c.can_set ? (
                        <span className="text-slate-400">不能設置</span>
                      ) : (
                        <div className="space-y-1">
                          {c.set_income && <div className="font-semibold text-emerald-800">{c.set_income}</div>}
                          {c.set_passive && <div className="text-slate-700">{c.set_passive}</div>}
                          {c.set_scoring && <div className="font-medium text-purple-900">{c.set_scoring}</div>}
                          {!c.set_income && !c.set_passive && !c.set_scoring && (
                            <span className="text-slate-400">無額外設置能力</span>
                          )}
                        </div>
                      )}
                    </div>

                    {(c.destruction_penalty || c.capture_raze) && (
                      <div className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-[11px] text-rose-900">
                        {c.destruction_penalty && <div>破壞：{c.destruction_penalty}</div>}
                        {c.capture_raze && <div>{c.capture_raze}</div>}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
