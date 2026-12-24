# data/inbox.json – רכיבים שממתינים לכניסה לרכיבון

המלאי עצמו נשמר בדפדפן ומסתנכרן ל-Gist פרטי. הקובץ הזה הוא "תיבת דואר נכנס": בכל פתיחה של האפליקציה (אחרי הסנכרון מהענן) היא קוראת אותו וממזגת כל פריט **פעם אחת בלבד**, לפי `key`. המפתחות שכבר נכנסו נשמרים ב-`state.importedKeys` ומסתנכרנים ל-Gist, כך שמכשיר שני לא מכניס אותם שוב.

## מבנה פריט

```json
{
  "key": "ali-<orderId>-<n>",
  "mode": "backfill | arrival",
  "orderId": "1124279323556474",
  "orderDate": "2026-11-27",
  "orderUrl": "https://www.aliexpress.com/p/order/detail.html?orderId=1124279323556474",
  "component": {
    "name": "", "category": "mcu|sensor|module|passive|semi|display|motor|power|connector|tool|other",
    "partNumber": "", "manufacturer": "", "description": "",
    "specs": [{ "k": "", "v": "" }],
    "quantity": 1, "unit": "יח׳", "price": "₪0.00",
    "image": "https://...", "datasheet": "https://...", "notes": "",
    "aliexpressTitle": "", "aliexpressVariant": ""
  },
  "aliases": ["inmp441"]
}
```

- `quantity` היא מספר היחידות בפועל (חבילה של 10 × 2 = ‏20).
- מוסיפים פריטים חדשים לסוף `items` ולא מוחקים ישנים.

## איך המיזוג עובד

1. אם לרכיב קיים יש כבר את אותו `orderId` (ב-`orders` או ב-`link`): רק משלימים פרטים חסרים.
2. אם יש רכיב עם אותו מק״ט או אותו שם בדיוק: `backfill` משלים פרטים בלי לשנות כמות, `arrival` מוסיף את הכמות.
3. אם רק `aliases` מתאימים: האפליקציה שואלת את המשתמש (רכיב חדש / זהה ל-X / לא להוסיף).
4. אחרת: נוסף רכיב חדש.

"השלמת פרטים" ממלאת רק שדות ריקים (תמונה, תיאור, מק״ט, יצרן, דאטה-שיט, מחיר), מוסיפה שורות מפרט חסרות ואת ההזמנה ל-`orders`.

## פעולת איחוד כפילות (`op: "merge-dup"`)

```json
{ "key": "dup-<date>-<name>", "op": "merge-dup", "keep": "<id שנשאר>", "drop": "<id כפול>", "dropQty": 20 }
```

משלים לרכיב `keep` את ההזמנות, התמונה והשדות הריקים מ-`drop`, ומסיר את `drop`. זה קורה רק אם `drop` לא נערך מאז שנוצר, הכמות שלו היא `dropQty` והוא לא משויך לפרויקט. הכמות של `keep` לא משתנה.
