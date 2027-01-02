#!/usr/bin/env python3
"""بيبني youssefjoe-rr/data/bike-values.json (أسعار «بايكك يساوي كام؟») من ملف الإعلانات الخام + بايكات YJ.

  python3 -I tools/build-values.py RAW.json YJ.json OUT.json

RAW.json  ملف الإعلانات الخام (ads: brand, model, year, cc, km, price_egp, url). مابيترفعش على الموقع ولا على الريبو.
YJ.json   بايكات الموقع: [{code, brand, model, year, cc, km, price}] والسعر بالألف.
OUT.json  المدى المحسوب بس: من غير لينكات ولا مدن ولا أي بيانات بياعين.

المدى = p25 لـ p75 لإعلانات نفس الموديل في سنة البايك ±2 (3 أو 4 إعلانات بس؟ من أقلهم لأعلاهم).
أقل من 3 إعلانات، أو المدى واسع أوي = مفيش سعر (الموقع بيقول «منعرفش»).
"""
import collections, json, re, statistics, sys
from urllib.parse import unquote

MIN_ADS, WINDOW, MAX_SPREAD = 3, 2, 1.8
DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")

# الاسم على الموقع ← (السعة، أسماء تانية الناس بتكتبها)
MODELS = {
    "Honda Hornet 600": (600, []),
    "Honda Hornet 919": (919, ["hornet 900"]),
    "Honda CBR 919": (919, ["cbr 900rr", "cbr900", "سي بي ار 900", "fireblade 900"]),
    "Honda CBR600RR": (600, []),
    "Honda CBR600 F4i": (600, ["f4i sport", "اف فور اي"]),
    "Honda CBR1000RR": (1000, ["fireblade", "فاير بليد", "فايربليد"]),
    "Honda CB1000R": (1000, []),
    "Honda VTX 1300": (1300, []),
    "Honda VTX 1800": (1800, []),
    "Honda Shadow 400": (400, []),
    "Honda Shadow 750": (750, []),
    "Honda Steed 400": (400, []),
    "Honda Silver Wing 600": (600, []),
    "Honda Varadero 1000": (1000, []),
    "Kawasaki Z1000": (1000, []),
    "Kawasaki ZX-10R": (1000, []),
    "Suzuki Hayabusa": (1300, ["busa"]),
    "Suzuki Burgman 650": (650, []),
    "Suzuki GSR 600": (600, ["بيبي كينج"]),
    "Suzuki GSX-R 1000": (1000, []),
    "Suzuki GSX-R 600": (600, []),
    "BMW S1000RR": (1000, []),
    "Yamaha T-Max 560": (560, ["تي ماكس", "تيماكس"]),
    "Yamaha R1": (1000, []),
    "Yamaha MT-07": (700, []),
    "Yamaha MT-09": (900, []),
    "Hojan F250": (250, ["haojiang", "هوجان", "هوجين", "اف 250"]),
    "Hojan V250": (250, ["haojiang", "هوجان", "هوجين", "v250 max", "v250 ماكس"]),
    "Hojan TX250": (250, ["haojiang", "هوجان", "هوجين", "تي اكس 250"]),
    "Hojan N-Max 200": (200, ["haojiang", "هوجان", "هوجين", "ان ماكس", "انماكس"]),
    "Keeway RKV 250": (250, ["كي واي", "ار كي في"]),
    "Keeway RKZ 200": (200, ["كي واي", "ار كي زد"]),
    "Keeway Vista 200": (200, ["كي واي", "viesta", "فيستا", "فييستا"]),
    "Keeway Maximus 200": (200, ["كي واي", "maximum", "ماكسيموس"]),
    "Keeway Nexy 200": (200, ["كي واي", "نيكسي"]),
    "Vigorey VR 300": (300, ["فيجورى"]),
    "Bajaj Boxer 150": (150, ["بوكسر", "بچاچ"]),
    "SYM Orbit 2": (150, ["اوربت تو", "اوربيت تو", "سيم"]),
    "SYM NHX": (180, ["سيم", "ان اتش اكس"]),
    "SYM NHT": (180, ["سيم", "ان اتش تي"]),
    "Zontes U155": (155, ["u1", "زنتس", "zontes u1 155"]),
    "Zontes M310": (310, ["زنتس"]),
    "Zontes E368": (368, ["زنتس", "368e"]),
}
# موديلات الناس بتسأل عليها ومفيش إعلانات كفاية: بتظهر في القايمة، والموقع بيقول «منعرفش»
FEW = ["Bajaj Pulsar 150", "Bajaj Pulsar 180", "Benelli 180", "Benelli TNT 250", "BMW R1200GS", "Dayun TX250", "Jieda 300", "Vigorey VR 200", "Honda CB650F", "Honda CBR650R", "Honda CBR1000RR-R",
       "Kawasaki Z650", "Kawasaki ZX-6R", "QJ Motor RKO 150", "TVS Apache 160", "TVS Apache 200", "Yamaha R6", "Zontes G1", "Zontes X150"]


