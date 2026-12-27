import { boardSize } from "../../game/board";
import type { Battle, Objective } from "../../game/types";
import { ink, brass, ivory, type Brush } from "./paint";

type Surface = CanvasRenderingContext2D;
// The skyline is drawn for a twelve by nine board and stretched to fit a larger one.
const SCENE = { width: 768, height: 576 };
const scale = (battle: Battle) => {
  const { width, height } = boardSize(battle);
  return { across: (width * 64) / SCENE.width, down: (height * 64) / SCENE.height };
};
const complete = (o: Objective) => o.progress >= o.needed;

function canopy({ oval, line }: Brush, x: number, y: number, size: number) {
  line("#61392c", size * 0.25, x, y, x, y + size * 1.65);
  oval("#174747", x, y, size, size * 0.91);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4,
      cx = x + Math.cos(a) * size * 0.68,
      cy = y + Math.sin(a) * size * 0.6;
    oval(["#22594f", "#437c51", "#779942", "#a4b749"][i % 4], cx, cy, size * 0.61, size * 0.38, -a);
    if (i % 2 === 0) {
      oval("#d96526", cx, cy, size * 0.22, size * 0.23);
      oval("#ffce66", cx, cy - size * 0.08, size * 0.18, size * 0.16);
    }
  }
}

function district(b: Brush, x: number, y: number, light: boolean) {
  const { box, line, oval } = b;
  line("#203949", 5, x - 111, y + 4, x + 111, y + 4);
  const front = light ? "#eed298" : "#726279",
    side = light ? "#9c5b44" : "#433e55";
  for (let j = -4; j <= 4; j++) {
    const h = 16 + Math.round(Math.cos(j * 4) * 7),
      dx = x + j * 17;
    box("#233549", dx - 9, y, 17, h);
    box("#5c5360", dx - 7, y, 4, h - 3);
    box(front, dx - 9, y - h, 17, h);
    box(side, dx, y - h, 8, h);
    for (const ix of [-6, -2, 3]) box("#fff0a3", dx + ix, y - h + 3, 2, 5);
    if (j % 2) canopy(b, dx, y - h - 2, 8);
    else {
      oval("#195762", dx, y - h, 9, 7);
      box("#4c9389", dx - 10, y - h, 20, 3);
      line(brass, 1.5, dx, y - h - 5, dx, y - h - 14);
    }
  }
  box("#28394b", x - 87, y, 174, 6, 3);
  box(brass, x - 86, y, 172, 2);
  oval("#172f41", x, y + 9, 13, 8);
  oval(light ? "#fff4a1" : "#c27856", x, y + 9, 8, 5);
}

function sky(c: Surface, b: Brush, phase: number) {
  const grad = c.createLinearGradient(0, 0, 0, 590);
  grad.addColorStop(0, ["#142137", "#233155", "#454576", "#785c7e", "#368fa3", "#5abfce"][phase]);
  grad.addColorStop(
    0.74,
    ["#574467", "#744c71", "#975270", "#e98b6c", "#ffb877", "#ffe58d"][phase]
  );
  grad.addColorStop(1, "#aba0bc");
  c.fillStyle = grad;
  c.fillRect(0, 0, 768, 576);
  for (let i = 0; i < 155; i++) b.oval(ivory, (i * 251) % 768, (i * i * 13) % 390, 0.9, 0.9);
  clouds(b, phase);
  for (const x of [61, 707]) b.line(ink, 6, x, 61, x, 515);
  for (const y of [61, 515]) b.line(ink, 7, 60, y, 708, y);
  for (const y of [60, 514]) b.line(brass, 2, 60, y, 708, y);
}

