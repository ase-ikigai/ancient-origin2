// Toys and trinkets for the Fun look, floating in from the edges of the screen: a jhumka, a lattu
// (spinning top), a patang (kite), a wooden elephant on wheels and a stack of bangles. Each is
// one SVG on a 200 by 200 square, bright and simple like a picture book.

const wrap = (body, defs = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><defs>${defs}</defs>${body}</svg>`;
const shadow = (cx = 100, cy = 190, rx = 56) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="7" fill="#8E1F6E" opacity=".16"/>`;
const GOLD = `<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE08A"/><stop offset=".5" stop-color="#E8B43A"/><stop offset="1" stop-color="#B9852A"/></linearGradient>`;

export function jhumka() {
  const fringe = [];
  for (let x = 62, i = 0; x <= 138; x += 9.5, i++) {
    const c = ["#FFFFFF", "#E6378A", "#3FB27F"][i % 3];
    fringe.push(`<path d="M${x} 146V158" stroke="#B9852A" stroke-width="1.6"/><circle cx="${x}" cy="163" r="5" fill="${c}" stroke="#B9852A" stroke-width="1"/>`);
  }
  const stones = [70, 85, 100, 115, 130].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 118 : 116}" r="4.2" fill="${i % 2 ? "#3FB27F" : "#E6378A"}"/>`).join("");
  return wrap(
    `${shadow(100, 190, 40)}
    <path d="M100 26C100 12 116 8 120 20" stroke="url(#gold)" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="100" cy="40" r="15" fill="url(#gold)"/><circle cx="100" cy="40" r="8" fill="#E6378A"/>
    ${[0, 60, 120, 180, 240, 300].map((a) => `<circle cx="${100 + Math.cos((a * Math.PI) / 180) * 12}" cy="${40 + Math.sin((a * Math.PI) / 180) * 12}" r="1.8" fill="#fff"/>`).join("")}
    <circle cx="100" cy="60" r="4" fill="url(#gold)"/><circle cx="100" cy="69" r="3.4" fill="url(#gold)"/>
    <path d="M58 144Q58 78 100 74Q142 78 142 144Z" fill="url(#gold)"/>
    <path d="M70 100Q100 86 130 100M64 128Q100 114 136 128" stroke="#B9852A" stroke-width="2" fill="none"/>
    ${stones}
    <ellipse cx="100" cy="144" rx="43" ry="6" fill="#B9852A"/>
    ${fringe.join("")}`,
    GOLD,
  );
}

export function lattu() {
  const bands = [["#E8453C", 40], ["#FFD23F", 62], ["#3FC1C9", 84], ["#6A2BD9", 106], ["#FF8A3D", 128]];
  return wrap(
    `${shadow(100, 188, 34)}
    <clipPath id="top"><path d="M100 46C150 46 166 92 132 132L100 176L68 132C34 92 50 46 100 46Z"/></clipPath>
    <g clip-path="url(#top)">${bands.map(([c, y], i) => `<rect x="30" y="${y}" width="140" height="${i === bands.length - 1 ? 50 : 22}" fill="${c}"/>`).join("")}
      <path d="M60 58Q76 50 90 52" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round" fill="none"/></g>
    <rect x="90" y="24" width="20" height="26" rx="8" fill="#C77A3A"/>
    <path d="M100 176V192" stroke="#8D99AE" stroke-width="4" stroke-linecap="round"/>`,
  );
}

export function patang() {
  return wrap(
    `<path d="M100 18L164 92L100 166L36 92Z" fill="#E6378A"/>
    <path d="M100 18L164 92L100 92Z" fill="#FFD23F"/><path d="M36 92L100 92L100 166Z" fill="#3FC1C9"/>
    <circle cx="100" cy="92" r="14" fill="#6A2BD9"/>
    <path d="M100 18V166M36 92Q100 76 164 92" stroke="#7A4A1E" stroke-width="2.4" fill="none"/>
    <path d="M100 166L88 190H112Z" fill="#FF8A3D"/>
    <path d="M100 92Q140 130 128 170T150 200" stroke="#5A1046" stroke-width="1.4" fill="none" stroke-dasharray="3 4"/>`,
  );
}

export function elephant() {
  return wrap(
    `${shadow(105, 186, 64)}
    <rect x="38" y="138" width="134" height="12" rx="5" fill="#C77A3A"/>
    <rect x="72" y="112" width="18" height="30" rx="5" fill="#4FA8DA"/><rect x="124" y="112" width="18" height="30" rx="5" fill="#4FA8DA"/>
    <ellipse cx="110" cy="96" rx="54" ry="36" fill="#5BB5E8"/>
    <path d="M162 92Q176 96 172 112" stroke="#4FA8DA" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="58" cy="84" r="30" fill="#5BB5E8"/>
    <path d="M36 92Q20 126 38 144Q46 148 48 140Q38 126 52 108Z" fill="#5BB5E8"/>
    <ellipse cx="72" cy="84" rx="14" ry="21" fill="#F7A1C4"/>
    <circle cx="48" cy="76" r="3.6" fill="#2E1450"/>
    <path d="M84 62Q110 52 138 62L142 106Q110 116 80 106Z" fill="#E8453C"/>
    <path d="M80 106Q110 116 142 106" stroke="#FFD23F" stroke-width="4" fill="none"/>
    ${[92, 104, 116, 128].map((x) => `<circle cx="${x}" cy="84" r="3.4" fill="#FFD23F"/>`).join("")}
    <path d="M40 66Q58 50 76 62" stroke="#FFD23F" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="62" cy="160" r="14" fill="#FFD23F"/><circle cx="62" cy="160" r="5" fill="#C77A3A"/>
    <circle cx="150" cy="160" r="14" fill="#FFD23F"/><circle cx="150" cy="160" r="5" fill="#C77A3A"/>`,
  );
}

export function bangles() {
  const colors = ["#E6378A", "url(#gold)", "#3FB27F", "url(#gold)", "#3A86FF", "#E8453C", "url(#gold)"];
  const rings = colors.map((c, i) => `<ellipse cx="100" cy="${62 + i * 12}" rx="58" ry="18" fill="none" stroke="${c}" stroke-width="${c.startsWith("url") ? 5 : 9}"/>`).join("");
  const sparkle = [[48, 70], [150, 96], [60, 128], [146, 140]].map(([x, y]) => `<path d="M${x} ${y - 6}V${y + 6}M${x - 6} ${y}H${x + 6}" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`).join("");
  return wrap(`${shadow(100, 176, 56)}${rings}${sparkle}`, GOLD);
}

export const TOYS = { jhumka, lattu, patang, elephant, bangles };
export const toySrc = (name) => `data:image/svg+xml,${encodeURIComponent(TOYS[name]())}`;
