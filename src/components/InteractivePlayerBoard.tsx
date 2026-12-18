import React, { useState } from 'react';
import { Eye, Sparkles, Info } from 'lucide-react';

interface BoardHotspot {
  id: string;
  section: string;
  title: string;
  badge?: string;
  isV85Updated?: boolean;
  description: string;
  // Percentage coordinates relative to upright player_board_v85.webp (1964x1407)
  left: number;
  top: number;
  width: number;
  height: number;
  z?: number;
}

const BOARD_HOTSPOTS: BoardHotspot[] = [
  // Header & Main Tags
  {
    id: 'main_tags',
    section: '主標誌列',
    title: '8 種遊戲標誌（前 6 項參與勝利標誌抽選）',
    badge: '開局抽選',
    left: 10.5,
    top: 12.8,
    width: 28,
    height: 6.2,
    description:
      '由左至右為：農業、商業、科技、軍略、單位、建築、文化、奇觀。每局遊戲開始前從前 6 種「主標誌」中隨機抽選 1 種作為本局勝利標誌（文化與奇觀不作為勝利標誌）。',
  },
  {
    id: 'legend_markers',
    section: '圖板圖例',
    title: '紅色倒三角 (起始格) 與紅色星號 (每局遊戲一次)',
    left: 19,
    top: 20,
    width: 20,
    height: 4.5,
    description:
      '紅色倒三角代表遊戲開局時各軌道方塊的預設起始數值；紅色星號 (*) 代表該格觸發的一次性獎勵／懲罰，每位玩家整局遊戲最多僅能觸發一次。',
  },

  // Left Production Tracks
  {
    id: 'prod_civil_10',
    section: '帝國收入軌（內政點）',
    title: '內政點產出 10* 格獎勵：+1 貿易等級',
    badge: '每局一次 *',
    left: 35.5,
    top: 25.5,
    width: 5.2,
    height: 9,
    z: 20,
    description: '當你的內政點每輪產出達到 10 或以上時，立即獲得 +1 貿易等級（每局遊戲限一次）。',
  },
  {
    id: 'prod_civil',
    section: '帝國收入軌',
    title: '內政點產出軌（1–10、20、30）',
    badge: '起始 1',
    left: 3.5,
    top: 25.5,
    width: 42.5,
    height: 9,
    description:
      '記錄每輪生產階段獲得的內政點（藍色六邊形，點在上）。開局預設為 1；圖板延伸標示至 30（實際產出無上限、最低為 0）。第 10* 格獎勵為 +1 貿易等級。',
  },
  {
    id: 'prod_mil_10',
    section: '帝國收入軌（軍工點）',
    title: '軍工點產出 10* 格獎勵：移除 1 張卡 (X卡)',
    badge: '每局一次 *',
    left: 35.5,
    top: 36.2,
    width: 5.2,
    height: 9,
    z: 20,
    description: '當你的軍工點每輪產出達到 10 或以上時，立即從手牌/棄牌堆移除 1 張卡（移出遊戲，每局限一次）。',
  },
  {
    id: 'prod_mil',
    section: '帝國收入軌',
    title: '軍工點產出軌（1–10、20、30）',
    badge: '起始 1',
    left: 3.5,
    top: 36.2,
    width: 42.5,
    height: 9,
    description:
      '記錄每輪生產階段獲得的軍工點（紅色六邊形，點在下）。開局預設為 1；圖板延伸標示至 30（實際產出無上限、最低為 0）。第 10* 格獎勵為移除 1 張卡。',
  },
  {
    id: 'prod_cmd_5',
    section: '帝國收入軌（號令點）',
    title: '號令點產出 5* 格獎勵：+1 內政卡抽牌產出',
    badge: '每局一次 * · V8.5新增',
    isV85Updated: true,
    left: 16.5,
    top: 49.2,
    width: 4.5,
    height: 9.2,
    z: 20,
    description: 'V8.5 新增里程碑：當你的號令點每輪產出達到 5 或以上時，立即獲得 +1 內政卡抽牌產出（綠↑藍卡 1）。',
  },
  {
    id: 'prod_cmd_10',
    section: '帝國收入軌（號令點）',
    title: '號令點產出 10 格獎勵：每輪一次重置 1 個單位',
    badge: '每輪一次副行動（非 *）',
    left: 35.5,
    top: 49.2,
    width: 5.2,
    height: 9.2,
    z: 20,
    description: '當你的號令點每輪產出達到 10 或以上時，解鎖每輪一次副行動：重置 1 個你場上的單位（可每輪重複使用，並非每局一次）。',
  },
  {
    id: 'prod_cmd',
    section: '帝國收入軌',
    title: '號令點產出軌（1–10、20、30）',
    badge: 'V8.5 更新至 30',
    isV85Updated: true,
    left: 3.5,
    top: 49.2,
    width: 42.5,
    height: 9.2,
    description:
      '記錄每輪產出的號令點（黑色棋子；無上限）。V8.5 於第 5* 格新增「+1 內政卡產出」，第 10 格為「每輪一次副行動：重置 1 單位」，圖板標示至 30。',
  },
  {
    id: 'prod_vp_10',
    section: '帝國收入軌（VP）',
    title: 'VP 產出 10* 格獎勵：拿取 1 張公共計分卡',
    badge: '每局一次 *',
    left: 35.5,
    top: 59.8,
    width: 5.2,
    height: 9.2,
    z: 20,
    description:
      '當你的每輪 VP 產出達到 10 或以上時，立即免費拿取 1 張當前時代的「公共計分卡」（經濟強權／文化之巔／烏托邦，頁 32）。',
  },
  {
    id: 'prod_vp',
    section: '帝國收入軌',
    title: 'VP（分數）產出軌（1–10、20、30）',
    badge: 'V8.5 更新至 30',
    isV85Updated: true,
    left: 3.5,
    top: 59.8,
    width: 42.5,
    height: 9.2,
    description:
      '記錄每輪生產階段獲得的 VP（紫色桂冠菱形）。第 10* 格獎勵為立即拿取 1 張公共計分卡；V8.5 上限延伸標示至 30。',
  },
  {
    id: 'draw_civil_7',
    section: '帝國收入軌（內政抽牌）',
    title: '內政卡抽牌 7* 格：-1 任選點產出',
    badge: '每局一次 *',
    left: 24.4,
    top: 73.5,
    width: 4.4,
    height: 9.2,
    z: 20,
    description: '當內政卡抽牌數達到 7 或以上時，須選擇內政點或軍工點產出 -1（每局遊戲僅觸發一次）。',
  },
  {
    id: 'draw_civil',
    section: '帝國收入軌',
    title: '內政卡抽牌產出軌（1–10）',
    badge: '起始 4 張',
    left: 3.5,
    top: 73.5,
    width: 42.5,
    height: 9.2,
    description:
      '決定每輪開始從內政牌庫抽取的手牌數量。開局預設為 4 張（部分文明如威尼斯／新亞述有開局調整）。達 7* 格時 -1 任選點產出。',
  },
  {
    id: 'draw_mil_7',
    section: '帝國收入軌（軍工抽牌）',
    title: '軍工卡抽牌 7* 格：-1 任選點產出',
    badge: '每局一次 *',
    left: 24.4,
    top: 84.5,
    width: 4.4,
    height: 9.5,
    z: 20,
    description: '當軍工卡抽牌數達到 7 或以上時，須選擇內政點或軍工點產出 -1（每局遊戲僅觸發一次）。',
  },
  {
    id: 'draw_mil',
    section: '帝國收入軌',
    title: '軍工卡抽牌產出軌（1–10）',
    badge: '起始 4 張',
    left: 3.5,
    top: 84.5,
    width: 42.5,
    height: 9.5,
    description:
      '決定每輪開始從軍工牌庫抽取的手牌數量。開局預設為 4 張。達 7* 格時 -1 任選點產出。',
  },

  // Top-Right Trade Track Spaces
  {
    id: 'trade_1',
    section: '貿易等級軌',
    title: '貿易 Lv.1：3:1 互換 ／ 隊內貿易交換 1',
    left: 52.3,
    top: 6,
    width: 5.1,
    height: 12.5,
    description: '使用「貿易」副行動時，可用 3:1 比例互換內政點與軍工點；進行隊內貿易時可交換 1 點資源。',
  },
  {
    id: 'trade_2',
    section: '貿易等級軌',
    title: '貿易 Lv.2：可使用號令點貿易',
    left: 57.5,
    top: 6,
    width: 4.9,
    height: 12.5,
    description: '解鎖以「號令點（黑色棋子）」參與貿易兌換。',
  },
  {
    id: 'trade_3',
    section: '貿易等級軌',
    title: '貿易 Lv.3：貿易輸入可混合點數 ／ 隊內交換 +2',
    left: 62.5,
    top: 6,
    width: 4.9,
    height: 12.5,
    description: '使用「貿易副行動」時可混合不同點數作為貿易輸入（例如 2 軍工＋1 號令→1 內政）；單卡拿取或設置費用仍不可混合。隊內貿易交換上限 +2。',
  },
  {
    id: 'trade_4',
    section: '貿易等級軌',
    title: '貿易 Lv.4：2:1 貿易比例',
    left: 67.5,
    top: 6,
    width: 4.9,
    height: 12.5,
    description: '內政點與軍工點之間貿易比例提升為 2:1。',
  },
  {
    id: 'trade_5',
    section: '貿易等級軌',
    title: '貿易 Lv.5*：抽 2 張內政卡 ／ 手牌 1⇄1 互換',
    badge: '每局一次 *',
    left: 72.5,
    top: 6,
    width: 5.2,
    height: 13.5,
    description:
      '到達第 5* 格立即抽取 2 張內政卡（每局一次）；5–6 格下方圖示為副行動貿易時可以 1 張任選卡交換 1 張任選卡。',
  },
  {
    id: 'trade_6',
    section: '貿易等級軌',
    title: '貿易 Lv.6：棄 1 張任選卡換 1 任選點',
    left: 77.7,
    top: 6,
    width: 4.8,
    height: 13.5,
    description: '可棄置 1 張任選卡（紫卡點在右，內政或軍工卡）來獲得 1 點任選點（內政或軍工點）。',
  },
  {
    id: 'trade_7',
    section: '貿易等級軌',
    title: '貿易 Lv.7：內政點 = 軍工點 (1:1)',
    left: 82.6,
    top: 6,
    width: 4.8,
    height: 12.5,
    description: '內政點與軍工點之間達成 1:1 等價貿易兌換。',
  },
  {
    id: 'trade_8',
    section: '貿易等級軌',
    title: '貿易 Lv.8：1 號令點換 1 任選點 ／ 交換 +3',
    left: 87.5,
    top: 6,
    width: 5.2,
    height: 12.5,
    description: '可用 1 號令點換取 1 點任選點（換入號令點仍為 2:1）；隊內貿易交換能力 +3。',
  },
  {
    id: 'trade_end',
    section: '貿易等級軌（終局）',
    title: '貿易等級滿級（結束）：獲得 10 VP',
    badge: '遊戲結束計分',
    left: 94.5,
    top: 4.5,
    width: 4.8,
    height: 13.5,
    description: '遊戲結束計分時，若貿易等級達到此終點格，額外獲得 10 VP。',
  },

  // Storage & Wonder Track
  {
    id: 'storage_3',
    section: '儲備等級軌',
    title: '儲備 Lv.3：+1 卡牌儲備（手牌儲存 +1）',
    badge: '棕色屋內含紫卡圖示',
    left: 60.2,
    top: 24.5,
    width: 3.8,
    height: 10.2,
    z: 20,
    description:
      '注意此格為棕色屋子內含紫色卡牌「1」（並非資源儲備等級）：到達此格後，每輪結束可跨輪保留的手牌數量上限（卡牌儲備）永久 +1。',
  },
  {
    id: 'storage_4',
    section: '儲備等級軌',
    title: '儲備 Lv.4*：+1 號令點產出',
    badge: '每局一次 * · V8.5新增',
    isV85Updated: true,
    left: 64.1,
    top: 24.5,
    width: 3.7,
    height: 10.2,
    z: 20,
    description: 'V8.5 新增里程碑：到達第 4* 格時，立即獲得 +1 號令點產出（每局限一次）。',
  },
  {
    id: 'storage_5',
    section: '儲備等級軌',
    title: '儲備 Lv.5*：抽 2 張軍工卡',
    badge: '每局一次 *',
    left: 67.9,
    top: 24.5,
    width: 3.8,
    height: 10.2,
    z: 20,
    description: '到達第 5* 格時，立即從軍工牌庫抽取 2 張軍工卡（每局遊戲限一次）。',
  },
  {
    id: 'storage_6',
    section: '儲備等級軌',
    title: '儲備 Lv.6*：屯兵上限 +1',
    badge: '每局一次 *',
    left: 71.8,
    top: 24.5,
    width: 3.7,
    height: 10.2,
    z: 20,
    description: '到達第 6* 格時，你的據點／城市屯兵上限永久 +1（黑色旗幟 +1）。',
  },
  {
    id: 'storage_7',
    section: '儲備等級軌',
    title: '儲備 Lv.7：+1 常駐防禦力',
    left: 75.6,
    top: 24.5,
    width: 3.8,
    height: 10.2,
    z: 20,
    description: '你在戰鬥中的防禦力常駐 +1（黑色盾牌 +1）。',
  },
  {
    id: 'storage_8',
    section: '儲備等級軌',
    title: '儲備 Lv.8*：+1 號令點產出',
    badge: '每局一次 * · V8.5調整',
    isV85Updated: true,
    left: 79.5,
    top: 24.5,
    width: 3.8,
    height: 10.2,
    z: 20,
    description: 'V8.5 平衡調整：到達第 8* 格獲得「+1 號令點產出」（原 V8.0.1 為 +2）。',
  },
  {
    id: 'storage_9',
    section: '儲備等級軌',
    title: '儲備 Lv.9：+1 常駐防禦力',
    left: 83.4,
    top: 24.5,
    width: 3.8,
    height: 10.2,
    z: 20,
    description: '你在戰鬥中的防禦力再常駐 +1（累計與 Lv.7 疊加）。',
  },
  {
    id: 'storage_10',
    section: '儲備等級軌',
    title: '儲備 Lv.10（滿級；20/30 專屬奇觀進度）',
    left: 88.5,
    top: 24.5,
    width: 7.2,
    height: 10.2,
    z: 20,
    description:
      '到達 10 格即達儲備滿級，常駐獲得 +2 攻擊力（攻防皆適用）；最右側 20 / 30 格專屬於下方的奇觀建造進度軌，非儲備等級。',
  },
  {
    id: 'storage_end',
    section: '儲備等級軌（終局）',
    title: '儲備等級滿級（結束）：獲得 10 VP',
    badge: '遊戲結束計分',
    left: 95.8,
    top: 21.5,
    width: 3.8,
    height: 13.5,
    z: 20,
    description: '遊戲結束計分時，若儲備等級達到滿級終點，額外獲得 10 VP。',
  },
  {
    id: 'wonder_track',
    section: '奇觀建造進度軌',
    title: '奇觀進度標記（共用 1–30 軌道）',
    left: 47.2,
    top: 35.5,
    width: 49,
    height: 9.8,
    description:
      '使用副行動「4.建造奇觀」投入任選點推進方塊（可分次累計、可混合內政與軍工點）。當進度等於該奇觀費用時即完成建造，可置於擁奇觀欄位的地形或首都。',
  },

  // Action lists & Sudden End
  {
    id: 'minor_actions',
    section: '行動清單',
    title: '副行動（回合內任意次數與順序）',
    left: 52.5,
    top: 46.2,
    width: 14.5,
    height: 12,
    description:
      '輪到你的回合時，於執行 1 個主行動前後可執行任意個副行動：1.打出卡（⚡） 2.貿易 3.使用已設置行動（方塊↓） 4.建造奇觀 5.隊內貿易（一輪每隊一次）。',
  },
  {
    id: 'main_actions',
    section: '行動清單',
    title: '主行動（每次輪流選 1 項執行）',
    left: 52.5,
    top: 58.5,
    width: 14.5,
    height: 14.2,
    description:
      '每次輪到你必須執行 1 個主行動：1.拿取卡 2.設置卡（付左上費用） 3.設置奇觀 4.調遣單位 5.跳過（宣告本輪退出）。當全部玩家皆跳過後結束本輪。',
  },
  {
    id: 'sudden_end',
    section: '終局觸發',
    title: '中途完結條件（時代 II 起觸發）',
    badge: '8 / 15 / 20 VP',
    left: 67.2,
    top: 46.2,
    width: 31,
    height: 17.8,
    description:
      '由時代 II 起每局至多觸發一次中途完結（當前玩家完成回合後，未跳過玩家再輪替最後一回合並跳過清理直進結算）：(1) 攻陷 1 名玩家的首都（時代 II 得 8 VP／時代 III 得 15 VP）；(2) 即時檢查「勝利標誌」比其他敵方玩家合計多 6/5/4 個或以上（2/3/4 人遊戲，2v2 團隊則為隊伍合計領先 6+；時代 II 得 15 VP／時代 III 得 20 VP）。',
  },
  {
    id: 'deploy_units',
    section: '調遣規則',
    title: '調遣單位（移動＋進攻／急行軍）',
    left: 67.2,
    top: 64.5,
    width: 31,
    height: 9,
    description:
      '執行主行動「4.調遣單位」時可先依單位移速移動，然後二選一：1.進攻鄰近目標（進入「戰鬥程序」）；或 2.急行軍（再多移動一格，但不能跨越敵方旗幟所在位置）。',
  },

  // Bottom-Right Current Resources & 13* Corruption / Arrogance
  {
    id: 'res_civil_13',
    section: '當前資源軌（內政點）',
    title: '第 13* 格：拿取危機卡《腐敗及土地兼併》',
    badge: '警告 · 每局一次 *',
    left: 58.6,
    top: 74.5,
    width: 4.8,
    height: 10.2,
    z: 20,
    description:
      '當你的當前持有內政點達到 13 或以上時，立即強制拿取 1 張特殊危機卡《腐敗及土地兼併》（EMP-179）進入牌庫（每局遊戲限觸發一次）。',
  },
  {
    id: 'res_civil',
    section: '當前資源軌',
    title: '當前內政點（上軌：0、1–10、20、30）',
    badge: '第6格為藍六邊形標記',
    left: 47.5,
    top: 74.5,
    width: 49.5,
    height: 10.2,
    description:
      '標記目前手頭持有的內政點數（第 6 格印有藍色六邊形點在上作為色覺識別）。注意累積達 13* 時將觸發《腐敗及土地兼併》。',
  },
  {
    id: 'res_mil_13',
    section: '當前資源軌（軍工點）',
    title: '第 13* 格：拿取危機卡《帝國的傲慢》',
    badge: '警告 · 每局一次 *',
    left: 58.6,
    top: 85.2,
    width: 4.8,
    height: 10.2,
    z: 20,
    description:
      '當你的當前持有軍工點達到 13 或以上時，立即強制拿取 1 張特殊危機卡《帝國的傲慢》（EMP-177）進入牌庫（每局遊戲限觸發一次）。',
  },
  {
    id: 'res_mil',
    section: '當前資源軌',
    title: '當前軍工點（下軌：0、1–10、20、30）',
    badge: '第6格為紅六邊形標記',
    left: 47.5,
    top: 85.2,
    width: 49.5,
    height: 10.2,
    description:
      '標記目前手頭持有的軍工點數（第 6 格印有紅色六邊形點在下作為色覺識別）。注意累積達 13* 時將觸發《帝國的傲慢》。',
  },
];

