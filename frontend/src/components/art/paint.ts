export const ink = "#172e38";
export const ivory = "#f9eccb";
export const brass = "#dda252";

export function brush(c: CanvasRenderingContext2D) {
  function box(color: string, x: number, y: number, w: number, h: number, r = 0) {
    c.fillStyle = color;
    if (!r) {
      c.fillRect(x, y, w, h);
      return;
    }
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function oval(color: string, x: number, y: number, rx: number, ry: number, rotation = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
    c.fill();
  }
  function line(color: string, width: number, ...coords: number[]) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(coords[0], coords[1]);
    for (let i = 2; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
    c.stroke();
  }
  return { box, oval, line };
}

export type Brush = ReturnType<typeof brush>;

export function garden({ box, oval, line }: Brush) {
  box("#935338", 5, 11, 54, 44, 6);
  box("#e19a69", 5, 7, 54, 40, 6);
  box("#422f2b", 8, 10, 48, 34, 4);
  for (const x of [18, 43]) {
    const y = x === 18 ? 28 : 19;
    oval("#162f2c", x + 2, y + 5, 20, 15);
    for (let k = 0; k < 9; k++) {
      const angle = k * 2.4;
      const cx = x + Math.sin(angle) * (12 - k / 2),
        cy = y + Math.cos(angle) * (10 - k / 2);
      oval(["#26725a", "#1b5743", "#589454", "#8cac58"][k % 4], cx, cy, 6, 12, -angle);
      line("#ced98188", 1, cx, cy, cx + Math.sin(angle) * 9, cy + Math.cos(angle) * 9);
    }
    oval("#d3682c", x - 3, y, 4, 4);
    oval("#ffbd59", x - 4, y - 2, 3.5, 3);
    oval("#fdd778", x + 6, y - 5, 3, 3);
  }
}
export function crate({ box, line }: Brush) {
  box("#693e2f", 7, 7, 50, 48, 2);
  box("#b46e49", 8, 8, 48, 35, 2);
  box(brass, 10, 8, 44, 32, 2);
  box("#a56342", 14, 12, 36, 24);
  line("#d18c4e", 4, 14, 12, 50, 36);
  for (const x of [16, 43]) {
    box("#304047", x, 7, 5, 48);
    box("#8d9896", x, 8, 3, 32);
  }
  box(ivory, 30, 20, 11, 7);
  line("#864224", 2, 32, 23, 38, 23);
}
export function vent({ box, line }: Brush) {
  box(ink, 8, 5, 48, 45, 4);
  for (let y = 9; y < 45; y += 6) {
    line("#64797b", 3, 12, y, 52, y);
    line("#aad0c7", 1, 12, y - 1, 52, y - 1);
  }
  box(ink, 28, 4, 5, 46);
  box("#f6a447", 29, 9, 2, 11);
}
export function turbine({ box, oval, line }: Brush) {
  oval(ink, 32, 29, 26, 24);
  oval("#748793", 32, 25, 26, 23);
  oval(ink, 32, 25, 22, 20);
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4;
    line(
      "#a9653e",
      5,
      32 + Math.cos(a) * 9,
      25 + Math.sin(a) * 8,
      32 + Math.cos(a + 0.5) * 19,
      25 + Math.sin(a + 0.5) * 17
    );
  }
  oval(brass, 32, 25, 10, 9);
  oval("#ffe689", 32, 25, 6, 5);
  box("#a1c9cd", 28, 51, 9, 2);
}
export function lantern({ box, line }: Brush) {
  box(ink, 9, 10, 46, 43, 5);
  box("#654d3a", 12, 4, 40, 42, 4);
  box(brass, 13, 5, 38, 38, 4);
  box(ink, 16, 8, 32, 32, 3);
  box("#e78543", 18, 10, 28, 28);
  box("#fff0ac", 19, 10, 26, 25);
  line("#854425", 2, 32, 9, 32, 38);
  line("#854425", 2, 16, 23, 48, 23);
  box("#9e6237", 7, 4, 50, 8, 3);
  box(brass, 8, 4, 48, 4, 2);
}

export function buoy({ box, oval, line }: Brush) {
  box("#2c5568", 6, 5, 52, 48, 4);
  for (let y = 10; y < 48; y += 8) line("#49889a", 2, 6, y, 28, y + 4, 41, y, 58, y + 2);
  oval(ink, 32, 30, 24, 22);
  oval("#cf643a", 32, 25, 24, 21);
  box("#ffd9a4", 27, 4, 10, 42);
  box("#ffd9a4", 8, 20, 48, 10);
  oval(ink, 32, 25, 13, 11);
  oval("#457079", 32, 27, 10, 8);
  oval("#ffd07a", 46, 12, 5, 2, 0.55);
}
export function axis({ oval, line }: Brush) {
  oval("#3b3654", 32, 29, 28, 24);
  oval("#ad91be", 32, 25, 27, 23);
  oval("#352d52", 32, 25, 25, 21);
  line("#f4ce81", 2, 32, 4, 55, 25, 32, 46, 9, 25, 32, 4);
  line("#a092ea", 2, 16, 10, 48, 10, 48, 40, 16, 40, 16, 10);
  oval("#9074db", 32, 25, 12, 11);
  oval("#fce8fe", 32, 24, 7, 7);
}
