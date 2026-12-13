// חיבור ל-Claude API ישירות מהדפדפן
import { settings } from './db.js';

export const CATEGORY_KEYS = ['mcu', 'sensor', 'module', 'passive', 'semi', 'display', 'motor', 'power', 'connector', 'tool', 'other'];

const CATEGORY_GUIDE = `קטגוריות אפשריות (השתמש במפתח באנגלית):
mcu = בקרים ולוחות פיתוח (Arduino, ESP32, Raspberry Pi Pico, STM32)
sensor = חיישנים (טמפרטורה, מרחק, IMU, PIR, לחות, אור, זרם)
module = מודולים ותקשורת (ממסרים, דרייברים, RF, בלוטות', SD, RTC, ממירי רמות)
passive = רכיבים פסיביים (נגדים, קבלים, סלילים, פוטנציומטרים, גבישים)
semi = מוליכים למחצה ומעגלים משולבים (טרנזיסטורים, דיודות, MOSFET, רגולטורים, IC)
display = תצוגה ותאורה (LED, OLED, LCD, נאופיקסל, 7-segment)
motor = מנועים ואקטואטורים (סרבו, צעד, DC, באזר, רמקול, סולנואיד)
power = מתח וסוללות (ספקים, סוללות, מטעני ליתיום, ממירי DC-DC)
connector = מחברים וכבלים (ג'אמפרים, פינים, JST, מטריצות, בורדים)
tool = כלים ואביזרים (מלחם, מולטימטר, מארזים)
other = אחר`;

export class AIError extends Error {}

async function callClaude({ system, content, tools, maxTokens = 4096, extraHeaders = {} }) {
  const key = settings.apiKey;
  if (!key) throw new AIError('NO_KEY');
  let messages = [{ role: 'user', content }];
  let allText = '';
  for (let turn = 0; turn < 4; turn++) {
    const body = { model: settings.model, max_tokens: maxTokens, system, messages };
    if (tools) body.tools = tools;
    let res;
    try {
      res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
          ...extraHeaders,
        },
        body: JSON.stringify(body),
      });
    } catch {
      throw new AIError('אין חיבור לשרת של Claude. בדוק את החיבור לאינטרנט.');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || '';
      if (res.status === 401) throw new AIError('מפתח ה-API לא תקין. אפשר לעדכן אותו בהגדרות.');
      if (res.status === 429) throw new AIError('יותר מדי בקשות כרגע. נסה שוב בעוד רגע.');
      if (res.status === 529 || res.status >= 500) throw new AIError('השרת של Claude עמוס כרגע. נסה שוב בעוד רגע.');
      const err = new AIError(`שגיאה מה-API (${res.status}): ${msg}`);
      err.status = res.status; err.raw = msg;
      throw err;
    }
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
    allText += '\n' + text;
    if (data.stop_reason === 'pause_turn') {
      messages = [...messages, { role: 'assistant', content: data.content }];
      continue;
    }
    break;
  }
  return allText;
}

export function extractJSON(text) {
  const fenced = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map(m => m[1]);
  const candidates = [...fenced.reverse()];
  const first = text.indexOf('{'), last = text.lastIndexOf('}');
  if (first !== -1 && last > first) candidates.push(text.slice(first, last + 1));
  for (const c of candidates) {
    try { return JSON.parse(c.trim()); } catch { /* next */ }
  }
  throw new AIError('לא הצלחתי לפענח את התשובה של Claude. נסה שוב.');
}

const COMPONENT_SCHEMA = `{
  "name": "שם קצר וברור של הרכיב בעברית או בשם המקובל (למשל: חיישן מרחק אולטרסוני HC-SR04)",
  "partNumber": "מק\\"ט / דגם (למשל HC-SR04)",
  "manufacturer": "יצרן אם ידוע, אחרת מחרוזת ריקה",
  "category": "אחד ממפתחות הקטגוריות",
  "description": "משפט או שניים בעברית: מה הרכיב עושה ולמה הוא שימושי",
  "specs": [{"k": "מתח עבודה", "v": "5V"}],
  "quantity": 1,
  "confidence": "high | medium | low"
}`;

