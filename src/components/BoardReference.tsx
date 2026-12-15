import React from 'react';
import type { BoardRulesData } from '../types/card';
import { TagIcon } from './EmpireIcons';
import { InteractivePlayerBoard } from './InteractivePlayerBoard';

const BASE = import.meta.env.BASE_URL || './';

const SYMBOL_ICONS_BY_NAME: Record<string, { file: string; label: string }[]> = {
  '內政點': [{ file: 'sym_civil_hex.png', label: '內政點' }],
  '軍工點': [{ file: 'sym_mil_hex.png', label: '軍工點' }],
  '任選點（內政或軍工）': [{ file: 'sym_wild_hex.png', label: '任選點' }],
  'N內政 或 N軍工（不可混合）': [{ file: 'sym_split_hex.png', label: 'N內政/N軍工' }],
  '債務': [{ file: 'sym_debt.png', label: '債務' }],
  'VP（分數）': [{ file: 'sym_vp.png', label: 'VP' }],
  '勝利標誌': [{ file: 'sym_victory.png', label: '勝利標誌' }],
  '你 / N名其他玩家': [
    { file: 'sym_you.png', label: '你' },
    { file: 'sym_other.png', label: '其他玩家' },
  ],
  '號令點': [{ file: 'sym_command.png', label: '號令點' }],
  '資源儲備等級 / 卡牌儲備': [
    { file: 'sym_resource_storage.png', label: '儲備等級(資源)' },
    { file: 'sym_card_storage.png', label: '卡牌儲備(手牌)' },
  ],
  '內政卡 / 軍工卡 / 通用卡(紫)': [
    { file: 'sym_blue_card.png', label: '內政卡' },
    { file: 'sym_red_card.png', label: '軍工卡' },
    { file: 'sym_purple_card.png', label: '通用卡' },
  ],
  '移除 / 棄置 / 剩餘軍工卡': [
    { file: 'sym_trash_x.png', label: '移除(X)' },
    { file: 'sym_discard_bin.png', label: '棄置' },
    { file: 'sym_remaining.png', label: '剩餘' },
  ],
  '公共計分卡 / 完結競逐卡 / 創傷 / 腐敗傲慢卡 / 棄置視為打出': [
    { file: 'sym_public_card.png', label: '公共卡' },
    { file: 'sym_podium.png', label: '完結競逐' },
    { file: 'sym_scar.png', label: '創傷' },
    { file: 'sym_corruption_13.png', label: '13*危機' },
    { file: 'sym_orange_bang.png', label: '棄置觸發' },
  ],
  '抽到時打出 / 副行動打出 / 戰術': [
    { file: 'sym_trigger_plus.png', label: '抽到打出' },
    { file: 'sym_trigger_zap.png', label: '副行動' },
    { file: 'sym_trigger_tact.png', label: '戰術' },
  ],
  '產出提升 / 設置永久產出 / 設置立即觸發 / 每輪一次副行動 / 常駐 / 時代或結束計分': [
    { file: 'sym_green_up.png', label: '產出' },
    { file: 'sym_perm_up.png', label: '永久產出' },
    { file: 'sym_trigger_zap.png', label: '設置觸發' },
    { file: 'sym_round_act.png', label: '每輪行動' },
    { file: 'sym_inf.png', label: '常駐' },
    { file: 'sym_hourglass.png', label: '沙漏計分' },
  ],
  '非戰鬥傷害 / 建築非戰鬥傷害(修繕債務) / 阻擋非戰鬥傷害 / 可進階 / 城市不可同地形': [
    { file: 'sym_droplet.png', label: '非戰傷' },
    { file: 'sym_bldg_dmg.png', label: '建築傷害' },
    { file: 'sym_block_dmg.png', label: '阻擋傷害' },
    { file: 'sym_promote.png', label: '可進階' },
    { file: 'sym_city_x_city.png', label: '城X城' },
  ],
  '城邦總和戰鬥力（城市＋所屬單位）': [{ file: 'sym_cs_power.png', label: '城邦戰力' }],
};

const TAG_LEGEND_ITEMS = [
  { tag: '農業', role: '主標誌（勝利候選）' },
  { tag: '商業', role: '主標誌（勝利候選）' },
  { tag: '科技', role: '主標誌（勝利候選）' },
  { tag: '軍略', role: '主標誌（勝利候選）' },
  { tag: '單位', role: '主標誌（勝利候選）' },
  { tag: '建築', role: '主標誌（勝利候選）' },
  { tag: '文化', role: '擴展/計分常用標誌' },
  { tag: '奇觀', role: '獨立放置於地形' },
  { tag: '貿易品', role: '貿易品類型' },
  { tag: '偉人', role: '單位細分：破壞移出遊戲' },
  { tag: '城市', role: '不可與他城同地形' },
  { tag: '步兵', role: '兵種（進階檢查）' },
  { tag: '弓兵', role: '兵種（進階檢查）' },
  { tag: '騎兵', role: '兵種（進階檢查）' },
  { tag: '攻城單位', role: '兵種（進階檢查）' },
];

