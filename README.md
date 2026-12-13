<div dir="rtl">

<p align="center">
  <a href="https://morbuzaglo.github.io/rechivon/"><img src="docs/images/banner.png" alt="רכיבון – ניהול מלאי רכיבים אלקטרוניים" width="100%"></a>
</p>

<p align="center">
  <a href="https://morbuzaglo.github.io/rechivon/"><img src="https://img.shields.io/badge/Live%20App-morbuzaglo.github.io%2Frechivon-1F5F55?style=for-the-badge" alt="Live app"></a>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/Claude-Sonnet-C8794A?style=flat-square" alt="Claude Sonnet">
  <img src="https://img.shields.io/badge/PWA-offline%20ready-2F5D8A?style=flat-square" alt="PWA">
  <img src="https://img.shields.io/badge/build-none%20%C2%B7%20vanilla%20JS-5B4A8B?style=flat-square" alt="No build">
  <img src="https://img.shields.io/badge/UI-%D7%A2%D7%91%D7%A8%D7%99%D7%AA%20RTL-5D7A26?style=flat-square" alt="Hebrew RTL">
  <img src="https://img.shields.io/badge/license-MIT-3A3F4B?style=flat-square" alt="MIT">
</p>

# רכיבון

**אפליקציית ווב בעברית לניהול מלאי רכיבים אלקטרוניים למייקרים ולמהנדסים** — בקרים, חיישנים, מודולים, פסיביים ומה שעוד מסתתר במגירות.
מוסיפים רכיב **בצילום**, **מקישור לעליאקספרס** או ידנית, ומתכננים פרויקט חדש **בפרומפט אחד**: Claude עובר על המלאי שלך, בוחר את הרכיבים המתאימים, ואומר מה חסר ואילו התאמות הנדסיות צריך לעשות.

