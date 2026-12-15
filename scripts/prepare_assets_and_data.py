import hashlib
import json
import os
import re
import openpyxl
from PIL import Image
import zhconv

XLSX_PATH = r"c:\Users\Sage X Labyrinth\Documents\Empire\Empire_V8.5_Cards.xlsx"
RAW85_DIR = r"C:\Users\Sage X Labyrinth\.gemini\antigravity\brain\a2bc93e6-6813-482d-ae90-c498a9b15e48\scratch\raw85"
V75_P37_PATH = r"C:\Users\Sage X Labyrinth\.gemini\antigravity\brain\a2bc93e6-6813-482d-ae90-c498a9b15e48\scratch\v75\v75_p37_300dpi.png"
V75_P42_PATH = r"C:\Users\Sage X Labyrinth\.gemini\antigravity\brain\a2bc93e6-6813-482d-ae90-c498a9b15e48\scratch\v75\v75_p42_300dpi.png"
WEB_DIR = r"c:\Users\Sage X Labyrinth\Documents\Empire\empire-web"
REF_DIR = os.path.join(WEB_DIR, "public", "cards_ref")
ART_DIR = os.path.join(WEB_DIR, "public", "cards_art")
DATA_DIR = os.path.join(WEB_DIR, "src", "data")

os.makedirs(REF_DIR, exist_ok=True)
os.makedirs(ART_DIR, exist_ok=True)
os.makedirs(DATA_DIR, exist_ok=True)

_PAGE_CACHE = {}


def get_page_img(pg: int) -> Image.Image:
    if pg not in _PAGE_CACHE:
        _PAGE_CACHE[pg] = Image.open(os.path.join(RAW85_DIR, f"p{pg:02d}.png")).convert("RGB")
    return _PAGE_CACHE[pg]


def get_card_bboxes(pg: int, slot: str, category: str):
    """Return (full_bbox, art_bbox) in 300-DPI page coordinates."""
    s = str(slot).strip()

    # Special layouts on Civ pages 51, 53, 54
    if pg == 51 and s.startswith("r1_c3"):
        full = (1540, 363, 2678, 1175)  # 羅斯森林
        art = (1560, 380, 2658, 860)
        return full, art
    if pg == 54 and s.startswith("r2"):
        full = (248, 1398, 1292, 2142)  # 鴨綠江山地
        art = (265, 1415, 1275, 1875)
        return full, art

    # Wonders (55..60): 2x3 landscape
    if 55 <= pg <= 60:
        m = re.match(r"r(\d+)_c(\d+)", s)
        r, c = int(m.group(1)) - 1, int(m.group(2)) - 1
        x1, y1 = 189 + c * 1044, 124 + r * 744
        full = (x1, y1, x1 + 1044, y1 + 744)
        art = (x1 + 18, y1 + 18, x1 + 1026, y1 + 405)
        return full, art

    # Terrains (68..71): 3x3 landscape
    if 68 <= pg <= 71:
        m = re.match(r"r(\d+)_c(\d+)", s)
        r, c = int(m.group(1)) - 1, int(m.group(2)) - 1
        x1, y1 = 189 + c * 1044, 124 + r * 744
        full = (x1, y1, x1 + 1044, y1 + 744)
        art = (x1 + 18, y1 + 18, x1 + 1026, y1 + 475)
        return full, art

    # City-States (61..67)
    if 61 <= pg <= 67:
        rn = 0 if s.startswith("r1") or s.startswith("row1") else 1
        if pg == 67 and rn == 1:
            if category == "城邦":
                full = (451, 1470, 1495, 2213)
                art = (468, 1488, 1478, 1910)
                return full, art
            else:
                idx = 0 if s.endswith("c2") else 1
                x1 = 1570 + idx * 744
                full = (x1, 1295, x1 + 744, 2338)
                art = (x1 + 18, 1315, x1 + 726, 1875)
                return full, art
        else:
            if category == "城邦":
                y1 = 292 if rn == 0 else 1470
                full = (823, y1, 1867, y1 + 743)
                art = (840, y1 + 18, 1850, y1 + 440)
                return full, art
            else:
                y1 = 142 if rn == 0 else 1295
                full = (1942, y1, 2686, y1 + 1043)
                art = (1960, y1 + 18, 2668, y1 + 580)
                return full, art

    # Standard 4x2 grid (p1..54, p72..77)
    m = re.match(r"r(\d+)_c(\d+)", s)
    r, c = int(m.group(1)) - 1, int(m.group(2)) - 1
    # Civ rows with 1 civ board + 2 exclusives leave column 2 blank (physical cols 1, 3, 4)
    shifted_civ_rows = {
        (38, 1), (38, 2), (39, 1), (39, 2), (40, 1),
        (41, 1), (42, 2), (43, 1), (45, 2),
    }
    if (pg, r + 1) in shifted_civ_rows and c in (1, 2):
        c += 1
    x1, y1 = 248 + c * 744, 248 + r * 1043
    full = (x1, y1, x1 + 744, y1 + 1043)

    if category == "文明":
        art = (x1 + 18, y1 + 18, x1 + 726, y1 + 730)
    elif category == "完結競逐卡":
        art = (x1 + 18, y1 + 18, x1 + 726, y1 + 485)
    elif category == "文明專屬軌":
        art = (x1 + 18, y1 + 18, x1 + 726, y1 + 1025)
    else:
        art = (x1 + 18, y1 + 18, x1 + 726, y1 + 580)
    return full, art