function clouds(b: Brush, phase: number) {
  const sy = [580, 451, 391, 285, 175, 185][phase];
  for (const r of [92, 57, 32, 20]) b.oval(r === 20 ? "#fffbd5" : "#ffdb772b", 735, sy, r, r);
  for (let i = 0; i < 84; i++) {
    const x = (i * 149) % 790,
      y = ((i * 73) % 465) + 90;
    b.oval(phase >= 4 ? "#fff8d780" : "#d0c2df40", x, y, 28 + (i % 4) * 8, 6 + (i % 9));
    b.oval("#fff9e650", x - 7, y - 6, 18, 9);
  }
  for (let i = 0; i < 4; i++) {
    district(b, 95 + i * 195, 587 - Math.min(phase, 4) * 10 - (i % 2) * 4, phase >= 4);
  }
  for (let i = 0; i < 32; i++)
    b.oval(phase >= 4 ? "#fffae3ba" : "#9992b7a1", i * 25, 579 - (i % 4) * 3, 29, 13);
}

function span({ box, line }: Brush) {
  box("#233545", 0, 554, 768, 22);
  for (let i = 0; i < 48; i++) {
    const x = i * 16;
    line("#996446", 3, x, 573, x + 8, 559, x + 16, 573);
    box("#fac77b", x + 6, 562, 4, 3);
  }
  line("#d79052", 3, 0, 554, 768, 554);
  for (let i = 0; i < 5; i++) {
    const x = i * 192;
    line(ink, 4, x - 192, 527, x - 144, 544, x - 96, 550, x - 48, 544, x, 527);
    line("#f2b66b", 1.5, x - 192, 526, x - 144, 543, x - 96, 549, x - 48, 543, x, 526);
    for (const k of [1, 3]) line(ink, 2, x - 48 * k, 543, x - 48 * k, 555);
    box(ink, x - 6, 521, 12, 35, 2);
    box("#cc8751", x - 4, 527, 8, 25);
    box("#ffe28b", x - 3, 520, 6, 4);
  }
}

function fleetLock(b: Brush, y: number, broken: boolean) {
  const { box, line, oval } = b;
  const signal = broken ? "#72ecc0" : "#f67946",
    gap = broken ? 56 : 24;
  for (const dir of [-1, 1]) {
    const dy = y + dir * gap;
    box(ink, 704, dy - 24, 53, 48, 5);
    box("#626270", 705, dy - 21, 49, 42, 3);
    box(ink, 707, dy - 18, 44, 35, 3);
    for (const n of [0, 1]) {
      const k = dy + dir * (n * 13 - 10);
      line(signal, 5, 711, k, 729, k - dir * 7, 747, k);
    }
  }
  if (!broken) {
    oval(ink, 730, y, 17, 17);
    oval("#db592f", 730, y, 14, 14);
    box(ivory, 720, y - 3, 20, 6);
  } else {
    for (let n = 0; n < 4; n++) oval("#fffad7", 715 + 12 * n, y + Math.sin(n * 4) * 12, 2, 4, n);
  }
}

function homecoming(b: Brush) {
  const { box, line, oval } = b;
  box(ink, 0, 560, 768, 16);
  box("#be7950", 0, 560, 768, 4);
  for (let i = 0; i < 15; i++) {
    const x = 58 + 46 * i + Math.sin(i * 19) * 15,
      y = 543 + (i % 3) * 3;
    const coat = ["#bd4126", "#176261", "#325069", "#b77225", "#922c44"][i % 5];
    line(ink, 6, x, 556, x, 561);
    line(coat, 4, x - 9, y - 5, x - 4, y + 3, x + 5, y + 4, x + 10, y - 2);
    box(coat, x - 6, y, 12, 558 - y, 3);
    oval(i % 2 ? "#a76042" : "#fec792", x, y - 3, 4, 5);
    oval(ink, x, y - 6, 5, 3);
    line(ivory, 2, x - 5, y + 1, x + 5, y);
  }
  for (let i = 0; i < 14; i++) canopy(b, 30 + 55 * i, 10 + (i % 3) * 6, 26);
  for (let i = 0; i < 8; i++) {
    canopy(b, 8, 84 + i * 63, 24);
    if (i !== 2 && i !== 3) canopy(b, 754, 66 + i * 72, 29);
  }
  for (const x of [21, 149, 288, 483, 735]) canopy(b, x, 548, 27);
}

