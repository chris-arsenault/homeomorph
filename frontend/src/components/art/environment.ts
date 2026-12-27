import { encounters } from "../../content/encounters";
import { boardSize } from "../../game/board";
import type { Battle } from "../../game/types";
import {
  axis,
  brass,
  brush,
  buoy,
  crate,
  garden,
  ink,
  ivory,
  lantern,
  turbine,
  vent,
} from "./paint";
import type { Brush } from "./paint";
import { horizon, inlay } from "./highOrchard";

type District = (typeof encounters)[number]["map"];

const kits = {
  depot: {
    floor: ["#e5d6b7", "#ecdcbc", "#d7c5a1"],
    edge: "#6c7976",
    trim: "#338979",
    objects: [garden, crate, vent, lantern],
  },
  receiving: {
    floor: ["#c7d3d2", "#b6c5c5", "#d4ddd7"],
    edge: "#496a7a",
    trim: "#c76b45",
    objects: [buoy, vent, crate, buoy],
  },
  orchard: {
    floor: ["#d2d6a3", "#c0c999", "#dfdcaf"],
    edge: "#607e53",
    trim: "#498d60",
    objects: [garden, garden, buoy, garden],
  },
  civic: {
    floor: ["#e7c1a9", "#dfb396", "#f0d1b0"],
    edge: "#a76347",
    trim: "#ad5f41",
    objects: [lantern, garden, lantern, crate],
  },
  works: {
    floor: ["#c1bcad", "#d4c9b1", "#bdbbb6"],
    edge: "#735a4f",
    trim: "#c06730",
    objects: [vent, turbine, vent, crate],
  },
  anchor: {
    floor: ["#c8c5d3", "#ddd3db", "#b5bacd"],
    edge: "#595075",
    trim: "#79538d",
    objects: [axis, turbine, axis, axis],
  },
};
type Kit = (typeof kits)[District];

function floor(b: Brush, kit: Kit, x: number, y: number) {
  const { box, line } = b;
  const n = x * 37 + y * 23 + x * y * 13;
  box("#576565", 0, 0, 64, 64);
  box("#897e71", 1, 0, 63, 63, 3);
  box("#fffded", 1, 0, 62, 60, 3);
  box(kit.floor[n % 3], 2, 2, 61, 59, 3);
  for (let i = 0; i < 8; i++)
    box("#624a281a", 5 + ((n + 13 * i) % 49), 5 + ((n * i) % 51), 2 + ((n + i) % 3), 1);
  for (const dx of [6, 57]) {
    box("#635c4a57", dx, 6, 2, 2);
    box("#635c4a57", dx, 54, 2, 2);
  }
  if (y === 4) {
    for (const offset of [13, 46]) {
      line(kit.trim + "80", 2, 1, offset, 63, offset);
      line(ivory + "a8", 1, 1, offset + 2, 63, offset + 2);
    }
  }
  if (n % 7 === 0) {
    line("#8d7a5a73", 1, 63, 34, 52, 39, 54, 45, 43, 61);
    line("#fff3d3bd", 1, 63, 36, 53, 40, 55, 46, 44, 61);
  }
}

function receivingDetail({ line }: Brush, trim: string, y: number) {
  if (y === 2 || y === 6) {
    line(trim, 5, 23, 18, 35, 30, 23, 42);
    line(trim, 5, 35, 18, 47, 30, 35, 42);
  }
}
function orchardDetail({ box, line, oval }: Brush, trim: string, x: number, y: number) {
  if (y % 2) {
    box("#4d8f84", 0, 48, 64, 9);
    line("#aad2ae", 1, 5, 50, 31, 53, 56, 50);
    line("#416150", 2, 0, 57, 64, 57);
  }
  if ((x + y) % 3 !== 0) return;
  for (let i = 0; i < 4; i++) oval(trim, 8 + i * 7, 16 + Math.sin(x + i) * 6, 6, 2, i);
}
function civicDetail({ line }: Brush, trim: string) {
  line(trim, 2, 0, 15, 15, 0);
  line(trim, 2, 63, 46, 46, 62);
  line(trim, 1, 32, 14, 49, 31, 32, 48, 15, 31, 32, 14);
}
function worksDetail({ box, line }: Brush) {
  box("#4954542c", 10, 6, 44, 49, 3);
  box("#f6f2d750", 11, 9, 42, 46, 3);
  for (let i = 0; i < 4; i++) line("#64533d73", 2, 21 + 7 * i, 12, 16 + 7 * i, 20);
}
function anchorDetail({ line, oval }: Brush, trim: string) {
  line(trim, 1, 32, 0, 63, 31, 32, 62, 0, 31, 32, 0);
  oval(trim, 32, 31, 4, 4);
}
function depotDetail({ line }: Brush, trim: string, x: number, y: number) {
  if (x === 2 || x === 9) line(trim, 3, 12, 0, 12, 62);
  if (y === 1 || y === 7) line(trim, 3, 2, 31, 63, 31);
}
function decoration(b: Brush, district: District, x: number, y: number) {
  const trim = kits[district].trim + "5e";
  switch (district) {
    case "depot":
      depotDetail(b, trim, x, y);
      break;
    case "receiving":
      receivingDetail(b, trim, y);
      break;
    case "orchard":
      orchardDetail(b, trim, x, y);
      break;
    case "civic":
      civicDetail(b, trim);
      break;
    case "works":
      worksDetail(b);
      break;
    case "anchor":
      anchorDetail(b, trim);
      break;
  }
}