export const InteractivePlayerBoard: React.FC = () => {
  const [hovered, setHovered] = useState<BoardHotspot | null>(null);
  const [pinned, setPinned] = useState<BoardHotspot | null>(null);
  const [showGuides, setShowGuides] = useState<boolean>(false);
  const [cursorPct, setCursorPct] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  const active = hovered || pinned;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setCursorPct({ x, y });
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            V8.5 互動式玩家圖板（游標懸停各區塊顯示即時說明）
          </h2>
          <p className="text-xs text-slate-600">
            將滑鼠移至圖板上的任一軌道、星號里程碑 (*)、行動框或中途完結區即可於浮動視窗檢視詳細規則；點擊可釘選。
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowGuides(!showGuides)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
            showGuides
              ? 'border-blue-600 bg-blue-600 text-white'
              : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          {showGuides ? '隱藏熱區框線' : '顯示所有可互動區域'}
        </button>
      </div>

      {/* Interactive Image Stage */}
      <div
        className="relative mx-auto w-full select-none overflow-hidden rounded-xl border-2 border-slate-800 bg-slate-900 shadow-lg"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHovered(null)}
      >
        <img
          src="./board/player_board_v85.webp"
          alt="EMPIRE V8.5 玩家圖板"
          className="block h-auto w-full"
          draggable={false}
        />

        {/* Hotspot overlays */}
        {BOARD_HOTSPOTS.map((spot) => {
          const isCurrent = active?.id === spot.id;
          return (
            <button
              key={spot.id}
              type="button"
              onMouseEnter={() => setHovered(spot)}
              onClick={() => setPinned((cur) => (cur?.id === spot.id ? null : spot))}
              aria-label={spot.title}
              style={{
                left: `${spot.left}%`,
                top: `${spot.top}%`,
                width: `${spot.width}%`,
                height: `${spot.height}%`,
                zIndex: spot.z ?? 10,
              }}
              className={`absolute cursor-pointer rounded transition-all duration-100 focus:outline-none ${
                isCurrent
                  ? 'border-2 border-amber-400 bg-amber-300/25 shadow-[0_0_0_2px_rgba(15,23,42,0.5)]'
                  : showGuides
                    ? 'border border-dashed border-sky-300/80 bg-sky-400/10 hover:bg-amber-300/20'
                    : 'border border-transparent hover:border-amber-300/80 hover:bg-amber-300/15'
              }`}
            />
          );
        })}

        {/* Floating Cursor-Following Pop-up Box (Desktop hover) */}
        {hovered && (
          <div
            style={{
              left: cursorPct.x > 60 ? undefined : `calc(${Math.min(cursorPct.x + 1.8, 72)}% )`,
              right: cursorPct.x > 60 ? `calc(${Math.min(100 - cursorPct.x + 1.8, 72)}%)` : undefined,
              top: cursorPct.y > 68 ? undefined : `calc(${Math.min(cursorPct.y + 2, 74)}%)`,
              bottom: cursorPct.y > 68 ? `calc(${Math.min(100 - cursorPct.y + 2, 74)}%)` : undefined,
            }}
            className="pointer-events-none absolute z-30 hidden w-80 max-w-[90vw] rounded-xl border border-amber-400/80 bg-slate-900/95 p-3.5 text-white shadow-2xl backdrop-blur-sm md:block"
          >
            <div className="mb-1 flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {hovered.section}
              </span>
              {hovered.badge && (
                <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 ring-1 ring-amber-400/40">
                  {hovered.badge}
                </span>
              )}
              {hovered.isV85Updated && (
                <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  <Sparkles className="h-2.5 w-2.5" /> V8.5
                </span>
              )}
            </div>
            <h3 className="text-sm font-extrabold text-amber-300">{hovered.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-100">{hovered.description}</p>
          </div>
        )}
      </div>

      {/* Pinned / Mobile Info Box below board */}
      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
        {active ? (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-white">
                  {active.section}
                </span>
                <span className="text-sm font-extrabold text-slate-900">{active.title}</span>
                {active.badge && (
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    {active.badge}
                  </span>
                )}
              </div>
              {pinned && (
                <button
                  type="button"
                  onClick={() => setPinned(null)}
                  className="text-[11px] font-semibold text-blue-700 hover:underline"
                >
                  取消釘選
                </button>
              )}
            </div>
            <p className="leading-relaxed text-slate-700">{active.description}</p>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-slate-500">
            <Info className="h-4 w-4 shrink-0 text-blue-600" />
            <span>
              提示：將游標移到上方 V8.5 玩家圖板的任一軌道、星號 (*) 或文字方塊上，即可查看對應數值與規則說明。
            </span>
          </div>
        )}
      </div>

      {/* Page 2: Battle Sequence & Age-End Flows image */}
      <div className="mt-6 border-t border-slate-200 pt-5">
        <h3 className="mb-2 text-sm font-extrabold text-slate-900">
          V8.5 戰鬥程序、時代 I–II 完結與時代 III／中途完結流程原圖（獨立 PDF 第 2 頁）
        </h3>
        <div className="mx-auto max-w-2xl overflow-hidden rounded-xl border border-slate-300 bg-slate-100 shadow-xs">
          <img
            src="./board/battle_sequence_v85.webp"
            alt="EMPIRE V8.5 戰鬥與完結流程"
            className="block h-auto w-full"
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
};
