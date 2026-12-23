// The Godawan, the great Indian bustard, on a blue pottery wall plate: our own drawing of the bird
import * as C from "./core.js";
import * as M from "./motifs.js";
import { blue } from "./craft2.js";
const { TAU, sin, cos, put, group, mesh, scene, ring, mat, THREE } = C;
const { dot, petal, flower, leaf, arcs, beads, place } = M;
const CO = "#1c4c9f",
  TU = "#2fa3b4",
  NA = "#12306b",
  WH = "#f3f4ee",
  YE = "#e3b23c",
  SK = "#9ec3ea";
const shape = (g, c, f, line = NA, t = 9) => {
  g.beginPath();
  f();
  g.closePath();
  g.fillStyle = c;
  g.fill();
  if (line) {
    g.strokeStyle = line;
    g.lineWidth = t;
    g.stroke();
  }
};
const bird = (g) => {
  // legs, long and pale, walking
  for (const [x, k, f] of [
    [470, 760, -26],
    [548, 764, 30],
  ]) {
    g.strokeStyle = NA;
    g.lineWidth = 25;
    const leg = () => {
      g.beginPath();
      g.moveTo(x, 610);
      g.lineTo(x + f * 0.4, 690);
      g.lineTo(x + f * 0.1, k);
      g.moveTo(x + f * 0.1 - 24, k + 13);
      g.lineTo(x + f * 0.1, k);
      g.lineTo(x + f * 0.1 + 46, k + 12);
      g.moveTo(x + f * 0.1, k);
      g.lineTo(x + f * 0.1 + 26, k + 24);
      g.stroke();
    };
    leg();
    g.strokeStyle = YE;
    g.lineWidth = 12;
    leg();
  }
  // tail
  shape(g, TU, () => {
    g.moveTo(330, 470);
    g.bezierCurveTo(270, 470, 210, 500, 178, 548);
    g.bezierCurveTo(230, 560, 300, 566, 372, 560);
  });
  for (let i = 0; i < 4; i++) leaf(g, 330, 508 + i * 12, 128, -1.75 - i * 0.05, i % 2 ? CO : SK, NA);
  // body, neck and head in one line, white beneath
  shape(g, WH, () => {
    g.moveTo(300, 492);
    g.bezierCurveTo(330, 420, 440, 392, 545, 402);
    g.bezierCurveTo(596, 396, 618, 350, 618, 290);
    g.bezierCurveTo(618, 240, 598, 214, 606, 184);
    g.bezierCurveTo(626, 154, 690, 158, 704, 188);
    g.bezierCurveTo(706, 212, 688, 226, 672, 236);
    g.bezierCurveTo(662, 290, 676, 350, 690, 400);
    g.bezierCurveTo(700, 430, 698, 450, 692, 480);
    g.bezierCurveTo(684, 570, 600, 634, 490, 634);
    g.bezierCurveTo(390, 634, 310, 580, 300, 492);
  });
  // the crown, dark, its crest swept back
  shape(
    g,
    NA,
    () => {
      g.moveTo(700, 184);
      g.bezierCurveTo(688, 150, 636, 140, 606, 166);
      g.bezierCurveTo(580, 172, 560, 178, 530, 172);
      g.bezierCurveTo(548, 200, 580, 206, 606, 198);
      g.bezierCurveTo(640, 178, 672, 176, 700, 184);
    },
    null,
  );
  // beak and eye
  shape(
    g,
    YE,
    () => {
      g.moveTo(701, 186);
      g.quadraticCurveTo(750, 190, 772, 210);
      g.quadraticCurveTo(730, 218, 698, 210);
    },
    NA,
    7,
  );
  dot(g, 668, 197, 11, NA);
  dot(g, 671, 194, 4, WH);
  // the fine marks of the neck, and the black band across the breast
  for (let r = 0; r < 7; r++) for (let i = 0; i < 4; i++) dot(g, 627 + i * 11 + (r % 2) * 5, 258 + r * 19, 3.2, CO);
  g.save();
  g.beginPath();
  g.moveTo(560, 418);
  g.bezierCurveTo(610, 436, 656, 426, 690, 400);
  g.lineTo(697, 440);
  g.bezierCurveTo(660, 474, 604, 482, 556, 462);
  g.closePath();
  g.fillStyle = NA;
  g.fill();
  g.restore();
  for (let i = 0; i < 6; i++) dot(g, 580 + i * 20, 452 - Math.max(0, i - 2) * 5, 5, YE);
  // the folded wing: rows of painted feathers
  shape(g, CO, () => {
    g.moveTo(560, 418);
    g.bezierCurveTo(480, 392, 370, 414, 312, 470);
    g.bezierCurveTo(270, 505, 236, 530, 214, 560);
    g.bezierCurveTo(330, 580, 480, 590, 552, 530);
    g.bezierCurveTo(586, 498, 586, 450, 560, 418);
  });
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 7 - r; i++) {
      const x = 540 - i * 42 - r * 26,
        y = 440 + r * 28 + i * (6 + r);
      place(g, x, y, -1.95, 60, () => {
        petal(g, 1, 0.42, WH);
        petal(g, 0.8, 0.28, r % 2 ? TU : SK);
        petal(g, 0.42, 0.13, r % 2 ? YE : CO);
      });
    }
  for (let i = 0; i < 5; i++) leaf(g, 420 - i * 22, 556 + i * 1.5, 170, -1.68 - i * 0.03, i % 2 ? WH : TU, NA);
};
const plate = (g) => {
  g.scale(2.048, 2.048);
  // the rim: petals of blue and turquoise, a flower between each pair
  dot(g, 500, 500, 500, CO);
  for (let i = 0; i < 28; i++)
    place(g, 500, 500, (i * TAU) / 28, 1, () => {
      g.translate(0, -384);
      petal(g, 104, 38, WH);
      petal(g, 88, 26, i % 2 ? TU : SK);
      petal(g, 52, 11, i % 2 ? YE : NA);
    });
  for (let i = 0; i < 28; i++) {
    const a = ((i + 0.5) * TAU) / 28;
    flower(g, 500 + sin(a) * 470, 500 - cos(a) * 470, 17, { n: 6, c: WH, core: YE });
  }
  dot(g, 500, 500, 386, WH);
  arcs(g, 500, 500, 386, NA, 8);
  arcs(g, 500, 500, 370, TU, 7);
  arcs(g, 500, 500, 357, NA, 3);
  g.save();
  g.beginPath();
  g.arc(500, 500, 355, 0, TAU);
  g.clip();
  // the low sun of the Thar, dunes and dry grass
  dot(g, 318, 318, 70, YE);
  for (let i = 0; i < 20; i++) place(g, 318, 318, (i * TAU) / 20, 1, () => (g.translate(0, -80), petal(g, 30, 7, i % 2 ? TU : YE)));
  dot(g, 318, 318, 52, "#f0cf78");
  shape(g, SK, () => {
    g.moveTo(130, 720);
    g.bezierCurveTo(300, 640, 420, 690, 540, 720);
    g.bezierCurveTo(680, 660, 780, 660, 880, 720);
    g.lineTo(880, 880);
    g.lineTo(130, 880);
  });
  shape(g, TU, () => {
    g.moveTo(130, 780);
    g.bezierCurveTo(320, 730, 520, 770, 640, 780);
    g.bezierCurveTo(740, 750, 820, 760, 880, 790);
    g.lineTo(880, 900);
    g.lineTo(130, 900);
  });
  for (const [x, y, s] of [
    [222, 748, 1.1],
    [286, 790, 0.8],
    [742, 752, 1.15],
    [808, 700, 0.8],
    [678, 800, 0.8],
    [396, 806, 0.7],
  ])
    for (let i = -3; i <= 3; i++) {
      g.strokeStyle = i % 2 ? CO : NA;
      g.lineWidth = 6 * s;
      g.beginPath();
      g.moveTo(x + i * 3, y);
      g.quadraticCurveTo(x + i * 6 * s, y - 60 * s, x + i * 21 * s, y - (112 - i * i * 5) * s);
      g.stroke();
      if (i % 2) for (let k = 0; k < 4; k++) dot(g, x + i * (21 - k * 3) * s, y - (112 - i * i * 5 - k * 11) * s, 5 * s, YE);
    };
  for (const [x, y] of [
    [784, 470],
    [212, 470],
    [250, 600],
    [752, 590],
  ]) {
    for (const a of [0.8, -0.8, 2.3, -2.3]) leaf(g, x, y, 32, a, TU);
    flower(g, x, y, 24, { n: 8, c: CO, c2: SK, core: YE });
  }
  g.save();
  g.translate(506, 496);
  g.scale(0.92, 0.92);
  g.translate(-478, -470);
  bird(g);
  g.restore();
  g.restore();
};
export default {
  GODAWAN: () =>
    scene(
      put(
        group(
          put(mesh(new THREE.CircleGeometry(1.44, 160), blue(plate, 2048, 2048)), { z: 0.02 }),
          ring(1.46, 0.06, mat({ color: "#17418d", roughness: 0.12 })),
        ),
        { y: 1.54, rx: -0.2, ry: 0.14 },
      ),
      { bg: "#eadbc6", from: [0, 2.0, 8], look: [0, 1.44, 0], fov: 25.5, key: 9 },
    ),
};
