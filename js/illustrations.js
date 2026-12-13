// אילוסטרציות SVG מקוריות לכל קטגוריה
export const CATEGORIES = {
  mcu:       { label: 'בקרים ולוחות פיתוח', short: 'בקרים',    tint: '#E3EFEA', ink: '#1F5F55' },
  sensor:    { label: 'חיישנים',             short: 'חיישנים',  tint: '#ECE7F4', ink: '#5B4A8B' },
  module:    { label: 'מודולים ותקשורת',     short: 'מודולים',  tint: '#E2ECF5', ink: '#2F5D8A' },
  passive:   { label: 'רכיבים פסיביים',      short: 'פסיביים',  tint: '#F4ECDF', ink: '#8A6236' },
  semi:      { label: 'מוליכים למחצה ו-IC',  short: 'IC',       tint: '#E8E8EC', ink: '#3A3F4B' },
  display:   { label: 'תצוגה ותאורה',        short: 'תצוגה',    tint: '#FBEFD9', ink: '#B7791F' },
  motor:     { label: 'מנועים ואקטואטורים',  short: 'מנועים',   tint: '#F6E4DE', ink: '#A24B32' },
  power:     { label: 'מתח וסוללות',         short: 'מתח',      tint: '#EAF2DC', ink: '#5D7A26' },
  connector: { label: 'מחברים וכבלים',       short: 'מחברים',   tint: '#F3E3E9', ink: '#9A3D62' },
  tool:      { label: 'כלים ואביזרים',       short: 'כלים',     tint: '#F1EEE6', ink: '#6B5E45' },
  other:     { label: 'אחר',                 short: 'אחר',      tint: '#EEEEEA', ink: '#5E6168' },
};

const COPPER = '#C8794A';

