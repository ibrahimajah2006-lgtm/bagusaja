import * as THREE from "three";
import { BRAND, DISPLAY } from "./config";


/* ---------- Tekstur canvas prosedural ---------- */
export function makeTexture(s, side) {
  const c = document.createElement("canvas");
  const W = (c.width = 1024), H = (c.height = side === "sleeve" ? 512 : 1536);
  const g = c.getContext("2d");
  g.fillStyle = s.base;
  g.fillRect(0, 0, W, H);
  const line = (pts, color, width) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  const text = (t, x, y, size, color = s.ink) => {
    g.fillStyle = color;
    g.font = `italic 900 ${size}px ${DISPLAY}`;
    g.textAlign = "center";
    g.fillText(t, x, y, 720);
  };

  if (side === "sleeve") {
    g.fillStyle = s.alt;
    g.fillRect(0, H - 110, W, 110);
    g.fillStyle = s.ink;
    g.fillRect(0, H - 140, W, 14);
    return finish(c);
  }

  g.globalAlpha = side === "back" ? 0.55 : 1;
  for (let i = 0; i < 14; i++) {
    if (s.pattern === "stripes") line([[i * 130 - 300, H], [i * 130 + 200, 700]], s.alt, 48);
    if (s.pattern === "chevron") line([[0, 700 + i * 75], [512, 900 + i * 75], [W, 700 + i * 75]], "#1E3A5F", 18);
    if (s.pattern === "pulse") {
      const y = 780 + i * 60;
      line([[0, y], [330, y], [400, y - 90], [500, y + 80], [570, y], [W, y]], i % 2 ? s.alt : "#38BDF8", 10);
    }
    if (s.pattern === "speed") line([[(i * 233) % 800, 600 + i * 65], [W, 480 + i * 65]], s.alt, 6 + (i % 4) * 10);
  }
  g.globalAlpha = 1;

  // panel samping & detail kerah
  g.fillStyle = s.alt;
  g.fillRect(0, 500, 55, H);
  g.fillRect(W - 55, 500, 55, H);
  g.fillStyle = s.ink;
  g.fillRect(0, H - 45, W, 12);

  if (side === "front") {
    line([[345, 340], [385, 270], [405, 305], [445, 235]], s.ink, 20); // logo mark
    text("BAGUS", 345, 400, 64);
    g.beginPath();
    g.arc(690, 320, 62, 0, Math.PI * 2);
    g.fillStyle = s.ink;
    g.fill();
    text("B", 686, 350, 90, s.base);
    g.fillStyle = s.alt;
    g.fillRect(152, 565, 720, 180);
    text(BRAND.sponsor, 512, 695, 140, s.id === 3 ? "#0F172A" : "#FFFFFF"); // sponsor contoh
    text(String(s.id * 7).padStart(2, "0"), 512, 920, 170);
  } else {
    text("BAGUS", 512, 130, 54);
    text(BRAND.playerName, 512, 400, 140);
    text(BRAND.playerNumber, 512, 930, 540);
    text("UNMATCHED STYLE", 512, 1110, 66);
  }
  return finish(c);
}
function finish(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