def title_of(url):
    t = unquote(str(url).split("/ad/")[-1])
    return re.sub(r"-ID\d+.*", "", t).replace("-", " ").translate(DIGITS).lower()


def classify(m, t, year, cc):
    """(اسم الموديل, السبب لو اتشال) من عنوان الإعلان نفسه، مش من خانة الموديل بس."""
    if re.search(r"فتيس|قطع غيار|هيكل", t): return None, "قطعة مش بايك"
    if re.search(r"شغل في الموتور", t): return None, "الموتور عطلان"
    has = lambda r: bool(re.search(r, t))
    if m == "F250": return (None, "بايك تاني معروض للبدل") if has(r"\bvlr\b") else ("Hojan F250", "")
    if m == "V250": return "Hojan V250", ""
    if m == "TX250": return (None, "دايون مش هوجن") if has(r"dayun|دايون") else ("Hojan TX250", "")
    if m == "N-Max 200": return "Hojan N-Max 200", ""
    if "RKV" in m: return "Keeway RKV 250", ""
    if m == "RKZ 200": return "Keeway RKZ 200", ""
    if m == "Vista 200": return "Keeway Vista 200", ""
    if m == "Nexy 200": return "Keeway Nexy 200", ""
    if m == "Maximum 200": return (None, "نسخة 3000w مش 200cc") if has(r"3000w") else ("Keeway Maximus 200", "")
    if m == "VR 300": return "Vigorey VR 300", ""
    if m == "Boxer": return ("Bajaj Boxer 150", "") if has(r"boxer|بوكسر") and cc != 180 else (None, "مش بوكسر أو مش واضح")
    if m == "Orbit": return "SYM Orbit 2", ""
    if m in ("NHX", "NHT"): return "SYM " + m, ""
    if m == "Zontes":
        if has(r"\bu ?1") and cc != 200: return "Zontes U155", ""
        if has(r"m ?310|310 ?m|٣١٠m"): return "Zontes M310", ""
        if has(r"e ?368|368 ?e"): return "Zontes E368", ""
        return None, "زونتس موديل إعلاناته قليلة"
    if m.startswith("VTX"): return ("Honda VTX 1800" if has(r"1800") or (cc == 1800 and not has(r"1300")) else "Honda VTX 1300"), ""
    if "Shadow" in m:
        if has(r"1100"): return None, "شادو 1100"
        if has(r"400"): return "Honda Shadow 400", ""
        if has(r"600"): return None, "شادو 600"
        return "Honda Shadow 750", ""
    if "Hornet 919" in m:
        if has(r"cbr|fire") or (year or 0) < 2001: return ("Honda CBR 919", "") if 1996 <= (year or 0) <= 1999 else (None, "السنة مش راكبة على الموديل")
        return ("Honda Hornet 919", "") if year <= 2008 else (None, "السنة مش راكبة على الموديل")
    if "Hornet 600" in m: return "Honda Hornet 600", ""
    if "CBR600RR" in m or "F4i" in m:
        if has(r"f4i|f for i"): return "Honda CBR600 F4i", ""
        if "F4i" in m: return None, "F3 أو F4 مش F4i"
        return ("Honda CBR600RR", "") if not (year == 2025) else (None, "السنة مش راكبة على الموديل")
    if "CBR1000RR" in m: return (None, "CBR1000RR-R موديل تاني") if has(r"rrr") else ("Honda CBR1000RR", "")
    if "CB1000R" in m: return "Honda CB1000R", ""
    if "Z1000" in m: return "Kawasaki Z1000", ""
    if m == "ZX-10R": return "Kawasaki ZX-10R", ""
    if "Hayabusa" in m: return "Suzuki Hayabusa", ""
    if "Burgman" in m: return (None, "برجمان سعة تانية") if cc == 200 or has(r"سكاي ويف") else ("Suzuki Burgman 650", "")
    if "GSR" in m: return "Suzuki GSR 600", ""
    if m == "GSX-R 600": return "Suzuki GSX-R 600", ""
    if m in ("GSX-R 1000", "Suzuki GSX-R1000"): return ("Suzuki GSX-R 1000", "") if has(r"1000") else (None, "السعة مش مكتوبة")
    if m == "S1000RR": return "BMW S1000RR", ""
    if m == "T-Max": return ("Yamaha T-Max 560", "") if has(r"560") else (None, "تي ماكس سعة تانية")
    if m == "Steed 400": return "Honda Steed 400", ""
    if m == "Silver Wing": return ("Honda Silver Wing 600", "") if cc == 600 else (None, "سيلفر وينج 400")
    if "Varadero" in m: return "Honda Varadero 1000", ""
    if m in ("R1", "MT-07", "MT-09"): return "Yamaha " + m, ""
    return None, "موديل إعلاناته قليلة"


