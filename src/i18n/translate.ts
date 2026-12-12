import { HI_EXACT, HI_GLOSSARY } from "./hiDictionary";

export type Language = "en" | "hi";

type T = (s: string) => string;
type Rule = [RegExp, (m: RegExpMatchArray, t: T) => string];

const HI_UNITS: Record<string, string> = { m: "मि.", h: "घं.", d: "दिन" };

/** Dynamic strings (names, counts, prices, times). Order matters: first match wins. */
const RULES: Rule[] = [
  [/^Booking (.+) confirmed for (.+)$/, (m, t) => `${t(m[2])} के लिए बुकिंग ${m[1]} पक्की हो गई`],
  [/^For (.+) ji$/, (m, t) => `${t(m[1])} जी के लिए`],
  [/^For (.+?), (\d+)$/, (m, t) => `${t(m[1])}, ${m[2]} के लिए`],
  [/^for (.+)$/, (m, t) => `${t(m[1])} के लिए`],
  [/^with (.+)$/, (m, t) => `${t(m[1])} के साथ`],
  [/^(.+) for (Sunita|Ramesh|Ankit|Riya)$/, (m, t) => `${t(m[2])} के लिए ${t(m[1])}`],
  [/^Hi (.+) 👋$/, (m, t) => `नमस्ते ${t(m[1])} 👋`],
  [/^Namaste 🙏 What is bothering (.+) ji today\?$/, (m, t) => `नमस्ते 🙏 आज ${t(m[1])} जी को क्या परेशानी है?`],
  [/^How was (.+)\?$/, (m, t) => `${t(m[1])} कैसी रहीं?`],
  [/^Share (.+)'s latest report$/, (m, t) => `${t(m[1])} की नई रिपोर्ट साझा करें`],
  [/^Uploaded by (.+)$/, (m, t) => `${t(m[1])} ने अपलोड किया`],
  [/^Step (\d+) of (\d+)$/, (m) => `चरण ${m[1]} / ${m[2]}`],
  [/^Step (\d+) marked done\.$/, (m) => `चरण ${m[1]} पूरा हुआ।`],
  [/^Booking #(.+)$/, (m) => `बुकिंग #${m[1]}`],
  [/^Booking ref (.+)$/, (m) => `बुकिंग संदर्भ ${m[1]}`],
  [/^Case (.+)$/, (m) => `केस ${m[1]}`],
  [/^We sent a 6-digit code to (.+)$/, (m) => `हमने ${m[1]} पर 6 अंकों का कोड भेजा है`],
  [/^Demo code: (.+)$/, (m) => `डेमो कोड: ${m[1]}`],
  [/^Your demo code is (.+)\. Real SMS delivery is not connected\.$/, (m) => `आपका डेमो कोड ${m[1]} है। असली SMS अभी जुड़ा नहीं है।`],
  [/^Resend in (.+)$/, (m) => `${m[1]} में दोबारा भेजें`],
  [/^Pay ₹(.+)$/, (m) => `₹${m[1]} का भुगतान करें`],
  [/^Continue with (.+)$/, (m, t) => `${t(m[1])} के साथ आगे बढ़ें`],
  [/^You save ₹(.+)$/, (m) => `आप ₹${m[1]} बचाएँगे`],
  [/^(\S+) applied$/, (m) => `${m[1]} लागू हुआ`],
  [/^Apply (\S+)$/, (m) => `${m[1]} लागू करें`],
  [/^from ₹(.+)$/, (m) => `₹${m[1]} से शुरू`],
  [/^signed today (.+)$/, (m, t) => `आज ${t(m[1])} को हस्ताक्षरित`],
  [/^signed (\d+)h ago$/, (m) => `${m[1]} घंटे पहले हस्ताक्षरित`],
  [/^signed (.+)$/, (m, t) => `${t(m[1])} को हस्ताक्षरित`],
  [/^est\. (.+)$/, (m, t) => `अनुमानित ${t(m[1])}`],
  [/^token (.+)$/, (m) => `टोकन ${m[1]}`],
  [/^OPD (.+)$/, (m) => `ओपीडी ${m[1]}`],
  [/^Grievance officer: (.+)$/, (m) => `शिकायत अधिकारी: ${m[1]}`],
  [/^reply within (\d+) days\.?$/, (m) => `${m[1]} दिनों में उत्तर`],
  [/^Secure link \(expires in (.+)\) is not connected in this prototype\.$/, (m, t) => `सुरक्षित लिंक (${t(m[1])} में समाप्त) इस प्रोटोटाइप में जुड़ा नहीं है।`],
  [/^(.+) will be saved\.$/, (m) => `${m[1]} सहेजी जाएगी।`],
  [/^(\d+) slots?$/, (m) => `${m[1]} स्लॉट`],
  [/^(\d+) stars?$/, (m) => `${m[1]} स्टार`],
  [/^(\d+) visits?$/, (m) => `${m[1]} विज़िट`],
  [/^(\d+) pages?$/, (m) => `${m[1]} पृष्ठ`],
  [/^(\d+) yrs?$/, (m) => `${m[1]} साल`],
  [/^(\d+) members?$/, (m) => `${m[1]} सदस्य`],
  [/^(\d+) records?$/, (m) => `${m[1]} रिकॉर्ड`],
  [/^(\d+) files?$/, (m) => `${m[1]} फ़ाइलें`],
  [/^(\d+) days?$/, (m) => `${m[1]} दिन`],
  [/^(\d+) min$/, (m) => `${m[1]} मिनट`],
  [/^(\d+) h (\d+) min$/, (m) => `${m[1]} घंटे ${m[2]} मिनट`],
  [/^(\d+) h$/, (m) => `${m[1]} घंटे`],
  [/^(\d+) left$/, (m) => `${m[1]} बाकी`],
  [/^([\d.]+) km$/, (m) => `${m[1]} किमी`],
  [/^~?(\d+) patients ahead$/, (m) => `~${m[1]} मरीज़ आगे`],
  [/^(\d+)(m|h|d)$/, (m) => `${m[1]} ${HI_UNITS[m[2]]}`],
  [/^(✓|●) (.+)$/, (m, t) => `${m[1]} ${t(m[2])}`],
  [/^(.+) (▾|▸)$/, (m, t) => `${t(m[1])} ${m[2]}`]
];

const HI_WEEKDAY: Record<string, string> = { Mon: "सोम", Tue: "मंगल", Wed: "बुध", Thu: "गुरु", Fri: "शुक्र", Sat: "शनि", Sun: "रवि" };
const HI_MONTH: Record<string, string> = {
  Jan: "जन.", Feb: "फ़र.", Mar: "मार्च", Apr: "अप्रै.", May: "मई", Jun: "जून",
  Jul: "जुला.", Aug: "अग.", Sep: "सित.", Oct: "अक्टू.", Nov: "नवं.", Dec: "दिसं."
};

function periodFor(hour: number, ampm: string): string {
  if (ampm === "AM") return hour >= 4 && hour < 12 ? "सुबह" : "रात";
  if (hour === 12 || hour <= 3) return "दोपहर";
  if (hour <= 7) return "शाम";
  return "रात";
}

/** "8:00 AM" -> "सुबह 8:00", "Wed 21 Oct" -> "बुध 21 अक्टू." */
function localizeDateTime(text: string): string {
  if (!/AM|PM|Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/.test(text)) return text;
  return text
    .replace(/\b(\d{1,2})(:\d{2})?\s?(AM|PM)\b/g, (_m, h: string, mm: string | undefined, ap: string) => `${periodFor(Number(h), ap)} ${h}${mm ?? ""}`)
    .replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b(?=,? \d)/g, (_m, d: string) => HI_WEEKDAY[d])
    .replace(/(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, (_m, n: string, mo: string) => `${n} ${HI_MONTH[mo]}`)
    .replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b(?= \d{4})/g, (_m, mo: string) => HI_MONTH[mo]);
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const GLOSSARY_RE = HI_GLOSSARY.map(([en, hi]) => [new RegExp("\\b" + escapeRe(en) + "\\b", "g"), hi] as const);

function applyGlossary(s: string): string {
  let out = s.replace(/\bDr\.? /g, "डॉ. ");
  for (const [re, hi] of GLOSSARY_RE) out = out.replace(re, hi);
  return out;
}

function core(s: string): string {
  if (!/[A-Za-z]/.test(s)) return s;

  const direct = HI_EXACT[s];
  if (direct !== undefined) return direct;
  const flat = s.replace(/\s*\n\s*/g, " ");
  if (flat !== s && HI_EXACT[flat] !== undefined) return HI_EXACT[flat];

  if (s.includes("\n")) return s.split("\n").map((line) => translateCore(line)).join("\n");

  if (s.includes(" · ")) return s.split(" · ").map(translateCore).join(" · ");

  for (const [re, fn] of RULES) {
    const m = s.match(re);
    if (m) return fn(m, translateCore);
  }

  if (s.includes(", ")) return s.split(", ").map(translateCore).join(", ");

  return applyGlossary(s);
}

function translateCore(s: string): string {
  const lead = s.match(/^\s*/)![0];
  const trail = s.slice(lead.length).match(/\s*$/)![0];
  const body = s.slice(lead.length, s.length - trail.length);
  if (!body) return s;
  return lead + core(body) + trail;
}

const cache = new Map<string, string>();

/** Translate one string to Hindi. Unknown text is returned unchanged. */
export function translateHi(input: string): string {
  const hit = cache.get(input);
  if (hit !== undefined) return hit;
  const out = localizeDateTime(translateCore(input));
  cache.set(input, out);
  return out;
}

/** Language-aware helper: `tr("Home", "hi")` -> "होम". */
export function tr(input: string, language: Language): string {
  return language === "hi" ? translateHi(input) : input;
}

/**
 * Translate React children. Plain strings are translated whole. A mix of text and nested
 * elements is turned into a "{0}" template so sentences can be re-ordered in Hindi.
 */
export function translateChildren(children: unknown): unknown {
  if (typeof children === "string") return translateHi(children);
  if (typeof children === "number" || children == null || typeof children === "boolean") return children;
  if (!Array.isArray(children)) return children;

  const parts = children as unknown[];
  const isText = (c: unknown) => typeof c === "string" || typeof c === "number";
  const meaningful = parts.filter((c) => c != null && typeof c !== "boolean");

  if (meaningful.every(isText)) return translateHi(meaningful.map(String).join(""));

  if (!meaningful.some(Array.isArray)) {
    let template = "";
    const elements: unknown[] = [];
    for (const c of meaningful) {
      if (isText(c)) template += String(c);
      else {
        template += `{${elements.length}}`;
        elements.push(c);
      }
    }
    const translated = translateHi(template.replace(/\s+/g, " ").trim());
    if (translated !== template.replace(/\s+/g, " ").trim()) {
      const pieces = translated.split(/\{(\d+)\}/);
      return pieces.map((p, i) => (i % 2 === 1 ? elements[Number(p)] : p)).filter((p) => p !== "");
    }
  }

  return parts.map((c) => (typeof c === "string" ? translateHi(c) : c));
}