// The skyline lives behind the outer bulkheads, below the coordinate plates.
export function horizon(c: Surface, b: Brush, battle: Battle) {
  if (battle.mission === 9) {
    sky(c, b, 5);
    homecoming(b);
  } else if (battle.mission === 8) {
    const caught = battle.objectives.filter(
      (o) => o.id.startsWith("anchor-") && complete(o)
    ).length;
    const lock = battle.objectives.find((o) => o.id === "renn");
    const { across, down } = scale(battle);
    c.save();
    c.scale(across, down);
    sky(c, b, caught + Number(lock !== undefined && complete(lock)));
    span(b);
    c.restore();
    if (!lock) return;
    c.save();
    c.translate((across - 1) * SCENE.width, 0);
    fleetLock(b, lock.position.y * 64 + 32, complete(lock));
    c.restore();
  }
}

function ring(c: Surface, b: Brush, battle: Battle) {
  const anchors = battle.objectives.filter((o) => o.id.startsWith("anchor-"));
  const { across, down } = scale(battle);
  const centre = { x: 384 * across, y: 288 * down };
  anchors.forEach((o, i) => {
    const live = complete(o);
    const start = -3.32 + (i * 2 * Math.PI) / 3;
    c.beginPath();
    c.ellipse(centre.x, centre.y, 286 * across, 192 * down, 0, start, start + 2.065);
    for (const [width, color] of [
      [15, "#503742a6"],
      [12, brass],
      [7, "#835945"],
      [4, live ? "#80ffd9" : "#be814c"],
    ] as const) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    }
    const x = o.position.x * 64 + 32,
      y = o.position.y * 64 + 32;
    b.oval("#513b40", x, y, 30, 30);
    b.oval(live ? "#66f2bb" : brass, x, y, 28, 28);
    b.oval(live ? "#167669" : "#553f55", x, y, 24, 24);
    for (let j = 0; j < 12; j++) {
      const angle = (j * Math.PI) / 6;
      b.oval(ivory, x + 26 * Math.cos(angle), y + 26 * Math.sin(angle), 1.7, 1.7);
    }
  });
  for (let k = 0; k < 60; k++) {
    const a = ((k + (battle.shifted ? 0.5 : 0)) * Math.PI) / 30;
    const x = Math.cos(a),
      y = Math.sin(a);
    const rim = (inset: number) =>
      [centre.x + x * (286 * across + inset), centre.y + y * (192 * down + inset)] as const;
    b.line("#fbe4ac", 2, ...rim(-6), ...rim(6));
  }
}

function springLight(b: Brush) {
  for (let i = 0; i < 7; i++) b.line("#fffcc943", 50, 290 + i * 110, 0, -60 + i * 110, 570);
  for (let i = 0; i < 100; i++) {
    const x = (i * 149) % 768,
      y = (i * i * 13) % 576;
    b.oval("#86634c42", x, y + 2, 5, 2, i);
    b.oval(["#a6ba5a", "#fff3d9", "#ef9875", "#759655"][i % 4], x, y, 5, 2, i);
  }
}

// Only ordinary floor panels receive the inlay. Keep cover, thresholds and walls intact.
export function inlay(c: Surface, b: Brush, battle: Battle) {
  if (battle.mission !== 8 && battle.mission !== 9) return;
  c.save();
  c.beginPath();
  battle.tiles.forEach((row, y) =>
    [...row].forEach((tile, x) => {
      if (tile === ".") c.rect(x * 64, y * 64, 64, 64);
    })
  );
  c.clip();
  if (battle.mission === 8) ring(c, b, battle);
  else springLight(b);
  c.restore();
}