> **🔗 נסו עכשיו:** [morbuzaglo.github.io/rechivon](https://morbuzaglo.github.io/rechivon/) — בלי הרשמה ובלי שרת. לחצו "טען נתוני דוגמה" כדי לראות אותה מלאה.

---

## תוכן עניינים

- [למה רכיבון?](#למה-רכיבון)
- [יכולות](#יכולות)
- [איך זה נראה](#איך-זה-נראה)
- [דוגמת שימוש: מפרומפט לפרויקט](#דוגמת-שימוש-מפרומפט-לפרויקט)
- [התחלה מהירה](#התחלה-מהירה)
- [ארכיטקטורה](#ארכיטקטורה)
- [פרטיות ואבטחה](#פרטיות-ואבטחה)
- [הרצה מקומית ו-Fork](#הרצה-מקומית-ו-fork)
- [מפת דרכים](#מפת-דרכים)

---

## למה רכיבון?

כל מי שבונה פרויקטים מכיר את זה: מזמינים חיישן מעליאקספרס, הוא מגיע אחרי שלושה שבועות, נזרק למגירה — ובפרויקט הבא מזמינים אותו שוב, כי לא זוכרים שיש.
ומצד שני — כשמתחילים פרויקט, השאלה הראשונה היא תמיד **"מה כבר יש לי, ומה חסר?"**, והשנייה היא **"זה בכלל יעבוד ביחד?"** (3.3V מול 5V, זרם, פינים, ספריות).

רכיבון עונה על שתי השאלות:

| הבעיה | הפתרון ברכיבון |
|---|---|
| הכנסת רכיבים למלאי מעייפת | צילום של הרכיב או של השקית → Claude מזהה דגם, מק״ט, מפרט וכמות |
| קניתי בעליאקספרס, איזה דגם בדיוק? | מדביקים את קישור המוצר → בוחרים את הווריאנט שקנית → הכמות מחושבת לפי גודל החבילה |
| "יש לי את זה איפשהו…" | חיפוש לפי שם / מק״ט / מפרט, סינון לפי קטגוריה, מיקום אחסון לכל רכיב |
| מה אפשר לבנות ממה שיש? | פרומפט חופשי → רשימת רכיבים מהמלאי, פריטים חסרים, התאמות נדרשות ושלבי מימוש |
| נגמר המלאי באמצע פרויקט | התראת מלאי נמוך, ו"הורד מהמלאי" כשמתחילים לבנות |
| טלפון בחנות, מחשב בבית | סנכרון אוטומטי בין מכשירים דרך Gist פרטי |

---

## יכולות

<table>
<tr>
<td width="50%" valign="top">

### 📦 מלאי
- כרטיסי רכיבים עם אילוסטרציה מקורית לכל קטגוריה, או תמונה אמיתית
- כמות עם `+` / `−` ישירות מהרשימה
- מק״ט, יצרן, מפרט טכני (שדות חופשיים), מיקום אחסון, מחיר, קישור לרכישה
- התראת **מלאי נמוך** לפי סף לכל רכיב
- חיפוש מלא (כולל בתוך המפרט), מיון וסינון לפי 11 קטגוריות
- זיהוי כפילויות: הוספת רכיב קיים מציעה להגדיל את הכמות
- קישור מהיר לחיפוש דאטה-שיט

</td>
<td width="50%" valign="top">

### ✨ AI (Claude Sonnet)
- **זיהוי מתמונה** — גם כמה רכיבים בתמונה אחת, עם רמת ביטחון
- **עליאקספרס** — קריאת עמוד המוצר (`web_fetch` / `web_search`) או צילום מסך, כולל רשימת הדגמים והמחירים
- **תכנון פרויקט** — בחירת רכיבים מהמלאי, פריטים חסרים עם שאילתת חיפוש מוכנה, **התאמות הנדסיות** (רמות לוגיות, זרמים, פינים) ושלבי עבודה
- **בדיקת פערים מחדש** לפרויקט קיים אחרי שינויים במלאי

</td>
</tr>
<tr>
<td valign="top">

### 🗂️ פרויקטים
- יצירה בפרומפט או בבחירה ידנית מהמלאי
- אחוז **זמינות רכיבים** לכל פרויקט
- "קניתי" — פריט חסר הופך לרכיב במלאי ומשויך לפרויקט
- "הורד מהמלאי" — מעדכן כמויות כשמתחילים לבנות
- סטטוסים: רעיון · בתכנון · בעבודה · הושלם

</td>
<td valign="top">

### ⚙️ תשתית
- **PWA** — מתקינים למסך הבית, עובד גם בלי רשת (מלבד AI)
- נתונים ב-**IndexedDB** בדפדפן
- **סנכרון** בין מכשירים ל-Gist פרטי בחשבון GitHub שלך
- ייצוא / ייבוא גיבוי JSON
- אפס תלויות, אפס build — HTML, CSS ו-JavaScript נקיים

</td>
</tr>
</table>

---

## איך זה נראה

<p align="center">
  <img src="docs/images/screens-mobile.png" alt="מסכי האפליקציה בטלפון" width="100%">
</p>

### 📷 מצילום למלאי
מצלמים רכיב, שקית או תווית עם מק״ט. Claude מזהה כל רכיב בנפרד, ואתם מאשרים, עורכים או מסירים לפני ההוספה.

<p align="center"><img src="docs/images/flow-photo.png" alt="זיהוי רכיב מתמונה" width="100%"></p>

### 🛒 מקישור של עליאקספרס למלאי
מדביקים קישור למוצר (גם קישור מקוצר מהאפליקציה). Claude קורא את העמוד ומחזיר את כל הווריאנטים — אתם בוחרים מה קניתם ובכמה חבילות, והאפליקציה מחשבת את מספר היחידות.
עליאקספרס חוסמת לפעמים גישה אוטומטית — במקרה כזה מצרפים **צילום מסך** של המוצר או של ההזמנה (אפשר גם להדביק עם `Ctrl+V`), ואם הדגם שנבחר מופיע בו, הוא ייבחר אוטומטית.

<p align="center"><img src="docs/images/flow-aliexpress.png" alt="הוספה מעליאקספרס" width="100%"></p>

### 🧠 מפרומפט לפרויקט

<table>
<tr>
<td width="38%" align="center">
<img src="docs/images/demo-ai-project.gif" alt="הדגמה: תכנון פרויקט עם AI" width="300">
</td>
<td valign="top">

מתארים במילים מה רוצים לבנות. Claude מקבל את כל המלאי שלכם ומחזיר תוכנית מובנית:

1. **רכיבים מהמלאי** — עם תפקיד לכל רכיב, והשוואה בין הכמות הנדרשת לקיימת
2. **חסר לרכישה** — כל פריט עם הסבר ושאילתת חיפוש מוכנה לעליאקספרס
3. **התאמות חשובות** — מדורגות לפי חומרה: 🔴 קריטי · 🟠 חשוב · 🟢 המלצה
4. **שלבי מימוש** קצרים

את התוכנית שומרים כפרויקט, ואחרי שקונים את מה שחסר — לחיצה על "קניתי" מכניסה אותו למלאי ומשייכת לפרויקט.

</td>
</tr>
</table>

<p align="center"><img src="docs/images/flow-project.png" alt="תכנון פרויקט: פרומפט, רכיבים, פערים, פרויקט" width="100%"></p>

### 🖥️ גם במחשב

<p align="center"><img src="docs/images/desktop-inventory.png" alt="תצוגת מלאי במחשב" width="100%"></p>
<p align="center"><img src="docs/images/desktop-project.png" alt="תצוגת פרויקט במחשב" width="100%"></p>

### 🎨 11 קטגוריות, אילוסטרציה לכל אחת

כל האילוסטרציות מצוירות ב-SVG בתוך הקוד ([`js/illustrations.js`](js/illustrations.js)), בפלטה אחת: נייר חם, ירוק של לוח מודפס ונגיעות נחושת.

<p align="center"><img src="docs/images/categories.png" alt="קטגוריות הרכיבים" width="100%"></p>

---

## דוגמת שימוש: מפרומפט לפרויקט

**הפרומפט:**

> השקיה אוטומטית לעציץ: כשהאדמה יבשה מפעילים משאבה קטנה, ומציגים את רמת הלחות על מסך.

**המלאי** (מתוך [נתוני הדוגמה](examples/sample-inventory.json)): ESP32, Arduino Nano, DHT22, HC-SR04, חיישן לחות קרקע קיבולי, ממסר, OLED, טבעת WS2812B, סרבו, נגדים, MOSFET, תא 18650, TP4056, ג׳אמפרים ומטריצה.

**מה Claude מחזיר** (מקוצר):

<div dir="ltr">

```jsonc
{
  "name": "השקיה חכמה לעציץ",
  "feasibility": "almost",              // ready | almost | missing
  "items": [
    { "id": "…", "qty": 1, "role": "בקר ראשי + WiFi" },          // ESP32
    { "id": "…", "qty": 1, "role": "מדידת לחות האדמה" },        // Capacitive soil sensor
    { "id": "…", "qty": 1, "role": "מיתוג המשאבה" },            // Relay module
    { "id": "…", "qty": 1, "role": "תצוגת לחות ומצב" }          // SSD1306 OLED
  ],
  "missing": [
    { "name": "משאבת מים טבולה 5V", "qty": 1, "searchQuery": "mini submersible water pump 5V" }
  ],
  "adaptations": [
    { "severity": "high",   "title": "חיישן הלחות על ADC1 בלבד",
      "detail": "ב-ESP32 פיני ADC2 לא עובדים כשה-WiFi פעיל. חבר את יציאת החיישן ל-GPIO32–39." },
    { "severity": "medium", "title": "ספק נפרד למשאבה",
      "detail": "זרם ההתנעה של המשאבה עלול לאפס את הבקר. הזן אותה מ-5V חיצוני עם אדמה משותפת." },
    { "severity": "low",    "title": "כיול החיישן",
      "detail": "מדוד ערך באוויר ובכוס מים וקבע סף השקיה ביניהם." }
  ],
  "steps": ["חיבור החיישן ל-GPIO34", "כיול ספי יבש/רטוב", "חיבור הממסר והמשאבה", "תצוגה על ה-OLED", "התראה ב-WiFi"]
}
```

</div>

שימו לב ל"התאמות" — זה החלק שחוסך שעות דיבאג: Claude מקבל את המפרט של כל רכיב מהמלאי ובודק תאימות של **רמות לוגיות**, **זרמים**, **פינים** ו**פרוטוקולים**, ולא רק "מה צריך לקנות".

### עוד רעיונות לפרומפטים

| פרומפט | מה כדאי לשים לב |
|---|---|
| `תחנת מזג אוויר עם תצוגה ושליחת נתונים ל-WiFi` | בחירת חיישנים לפי דיוק, צריכת זרם בשינה עמוקה |
| `רובוט קטן שנמנע ממכשולים, על סוללה` | דרייבר מנועים, הפרדת מתחים, HC-SR04 על 3.3V |
| `מד מרחק לחניה בחניון עם לד שמשנה צבע` | WS2812B על 3.3V לוגי, נגד על קו הנתונים |
| `חיישן תנועה שמדליק תאורה בארון, על סוללת 18650` | זמן חיים של סוללה, MOSFET במקום ממסר |

---

## התחלה מהירה

1. **פותחים את האפליקציה:** [morbuzaglo.github.io/rechivon](https://morbuzaglo.github.io/rechivon/)
   באייפון: ספארי ← שיתוף ← **"הוסף למסך הבית"**. באנדרואיד/כרום: תפריט ← **"התקן אפליקציה"**.
2. **מחברים את Claude** (בשביל הזיהוי והתכנון):
   יוצרים מפתח ב-[console.anthropic.com](https://console.anthropic.com/settings/keys) ← **הגדרות** ← מדביקים ← **"בדיקת חיבור"**.
   ברירת המחדל היא `claude-sonnet-5-5`, ואפשר לשנות מודל באותו מסך.
3. **(לא חובה) סנכרון בין מכשירים:**
   **הגדרות** ← **"יצירת טוקן ב-GitHub"** (נפתח עם הרשאת `gist` בלבד) ← מדביקים ← **"חיבור וסנכרון"**.
   בטלפון השני מדביקים את אותו טוקן — והמלאי נטען.
4. רוצים לראות איך זה נראה מלא? **הגדרות ← ייבוא גיבוי** עם [`examples/sample-inventory.json`](examples/sample-inventory.json), או **"טען נתוני דוגמה"** במסך הראשי.

---

## ארכיטקטורה

אפליקציה סטטית לגמרי: אין שרת משלה. הדפדפן מדבר ישירות עם ה-API של Anthropic ועם ה-API של GitHub.

```mermaid
flowchart LR
    subgraph Browser["🌐 הדפדפן (PWA)"]
        UI["ממשק<br/>js/app.js"]
        DB[("IndexedDB<br/>מלאי + פרויקטים")]
        LS[("localStorage<br/>מפתחות והגדרות")]
        SW["Service Worker<br/>עבודה אופליין"]
        UI <--> DB
        UI <--> LS
    end
    UI -- "תמונות / קישור / מלאי + פרומפט" --> API["Claude API<br/>Sonnet"]
    API -- "web_fetch / web_search" --> ALI["עמוד המוצר<br/>בעליאקספרס"]
    API -- "JSON מובנה" --> UI
    UI <-- "סנכרון (PATCH / GET)" --> GIST[("GitHub Gist פרטי")]
```

### זרימת התכנון

```mermaid
sequenceDiagram
    actor U as משתמש
    participant A as רכיבון
    participant C as Claude Sonnet
    U->>A: "השקיה אוטומטית לעציץ…"
    A->>C: system: מהנדס אלקטרוניקה + כללי בדיקה<br/>user: פרומפט + מלאי (id, שם, מק״ט, כמות, מפרט)
    C-->>A: JSON — items / missing / adaptations / steps
    A->>A: אימות: רק id שקיימים במלאי, כמויות ≥ 1
    A-->>U: תוכנית עם זמינות, פערים והתאמות
    U->>A: שמירה כפרויקט
```

### מבנה הקבצים

<div dir="ltr">

```
rechivon/
├── index.html              # shell + fonts + manifest
├── styles.css              # design tokens, RTL layout, components
├── manifest.webmanifest    # PWA
├── sw.js                   # network-first cache for offline use
├── js/
│   ├── app.js              # router, views, sheets, flows
│   ├── ai.js               # Claude API: photo / AliExpress / project planning
│   ├── sync.js             # GitHub Gist sync (last-writer-wins)
│   ├── db.js               # IndexedDB persistence + settings
│   ├── illustrations.js    # hand-made SVG illustrations per category
│   └── icons.js            # stroke icon set
├── examples/
│   └── sample-inventory.json
└── docs/images/            # README visuals
```

</div>

### מודל הנתונים

<div dir="ltr">

```ts
type Component = {
  id: string; name: string; category: 'mcu' | 'sensor' | 'module' | 'passive' | 'semi'
    | 'display' | 'motor' | 'power' | 'connector' | 'tool' | 'other';
  partNumber?: string; manufacturer?: string; description?: string;
  specs: { k: string; v: string }[];
  quantity: number; minQty?: number; location?: string;
  link?: string; price?: string; image?: string /* data URL, 420px */;
  source: 'manual' | 'photo' | 'aliexpress';
};

type Project = {
  id: string; name: string; prompt?: string; status: 'idea' | 'plan' | 'work' | 'done';
  items: { componentId: string; qty: number; role?: string }[];
  missing: { name: string; qty: number; why?: string; category?: string; searchQuery?: string }[];
  adaptations: { title: string; detail: string; severity: 'high' | 'medium' | 'low' }[];
  steps: string[]; summary?: string;
};
```

</div>

### פרטים טכניים מעניינים

- **קריאה ל-Claude ישירות מהדפדפן** עם הכותרת `anthropic-dangerous-direct-browser-access`, בלי שרת ביניים. ה-AI מתבקש להחזיר JSON בלבד, והפענוח סובלני (בלוק ```` ```json ````, או האובייקט החיצוני בטקסט).
- **עליאקספרס:** ניסיון עם `web_fetch` + `web_search` כ-server tools; אם גרסת הכלי לא נתמכת (400), נופלים אוטומטית לגרסה אחרת ואז ל-`web_search` בלבד. `pause_turn` מטופל בלולאה.
- **תמונות** מוקטנות בדפדפן לפני השליחה (1400px ל-AI, 420px לשמירה) כדי לחסוך טוקנים ומקום.
- **סנכרון:** כל שינוי מסומן בחותמת זמן ונדחף ל-Gist אחרי 2.5 שניות של שקט; בפתיחה ובחזרה לאפליקציה נמשכת הגרסה העדכנית יותר. ה-Gist נמצא אוטומטית במכשיר השני לפי שם הקובץ.

---

## פרטיות ואבטחה

| מה | איפה נשמר | מי רואה |
|---|---|---|
| מלאי ופרויקטים | IndexedDB בדפדפן (+ Gist **פרטי** אם הפעלתם סנכרון) | רק אתם |
| מפתח Anthropic | `localStorage` במכשיר | נשלח רק ל-`api.anthropic.com` |
| טוקן GitHub | `localStorage` במכשיר | נשלח רק ל-`api.github.com` |
| תמונות לזיהוי | לא נשמרות בשרת | נשלחות ל-Claude לצורך הזיהוי בלבד |

> [!IMPORTANT]
> המפתחות נשמרים בדפדפן בטקסט רגיל. השתמשו במכשירים אישיים, צרו לטוקן GitHub הרשאת `gist` **בלבד**, ושקלו להגדיר [מגבלת הוצאה](https://console.anthropic.com/settings/limits) למפתח של Anthropic.

> [!TIP]
> אל תשתפו מפתחות בצ׳אט, באימייל או ב-issue. אם מפתח נחשף — מחקו אותו וצרו חדש.

---

## הרצה מקומית ו-Fork

אין תלויות ואין build. כל שרת סטטי עובד:

<div dir="ltr">

```bash
git clone https://github.com/morbuzaglo/rechivon.git
cd rechivon
python3 -m http.server 8080
# → http://localhost:8080
```

</div>

**לגרסה משלכם:** Fork ← **Settings ← Pages** ← Branch: `main` / `(root)` ← Save. תוך דקה האפליקציה זמינה ב-`https://<user>.github.io/rechivon/`.

רוצים לשנות קטגוריות, צבעים או פרומפטים?
- קטגוריות ואילוסטרציות: [`js/illustrations.js`](js/illustrations.js) (+ `CATEGORY_GUIDE` ב-[`js/ai.js`](js/ai.js))
- פלטת הצבעים: משתני ה-CSS בראש [`styles.css`](styles.css)
- הנחיות ה-AI וסכמות ה-JSON: [`js/ai.js`](js/ai.js)

---

## מפת דרכים

- [x] מלאי עם קטגוריות, חיפוש ומיקומים
- [x] זיהוי רכיבים מתמונה
- [x] ייבוא מעליאקספרס (קישור / צילום מסך)
- [x] תכנון פרויקט עם AI, פערים והתאמות
- [x] סנכרון בין מכשירים
- [ ] סריקת ברקוד / QR על קופסאות אחסון
- [ ] ייבוא היסטוריית הזמנות מלאה מעליאקספרס
- [ ] יצירת שרטוט חיווט (Fritzing / Mermaid) מתוך התוכנית
- [ ] ייצוא BOM ל-CSV
- [ ] מצב כהה

רעיונות ובאגים — ב-[Issues](https://github.com/morbuzaglo/rechivon/issues). Pull requests מתקבלים בשמחה.

---

## רישיון

[MIT](LICENSE) © [morbuzaglo](https://github.com/morbuzaglo)

</div>

<details>
<summary><b>English summary</b></summary>

**Rechivon** is a Hebrew (RTL), zero-build, offline-capable PWA for makers and engineers to manage their electronic components inventory.

- **Add components** manually, from a **photo** (Claude Sonnet vision identifies parts, part numbers, specs and quantities), or from an **AliExpress link / screenshot** (Claude reads the product page with `web_fetch`/`web_search`, lists the variants, you pick what you bought and how many packs).
- **Plan projects from a prompt:** Claude receives your inventory and returns a structured plan: which parts to use, what's missing (with ready-made search queries), and **engineering adaptations** (logic levels, current limits, pin constraints) ranked by severity.
- **Data** lives in IndexedDB, with optional **sync across devices** via a private GitHub Gist. API keys stay in the browser and go only to `api.anthropic.com` / `api.github.com`.
- **Stack:** vanilla JS modules, hand-drawn SVG illustrations, no dependencies. Run locally with any static server; fork + enable GitHub Pages to host your own.

Live app: https://morbuzaglo.github.io/rechivon/

</details>