# بايكات YJ: نفس الأسماء
YJ = [(r"hornet.*600", "Honda Hornet 600"), (r"hornet.*9\d\d", "Honda Hornet 919"), (r"f4i", "Honda CBR600 F4i"), (r"cbr ?600 ?rr", "Honda CBR600RR"), (r"cbr ?1000 ?rr(?!-?r)", "Honda CBR1000RR"),
      (r"cb ?1000 ?r", "Honda CB1000R"), (r"vtx.*1300", "Honda VTX 1300"), (r"vtx.*1800", "Honda VTX 1800"), (r"shadow.*750", "Honda Shadow 750"), (r"shadow.*400", "Honda Shadow 400"), (r"steed.*400", "Honda Steed 400"),
      (r"silver ?wing.*600", "Honda Silver Wing 600"), (r"varadero", "Honda Varadero 1000"), (r"\bz ?1000(?! ?sx)", "Kawasaki Z1000"), (r"zx-?10r", "Kawasaki ZX-10R"), (r"hayabusa", "Suzuki Hayabusa"), (r"burgman.*650", "Suzuki Burgman 650"),
      (r"gsr ?600", "Suzuki GSR 600"), (r"gsx-?r ?1000", "Suzuki GSX-R 1000"), (r"gsx-?r ?600", "Suzuki GSX-R 600"), (r"s ?1000 ?rr", "BMW S1000RR"), (r"t-?max.*560", "Yamaha T-Max 560"), (r"hojan.*\bf ?250", "Hojan F250"), (r"hojan.*\bv ?250", "Hojan V250"),
      (r"hojan.*\btx ?250", "Hojan TX250"), (r"rkv ?250", "Keeway RKV 250"), (r"rkz ?200", "Keeway RKZ 200"), (r"vr ?300", "Vigorey VR 300"), (r"orbit", "SYM Orbit 2"), (r"boxer", "Bajaj Boxer 150")]


def quant(v, p):
    v = sorted(v); k = (len(v) - 1) * p; f = int(k); c = min(f + 1, len(v) - 1)
    return v[f] + (v[c] - v[f]) * (k - f)


def km_of(v, miles=False):
    n = int(re.sub(r"[^\d]", "", str(v or "")) or 0)
    return n if 500 < n < 200000 else None