def save_dedup_webp(img: Image.Image, target_dir: str, max_w: int, quality: int, cache: dict) -> str:
    w, h = img.size
    if w > max_w:
        nh = int(h * (max_w / w))
        img = img.resize((max_w, nh), Image.Resampling.LANCZOS)
    raw_bytes = img.tobytes()
    hsh = hashlib.md5(f"{img.size}:{raw_bytes}".encode("latin1", errors="ignore") if False else raw_bytes).hexdigest()[:14]
    if hsh not in cache:
        fname = f"{hsh}.webp"
        img.save(os.path.join(target_dir, fname), format="WEBP", quality=quality, method=6)
        cache[hsh] = fname
    return cache[hsh]


def parse_cost(cost_str: str):
    s = (cost_str or "").strip()
    if not s:
        return None, "none"
    nums = [int(x) for x in re.findall(r"\d+", s)]
    cnum = nums[0] if nums else None
    if "可混合" in s or "累計" in s:
        ctype = "wild_mix"
    elif "不可混合" in s or ("內政" in s and "軍工" in s) or "任選" in s:
        ctype = "wild_nomix"
    elif "內政" in s:
        ctype = "civil"
    elif "軍工" in s:
        ctype = "military"
    else:
        ctype = "other"
    return cnum, ctype