function imageBlock(dataUrl) {
  const [meta, data] = dataUrl.split(',');
  const media = (meta.match(/data:(.*?);/) || [])[1] || 'image/jpeg';
  return { type: 'image', source: { type: 'base64', media_type: media, data } };
}

export async function identifyFromPhoto(dataUrl, hint = '') {
  const system = `אתה מומחה לאלקטרוניקה שעוזר לנהל מלאי רכיבים של מייקר. אתה מזהה רכיבים אלקטרוניים מתמונות: לפי צורה, צבע הלוח, סימונים, מק"טים מודפסים, תוויות ושקיות.
${CATEGORY_GUIDE}
ענה אך ורק ב-JSON תקין בתוך בלוק \`\`\`json, בלי טקסט נוסף.`;
  const content = [
    imageBlock(dataUrl),
    { type: 'text', text: `זהה את הרכיבים האלקטרוניים שבתמונה. אם יש כמה רכיבים שונים, החזר כל אחד בנפרד. אם רואים כמה יחידות זהות, ציין את הכמות שנראית. אם מדובר בתווית/שקית עם מק"ט, השתמש בה.
${hint ? 'הערת המשתמש: ' + hint : ''}
פורמט:
{"components": [${COMPONENT_SCHEMA}], "note": "הערה קצרה בעברית אם משהו לא ודאי (או מחרוזת ריקה)"}` },
  ];
  return extractJSON(await callClaude({ system, content, maxTokens: 3000 }));
}

const ALI_SCHEMA = `{
  "found": true,
  "title": "שם המוצר בקצרה ובבהירות (בעברית או בשם המקובל)",
  "category": "מפתח קטגוריה",
  "manufacturer": "",
  "description": "משפט או שניים בעברית על המוצר",
  "specs": [{"k": "...", "v": "..."}],
  "variants": [
    {"label": "שם הדגם/האפשרות כפי שמופיע בעמוד", "partNumber": "מק\\"ט אם יש", "unitsPerPack": 1, "price": "מחיר אם ידוע", "specs": [{"k": "...", "v": "..."}]}
  ],
  "selectedVariantIndex": null,
  "orderedQuantity": null,
  "note": "הערה קצרה בעברית (למשל אם לא הצלחת לגשת לעמוד)"
}`;

export async function readAliExpress({ url, screenshot }) {
  const system = `אתה עוזר לנהל מלאי רכיבים אלקטרוניים. המשתמש קנה מוצר בעליאקספרס ורוצה להוסיף אותו למלאי.
המטרה: לזהות את המוצר ואת כל הדגמים/הווריאנטים שאפשר לבחור בעמוד (למשל צבע, גרסה, כמות בחבילה, "5pcs", "with pins"), כדי שהמשתמש יבחר את מה שקנה.
${CATEGORY_GUIDE}
כש-unitsPerPack: אם הווריאנט הוא חבילה (למשל "10PCS"), רשום 10.
אם זה צילום מסך של הזמנה/עגלה שבה כבר רואים איזה דגם נבחר ואיזו כמות, מלא selectedVariantIndex ו-orderedQuantity.
אם לא הצלחת לגשת לעמוד או לזהות, החזר found=false והסבר ב-note.
ענה בסוף אך ורק ב-JSON תקין בתוך בלוק \`\`\`json.`;
  const content = [];
  if (screenshot) content.push(imageBlock(screenshot));
  let task = '';
  if (url) task += `קישור למוצר: ${url}\n${screenshot ? '' : 'קרא את העמוד בעזרת web_fetch. אם העמוד חסום או ריק, נסה web_search עם מזהה המוצר מהקישור כדי למצוא את שם המוצר והדגמים.'}\n`;
  if (screenshot) task += 'מצורף צילום מסך של המוצר/ההזמנה מעליאקספרס.\n';
  task += `פורמט התשובה:\n${ALI_SCHEMA}`;
  content.push({ type: 'text', text: task });

  if (!url) return extractJSON(await callClaude({ system, content, maxTokens: 3000 }));

  const toolSets = [
    { tools: [{ type: 'web_fetch_20250910', name: 'web_fetch', max_uses: 3 }, { type: 'web_search_20250305', name: 'web_search', max_uses: 3 }], headers: { 'anthropic-beta': 'web-fetch-2025-09-10' } },
    { tools: [{ type: 'web_fetch_20260209', name: 'web_fetch', max_uses: 3 }, { type: 'web_search_20250305', name: 'web_search', max_uses: 3 }], headers: {} },
    { tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 4 }], headers: {} },
  ];
  let lastErr;
  for (const set of toolSets) {
    try {
      const text = await callClaude({ system, content, tools: set.tools, extraHeaders: set.headers, maxTokens: 4000 });
      return extractJSON(text);
    } catch (e) {
      lastErr = e;
      if (e.status !== 400) throw e; // רק שגיאת כלי לא נתמך => ננסה סט אחר
    }
  }
  throw lastErr;
}

