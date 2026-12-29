import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Eye, Layers, AlertTriangle, Sparkles, Link2, ChevronLeft, ChevronRight, GitCompare, Plus } from 'lucide-react';
import type { EmpireCard } from '../types/card';
import { ProgrammaticCard } from './ProgrammaticCard';
import { TagIcon } from './EmpireIcons';

const CIV_FAMILY = new Set(['文明', '文明專屬卡', '文明專屬地形', '文明專屬軌']);
const CS_FAMILY = new Set(['城邦', '城邦單位']);

const FAMILY_ORDER: Record<string, number> = {
  文明: 0,
  城邦: 0,
  文明專屬卡: 1,
  城邦單位: 1,
  文明專屬地形: 2,
  文明專屬軌: 3,
};

export const CardModal: React.FC<{
  card: EmpireCard | null;
  allCards: EmpireCard[];
  navCards?: EmpireCard[];
  onSelectCard: (card: EmpireCard) => void;
  onAddToSim?: (card: EmpireCard) => void;
  isComparing?: boolean;
  onToggleCompare?: (card: EmpireCard) => void;
  onClose: () => void;
}> = ({ card, allCards, navCards, onSelectCard, onAddToSim, isComparing, onToggleCompare, onClose }) => {
  const [mobileTab, setMobileTab] = useState<'rendered' | 'original'>('original');
  const [variantIdx, setVariantIdx] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVariantIdx(0);
  }, [card?.id]);

  const navList = navCards && navCards.length > 0 ? navCards : allCards;
  const navIdx = card ? navList.findIndex((c) => c.id === card.id) : -1;
  const prevCard = navIdx > 0 ? navList[navIdx - 1] : null;
  const nextCard = navIdx >= 0 && navIdx < navList.length - 1 ? navList[navIdx + 1] : null;

  useEffect(() => {
    if (!card) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && prevCard) {
        e.preventDefault();
        onSelectCard(prevCard);
        bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (e.key === 'ArrowRight' && nextCard) {
        e.preventDefault();
        onSelectCard(nextCard);
        bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, onClose, prevCard, nextCard, onSelectCard]);

  const relatedInfo = useMemo(() => {
    if (!card || !card.affiliation) return null;
    const isCiv = CIV_FAMILY.has(card.category);
    const isCs = CS_FAMILY.has(card.category);
    if (!isCiv && !isCs) return null;

    const familySet = isCiv ? CIV_FAMILY : CS_FAMILY;
    const items = allCards
      .filter((c) => c.affiliation === card.affiliation && familySet.has(c.category))
      .sort((a, b) => (FAMILY_ORDER[a.category] ?? 9) - (FAMILY_ORDER[b.category] ?? 9));

    if (items.length <= 1) return null;
    return {
      title: isCiv
        ? `${card.affiliation} — 文明與全部專屬卡（共 ${items.length} 張）`
        : `${card.affiliation} — 城邦與專屬單位（共 ${items.length} 張）`,
      items,
    };
  }, [card, allCards]);

  if (!card) return null;

  const variants = card.variants && card.variants.length > 1 ? card.variants : null;
  const activeVariant = variants ? variants[Math.min(variantIdx, variants.length - 1)] : null;
  const displayCard: EmpireCard = activeVariant
    ? {
        ...card,
        ref_file: activeVariant.ref_file,
        art_file: activeVariant.art_file,
        pdf_page: activeVariant.pdf_page ?? card.pdf_page,
        slot: activeVariant.slot ?? card.slot,
      }
    : card;

  const handleJumpCard = (target: EmpireCard) => {
    onSelectCard(target);
    bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-900 px-5 py-3 text-white">
          <div className="flex items-center gap-3 min-w-0">
            <span className="rounded bg-slate-700 px-2 py-0.5 font-mono text-xs text-amber-300" title={card.legacy_id ? `舊版編號：${card.legacy_id}` : card.id}>
              {card.id}
            </span>
            {card.legacy_id && (
              <span className="hidden rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
                舊：{card.legacy_id}
              </span>
            )}
            {(card.copies ?? 1) > 1 && (
              <span className="rounded bg-emerald-700/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-100">
                ×{card.copies}
              </span>
            )}
            {variants && (
              <span className="rounded bg-amber-500/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                {variants.length} 款異畫
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold leading-tight">{card.card_name}</h2>
              {card.en_name && (
                <div className="truncate text-[11px] font-medium text-amber-200/80">{card.en_name}</div>
              )}
            </div>
            <span className="hidden rounded bg-blue-600/80 px-2 py-0.5 text-xs sm:inline">
              {card.category} · PDF p.{card.pdf_page} ({card.slot})
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(card)}
                className={`hidden items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition sm:inline-flex ${
                  isComparing
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
                title="加入或移出並排比較"
              >
                <GitCompare className="h-3.5 w-3.5" />
                {isComparing ? '已比較' : '比較'}
              </button>
            )}
            {onAddToSim &&
              ['civil', 'military', 'wild', 'crisis', 'public'].includes(card.deck_eligibility) && (
                <button
                  type="button"
                  onClick={() => onAddToSim(card)}
                  className="hidden items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500 sm:inline-flex"
                  title="加入抽牌模擬器測試牌庫"
                >
                  <Plus className="h-3.5 w-3.5" /> 加入模擬
                </button>
              )}
            {navIdx >= 0 && (
              <div className="mr-1 flex items-center gap-1 rounded-lg bg-slate-800 px-1.5 py-1 text-xs">
                <button
                  type="button"
                  disabled={!prevCard}
                  onClick={() => prevCard && handleJumpCard(prevCard)}
                  className="rounded p-1 text-slate-200 transition-colors hover:bg-slate-700 disabled:opacity-30"
                  title="上一張（鍵盤 ←）"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-1 font-mono text-[11px] text-slate-300">
                  {navIdx + 1} / {navList.length}
                </span>
                <button
                  type="button"
                  disabled={!nextCard}
                  onClick={() => nextCard && handleJumpCard(nextCard)}
                  className="rounded p-1 text-slate-200 transition-colors hover:bg-slate-700 disabled:opacity-30"
                  title="下一張（鍵盤 →）"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
              aria-label="關閉"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div ref={bodyRef} className="overflow-y-auto p-4 sm:p-6">
          {/* Mobile View Toggle */}
          <div className="mb-4 flex gap-2 lg:hidden">
            <button
              onClick={() => setMobileTab('original')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-bold ${
                mobileTab === 'original'
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              <Eye className="h-4 w-4" /> PDF 原圖對照
            </button>
            <button
              onClick={() => setMobileTab('rendered')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-bold ${
                mobileTab === 'rendered'
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              <Layers className="h-4 w-4" /> 程式重繪卡面
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Original V8.5 PDF Card */}
            <div
              className={`lg:col-span-5 ${mobileTab === 'original' ? 'block' : 'hidden lg:block'}`}
            >
              <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-600">
                <span>V8.5 PDF 原圖（含圖示原貌）</span>
                <span>p.{displayCard.pdf_page} {displayCard.slot}</span>
              </div>
              {variants && (
                <div className="mb-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2">
                  <span className="text-[11px] font-extrabold text-amber-900">異畫切換：</span>
                  {variants.map((v, i) => {
                    const active = i === Math.min(variantIdx, variants.length - 1);
                    return (
                      <button
                        key={v.legacy_id}
                        type="button"
                        onClick={() => setVariantIdx(i)}
                        className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                          active
                            ? 'border-amber-600 bg-amber-500 text-slate-950 shadow-sm'
                            : 'border-amber-200 bg-white text-slate-700 hover:border-amber-400 hover:bg-amber-100'
                        }`}
                      >
                        <img
                          src={`./cards_ref/${v.ref_file}`}
                          alt={`${card.card_name} ${v.label}`}
                          className="h-8 w-6 rounded object-cover shadow-2xs"
                        />
                        <span>
                          {v.label} · {v.legacy_id}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="overflow-hidden rounded-xl border border-slate-300 bg-slate-100 shadow-inner">
                <img
                  src={`./cards_ref/${displayCard.ref_file}`}
                  alt={`${card.card_name} 原圖${activeVariant ? ` (${activeVariant.label})` : ''}`}
                  className="mx-auto max-h-[540px] w-auto object-contain"
                />
              </div>
            </div>

            {/* Rendered Card + Detailed Text Comparison */}
            <div
              className={`flex flex-col gap-4 lg:col-span-7 ${
                mobileTab === 'rendered' ? 'block' : 'hidden lg:flex'
              }`}
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <div className="mb-2 text-xs font-bold text-slate-600">
                    標準化重繪卡面（符號優先校對版）
                  </div>
                  <ProgrammaticCard card={displayCard} onSelect={() => {}} showOriginalToggle={false} />
                </div>

                <div className="flex flex-col gap-3 text-xs">
                  {card.v85_change && (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3">
                      <div className="mb-1 flex items-center gap-1.5 font-bold text-emerald-900">
                        <Sparkles className="h-4 w-4 text-emerald-600" />
                        V8.5 更新項目（{card.v85_change.type}）
                      </div>
                      {card.v85_change.old_name && card.v85_change.old_name !== '—' && (
                        <div className="mb-1 text-[11px] text-emerald-800">
                          V8.0.1 原名：{card.v85_change.old_name} (p.{card.v85_change.v80_page})
                        </div>
                      )}
                      <p className="leading-relaxed text-emerald-900">{card.v85_change.summary}</p>
                    </div>
                  )}

                  {card.has_real_diff ? (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
                      <div className="mb-1 flex items-center gap-1.5 font-bold text-amber-900">
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                        圖示與舊文字差異說明
                      </div>
                      <p className="leading-relaxed text-amber-950">{card.diff_note}</p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-600">
                      符號與原文一致（{card.diff_note || '無差異'}）
                    </div>
                  )}

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="mb-1.5 font-bold text-slate-700">卡面印製舊文字對照</div>
                    <div className="space-y-2 text-[11.5px] text-slate-600">
                      <div>
                        <span className="font-semibold text-slate-800">上半部舊文：</span>
                        {card.upper_old_text || '（無）'}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-800">下半部舊文：</span>
                        {card.set_old_text || '（無）'}
                      </div>
                      {card.promote_badge && (
                        <div>
                          <span className="font-semibold text-slate-800">進階規則：</span>
                          {card.promote_badge}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Linked Civilization <-> Exclusives OR City-State <-> Units */}
          {relatedInfo && (
            <section className="mt-6 border-t border-slate-200 pt-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <Link2 className="h-4 w-4 text-blue-600" />
                  {relatedInfo.title}
                </h3>
                <span className="text-[11px] text-slate-500">點擊任一張可直接切換檢視</span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {relatedInfo.items.map((rel) => {
                  const isCurrent = rel.id === card.id;
                  return (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => handleJumpCard(rel)}
                      className={`group flex flex-col overflow-hidden rounded-xl border-2 text-left transition-all ${
                        isCurrent
                          ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-500/60 shadow-md'
                          : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-blue-400 hover:shadow'
                      }`}
                    >
                      <div className="relative flex h-44 w-full items-center justify-center bg-slate-950 p-1">
                        <img
                          src={`./cards_ref/${rel.ref_file}`}
                          alt={rel.card_name}
                          loading="lazy"
                          className="max-h-full max-w-full rounded object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                        {isCurrent && (
                          <span className="absolute top-1.5 right-1.5 rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
                            目前檢視
                          </span>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col justify-between gap-1 p-2">
                        <div className="flex items-center justify-between gap-1 text-[10px]">
                          <span className="font-mono font-bold text-slate-500">{rel.id}</span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-700">
                            {rel.age_code || rel.category}
                          </span>
                        </div>
                        <div className="truncate text-xs font-extrabold text-slate-900">
                          {rel.card_name}
                        </div>
                        {rel.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {rel.tags.map((t, i) => (
                              <TagIcon key={`${t}-${i}`} tag={t} size={18} />
                            ))}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