def parse_draw_plus(upper_trigger: str, upper_eff: str):
    if "抽到時打出" not in (upper_trigger or ""):
        return None
    txt = upper_eff or ""
    # Split off conditional clauses ("若...", "每有...", "4+...", "5+...", "6+...", "8+...", "大凶...")
    # Keep unconditional prefix before ';' or '；' unless the whole effect is conditional
    has_condition = bool(re.search(r"(若|每有|每1|每3|\d\+|大凶|大吉)", txt))
    has_cost_or_discard = bool(re.search(r"(棄置\d|支付\d|從手牌移除|移除\d張?卡)", txt))

    parts = re.split(r"[；;。]", txt)
    base_parts = []
    cond_parts = []
    for p in parts:
        p = p.strip()
        if not p:
            continue
        if "此卡從手牌被棄置時視為打出" in p or "取代聚居地" in p:
            continue
        if re.search(r"^(若|每有|每1|每3|每組|\d\+|擁有\d|大凶)", p) or "：獲得" in p or "：" in p:
            cond_parts.append(p)
        else:
            base_parts.append(p)

    base_txt = "；".join(base_parts)
    if "→" in base_txt:
        base_txt = base_txt.split("→", 1)[1]

    def extract_gains(s: str):
        res = {
            "civil": 0, "military": 0, "wild": 0, "command": 0, "vp": 0,
            "debt": 0, "scars": 0, "draw_civil": 0, "draw_military": 0, "draw_wild": 0,
            "trade_level": 0,
        }
        if not s:
            return res
        # Parse payment costs first (including compound "支付2軍工點及2號令點")
        m_pay_blk = re.search(r"支付([^，,。]+)", s)
        if m_pay_blk:
            pb = m_pay_blk.group(1)
            for m in re.finditer(r"(\d+)\s*內政點", pb): res["civil"] -= int(m.group(1))
            for m in re.finditer(r"(\d+)\s*軍工點", pb): res["military"] -= int(m.group(1))
            for m in re.finditer(r"(\d+)\s*號令點", pb): res["command"] -= int(m.group(1))
            for m in re.finditer(r"(\d+)\s*任選點", pb): res["wild"] -= int(m.group(1))
        s_gain = re.sub(r"支付[^，,。]+", "", s)
        # Skip cost-discount text ("費用-1任選點") from resource gain
        s_gain = re.sub(r"費用\s*-\d+\s*(?:內政點|軍工點|任選點)?", "", s_gain)

        for m in re.finditer(r"(\d+)\s*內政點", s_gain):
            res["civil"] += int(m.group(1))
        for m in re.finditer(r"(\d+)\s*軍工點", s_gain):
            res["military"] += int(m.group(1))
        for m in re.finditer(r"(\d+)\s*任選點", s_gain):
            res["wild"] += int(m.group(1))
        for m in re.finditer(r"(\d+)\s*號令點", s_gain):
            res["command"] += int(m.group(1))
        for m in re.finditer(r"(\d+)\s*VP(?!產出)", s_gain):
            res["vp"] += int(m.group(1))
        for m in re.finditer(r"(\d+)\s*(?:張)?債務", s_gain):
            res["debt"] += int(m.group(1))
        for m in re.finditer(r"(\d+)\s*(?:張)?創傷", s_gain):
            res["scars"] += int(m.group(1))

        # Parse draw clause cleanly (supports "抽1張內政卡（...）、1張軍工卡" and "抽1軍工卡及1內政卡")
        for dm in re.finditer(r"抽([^，。；]+)", s_gain):
            dc = dm.group(1)
            for m in re.finditer(r"(\d+)\s*(?:張)?內政卡", dc):
                res["draw_civil"] += int(m.group(1))
            for m in re.finditer(r"(\d+)\s*(?:張)?軍工卡", dc):
                res["draw_military"] += int(m.group(1))
            for m in re.finditer(r"(\d+)\s*(?:張)?(?:任意|任選)卡", dc):
                res["draw_wild"] += int(m.group(1))

        for m in re.finditer(r"\+(\d+)\s*貿易等級", s_gain):
            res["trade_level"] += int(m.group(1))
        return res

    base_gains = extract_gains(base_txt)

    # Extract first conditional bonus example if simple (like 畜牧/穀倉 "若現在為時代I，額外獲得1內政點")
    cond_bonuses = []
    for cp in cond_parts:
        cg = extract_gains(cp)
        cond_bonuses.append({"label": cp, "gains": cg})

    return {
        "base": base_gains,
        "requires_cost_or_discard": has_cost_or_discard,
        "has_condition": has_condition or len(cond_bonuses) > 0,
        "conditionals": cond_bonuses,
        "raw_text": txt,
    }


