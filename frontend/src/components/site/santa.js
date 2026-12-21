// Santa Claus for the Christmas look: waving with one hand and holding a wrapped gift in the other.
// One SVG, so it can be shown as an image; the waving arm moves unless the visitor prefers less
// motion.
export const SANTA_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 400" width="320" height="400">
<defs>
  <linearGradient id="coat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0303A"/><stop offset="1" stop-color="#A8141B"/></linearGradient>
  <linearGradient id="fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EDE3D8"/></linearGradient>
  <radialGradient id="face" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#FAD4B4"/><stop offset="1" stop-color="#EDB48E"/></radialGradient>
  <style>
    .wave { transform-origin: 232px 204px; animation: wave 2.4s ease-in-out infinite; }
    @keyframes wave { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-14deg); } }
    @media (prefers-reduced-motion: reduce) { .wave { animation: none; } }
  </style>
</defs>
<ellipse cx="160" cy="388" rx="104" ry="10" fill="#000" opacity=".25"/>
<!-- boots and trousers -->
<rect x="108" y="306" width="40" height="48" fill="#B3161D"/>
<rect x="172" y="306" width="40" height="48" fill="#B3161D"/>
<rect x="104" y="344" width="46" height="36" rx="8" fill="#1C1C1C"/>
<ellipse cx="102" cy="372" rx="22" ry="11" fill="#1C1C1C"/>
<rect x="170" y="344" width="46" height="36" rx="8" fill="#1C1C1C"/>
<ellipse cx="218" cy="372" rx="22" ry="11" fill="#1C1C1C"/>
<!-- coat -->
<path d="M90 190Q160 164 230 190L252 318Q160 340 68 318Z" fill="url(#coat)"/>
<path d="M66 312Q160 338 254 312L256 334Q160 362 64 334Z" fill="url(#fur)"/>
<rect x="150" y="194" width="20" height="124" fill="url(#fur)"/>
<path d="M80 258Q160 276 240 258L243 284Q160 302 77 284Z" fill="#1C1C1C"/>
<rect x="139" y="262" width="42" height="30" rx="5" fill="none" stroke="#F6C744" stroke-width="6"/>
<!-- the arm holding a gift -->
<path d="M94 196Q60 232 64 284L92 288Q94 242 112 214Z" fill="url(#coat)"/>
<rect x="34" y="292" width="58" height="50" rx="4" fill="#1F6B3A"/>
<rect x="59" y="292" width="8" height="50" fill="#F6C744"/>
<rect x="34" y="312" width="58" height="8" fill="#F6C744"/>
<ellipse cx="55" cy="288" rx="10" ry="6" fill="#F6C744" transform="rotate(-20 55 288)"/>
<ellipse cx="71" cy="288" rx="10" ry="6" fill="#F6C744" transform="rotate(20 71 288)"/>
<rect x="56" y="276" width="38" height="14" rx="7" fill="url(#fur)"/>
<circle cx="84" cy="300" r="13" fill="#174D2E"/>
<!-- the waving arm -->
<g class="wave">
  <path d="M222 190Q260 168 262 120L298 128Q300 188 248 226Z" fill="url(#coat)"/>
  <ellipse cx="280" cy="120" rx="22" ry="10" fill="url(#fur)" transform="rotate(12 280 120)"/>
  <circle cx="282" cy="99" r="16" fill="#174D2E"/>
  <ellipse cx="270" cy="100" rx="6" ry="9" fill="#174D2E" transform="rotate(-30 270 100)"/>
</g>
<!-- head -->
<circle cx="160" cy="140" r="44" fill="url(#face)"/>
<path d="M112 138Q106 196 136 222Q160 244 184 222Q214 196 208 138Q196 178 160 180Q124 178 112 138Z" fill="url(#fur)"/>
<g fill="url(#fur)"><circle cx="128" cy="206" r="14"/><circle cx="146" cy="222" r="14"/><circle cx="164" cy="228" r="14"/><circle cx="182" cy="220" r="14"/><circle cx="198" cy="204" r="13"/></g>
<ellipse cx="160" cy="174" rx="7" ry="5" fill="#8B2A2A"/>
<path d="M160 164C148 150 126 152 122 168C136 160 146 166 160 170Z" fill="#FFFFFF"/>
<path d="M160 164C172 150 194 152 198 168C184 160 174 166 160 170Z" fill="#FFFFFF"/>
<circle cx="160" cy="152" r="8.5" fill="#E98A72"/>
<circle cx="133" cy="152" r="8" fill="#F07C7C" opacity=".55"/>
<circle cx="187" cy="152" r="8" fill="#F07C7C" opacity=".55"/>
<path d="M139 138q7-7 14 0M167 138q7-7 14 0" stroke="#2A1A12" stroke-width="3.2" stroke-linecap="round" fill="none"/>
<path d="M134 127q9-8 20-2M166 125q11-6 20 2" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" fill="none"/>
<!-- hat -->
<path d="M114 104Q140 26 212 44Q240 52 250 94L228 98Q218 72 204 74Q192 78 206 104Z" fill="url(#coat)"/>
<rect x="108" y="96" width="104" height="26" rx="13" fill="url(#fur)"/>
<circle cx="242" cy="100" r="15" fill="url(#fur)"/>
</svg>`;

export const SANTA_SRC = `data:image/svg+xml,${encodeURIComponent(SANTA_SVG)}`;