export const BoardReference: React.FC<{ data: BoardRulesData }> = ({ data }) => {
  return (
    <div className="space-y-8">
      {/* Interactive Player Board & Battle Sequence */}
      <InteractivePlayerBoard />

      {/* Visual Tag Gallery from PDF */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-1 text-lg font-extrabold text-slate-900">
          卡牌標誌一覽（PDF 原圖圓章）
        </h2>
        <p className="mb-4 text-xs text-slate-600">
          圖板左側 6 個主標誌（農業、商業、科技、軍略、單位、建築）於開局隨機抽選為本局「勝利標誌」。
        </p>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
          {TAG_LEGEND_ITEMS.map(({ tag, role }) => (
            <div
              key={tag}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            >
              <TagIcon tag={tag} size={34} />
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold text-slate-900">{tag}</div>
                <div className="truncate text-[10px] text-slate-500">{role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Symbol Legend */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-1 text-lg font-extrabold text-slate-900">
          V8.5 符號圖例與優先規則對照表
        </h2>
        <p className="mb-4 text-xs text-slate-600">
          核心原則：當卡牌「符號」與下方「舊文字」發生矛盾或舊文字遭截斷時，一律以符號為準；色盲輔助圓點位置為 上=內政、下=軍工、右=任選。
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b-2 border-slate-300 bg-slate-900 text-white">
                <th className="px-3 py-2">分類</th>
                <th className="px-3 py-2 min-w-[140px]">符號圖示（PDF 原圖）</th>
                <th className="px-3 py-2">符號外觀 / 圓點</th>
                <th className="px-3 py-2">標準名稱</th>
                <th className="px-3 py-2">規則說明</th>
                <th className="px-3 py-2">舊文字常見誤植提醒</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.legend.map((row, idx) => {
                const icons = SYMBOL_ICONS_BY_NAME[row.name] || [];
                return (
                  <tr key={idx} className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                    <td className="px-3 py-2 font-bold text-slate-800 whitespace-nowrap">{row.group}</td>
                    <td className="px-3 py-2">
                      {icons.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {icons.map((ic) => (
                            <div
                              key={ic.file + ic.label}
                              className="inline-flex flex-col items-center rounded border border-slate-200 bg-white p-1 shadow-2xs"
                              title={ic.label}
                            >
                              <img
                                src={`${BASE}icons/symbols/${ic.file}`}
                                alt={ic.label}
                                className="h-7 w-auto max-w-[68px] object-contain"
                                loading="lazy"
                              />
                              <span className="mt-0.5 text-[9px] font-semibold text-slate-500 leading-none">
                                {ic.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 text-slate-700">{row.appearance}</td>
                    <td className="px-3 py-2 font-bold text-blue-900 whitespace-nowrap">{row.name}</td>
                    <td className="px-3 py-2 leading-relaxed text-slate-800">{row.rule}</td>
                    <td className="px-3 py-2 text-amber-900">{row.note}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Player Board, Battle Sequence, Rewards */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-4 text-lg font-extrabold text-slate-900">
          玩家圖板（8.5）、戰鬥程序、時代完結流程與獎勵階段
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b-2 border-slate-300 bg-slate-900 text-white">
                <th className="px-3 py-2">來源</th>
                <th className="px-3 py-2">區塊</th>
                <th className="px-3 py-2">項目 / 選項</th>
                <th className="px-3 py-2">觸發 / 門檻</th>
                <th className="px-3 py-2">內容</th>
                <th className="px-3 py-2">V8.5 更新 / 備註</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.board.map((row, idx) => (
                <tr key={idx} className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                  <td className="px-3 py-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                    {row.source}
                  </td>
                  <td className="px-3 py-2 font-semibold text-slate-700 whitespace-nowrap">{row.section}</td>
                  <td className="px-3 py-2 font-bold text-slate-900">{row.item}</td>
                  <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{row.trigger}</td>
                  <td className="px-3 py-2 whitespace-pre-line leading-relaxed text-slate-800">
                    {row.content}
                  </td>
                  <td className="px-3 py-2 text-emerald-900">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