const art = {
  mcu: `
    <rect x="18" y="30" width="84" height="60" rx="7" fill="#2E7D6B"/>
    <rect x="18" y="30" width="84" height="60" rx="7" fill="none" stroke="#24665A" stroke-width="2"/>
    <g fill="${COPPER}">${[0,1,2,3,4,5,6,7,8,9].map(i => `<rect x="${25 + i*7.4}" y="34" width="3.6" height="5" rx="1"/><rect x="${25 + i*7.4}" y="81" width="3.6" height="5" rx="1"/>`).join('')}</g>
    <rect x="48" y="48" width="26" height="26" rx="3" fill="#1D2433"/>
    <g stroke="#9AA3B2" stroke-width="1.6">${[0,1,2,3].map(i => `<line x1="${52+i*6}" y1="45" x2="${52+i*6}" y2="48"/><line x1="${52+i*6}" y1="74" x2="${52+i*6}" y2="77"/>`).join('')}</g>
    <circle cx="53" cy="53" r="1.6" fill="#5E6575"/>
    <rect x="8" y="51" width="16" height="18" rx="3" fill="#C9CED6"/><rect x="11" y="55" width="10" height="10" rx="1.5" fill="#9AA3B2"/>
    <circle cx="88" cy="50" r="3" fill="#F3C969"/><circle cx="88" cy="70" r="3" fill="#E57B5A"/>
    <path d="M78 60 H95" stroke="#4FA08D" stroke-width="1.5" stroke-dasharray="2 2"/>`,
  sensor: `
    <rect x="26" y="46" width="68" height="48" rx="6" fill="#6B5AA0"/>
    <g fill="${COPPER}">${[0,1,2].map(i => `<rect x="${48+i*9}" y="88" width="4" height="12" rx="1"/>`).join('')}</g>
    <circle cx="60" cy="56" r="25" fill="#F7F5FB"/>
    <g stroke="#D9D2EA" stroke-width="1.4" fill="none">
      <path d="M38 50 Q60 36 82 50"/><path d="M37 60 Q60 46 83 60"/><path d="M40 69 Q60 57 80 69"/>
      <path d="M50 33 Q46 56 50 79"/><path d="M70 33 Q74 56 70 79"/><path d="M60 31 V81"/>
    </g>
    <g stroke="#8E7CC3" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8">
      <path d="M92 28 q7 7 0 14"/><path d="M99 22 q12 13 0 26"/>
    </g>`,
  module: `
    <rect x="22" y="40" width="76" height="52" rx="6" fill="#2F6CA3"/>
    <rect x="34" y="50" width="30" height="30" rx="3" fill="#C9CED6"/>
    <rect x="38" y="54" width="22" height="22" rx="2" fill="#AEB5C0"/>
    <path d="M70 52 h20 v6 h-16 v6 h16 v6 h-16 v6 h20" stroke="${COPPER}" stroke-width="2.6" fill="none" stroke-linejoin="round"/>
    <g fill="${COPPER}">${[0,1,2,3,4,5].map(i => `<circle cx="${32+i*11}" cy="86" r="2.4"/>`).join('')}</g>
    <g stroke="#5E9BD1" stroke-width="2.4" fill="none" stroke-linecap="round">
      <path d="M60 30 q0 0 0 0"/><path d="M50 30 q10 -10 20 0"/><path d="M43 24 q17 -17 34 0"/>
    </g>
    <circle cx="60" cy="31" r="2.8" fill="#5E9BD1"/>`,
  passive: `
    <line x1="10" y1="60" x2="36" y2="60" stroke="#9AA3B2" stroke-width="3" stroke-linecap="round"/>
    <line x1="84" y1="60" x2="110" y2="60" stroke="#9AA3B2" stroke-width="3" stroke-linecap="round"/>
    <path d="M34 48 q0 -6 8 -6 h36 q8 0 8 6 v24 q0 6 -8 6 h-36 q-8 0 -8 -6z" fill="#E9CFA3"/>
    <rect x="44" y="42" width="5" height="36" fill="#7A4B2A"/>
    <rect x="54" y="42" width="5" height="36" fill="#1D2433"/>
    <rect x="63" y="42" width="5" height="36" fill="#D0473B"/>
    <rect x="75" y="42" width="4" height="36" fill="#D4A63A"/>
    <path d="M38 50 q2 -4 8 -4 h30" stroke="#F6E6C8" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <g transform="translate(78 82)">
      <rect x="0" y="0" width="18" height="22" rx="4" fill="#3E6FB0"/><rect x="0" y="0" width="5" height="22" rx="2" fill="#8FB1DE"/>
      <line x1="6" y1="22" x2="6" y2="32" stroke="#9AA3B2" stroke-width="2"/><line x1="13" y1="22" x2="13" y2="32" stroke="#9AA3B2" stroke-width="2"/>
    </g>`,
  semi: `
    <g fill="#B9C0CB">${[0,1,2,3,4].map(i => `<rect x="${33+i*12}" y="28" width="6" height="12" rx="1.5"/><rect x="${33+i*12}" y="80" width="6" height="12" rx="1.5"/>`).join('')}</g>
    <rect x="24" y="38" width="72" height="44" rx="5" fill="#2A2F3A"/>
    <path d="M24 54 a6 6 0 0 1 0 12" fill="#4A5160"/>
    <circle cx="34" cy="72" r="2.6" fill="#4A5160"/>
    <rect x="44" y="52" width="40" height="4" rx="2" fill="#5E6575"/>
    <rect x="44" y="61" width="26" height="4" rx="2" fill="#5E6575"/>
    <path d="M24 42 q0 -4 5 -4 h62" stroke="#3A4150" stroke-width="2" fill="none"/>`,
  display: `
    <rect x="18" y="30" width="84" height="56" rx="7" fill="#1D2433"/>
    <rect x="25" y="37" width="70" height="38" rx="3" fill="#0E1420"/>
    <g fill="#7FD6F2">
      <rect x="31" y="43" width="34" height="5" rx="2"/><rect x="31" y="53" width="50" height="5" rx="2" opacity=".7"/>
      <rect x="31" y="63" width="22" height="5" rx="2" opacity=".5"/>
    </g>
    <g fill="${COPPER}">${[0,1,2,3].map(i => `<rect x="${48+i*7}" y="86" width="4" height="9" rx="1"/>`).join('')}</g>
    <g transform="translate(88 70)">
      <circle cx="10" cy="10" r="16" fill="#F3C969" opacity=".25"/>
      <path d="M2 14 v-6 a8 8 0 0 1 16 0 v6z" fill="#E8574A"/><rect x="0" y="14" width="20" height="4" rx="1" fill="#C23F33"/>
      <line x1="6" y1="18" x2="6" y2="30" stroke="#9AA3B2" stroke-width="2"/><line x1="14" y1="18" x2="14" y2="27" stroke="#9AA3B2" stroke-width="2"/>
    </g>`,
  motor: `
    <rect x="20" y="40" width="58" height="44" rx="8" fill="#8C939F"/>
    <rect x="20" y="40" width="58" height="12" rx="6" fill="#A9AFB9"/>
    <rect x="28" y="40" width="4" height="44" fill="#7A818D"/><rect x="66" y="40" width="4" height="44" fill="#7A818D"/>
    <rect x="78" y="52" width="10" height="20" rx="2" fill="#C9CED6"/>
    <rect x="88" y="59" width="12" height="6" rx="2" fill="#D9DDE3"/>
    <g transform="translate(100 62)">
      <circle r="12" fill="#C8794A"/><circle r="4" fill="#F1EEE6"/>
      ${[0,45,90,135,180,225,270,315].map(a => `<rect x="-2.5" y="-15.5" width="5" height="6" rx="1" fill="#C8794A" transform="rotate(${a})"/>`).join('')}
    </g>
    <path d="M30 84 q-6 12 -16 14" stroke="#D0473B" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M38 84 q-4 14 -18 18" stroke="#1D2433" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  power: `
    <rect x="30" y="30" width="54" height="68" rx="9" fill="#2A2F3A"/>
    <rect x="47" y="22" width="20" height="10" rx="3" fill="#8C939F"/>
    <rect x="30" y="30" width="54" height="22" rx="9" fill="#7BA53C"/>
    <rect x="30" y="44" width="54" height="8" fill="#7BA53C"/>
    <path d="M60 58 l-10 18 h8 l-4 14 l14 -20 h-9 l5 -12z" fill="#F3C969"/>
    <text x="57" y="45" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="700" font-size="11" fill="#fff">3.7V</text>
    <g stroke="#7BA53C" stroke-width="2.4" stroke-linecap="round"><line x1="96" y1="44" x2="96" y2="56"/><line x1="90" y1="50" x2="102" y2="50"/></g>`,
  connector: `
    <rect x="20" y="70" width="80" height="14" rx="3" fill="#1D2433"/>
    <g fill="#D4A63A">${[0,1,2,3,4,5].map(i => `<rect x="${27+i*12.5}" y="60" width="4" height="10"/><rect x="${27+i*12.5}" y="84" width="4" height="10"/>`).join('')}</g>
    <path d="M29 60 C29 30, 60 42, 62 22" stroke="#D0473B" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M54 60 C54 38, 82 44, 90 24" stroke="#3E6FB0" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M79 60 C80 46, 98 50, 104 38" stroke="#E9B53E" stroke-width="4" fill="none" stroke-linecap="round"/>
    <rect x="58" y="14" width="8" height="12" rx="2" fill="#2A2F3A"/><rect x="86" y="16" width="8" height="12" rx="2" fill="#2A2F3A" transform="rotate(20 90 22)"/>`,
  tool: `
    <rect x="34" y="20" width="52" height="82" rx="10" fill="#E9B53E"/>
    <rect x="40" y="26" width="40" height="70" rx="7" fill="#2A2F3A"/>
    <rect x="45" y="32" width="30" height="16" rx="2" fill="#B9D7A8"/>
    <text x="60" y="44.5" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="700" font-size="10" fill="#2A2F3A">5.02</text>
    <circle cx="60" cy="68" r="12" fill="#5E6575"/><circle cx="60" cy="68" r="8" fill="#8C939F"/>
    <rect x="58.5" y="57" width="3" height="10" rx="1.5" fill="#F1EEE6"/>
    <circle cx="49" cy="88" r="3" fill="#D0473B"/><circle cx="71" cy="88" r="3" fill="#1D2433" stroke="#8C939F"/>`,
  other: `
    <path d="M60 22 L96 40 V80 L60 98 L24 80 V40z" fill="#C9B79C"/>
    <path d="M60 22 L96 40 L60 58 L24 40z" fill="#DCCDB4"/>
    <path d="M60 58 V98" stroke="#B3A084" stroke-width="2"/>
    <path d="M42 31 L78 49 V62" stroke="#EADFCB" stroke-width="5" fill="none"/>
    <circle cx="60" cy="42" r="3" fill="${COPPER}"/>`,
};

export function illo(cat, size = 120) {
  const c = CATEGORIES[cat] ? cat : 'other';
  return `<svg class="illo" viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true">${art[c]}</svg>`;
}

