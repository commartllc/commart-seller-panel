// Saat: an analog station dial with the digital time and the date. 1 picture for each minute, made ahead.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const weekNumber = day => { const thursday = day - (partsOf(day).weekday + 6) % 7 + 3; return 1 + Math.floor((thursday - dayAt(partsOf(thursday).year, 1, 1)) / 7); };
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;

const LOC = "tr-TR", LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const S = system({ ground: "#101318", well: "#20252D", ink: "#FFFFFF", gray: "#FFFFFFB3", accent: "#62B8FF", muted: "#FFFFFF80" });
const { t, second, root: base } = S;

// The hour and minute of ctx.now in the iPhone's zone, and the time as words.
const clockOf = ctx => {
  const p = {}, at = new Date(ctx.now), twelve = ctx.units?.hours === 12;
  for (const { type, value } of formatOf("en-US", { timeZone: ctx.timeZone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(at)) p[type] = value;
  const h = +p.hour % 24, m = +p.minute;
  const text = twelve ? (h % 12 || 12) + ":" + String(m).padStart(2, "0") : String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  return { h, m, text, period: twelve ? (h < 12 ? "ÖÖ" : "ÖS") : "" };
};

// The motif: a station dial. 12 ticks as 1 Path, 2 hands, a hub.
const TICKS = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, r1 = i % 3 === 0 ? 0.32 : 0.38, r2 = 0.44; return [["M", 0.5 + r1 * Math.sin(a), 0.5 - r1 * Math.cos(a)], ["L", 0.5 + r2 * Math.sin(a), 0.5 - r2 * Math.cos(a)]]; }).flat();
const hand = (deg, len, color, lineWidth, d, hub) => { const a = deg * Math.PI / 180; return Path({ d: [["M", 0.5, 0.5], ["L", 0.5 + len * Math.sin(a), 0.5 - len * Math.cos(a)], ...(hub ? [["M", 0.52, 0.5], ["A", 0.5, 0.5, 0.02, 0, 360]] : [])], width: d, height: d, stroke: color, lineWidth, lineCap: "round" }); };
const dial = (c, d) => ZStack({ width: d, height: d, label: "Saat " + c.text },
  Circle({ fill: S.well }),
  Path({ d: TICKS, width: d, height: d, stroke: S.muted, lineWidth: Math.max(2, d / 70), lineCap: "round" }),
  hand(c.m * 6, 0.36, S.accent, Math.max(3, d / 40), d),
  hand((c.h % 12) * 30 + c.m * 0.5, 0.24, S.ink, Math.max(4, d / 24), d, true));

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 15,
  // 1 picture at each full minute, for the next hour: the hands move with no code running.
  timeline(ctx) { const first = Math.floor(ctx.now / 60000) * 60000; return Array.from({ length: 60 }, (_, i) => ({ at: first + (i + 1) * 60000, state: {} })); },
  render(ctx) {
    const f = ctx.family, W = ctx.width, c = clockOf(ctx), today = dayOf(ctx.now, ctx.timeZone), p = partsOf(today);
    const time = (font, o = {}) => t(c.text, font, "bold", { contentTransition: "numericText", accentable: true, ...o });
    const weekday = sayDay(today, LOC, { weekday: "long" }) + (c.period ? " · " + c.period : "");
    const date = sayDay(today, LOC, { day: "numeric", month: "long" });
    if (f === "small")
      return VStack({ ...base, align: "leading", spacing: 0 },
        HStack({ spacing: 10, align: "top", ...LEFT }, dial(c, 64), VStack({ align: "leading", spacing: 0, ...LEFT }, second(sayDay(today, LOC, { weekday: "short" }), 15), t(p.n, 28, "bold"))),
        Spacer(),
        time(34, { minScale: 0.8 }));
    if (f === "medium")
      return HStack({ ...base, spacing: 16 }, dial(c, 110),
        VStack({ align: "leading", spacing: 8, ...LEFT }, time(48, { minScale: 0.7 }), t(weekday, 17, "semibold"), second(date, 15)));
    // Large: the dial is the hero, the time and the date on the line over it. extraLarge adds the month as dots.
    const head = HStack({ spacing: 12, align: "top", maxWidth: "infinity" },
      VStack({ align: "leading", spacing: 8, ...LEFT }, t(weekday, 17, "semibold"), second(date + " · " + weekNumber(today) + ". hafta", 15)),
      time(34));
    if (f === "large")
      return VStack({ ...base, spacing: 16 }, head, dial(c, 250));
    const n = daysInMonth(p.year, p.month), first = (partsOf(dayAt(p.year, p.month, 1)).weekday + 6) % 7, cols = 7;
    const marks = [...Array(first).fill(null), ...Array.from({ length: n }, (_, i) => (i + 1 < p.n ? 0.35 : i + 1 === p.n ? 1 : 0))];
    const cell = 28;
    return VStack({ ...base, spacing: 12 }, head, dial(c, 228),
      second(sayDay(today, LOC, { month: "long" }) + " · " + (n - p.n) + " gün kaldı", 15, LEFT),
      Dots({ data: marks, columns: cols, gap: 0.3, shape: "circle", color: S.accent, empty: { color: S.ink, opacity: 0.15 }, today: first + p.n - 1, width: cols * cell, height: 6 * cell, frameAlign: "topLeading", label: "Ayın günleri, bugün " + p.n }));
  },
};
