import React from 'react';

export const HexResourceIcon: React.FC<{
  kind: 'civil' | 'military' | 'wild_nomix' | 'wild_mix' | 'debt' | 'other' | 'none';
  value?: number | string | null;
  size?: number;
}> = ({ kind, value, size = 30 }) => {
  if (kind === 'none') return null;

  const colors: Record<string, { stroke: string; fill: string; text: string }> = {
    civil: { stroke: '#2563EB', fill: '#EFF6FF', text: '#1E3A8A' },
    military: { stroke: '#DC2626', fill: '#FEF2F2', text: '#7F1D1D' },
    wild_nomix: { stroke: '#7C3AED', fill: '#F5F3FF', text: '#4C1D95' },
    wild_mix: { stroke: '#9333EA', fill: '#FAF5FF', text: '#581C87' },
    debt: { stroke: '#64748B', fill: '#F1F5F9', text: '#334155' },
    other: { stroke: '#475569', fill: '#F8FAFC', text: '#1E293B' },
  };
  const c = colors[kind] || colors.other;

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" className="inline-block shrink-0 drop-shadow-xs">
      {kind === 'wild_nomix' || kind === 'wild_mix' ? (
        <>
          <polygon points="18,2 33,10 33,26 18,34 3,26 3,10" fill={c.fill} stroke={c.stroke} strokeWidth="2.8" />
          {/* Colorblind dot on the right */}
          <circle cx="29" cy="18" r="2.2" fill={c.stroke} />
        </>
      ) : (
        <polygon points="18,2 33,10 33,26 18,34 3,26 3,10" fill={c.fill} stroke={c.stroke} strokeWidth="2.8" />
      )}
      {kind === 'civil' && <circle cx="18" cy="7.5" r="2.1" fill={c.stroke} />}
      {kind === 'military' && <circle cx="18" cy="28.5" r="2.1" fill={c.stroke} />}
      {value !== null && value !== undefined && value !== '' && (
        <text
          x="18"
          y="22"
          textAnchor="middle"
          fontSize="13"
          fontWeight="800"
          fill={c.text}
          fontFamily="system-ui, sans-serif"
        >
          {value}
        </text>
      )}
    </svg>
  );
};

export const VpDiamondIcon: React.FC<{ value?: number | string; size?: number }> = ({ value, size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" className="inline-block shrink-0">
    <polygon points="16,2 30,16 16,30 2,16" fill="#7E22CE" stroke="#E9D5FF" strokeWidth="1.5" />
    <path d="M9 19 C9 23 13 25 16 25 C19 25 23 23 23 19" fill="none" stroke="#FDE047" strokeWidth="1.5" strokeLinecap="round" />
    {value !== undefined && (
      <text x="16" y="20" textAnchor="middle" fontSize="12" fontWeight="800" fill="#FFFFFF">
        {value}
      </text>
    )}
  </svg>
);

const TAG_ICON_SLUG: Record<string, string> = {
  農業: 'agriculture',
  商業: 'commerce',
  科技: 'science',
  軍略: 'strategy',
  單位: 'unit',
  建築: 'building',
  文化: 'culture',
  奇觀: 'wonder',
  貿易品: 'trade_good',
  偉人: 'great_person',
  城市: 'city',
  步兵: 'infantry',
  弓兵: 'archery',
  騎兵: 'cavalry',
  攻城單位: 'siege',
};

const TAG_META: Record<string, { bg: string; fg: string; ring: string; short: string }> = {
  農業: { bg: '#DCFCE7', fg: '#15803D', ring: '#22C55E', short: '農' },
  商業: { bg: '#FEF9C3', fg: '#A16207', ring: '#EAB308', short: '商' },
  科技: { bg: '#DBEAFE', fg: '#1D4ED8', ring: '#3B82F6', short: '科' },
  軍略: { bg: '#1E293B', fg: '#F8FAFC', ring: '#EF4444', short: '略' },
  單位: { bg: '#FEE2E2', fg: '#B91C1C', ring: '#DC2626', short: '單' },
  建築: { bg: '#991B1B', fg: '#FEF2F2', ring: '#FCA5A5', short: '建' },
  文化: { bg: '#F3E8FF', fg: '#7E22CE', ring: '#A855F7', short: '文' },
  奇觀: { bg: '#FFEDD5', fg: '#C2410C', ring: '#F97316', short: '奇' },
  貿易品: { bg: '#ECFCCB', fg: '#3F6212', ring: '#65A30D', short: '貿' },
  偉人: { bg: '#FEF3C7', fg: '#92400E', ring: '#D97706', short: '偉' },
  城市: { bg: '#7F1D1D', fg: '#FEF2F2', ring: '#F87171', short: '城' },
  步兵: { bg: '#FFF1F2', fg: '#BE123C', ring: '#F43F5E', short: '步' },
  弓兵: { bg: '#FFF1F2', fg: '#BE123C', ring: '#F43F5E', short: '弓' },
  騎兵: { bg: '#FFF1F2', fg: '#BE123C', ring: '#F43F5E', short: '騎' },
  攻城單位: { bg: '#FFF1F2', fg: '#BE123C', ring: '#F43F5E', short: '砲' },
};

/** Circular tag sprite extracted from the 300-DPI PDF card sheets. */
export const TagIcon: React.FC<{
  tag: string;
  size?: number;
  className?: string;
}> = ({ tag, size = 24, className = '' }) => {
  const slug = TAG_ICON_SLUG[tag];
  const m = TAG_META[tag] || { bg: '#F1F5F9', fg: '#334155', ring: '#94A3B8', short: tag.slice(0, 1) };
  if (!slug) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold shadow-xs ${className}`}
        style={{ width: size, height: size, backgroundColor: m.ring, color: '#FFFFFF', fontSize: Math.max(9, Math.round(size * 0.45)) }}
        title={tag}
      >
        {m.short}
      </span>
    );
  }
  return (
    <img
      src={`./icons/tags/${slug}.png`}
      alt={tag}
      title={tag}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`inline-block shrink-0 rounded-full object-cover drop-shadow-xs ${className}`}
      loading="lazy"
    />
  );
};

export const TagBadge: React.FC<{
  tag: string;
  compact?: boolean;
  iconOnly?: boolean;
  size?: number;
}> = ({ tag, compact = false, iconOnly = false, size }) => {
  const m = TAG_META[tag] || { bg: '#F1F5F9', fg: '#334155', ring: '#94A3B8', short: tag.slice(0, 1) };
  if (iconOnly) {
    return <TagIcon tag={tag} size={size ?? 22} />;
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border py-0.5 pr-2 pl-0.5 text-[11px] font-semibold leading-none shadow-2xs"
      style={{ backgroundColor: m.bg, color: m.fg, borderColor: m.ring }}
      title={tag}
    >
      <TagIcon tag={tag} size={size ?? 18} />
      {!compact && <span>{tag}</span>}
    </span>
  );
};

export const TriggerBadge: React.FC<{ trigger: string }> = ({ trigger }) => {
  if (!trigger) return null;
  if (trigger.includes('抽到時打出')) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-blue-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
        <span className="font-mono text-xs">+</span> 抽到打出
      </span>
    );
  }
  if (trigger.includes('副行動打出')) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold text-slate-900">
        <span>⚡</span> 副行動
      </span>
    );
  }
  if (trigger.includes('戰術')) {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-red-600 bg-yellow-300 px-1.5 py-0.5 text-[11px] font-bold text-red-900">
        ⚔ 戰術
      </span>
    );
  }
  if (trigger.includes('棄置')) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-orange-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
        ! 強制觸發
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded bg-slate-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">
      {trigger}
    </span>
  );
};