def main(raw, yj, out):
    data = json.load(open(raw, encoding="utf8")); kept, dropped, seen, fixed = [], [], set(), 0
    for a in data["ads"]:
        t, year = title_of(a["url"]), a.get("year")
        ys = set(map(int, re.findall(r"(?<!\d)(19[89]\d|20[0-2]\d)(?!\d)", t)))
        if len(ys) == 1 and "من اول" not in t and year not in ys: year = ys.pop(); fixed += 1
        name, why = classify(a["model"], t, year, a.get("cc"))
        if name and not year: name, why = None, "السنة مش مكتوبة"
        if a["url"] in seen: name, why = None, "لينك مكرر"
        seen.add(a["url"])
        (kept if name else dropped).append({"m": name, "y": year, "p": a["price_egp"] / 1000, "km": km_of(a.get("km")), "s": "ads", "t": t, "why": why})
    have = {(a["m"], a["y"], round(a["p"])) for a in kept}; yj_n = 0
    for b in json.load(open(yj, encoding="utf8")):
        full = f"{b['brand']} {b['model']} {b.get('cc') or ''}".lower()
        name = next((n for r, n in YJ if re.search(r, full)), None)
        if not name or not b.get("year") or (name, b["year"], round(b["price"])) in have: continue  # نفس البايك معروض في المكانين
        kept.append({"m": name, "y": b["year"], "p": b["price"], "km": None if "ميل" in str(b.get("km")) else km_of(b.get("km")), "s": "yj", "t": str(b["code"])}); yj_n += 1
    by = collections.defaultdict(list)
    for a in kept: by[a["m"]].append(a)
    for l in by.values():  # سعر بعيد جدًا عن بايكات شبهه: غلطة كتابة أو بايك فيه مشكلة
        for a in list(l):
            w = [x["p"] for x in l if abs(x["y"] - a["y"]) <= WINDOW]
            if len(w) >= 5 and not (.5 <= a["p"] / statistics.median(w) <= 2): a["bad"] = 1
        for a in [x for x in l if x.get("bad")]: l.remove(a); a["why"] = "سعر شاذ"; dropped.append(a)
    models, few = {}, list(FEW)
    for name, (cc, aka) in MODELS.items():
        l, years = by.get(name, []), {}
        for y in range(min((a["y"] for a in l), default=1), max((a["y"] for a in l), default=0) + 1):
            w = [a for a in l if abs(a["y"] - y) <= WINDOW]
            same = any(a["y"] == y for a in l); both = any(a["y"] < y for a in w) and any(a["y"] > y for a in w)
            if len(w) < MIN_ADS or not (same or both): continue
            p = [a["p"] for a in w]
            lo, hi = (quant(p, .25), quant(p, .75)) if len(p) >= 5 else (min(p), max(p))  # إعلانات قليلة: من أقل لأعلى سعر، عشان المدى مايبانش أدق من الحقيقة
            if hi / lo > MAX_SPREAD: continue
            kms = [a["km"] for a in w if a["km"]]
            years[str(y)] = {"n": len(w), "lo": round(lo), "hi": max(round(hi), round(lo) + 1), "km": round(statistics.median(kms)) if len(kms) >= 3 else None}
        if years: models[name] = {"cc": cc, "aka": aka, "ads": len(l), "years": years}
        else: few.append(name)
    json.dump({"updated": data["generated_at"], "source": "إعلانات بيع في مصر + بايكات YJ", "models": models, "few": sorted(few)}, open(out, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    print(f"إعلانات {len(data['ads'])} + YJ {yj_n} | اتشال {len(dropped)} | سنة اتصلحت {fixed} | موديلات ليها سعر {len(models)} | منعرفش {len(few)}")
    print("اتشال:", dict(collections.Counter(d["why"] for d in dropped)))
    for n, m in models.items(): print(f"{n} [{m['ads']}] " + " ".join(f"{y}:{v['lo']}-{v['hi']}({v['n']})" for y, v in m["years"].items()))
    print("منعرفش:", ", ".join(sorted(few)))
    return kept


if __name__ == "__main__":
    main(*sys.argv[1:4])