export function logo(size = 34) {
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" rx="12" fill="#1F5F55"/>
    <g stroke="${COPPER}" stroke-width="2.6" stroke-linecap="round">
      <line x1="17" y1="9" x2="17" y2="14"/><line x1="24" y1="9" x2="24" y2="14"/><line x1="31" y1="9" x2="31" y2="14"/>
      <line x1="17" y1="34" x2="17" y2="39"/><line x1="24" y1="34" x2="24" y2="39"/><line x1="31" y1="34" x2="31" y2="39"/>
    </g>
    <rect x="13" y="14" width="22" height="20" rx="4" fill="#F6F3EC"/>
    <circle cx="18" cy="19" r="1.8" fill="${COPPER}"/>
    <path d="M18 27 h6 l3 -4 h4" stroke="#1F5F55" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

// אילוסטרציות גדולות למצבים ריקים
export const scenes = {
  emptyInventory: `<svg viewBox="0 0 320 200" class="scene" aria-hidden="true">
    <ellipse cx="160" cy="178" rx="130" ry="10" fill="#E7E1D3"/>
    <rect x="50" y="70" width="220" height="104" rx="14" fill="#F4F0E6" stroke="#D9D0BD" stroke-width="2"/>
    <g fill="#D9D0BD">${Array.from({length: 7}, (_, r) => Array.from({length: 18}, (_, c) => `<circle cx="${68 + c*11}" cy="${86 + r*12}" r="2"/>`).join('')).join('')}</g>
    <rect x="50" y="122" width="220" height="5" fill="#E7E1D3"/>
    <g transform="translate(82 30) scale(.55)">${art.mcu}</g>
    <g transform="translate(160 60) scale(.42)">${art.passive}</g>
    <g transform="translate(200 20) scale(.5)">${art.sensor}</g>
    <path d="M118 96 C140 70, 170 120, 196 92" stroke="#C8794A" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M130 140 C160 110, 200 160, 236 130" stroke="#3E6FB0" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <g fill="#F3C969"><path d="M40 40 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3z"/><path d="M286 56 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z"/></g>
  </svg>`,
  emptyProjects: `<svg viewBox="0 0 320 200" class="scene" aria-hidden="true">
    <ellipse cx="160" cy="180" rx="120" ry="9" fill="#E7E1D3"/>
    <rect x="70" y="36" width="180" height="136" rx="10" fill="#FFFDF8" stroke="#D9D0BD" stroke-width="2"/>
    <g stroke="#E9E3D5" stroke-width="1">${Array.from({length: 11}, (_, i) => `<line x1="${82+i*16}" y1="44" x2="${82+i*16}" y2="164"/>`).join('')}${Array.from({length: 8}, (_, i) => `<line x1="78" y1="${52+i*16}" x2="242" y2="${52+i*16}"/>`).join('')}</g>
    <path d="M100 140 h40 v-40 h50 v30 h30" stroke="#1F5F55" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="100" cy="140" r="6" fill="#C8794A"/><circle cx="220" cy="130" r="6" fill="#C8794A"/>
    <rect x="150" y="84" width="34" height="30" rx="4" fill="#2A2F3A"/>
    <path d="M118 70 h24 M118 78 h16" stroke="#C8B99D" stroke-width="3" stroke-linecap="round"/>
    <g transform="translate(238 18) rotate(35)"><rect width="12" height="70" rx="3" fill="#E9B53E"/><path d="M0 70 l6 12 l6 -12z" fill="#F1D9A8"/><rect width="12" height="10" rx="3" fill="#D0473B"/></g>
  </svg>`,
  ai: `<svg viewBox="0 0 120 120" class="scene-sm" aria-hidden="true">
    <circle cx="60" cy="60" r="46" fill="#E3EFEA"/>
    <rect x="38" y="38" width="44" height="44" rx="8" fill="#1F5F55"/>
    <g stroke="#C8794A" stroke-width="3" stroke-linecap="round">${[0,1,2].map(i => `<line x1="${48+i*12}" y1="28" x2="${48+i*12}" y2="38"/><line x1="${48+i*12}" y1="82" x2="${48+i*12}" y2="92"/><line x1="28" y1="${48+i*12}" x2="38" y2="${48+i*12}"/><line x1="82" y1="${48+i*12}" x2="92" y2="${48+i*12}"/>`).join('')}</g>
    <path d="M60 46 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4z" fill="#F3C969"/>
  </svg>`,
};