def main():
    wb = openpyxl.load_workbook(XLSX_PATH, data_only=True)

    # Load V8.5 changelog map by (v85_page, slot, card_name)
    chg_map = {}
    ws_chg = wb["V8.5 變更記錄"]
    for r in range(2, ws_chg.max_row + 1):
        ctype = str(ws_chg.cell(r, 1).value or "")
        p85 = ws_chg.cell(r, 2).value
        p80 = ws_chg.cell(r, 3).value
        slot = str(ws_chg.cell(r, 4).value or "")
        name = str(ws_chg.cell(r, 6).value or "")
        old_name = str(ws_chg.cell(r, 7).value or "")
        summ = str(ws_chg.cell(r, 8).value or "")
        if isinstance(p85, (int, float)):
            chg_map[(int(p85), slot)] = {
                "type": ctype,
                "v80_page": p80,
                "old_name": old_name,
                "summary": summ,
            }

    ref_cache = {}
    art_cache = {}
    cards = []

    for sheet_name, is_exp in [("基本版總表", False), ("擴充 (Expansion)", True)]:
        ws = wb[sheet_name]
        headers = [ws.cell(1, c).value for c in range(1, ws.max_column + 1)]
        for r in range(2, ws.max_row + 1):
            row = {headers[c - 1]: ws.cell(r, c).value for c in range(1, ws.max_column + 1)}
            pg = int(row["PDF頁碼"])
            slot = str(row["版面位置"] or "")
            cat = str(row["類別"] or "")

            if pg == 38 and slot == "r2_c3":
                # V8.5 p.38 r2_c3 misprinted 奇觀之域; source corrected 克麗奧佩特拉的同盟 artwork/ref from V7.5 p.37
                page_im = Image.open(V75_P37_PATH).convert("RGB")
                full_bb = (2480, 1291, 3224, 2334)
                art_bb = (2480 + 18, 1291 + 18, 2480 + 726, 1291 + 650)
            elif pg == 43 and slot == "r1_c3":
                # V8.5 p.43 r1_c3 misprinted 赫梯戰車; source corrected 雅典學派 artwork/ref from V7.5 p.42
                page_im = Image.open(V75_P42_PATH).convert("RGB")
                full_bb = (2480, 248, 3224, 1291)
                art_bb = (2480 + 18, 248 + 18, 2480 + 726, 248 + 640)
            else:
                full_bb, art_bb = get_card_bboxes(pg, slot, cat)
                page_im = get_page_img(pg)
            ref_file = save_dedup_webp(page_im.crop(full_bb), REF_DIR, 440, 84, ref_cache)
            art_file = save_dedup_webp(page_im.crop(art_bb), ART_DIR, 420, 82, art_cache)

            cost_str = str(row["費用"] or "")
            cost_num, cost_type = parse_cost(cost_str)
            tags_str = str(row["標誌 (Tags)"] or "")
            tags_list = [t.strip() for t in re.split(r"[、,，]", tags_str) if t.strip()]

            up_trig = str(row["上半部觸發"] or "")
            up_eff = str(row["上半部效果 (依符號解讀)"] or "")
            set_inc = str(row["設置：產出/立即效果"] or "")
            set_pas = str(row["設置：常駐/每輪副行動"] or "")
            set_sco = str(row["設置：計分/結算效果"] or "")
            promote = str(row["進階符號"] or "")
            diff_note = str(row["圖示與舊文差異備註"] or "")

            trigger_flags = []
            if "抽到時打出" in up_trig:
                trigger_flags.append("draw_plus")
            if "副行動打出" in up_trig:
                trigger_flags.append("upper_subaction")
            if "戰術" in up_trig:
                trigger_flags.append("tactical")
            if "永久產出" in set_inc or "⚡↑" in set_inc:
                trigger_flags.append("set_perm_income")
            if "產出" in set_inc or "貿易等級" in set_inc or "儲備等級" in set_inc:
                trigger_flags.append("set_income")
            if "設置時立即觸發" in set_inc or "設置時立即" in set_inc:
                trigger_flags.append("set_instant")
            if "每輪一次副行動" in set_pas:
                trigger_flags.append("set_round_action")
            if "每時代一次副行動" in set_pas:
                trigger_flags.append("set_age_action")
            if "常駐" in set_pas:
                trigger_flags.append("set_passive")
            if "戰術" in set_pas:
                trigger_flags.append("set_tactical")
            if "時代結束" in set_sco:
                trigger_flags.append("era_scoring")
            if "遊戲結束" in set_sco:
                trigger_flags.append("endgame_scoring")
            if promote:
                trigger_flags.append("promote")

            has_real_diff = bool(
                diff_note
                and diff_note not in ("無差異", "無", "無差異。", "無。")
                and not diff_note.startswith("無差異（")
                and not diff_note.startswith("無差異(")
            )

            # Determine which deck(s) this card can enter for the simulator
            frame = str(row["卡牌框色/屬性"] or "")
            if frame == "內政卡(藍)":
                deck_eligibility = "civil"
            elif frame == "軍工卡(紅)":
                deck_eligibility = "military"
            elif frame == "通用卡(紫)":
                deck_eligibility = "wild"
            elif frame == "特殊危機卡":
                deck_eligibility = "crisis"
            elif frame == "公共卡":
                deck_eligibility = "public"
            else:
                deck_eligibility = "none"

            v85_chg = chg_map.get((pg, slot))

            # Build searchable string & Simplified Chinese search string
            search_trad = " ".join([
                str(row["序號"] or ""),
                str(row["卡牌名稱"] or ""),
                str(row["所屬文明/城邦"] or ""),
                cat,
                str(row["時期/編號"] or ""),
                tags_str,
                up_eff,
                str(row["上半部舊文字 (原文)"] or ""),
                set_inc,
                set_pas,
                set_sco,
                str(row["下半部舊文字 (原文)"] or ""),
                diff_note,
            ])
            search_simp = zhconv.convert(search_trad, "zh-cn")

            cards.append({
                "id": str(row["序號"]),
                "is_expansion": is_exp,
                "pdf_page": pg,
                "slot": slot,
                "category": cat,
                "age_code": str(row["時期/編號"] or ""),
                "card_frame": frame,
                "deck_eligibility": deck_eligibility,
                "affiliation": str(row["所屬文明/城邦"] or ""),
                "card_name": str(row["卡牌名稱"] or ""),
                "cost": cost_str,
                "cost_num": cost_num,
                "cost_type": cost_type,
                "promote_badge": promote,
                "restrictions": str(row["設置限制/條件"] or ""),
                "tags": tags_list,
                "upper_trigger": up_trig,
                "upper_effect": up_eff,
                "upper_old_text": str(row["上半部舊文字 (原文)"] or ""),
                "can_set": str(row["可否設置"]) == "是",
                "set_income": set_inc,
                "set_passive": set_pas,
                "set_scoring": set_sco,
                "set_old_text": str(row["下半部舊文字 (原文)"] or ""),
                "combat_stats": str(row["戰鬥/地形數值"] or ""),
                "destruction_penalty": str(row["破壞懲罰"] or ""),
                "capture_raze": str(row["攻陷/夷平收益"] or ""),
                "diff_note": diff_note,
                "has_real_diff": has_real_diff,
                "trigger_flags": trigger_flags,
                "draw_plus": parse_draw_plus(up_trig, up_eff),
                "v85_change": v85_chg,
                "art_file": art_file,
                "ref_file": ref_file,
                "search_blob": (search_trad + " " + search_simp).lower(),
            })

    with open(os.path.join(DATA_DIR, "cards.json"), "w", encoding="utf-8") as f:
        json.dump(cards, f, ensure_ascii=False, indent=2)

    # Export board_rules.json from 玩家圖板、流程與獎勵 + 總覽與符號圖例
    ws_b = wb["玩家圖板、流程與獎勵"]
    board_rows = []
    for r in range(4, ws_b.max_row + 1):
        board_rows.append({
            "source": str(ws_b.cell(r, 1).value or ""),
            "section": str(ws_b.cell(r, 2).value or ""),
            "item": str(ws_b.cell(r, 3).value or ""),
            "trigger": str(ws_b.cell(r, 4).value or ""),
            "content": str(ws_b.cell(r, 5).value or ""),
            "notes": str(ws_b.cell(r, 6).value or ""),
        })

    ws_o = wb["總覽與符號圖例"]
    legend_rows = []
    in_leg = False
    for r in range(1, ws_o.max_row + 1):
        v1 = str(ws_o.cell(r, 1).value or "")
        if v1 == "符號分類":
            in_leg = True
            continue
        if in_leg and v1:
            legend_rows.append({
                "group": v1,
                "appearance": str(ws_o.cell(r, 2).value or ""),
                "name": str(ws_o.cell(r, 3).value or ""),
                "rule": str(ws_o.cell(r, 4).value or ""),
                "note": str(ws_o.cell(r, 5).value or ""),
            })

    with open(os.path.join(DATA_DIR, "board_rules.json"), "w", encoding="utf-8") as f:
        json.dump({"board": board_rows, "legend": legend_rows}, f, ensure_ascii=False, indent=2)

    print(f"Exported {len(cards)} cards to src/data/cards.json")
    print(f"Unique ref images: {len(ref_cache)}, Unique art images: {len(art_cache)}")
    print(f"Draw+ parsed cards: {sum(1 for c in cards if c['draw_plus'] is not None)}")
    print(f"Board rows: {len(board_rows)}, Legend rows: {len(legend_rows)}")


if __name__ == "__main__":
    main()