function wall(b: Brush, kit: Kit, x: number, y: number) {
  const { box, line } = b;
  box(ink, 0, 0, 64, 64);
  box("#324652", 1, 2, 62, 60, 3);
  box("#adc2b4", 1, 0, 62, 54, 3);
  box(kit.edge, 1, 2, 62, 54, 3);
  box("#233941", 4, 5, 56, 47, 3);
  for (const dx of [6, 47]) {
    line("#8da69a", 2, dx, 58, dx + 10, 58);
  }
  kit.objects[(x * 3 + y * 7 + Math.floor(y / 2)) % 4](b);
}

function border(b: Brush, kit: Kit, x: number, y: number) {
  const { box, line } = b;
  box("#162d35", 0, 0, 64, 64);
  for (const offset of [13, 33, 49]) {
    line("#4c6065", 7, offset, 0, offset, 64);
    line("#849391", 2, offset - 2, 0, offset - 2, 64);
    line(ink, 9, 0, offset, 64, offset);
    line(kit.edge, 6, 0, offset, 64, offset);
    line("#cfb799", 1, 0, offset - 2, 64, offset - 2);
  }
  if ((x === 0) === (y === 0) && (x + y) % 3 === 0) {
    wall(b, kit, x, y);
  } else {
    box("#172e38a6", 0, 0, 64, 64);
  }
}

function plaque(c: CanvasRenderingContext2D, b: Brush, n: number) {
  b.box(ink, 15, 13, 34, 35, 7);
  b.box("#738685", 16, 13, 32, 32, 6);
  b.box("#243e48", 17, 14, 30, 30, 5);
  c.fillStyle = ivory;
  c.textAlign = "center";
  c.font = "bold 18px monospace";
  c.fillText(String(n), 32, 35);
}

function cover({ box, line }: Brush) {
  box("#2c3334a8", 5, 48, 56, 15, 4);
  box(ink, 4, 42, 56, 18, 3);
  box("#709199", 6, 44, 52, 13, 2);
  line("#dce0cb", 3, 7, 46, 57, 46);
  line("#304751", 5, 7, 54, 57, 54);
  for (const x of [12, 47]) {
    box(ink, x - 1, 42, 7, 18);
    box(brass, x, 44, 5, 12);
  }
}

function threshold({ box, line }: Brush) {
  box("#442961", 0, 0, 64, 64);
  box("#8764b1", 2, 5, 60, 51);
  for (let x = 5; x < 64; x += 13) {
    line("#eed9fa", 5, x, 9, x + 6, 19, x, 30, x + 6, 41, x, 51);
  }
  for (const y of [0, 57]) {
    box("#bd94ed", 0, y, 64, 6);
    box("#eee0ff", 8, y, 48, 2);
  }
}

function drawObstacle(
  c: CanvasRenderingContext2D,
  b: Brush,
  kit: Kit,
  x: number,
  y: number,
  battle: Battle
) {
  const { width, height } = boardSize(battle);
  if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
    // The last two maps show the skyline here instead of a bulkhead.
    if (battle.mission < 8) border(b, kit, x, y);
  } else wall(b, kit, x, y);
  if ((x === 0) !== (y === 0)) plaque(c, b, x || y);
}

function paintTile(c: CanvasRenderingContext2D, b: Brush, battle: Battle, x: number, y: number) {
  const district = encounters[battle.mission].map;
  const kit = kits[district];
  const tile = battle.tiles[y][x];
  c.save();
  c.translate(x * 64, y * 64);
  if (tile === "#") {
    drawObstacle(c, b, kit, x, y, battle);
  } else {
    floor(b, kit, x, y);
    decoration(b, district, x, y);
    if (tile === "+") threshold(b);
    if (tile === "c") cover(b);
  }
  c.restore();
}

export function paint(c: CanvasRenderingContext2D, battle: Battle) {
  c.setTransform(2, 0, 0, 2, 0, 0);
  const b = brush(c);
  horizon(c, b, battle);
  battle.tiles.forEach((row, y) => [...row].forEach((_, x) => paintTile(c, b, battle, x, y)));
  inlay(c, b, battle);
  battle.tiles.forEach((row, y) =>
    [...row].forEach((tile, x) => {
      if (tile !== "#") return;
      if (battle.tiles[y + 1]?.[x] !== "#") b.box("#25353c42", x * 64, (y + 1) * 64, 64, 8);
      if (row[x + 1] !== "#") b.box("#25353c32", (x + 1) * 64, y * 64, 6, 64);
    })
  );
}