export async function planProject({ prompt, inventory, currentItems = [], projectName = '' }) {
  const inv = inventory.map(c => ({
    id: c.id, name: c.name, pn: c.partNumber || undefined, cat: c.category,
    qty: c.quantity, specs: (c.specs || []).slice(0, 6).map(s => `${s.k}: ${s.v}`).join('; ') || undefined,
  }));
  const system = `אתה מהנדס אלקטרוניקה ותיק שעוזר למייקר לתכנן פרויקטים מתוך המלאי הקיים שלו.
עקרונות:
- העדף רכיבים שכבר קיימים במלאי. השתמש רק ב-id שמופיעים במלאי.
- בדוק התאמה הנדסית: רמות מתח לוגיות (3.3V מול 5V), זרם (למשל מנוע ישירות מפין), צריכת הספק וסוללה, פרוטוקולי תקשורת, ספריות, מספר פינים פנויים, נגדי הגבלת זרם / pull-up, דרייברים נדרשים.
- אם חסר משהו - רשום אותו ב-missing, עם שאילתת חיפוש באנגלית שמתאימה לעליאקספרס.
- אם צריך התאמה חשובה לרכיב קיים (ממיר רמות, נגד, ספק נפרד, הלחמת פינים) - רשום ב-adaptations.
- כתוב בעברית, תמציתי ומעשי.
${CATEGORY_GUIDE}
ענה אך ורק ב-JSON תקין בתוך בלוק \`\`\`json.`;
  const text = `תיאור הפרויקט:
${prompt}
${projectName ? 'שם הפרויקט: ' + projectName : ''}
${currentItems.length ? 'רכיבים שהמשתמש כבר שייך לפרויקט (קח אותם בחשבון): ' + JSON.stringify(currentItems) : ''}

המלאי שלי (JSON):
${JSON.stringify(inv)}

פורמט התשובה:
{
  "name": "שם קצר וקולע לפרויקט",
  "summary": "2-3 משפטים: איך מממשים את הפרויקט ומה הארכיטקטורה",
  "feasibility": "ready | almost | missing",
  "items": [{"id": "id מהמלאי", "qty": 1, "role": "תפקיד הרכיב בפרויקט"}],
  "missing": [{"name": "שם הרכיב החסר", "qty": 1, "why": "למה צריך", "category": "מפתח קטגוריה", "searchQuery": "english aliexpress query"}],
  "adaptations": [{"title": "כותרת קצרה", "detail": "מה צריך לעשות ולמה", "severity": "high | medium | low"}],
  "steps": ["שלב 1 קצר", "שלב 2 קצר"]
}`;
  return extractJSON(await callClaude({ system, content: [{ type: 'text', text }], maxTokens: 6000 }));
}

export async function testKey() {
  await callClaude({ system: 'ענה במילה אחת.', content: [{ type: 'text', text: 'אמור "שלום"' }], maxTokens: 20 });
  return true;
}
