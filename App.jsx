import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, MotionConfig, animate, useScroll, useTransform, useMotionValueEvent } from "framer-motion";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Environment, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { Layers, Hash, Sparkles, Scissors, Send, Plus, Trash2, Eye, RotateCcw, Check, Download, ChevronRight } from "lucide-react";

/* ==================== PENGATURAN HARGA & KONTAK ==================== */
const WA_NUMBER = "6285831896537";
const WA_LABEL = "+62 858-3189-6537";
const IG = "@bagus.swid";
const MIN_ORDER = 6;
const XXL_EXTRA = 15000;
const LONG_EXTRA = 20000;
const SIZES = ["S", "M", "L", "XL", "XXL"];
const DEFAULT_PLAYER = { name: "PRATAMA", no: "10" };
const SERIES = [
  { id: 1, name: "Royal Azure", edition: "Signature Home", base: "#1746A2", panel: "#38BDF8", trim: "#FACC15", ink: "#FFFFFF", price: 185000 },
  { id: 2, name: "Obsidian Slate", edition: "Pro Kit", base: "#111318", panel: "#93B1C6", trim: "#DFDFC8", ink: "#DFDFC8", price: 195000 },
  { id: 3, name: "Arctic Ice", edition: "Clean White Kit", base: "#F8FAFC", panel: "#1746A2", trim: "#38BDF8", ink: "#0F172A", price: 185000 },
  { id: 4, name: "Electric Sky", edition: "Training Series", base: "#0284C7", panel: "#0F172A", trim: "#FACC15", ink: "#FFFFFF", price: 170000 },
];
const label = (s) => `Series 0${s.id} — ${s.name} (${s.edition})`;
const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");

/* ==================== PENGATURAN MODEL 3D ==================== */
// Di dalam /models/jersey.glb ada 2 mockup (sisi kiri & kanan sumbu X). Pilih mana yang dipakai:
// "left" = mockup di sisi X negatif, "right" = mockup di sisi X positif. Kalau yang tampil ternyata kurang bagus, tinggal balik nilainya.
const KEEP_SIDE = "left";
// Tiap mockup berisi jersey + celana. false = hanya jersey (framing kamera sudah pas), true = jersey + celana (kamera mungkin perlu disesuaikan).
const SHOW_SHORTS = false;
const JERSEY_HEIGHT = 2.4; // tinggi jersey di scene (kalau SHOW_SHORTS=false)
const KIT_HEIGHT = 3.5;    // tinggi total jersey+celana di scene (kalau SHOW_SHORTS=true)
const NORMAL_SMOOTHING = 3; // 0 = kasar, makin besar makin mulus (3 sudah pas, kerah tetap tegas)

const APPLE_SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Plus Jakarta Sans", sans-serif';
const SPORT_DISPLAY = '"Space Grotesk", "Plus Jakarta Sans", sans-serif';
/* Font logo BAGUS: taruh file di public/fonts/bagus.woff2 (atau .otf / .ttf). Kalau belum ada, otomatis pakai font cadangan. */
const BRAND_FONT = '"BagusLogo", "Space Grotesk", sans-serif';
const FONT_FACE = `@font-face{font-family:"BagusLogo";src:url("/fonts/bagus.woff2") format("woff2"),url("/fonts/bagus.otf") format("opentype"),url("/fonts/bagus.ttf") format("truetype");font-weight:100 900;font-display:swap}`;

function BagusMark({ className = "text-base" }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-black tracking-tight ${className}`} style={{ fontFamily: BRAND_FONT }}>
      <span className="inline-flex gap-0.5 text-[#FACC15]"><span>/</span><span>/</span><span>/</span></span>
      <span>BAGUS</span>
    </span>
  );
}


/* ==================== MODEL 3D JERSEY (GLB) ==================== */
// Taruh file di  public/models/jersey.glb  (di browser diakses sebagai "/models/jersey.glb")
const MODEL_URL = "/jersey.glb";
useGLTF.preload(MODEL_URL);

const hexToVec = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

// Tekstur kain dry-fit: lubang mikro berselang-seling. Dipakai sebagai bump map, ukurannya diatur dari kerapatan UV model.
const DRYFIT_CELL = 0.035; // jarak antar lubang di scene (sengaja dibesarkan supaya terlihat di layar)
function makeDryFit() {
  const S = 128, N = 8, cell = S / N; // 8 x 8 sel per ubin
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "#8c8c8c";
  g.fillRect(0, 0, S, S);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = cell * i + cell / 2 + (j % 2 ? cell / 2 : 0), y = cell * j + cell / 2;
      for (const ox of [0, -S]) {
        const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, cell * 0.36);
        gr.addColorStop(0, "#3c3c3c"); gr.addColorStop(0.6, "#555555"); gr.addColorStop(1, "rgba(140,140,140,0)");
        g.fillStyle = gr;
        g.fillRect(x + ox - cell, y - cell, cell * 2, cell * 2);
      }
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return { texture: t, tile: N * DRYFIT_CELL };
}

/* Normal yang mulus: (1) hitung normal per segitiga, (2) satukan vertex yang posisinya sama (jahitan UV tidak lagi kelihatan),
   (3) haluskan dengan tetangganya, tetapi hanya dengan permukaan yang sudut-nya mirip, jadi lipatan kerah tetap tegas. */
function smoothNormals(geo, iterations) {
  geo.computeVertexNormals();
  if (!iterations) return;
  const P = geo.attributes.position.array, I = geo.index.array, N = geo.attributes.normal.array;
  const nv = P.length / 3, group = new Int32Array(nv), keys = new Map();
  for (let i = 0; i < nv; i++) {
    const k = Math.round(P[i * 3] * 1e4) + "_" + Math.round(P[i * 3 + 1] * 1e4) + "_" + Math.round(P[i * 3 + 2] * 1e4);
    let g = keys.get(k);
    if (g === undefined) { g = keys.size; keys.set(k, g); }
    group[i] = g;
  }
  const ng = keys.size;
  let cur = new Float32Array(ng * 3);
  const nbr = Array.from({ length: ng }, () => new Set());
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx; // luas ikut terhitung (area-weighted)
    const ga = group[a], gb = group[b], gc = group[c];
    for (const g of [ga, gb, gc]) { cur[g * 3] += fx; cur[g * 3 + 1] += fy; cur[g * 3 + 2] += fz; }
    if (ga !== gb) { nbr[ga].add(gb); nbr[gb].add(ga); }
    if (gb !== gc) { nbr[gb].add(gc); nbr[gc].add(gb); }
    if (gc !== ga) { nbr[gc].add(ga); nbr[ga].add(gc); }
  }
  const norm = (arr, g) => { const l = Math.hypot(arr[g * 3], arr[g * 3 + 1], arr[g * 3 + 2]) || 1; arr[g * 3] /= l; arr[g * 3 + 1] /= l; arr[g * 3 + 2] /= l; };
  for (let g = 0; g < ng; g++) norm(cur, g);
  for (let it = 0; it < iterations; it++) {
    const next = new Float32Array(ng * 3);
    for (let g = 0; g < ng; g++) {
      const x = cur[g * 3], y = cur[g * 3 + 1], z = cur[g * 3 + 2];
      let sx = 0, sy = 0, sz = 0, cnt = 0;
      for (const h of nbr[g]) {
        const hx = cur[h * 3], hy = cur[h * 3 + 1], hz = cur[h * 3 + 2];
        if (x * hx + y * hy + z * hz > 0.5) { sx += hx; sy += hy; sz += hz; cnt++; }
      }
      const k = cnt ? 0.6 / cnt : 0;
      next[g * 3] = x + sx * k; next[g * 3 + 1] = y + sy * k; next[g * 3 + 2] = z + sz * k;
      norm(next, g);
    }
    cur = next;
  }
  for (let i = 0; i < nv; i++) { N[i * 3] = cur[group[i] * 3]; N[i * 3 + 1] = cur[group[i] * 3 + 1]; N[i * 3 + 2] = cur[group[i] * 3 + 2]; }
  geo.attributes.normal.needsUpdate = true;
}

/* Siapkan geometri dari GLB: pilih 1 mockup (KEEP_SIDE), buang celana (kalau SHOW_SHORTS=false),
   skala + pusatkan ke (0,0,0), lalu hitung ulang normal. Geometri asli di cache useGLTF tidak diubah. */
function buildJersey(src) {
  src.updateWorldMatrix(true, false);
  const g = src.geometry, pa = g.attributes.position, ua = g.attributes.uv;
  const n = pa.count, v = new THREE.Vector3();
  const P = new Float32Array(n * 3), U = new Float32Array(n * 2); // posisi dibaca lewat getX/Y/Z supaya data terkuantisasi (int16) ikut ter-denormalisasi
  let minX = Infinity, maxX = -Infinity;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pa, i).applyMatrix4(src.matrixWorld);
    P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
    U[i * 2] = ua.getX(i); U[i * 2 + 1] = ua.getY(i);
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
  }
  const idx = g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i);
  const midX = (minX + maxX) / 2, wantLeft = KEEP_SIDE === "left";

  // 1) filter segitiga berdasarkan sumbu X: simpan hanya satu sisi
  const sideTris = [], ysSide = [];
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    if (((P[a * 3] + P[b * 3] + P[c * 3]) / 3 < midX) === wantLeft) {
      sideTris.push(t);
      ysSide.push(P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]);
    }
  }
  // 2) cari celah kosong antara jersey dan celana (celah vertikal terbesar di bagian tengah badan)
  const ys = Float32Array.from(ysSide).sort();
  const y0 = ys[0], range = ys[ys.length - 1] - y0;
  let gapAt = -1, gapBest = 0;
  for (let i = 0; i < ys.length - 1; i++) {
    if (ys[i] < y0 + 0.2 * range || ys[i] > y0 + 0.6 * range) continue;
    if (ys[i + 1] - ys[i] > gapBest) { gapBest = ys[i + 1] - ys[i]; gapAt = i; }
  }
  const splitY = gapAt >= 0 ? (ys[gapAt] + ys[gapAt + 1]) / 2 : -Infinity;
  const shortsTopRaw = gapAt >= 0 ? ys[gapAt] : y0;

  // 3) susun ulang vertex + segitiga yang dipertahankan
  const remap = new Int32Array(n).fill(-1);
  const Pn = [], Un = [], tris = [];
  const take = (i) => {
    if (remap[i] < 0) { remap[i] = Pn.length / 3; Pn.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); Un.push(U[i * 2], U[i * 2 + 1]); }
    return remap[i];
  };
  for (const t of sideTris) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const cy = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3;
    if (!SHOW_SHORTS && cy < splitY) continue;
    tris.push(take(a), take(b), take(c));
  }

  // 4) bounding box -> skala -> pusatkan tepat ke (0,0,0)
  const nv = Pn.length / 3;
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  let jMinX = Infinity, jMaxX = -Infinity, jMinY = Infinity, jMaxY = -Infinity;
  for (let i = 0; i < nv; i++)
    for (let k = 0; k < 3; k++) { const x = Pn[i * 3 + k]; if (x < mn[k]) mn[k] = x; if (x > mx[k]) mx[k] = x; }
  for (let i = 0; i < nv; i++) {
    if (Pn[i * 3 + 1] <= splitY) continue; // hanya vertex jersey
    const x = Pn[i * 3], y = Pn[i * 3 + 1];
    if (x < jMinX) jMinX = x; if (x > jMaxX) jMaxX = x; if (y < jMinY) jMinY = y; if (y > jMaxY) jMaxY = y;
  }
  if (!isFinite(jMinY)) { jMinX = mn[0]; jMaxX = mx[0]; jMinY = mn[1]; jMaxY = mx[1]; } // cadangan kalau celah tidak ketemu
  const cen = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
  const s = (SHOW_SHORTS ? KIT_HEIGHT : JERSEY_HEIGHT) / (mx[1] - mn[1]);
  const Pf = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) Pf[i * 3 + k] = (Pn[i * 3 + k] - cen[k]) * s;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(Pf, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(Un), 2));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(tris), 1));
  smoothNormals(geo, NORMAL_SMOOTHING); // computeVertexNormals() + penyatuan jahitan + penghalusan
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  // 5) kerapatan UV (untuk ukuran tekstur dry-fit) dan data posisi area di model
  let aw = 0, au = 0;
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t], b = tris[t + 1], c = tris[t + 2];
    const ux = Pf[b * 3] - Pf[a * 3], uy = Pf[b * 3 + 1] - Pf[a * 3 + 1], uz = Pf[b * 3 + 2] - Pf[a * 3 + 2];
    const vx = Pf[c * 3] - Pf[a * 3], vy = Pf[c * 3 + 1] - Pf[a * 3 + 1], vz = Pf[c * 3 + 2] - Pf[a * 3 + 2];
    aw += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    au += 0.5 * Math.abs((Un[b * 2] - Un[a * 2]) * (Un[c * 2 + 1] - Un[a * 2 + 1]) - (Un[c * 2] - Un[a * 2]) * (Un[b * 2 + 1] - Un[a * 2 + 1]));
  }
  const H = (jMaxY - jMinY) * s, jBottom = (jMinY - cen[1]) * s, jCx = ((jMinX + jMaxX) / 2 - cen[0]) * s;
  return {
    geometry: geo,
    map: src.material.map,
    uvPerUnit: Math.sqrt(au / Math.max(aw, 1e-9)),
    // x tengah, batas bawah jersey, tinggi jersey, batas jersey/celana
    kit: new THREE.Vector4(jCx, jBottom, H, isFinite(splitY) ? (splitY - cen[1]) * s : -1e3),
    // batas atas & bawah celana
    shorts: new THREE.Vector2((shortsTopRaw - cen[1]) * s, (mn[1] - cen[1]) * s),
    // area cetak punggung: x tengah, y tengah, lebar, tinggi (rasio 1:2 sesuai kanvas 1024x2048)
    printRect: new THREE.Vector4(jCx, jBottom + 0.4875 * H, 0.4025 * H, 0.805 * H),
  };
}

// Cetakan nama + nomor punggung (kanvas transparan, diproyeksikan ke punggung jersey oleh shader)
function drawBackPrint(canvas, s, player = DEFAULT_PLAYER) {
  const g = canvas.getContext("2d");
  const W = canvas.width;
  g.clearRect(0, 0, W, canvas.height);
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.lineJoin = "round";
  const name = (player?.name || "").trim() || DEFAULT_PLAYER.name;
  const no = (player?.no || "").trim() || DEFAULT_PLAYER.no;
  const put = (t, cy, size, color, font, maxW, stroke = 0) => {
    g.font = `900 ${size}px ${font}`;
    const y = cy + size * 0.36; // pusat visual huruf kapital
    if (stroke) { g.lineWidth = stroke; g.strokeStyle = s.base; g.strokeText(t, W / 2, y, maxW); }
    g.fillStyle = color;
    g.fillText(t, W / 2, y, maxW);
  };
  put(name, 205, name.length > 10 ? 100 : 130, s.ink, SPORT_DISPLAY, 860);
  put(no, 1170, 640, s.ink, SPORT_DISPLAY, 900, 14);
  put("BAGUS", 1894, 78, s.trim, BRAND_FONT, 520);
  put(IG.toUpperCase(), 1962, 34, s.ink, SPORT_DISPLAY, 420);
}

/* Patch shader MeshStandardMaterial: (1) warna per area (badan / lengan / list) dari seri terpilih, bayangan kain dari tekstur model tetap dipakai,
   (2) proyeksi nama & nomor di punggung. Tekstur bawaan model berupa abu-abu polos, jadi pewarnaan ditentukan dari posisi di jersey. */
const FRAG_HEAD = `
uniform vec3 uTo[3];
uniform sampler2D uDecal;
uniform vec4 uRect;
uniform vec4 uKit;
uniform vec2 uShorts;
varying vec3 vOPos;
varying vec3 vONrm;
vec3 bgToL(vec3 c){ return mix(c / 12.92, pow((max(c, vec3(0.0)) + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
float bgEdge(float d){ float w = fwidth(d) + 0.0015; return smoothstep(-w, w, d); }
`;
const FRAG_BODY = `
{
  // bayangan & lipatan kain dari tekstur (abu-abu rata-rata dianggap 1.0)
  float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  float shade = clamp(lum / 0.32, 0.5, 1.12);
  shade = 1.0 + (shade - 1.0) * 0.85;

  // koordinat relatif terhadap jersey (dinormalkan dengan tinggi jersey)
  float kh = uKit.z;
  vec3 pj = vec3((vOPos.x - uKit.x) / kh, (vOPos.y - uKit.y) / kh, vOPos.z / kh);
  float ax = abs(pj.x);
  float py = pj.y;

  // jersey: lengan = warna panel, list di sambungan lengan, ujung lengan, kerah, kelim = warna trim
  float dsl = ax - 0.277;
  float sleeve = bgEdge(dsl) * bgEdge(py - 0.40);
  float pipe = (1.0 - bgEdge(abs(dsl) - 0.011)) * bgEdge(py - 0.40);
  float cuff = sleeve * bgEdge(length(vec2(ax - 0.277, py - 0.89)) - 0.335);
  float hem = bgEdge(0.060 - py);
  float vb = 0.855 + 0.057 * (1.0 - smoothstep(0.04, 0.11, pj.z)); // kerah depan lebih rendah dari kerah belakang
  float collar = bgEdge(py - vb) * bgEdge(0.135 - ax);
  float jPanel = sleeve;
  float jTrim = max(max(pipe, cuff), max(hem, collar));

  // celana (hanya ada kalau SHOW_SHORTS = true): ban pinggang = panel, kelim bawah = trim
  float sy = (vOPos.y - uShorts.x) / kh;
  float hs = (uShorts.x - uShorts.y) / kh;
  float sPanel = bgEdge(sy + 0.075);
  float sTrim = max(1.0 - bgEdge(abs(sy + 0.075) - 0.008), bgEdge((-hs + 0.045) - sy));
  float isS = 1.0 - bgEdge(vOPos.y - uKit.w);

  float panel = mix(jPanel, sPanel, isS);
  float trim = mix(jTrim, sTrim, isS);
  vec3 col = mix(uTo[0], uTo[1], panel);
  col = mix(col, uTo[2], trim);
  diffuseColor.rgb = bgToL(clamp(col, 0.0, 1.0)) * shade;

  // nama & nomor di punggung (-Z), hanya di permukaan luar
  vec2 duv = vec2(0.5 + (uRect.x - vOPos.x) / uRect.z, 0.5 + (vOPos.y - uRect.y) / uRect.w);
  float inside = step(0.0, duv.x) * step(duv.x, 1.0) * step(0.0, duv.y) * step(duv.y, 1.0);
  float outer = (1.0 - smoothstep(-0.45, -0.15, normalize(vONrm).z)) * step(vOPos.z, 0.0) * (gl_FrontFacing ? 1.0 : 0.0);
  vec4 pr = texture2D(uDecal, duv);
  diffuseColor.rgb = mix(diffuseColor.rgb, pr.rgb, pr.a * inside * outer);
}
`;

function Jersey({ series, fontsReady, previewPlayer, onLoaded }) {
  const group = useRef();
  const spin = useRef(0);
  const { scene } = useGLTF(MODEL_URL);
  const kit = useMemo(() => {
    let m = null;
    scene.traverse((o) => { if (!m && o.isMesh) m = o; });
    return buildJersey(m);
  }, [scene]);
  const [player, setPlayer] = useState(previewPlayer);
  useEffect(() => {
    const t = setTimeout(() => setPlayer(previewPlayer), 120);
    return () => clearTimeout(t);
  }, [previewPlayer]);
  useEffect(() => { onLoaded && onLoaded(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const target = useMemo(() => [series.base, series.panel, series.trim].map(hexToVec), [series]);
  const dryfit = useMemo(() => {
    const d = makeDryFit();
    const rep = 1 / (d.tile * kit.uvPerUnit); // jumlah ulangan ubin per satuan UV, supaya ukuran lubang konsisten di seluruh kain
    d.texture.repeat.set(rep, rep);
    return d.texture;
  }, [kit]);
  const decal = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 2048;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  const uniforms = useMemo(() => ({
    uTo: { value: target.map((v) => v.clone()) },
    uDecal: { value: decal },
    uRect: { value: kit.printRect },
    uKit: { value: kit.kit },
    uShorts: { value: kit.shorts },
  }), [decal, kit]); // eslint-disable-line react-hooks/exhaustive-deps
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: kit.map, bumpMap: dryfit, bumpScale: 0.5, roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vOPos;\nvarying vec3 vONrm;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvOPos = position;\nvONrm = normal;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>\n${FRAG_HEAD}`)
        .replace("#include <map_fragment>", `#include <map_fragment>\n${FRAG_BODY}`);
    };
    m.customProgramCacheKey = () => "bagus-jersey-v2";
    return m;
  }, [kit, dryfit, uniforms]);

  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => dryfit.dispose(), [dryfit]);
  useEffect(() => () => decal.dispose(), [decal]);
  useEffect(() => () => kit.geometry.dispose(), [kit]);
  useEffect(() => { drawBackPrint(decal.image, series, player); decal.needsUpdate = true; }, [decal, series, player, fontsReady]);
  useEffect(() => { spin.current = -Math.PI * 2; }, [series]); // putaran 360° saat ganti desain

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    spin.current = THREE.MathUtils.damp(spin.current, 0, 6, dt);
    group.current.rotation.y = spin.current;
    const k = 1 - Math.exp(-7 * d); // warna berpindah halus saat ganti seri
    uniforms.uTo.value.forEach((v, i) => v.lerp(target[i], k));
  });

  return (
    <group ref={group}>
      <mesh geometry={kit.geometry} material={material} />
    </group>
  );
}

// Kalau file GLB tidak ditemukan, halaman tetap jalan (jersey tidak muncul) dan error tampil di console
class ModelBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err) { console.error("Gagal memuat " + MODEL_URL + ". Pastikan file ada di public/models/jersey.glb", err); this.props.onFail?.(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/* Kamera: posisi mengikuti section, offset layar menggeser jersey tanpa mengubah titik putar */
function Rig({ mode, goal, mouse }) {
  const off = useRef([0, 0]);
  useFrame(({ camera, size, clock }, dt) => {
    const k = 1 - Math.exp(-6 * Math.min(dt, 0.05));
    const wide = size.width >= 900;
    const [fx, fy] = wide
      ? { hero: [0, 0.18], tech: [0.22, 0], catalog: [-0.17, 0], order: [0, 0] }[mode]
      : { hero: [0, 0.2], tech: [0, -0.22], catalog: [0, -0.19], order: [0, 0] }[mode];
    off.current[0] += (fx - off.current[0]) * k;
    off.current[1] += (fy - off.current[1]) * k;
    camera.setViewOffset(size.width, size.height, -off.current[0] * size.width, -off.current[1] * size.height, size.width, size.height);

    const s = new THREE.Spherical().setFromVector3(camera.position);
    let theta, phi = Math.PI / 2, r = wide ? 6.6 : 11.8;
    if (mode === "hero") {
      theta = Math.sin(clock.elapsedTime * 0.45) * 0.55 + mouse.current[0] * 0.3;
      phi += mouse.current[1] * 0.15;
      r = wide ? 8.8 : 11.2;
    } else if (mode === "tech") {
      const el = document.getElementById("tech").getBoundingClientRect();
      theta = 0.2 + THREE.MathUtils.clamp(-el.top / el.height, 0, 1) * 2.2;
      r = wide ? 3.7 : 5.8;
    } else if (goal.current !== null) theta = goal.current;
    else return;
    const diff = Math.atan2(Math.sin(theta - s.theta), Math.cos(theta - s.theta));
    s.theta += diff * k;
    s.phi += (phi - s.phi) * k;
    s.radius += (r - s.radius) * k;
    camera.position.setFromSpherical(s);
    camera.lookAt(0, 0, 0);
    if (mode === "catalog" && Math.abs(diff) < 0.005 && Math.abs(r - s.radius) < 0.02) goal.current = null;
  });
  return null;
}

/* ==================== KOMPONEN UI ==================== */
const sideOf = (a) => { const x = Math.abs(a); return x < 0.79 ? "Depan" : x > 2.36 ? "Belakang" : a > 0 ? "Samping Kiri" : "Samping Kanan"; };
const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

const Reveal = ({ children, className = "", delay = 0 }) => (
  <motion.div initial="hide" whileInView="show" viewport={{ once: true, amount: 0.2 }} className={`overflow-hidden pb-1 ${className}`}>
    <motion.div variants={{ hide: { y: "100%", opacity: 0 }, show: { y: 0, opacity: 1 } }} transition={{ delay, duration: 0.75, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.div>
  </motion.div>
);
const Title = ({ children, className = "text-5xl md:text-7xl" }) => (
  <Reveal><h2 style={{ fontFamily: APPLE_SANS }} className={`font-bold tracking-[-0.035em] leading-[1.05] ${className}`}>{children}</h2></Reveal>
);

function Preloader({ onDone, ready }) {
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const a = animate(0, 100, { duration: 4.5, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setN(Math.round(v)), onComplete: () => setDone(true) });
    return () => a.stop();
  }, []);
  // tunggu font + model 3D siap supaya jersey pertama langsung tampil benar (maksimal 6 detik)
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(onDone, ready ? 450 : 6000);
    return () => clearTimeout(t);
  }, [done, ready]);
  const status = n < 35 ? "Memuat model 3D" : n < 75 ? "Menyiapkan tekstur kain" : n < 100 ? "Hampir siap" : "Siap ditampilkan";
  return (
    <motion.div className="fixed inset-0 z-[100] select-none overflow-hidden" exit={{ opacity: 1, transition: { duration: 0.9 } }}>
      {["top-0", "bottom-0"].map((pos, i) => (
        <motion.div key={pos} exit={{ y: i ? "100%" : "-100%" }} transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1] }} className={`absolute inset-x-0 h-1/2 bg-[#0B1120] ${pos}`} />
      ))}
      <motion.div exit={{ opacity: 0, scale: 1.06 }} transition={{ duration: 0.5 }} className="absolute inset-0 flex flex-col justify-between p-5 text-white sm:p-10">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-50" style={{ background: "radial-gradient(circle, #1746A2 0%, transparent 70%)" }} />
        {/* atas */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="relative flex items-start justify-between text-[10px] font-medium tracking-[0.2em] text-slate-400 sm:text-xs">
          <BagusMark className="text-base text-white sm:text-lg" />
          <span className="text-right leading-relaxed">CUSTOM JERSEY<br />SERIES '26</span>
        </motion.div>
        {/* tengah */}
        <div className="relative flex justify-center overflow-hidden px-4 pb-2">
          <motion.div initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 1.1, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            style={{ fontFamily: BRAND_FONT }} className="text-center text-[22vw] font-black leading-[0.9] sm:text-[12vw]">BAGUS</motion.div>
        </div>
        {/* bawah: loading kecil + tagline */}
        <div className="relative flex flex-col items-center gap-3">
          <div className="w-full max-w-xs space-y-2 sm:max-w-sm">
            <div className="flex items-baseline justify-between text-xs font-medium text-slate-400">
              <span>{status}</span>
              <span className="font-semibold tabular-nums text-white">{String(n).padStart(2, "0")}%</span>
            </div>
            <div className="h-px w-full bg-white/15">
              <div className="h-full bg-gradient-to-r from-[#1746A2] via-[#38BDF8] to-[#FACC15] shadow-[0_0_10px_#38BDF8]" style={{ width: `${n}%` }} />
            </div>
          </div>
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}
            className="px-2 text-center text-[10px] font-semibold tracking-[0.3em] text-[#38BDF8] sm:text-xs">BUILD ATHLETIC GEAR UNMATCHED STYLE</motion.p>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Navbar({ mode, isLight }) {
  const [small, setSmall] = useState(false);
  const timer = useRef();
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => {
    setSmall(y - scrollY.getPrevious() > 12);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSmall(false), 200);
  });
  return (
    <div className="fixed left-1/2 top-4 z-50 w-max max-w-[95vw] -translate-x-1/2 sm:top-5">
      <motion.nav animate={{ scale: small ? 0.94 : 1, opacity: small ? 0.75 : 1 }}
        className={`flex items-center gap-0.5 whitespace-nowrap rounded-full border p-1 text-[11px] backdrop-blur-2xl transition-colors duration-500 sm:gap-1 sm:p-1.5 sm:text-sm ${
          isLight ? "border-black/10 bg-white/75 text-[#1D1D1F] shadow-[0_8px_30px_rgba(0,0,0,0.08)]" : "border-white/15 bg-[#0B1120]/75 text-white shadow-[0_8px_30px_rgba(0,0,0,0.3)]"}`}>
        <span className="hidden px-2.5 sm:block"><BagusMark /></span>
        <span className="px-2 font-black italic tracking-tighter text-[#FACC15] sm:hidden">///</span>
        {[["hero", "Overview", "Home"], ["tech", "Spesifikasi", "Spek"], ["catalog", "3D Preview", "3D"]].map(([id, t, short]) => (
          <button key={id} onClick={() => go(id)} className="relative rounded-full px-2.5 py-2 font-medium sm:px-4">
            {mode === id && <motion.span layoutId="liquidNavPill" transition={{ type: "spring", stiffness: 400, damping: 30 }} className={`absolute inset-0 rounded-full ${isLight ? "bg-black/[0.06]" : "bg-white/15"}`} />}
            <span className="relative"><span className="sm:hidden">{short}</span><span className="hidden sm:inline">{t}</span></span>
          </button>
        ))}
        <button onClick={() => go("order")} className="rounded-full bg-[#1746A2] px-3.5 py-2 font-semibold text-white hover:bg-[#1E56C5]">Pesan<span className="hidden sm:inline"> Sekarang</span></button>
      </motion.nav>
    </div>
  );
}

function Backdrop({ isLight, hero }) {
  const { scrollY } = useScroll();
  const gridY = useTransform(scrollY, (v) => -(v * 0.1) % 64);
  const x = useTransform(scrollY, (v) => 120 - v * 0.3);
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 transition-opacity duration-700" style={{ opacity: hero ? 1 : 0, background: "radial-gradient(ellipse 42% 36% at 50% 70%, #1746A28C 0%, transparent 72%)" }} />
      <motion.div style={{ y: gridY, backgroundImage: `radial-gradient(${isLight ? "#1746A222" : "#38BDF826"} 1px, transparent 1px)`, backgroundSize: "32px 32px" }} className="absolute -inset-16" />
      <motion.div style={{ x, fontFamily: SPORT_DISPLAY, WebkitTextStroke: isLight ? "1px #1746A21A" : "1px #38BDF824" }} className="absolute top-1/3 whitespace-nowrap text-[20vw] font-black italic text-transparent">
        WEAR THE BEST • WEAR BAGUS
      </motion.div>
    </div>
  );
}

const TECH = [
  [Layers, "Jersey Full Printing", "Sublimasi menyeluruh di seluruh bagian kain, warna tajam, menyatu dengan serat, dan anti pudar.", "01 • FULL SUBLIMATION"],
  [Hash, "Sponsor & NNS Printing", "Bebas pasang logo tim, sponsor, nama punggung, dan nomor sesuai identitas klub Anda.", "02 • CUSTOM NNS & SPONSOR"],
  [Sparkles, "Milano Coolmax / Emboss", "Pilihan kain premium Milano Coolmax, Rhabit, hingga Emboss Topo yang sejuk dan ringan.", "03 • PREMIUM DRY-FIT FABRIC"],
  [Scissors, "Banyak Pilihan Pola", "Tersedia beragam pola potongan kerah dan jahitan ergonomis untuk kenyamanan gerak maksimal.", "04 • ERGONOMIC STITCH PATTERNS"],
];
function TechCard({ item: [Icon, title, text, spec], index }) {
  const ref = useRef();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1]);
  return (
    <div ref={ref} className="flex h-dvh items-end px-4 pb-6 md:items-center md:px-16 md:pb-8">
      <motion.article style={{ scale }} className="w-full max-w-md rounded-[32px] border border-white/60 bg-white/70 p-6 text-[#1D1D1F] shadow-[0_30px_80px_rgba(0,0,0,0.08)] backdrop-blur-2xl sm:p-8">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1746A2]/10 text-[#1746A2]"><Icon size={22} /></div>
          <span className="text-xs font-semibold tracking-wider text-slate-400">0{index + 1} / 0{TECH.length}</span>
        </div>
        <Title className="text-3xl sm:text-4xl md:text-5xl">{title}</Title>
        <Reveal delay={0.1}><p className="mt-3 text-sm leading-relaxed text-[#6E6E73] sm:text-base">{text}</p></Reveal>
        <Reveal delay={0.2}><p className="mt-5 inline-block rounded-full bg-[#F5F5F7] px-3.5 py-1.5 text-xs font-semibold text-[#1746A2]">{spec}</p></Reveal>
      </motion.article>
    </div>
  );
}

/* ==================== LEMBAR PESANAN PDF (cetak / Save as PDF) ==================== */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function openPDF({ team, active, list, recap, total, subtotal, discount, price }) {
  const code = "BGS-" + Date.now().toString(36).toUpperCase().slice(-6);
  const date = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const rows = list.map((p, i) => `<tr><td>${i + 1}</td><td><b>${esc(p.name)}</b></td><td class="n">${esc(p.no)}</td><td>${p.size}</td><td>${p.long ? "Panjang" : "Pendek"}</td></tr>`).join("");
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Order Roster - ${esc(team || "Tim")} - BAGUS</title><style>
@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:13px/1.5 -apple-system,"Helvetica Neue",Arial,sans-serif;color:#1d1d1f;margin:0}
header{display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:14px;border-bottom:3px solid #1746A2}
.b{font-size:30px;font-weight:900;font-style:italic;color:#1746A2;letter-spacing:-.03em}.m{color:#6e6e73;font-size:11px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:16px 0}.c{background:#f5f5f7;border-radius:12px;padding:10px 12px}
.c small{display:block;color:#6e6e73;font-size:10px;text-transform:uppercase;letter-spacing:.06em}
table{width:100%;border-collapse:collapse}th{text-align:left;font-size:10px;text-transform:uppercase;color:#6e6e73;border-bottom:1px solid #d2d2d7;padding:6px 8px}
td{padding:7px 8px;border-bottom:1px solid #eee}.n{font-weight:800;color:#1746A2}
.t{margin:16px 0 0 auto;width:58%}.t div{display:flex;justify-content:space-between;padding:3px 0}.t .g{border-top:2px solid #1d1d1f;margin-top:6px;padding-top:8px;font-size:17px;font-weight:800}
footer{margin-top:22px;color:#6e6e73;font-size:11px;text-align:center}</style></head><body>
<header><div><div class="b">/// BAGUS</div><div class="m">Build Athletic Gear Unmatched Style · ${IG}</div></div>
<div style="text-align:right"><b>LEMBAR PESANAN TIM</b><div class="m">${code} · ${date}</div></div></header>
<div class="grid"><div class="c"><small>Tim</small>${esc(team || "-")}</div><div class="c"><small>Desain</small>${esc(label(active))}</div><div class="c"><small>Total</small>${total} pcs · ${recap}</div></div>
<table><thead><tr><th>#</th><th>Nama Punggung</th><th>No.</th><th>Ukuran</th><th>Lengan</th></tr></thead><tbody>${rows}</tbody></table>
<div class="t"><div><span>Subtotal</span><span>${rupiah(subtotal)}</span></div><div><span>Diskon</span><span>- ${rupiah(discount)}</span></div><div class="g"><span>Estimasi Total</span><span>${rupiah(price)}</span></div></div>
<footer>Lampirkan PDF ini saat konfirmasi di WhatsApp BAGUS ${WA_LABEL}. Harga final dikonfirmasi admin.</footer>
<script>onload=()=>setTimeout(print,300)</script></body></html>`;
  const w = window.open("", "_blank");
  if (w) { w.document.open(); w.document.write(html); w.document.close(); }
}

/* ==================== ROSTER TIM ==================== */
const SAMPLE = [["ANDI", "01", "L"], ["BIMA", "04", "M"], ["CAHYO", "07", "L"], ["DIMAS", "09", "XL"], ["EKO", "10", "M"], ["FAJAR", "11", "L"]];
const cleanName = (v) => v.toUpperCase().slice(0, 14);
const cleanNo = (v) => v.replace(/\D/g, "").slice(0, 2);
const field = "min-h-11 min-w-0 rounded-2xl border border-black/10 bg-[#F5F5F7] px-3.5 text-base text-[#1D1D1F] placeholder:text-slate-400 focus:border-[#1746A2] focus:bg-white focus:outline-none sm:text-sm";
const blank = { name: "", no: "", size: "M", long: false };

const SizePills = ({ value, onChange }) => (
  <div className="flex gap-1.5">
    {SIZES.map((s) => (
      <button key={s} type="button" onClick={() => onChange(s)} aria-pressed={value === s}
        className={`min-h-10 flex-1 rounded-full px-2 text-xs font-semibold transition sm:text-sm ${value === s ? "bg-[#1746A2] text-white shadow-sm" : "bg-[#F5F5F7] text-[#1D1D1F] hover:bg-slate-200/80"}`}>{s}</button>
    ))}
  </div>
);

function Roster({ active, previewPlayer, onPreview, onJumpToBack }) {
  const [list, setList] = useState([]);
  const [draft, setDraft] = useState(blank);
  const [team, setTeam] = useState("");
  const [pdfNotice, setPdfNotice] = useState(false);
  const uid = useRef(0);
  const loaded = useRef(false);

  // simpan otomatis di browser, jadi roster tidak hilang saat refresh
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("bagus-roster") || "null");
      if (s) { setList(s.list || []); setTeam(s.team || ""); uid.current = Math.max(0, ...(s.list || []).map((p) => p.id)); }
    } catch {}
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (loaded.current) try { localStorage.setItem("bagus-roster", JSON.stringify({ list, team })); } catch {}
  }, [list, team]);

  const preview = (name, no) => onPreview({ name: name.trim() || DEFAULT_PLAYER.name, no: no ? no.padStart(2, "0") : DEFAULT_PLAYER.no });
  const withId = (p) => ({ ...p, id: ++uid.current, no: p.no.padStart(2, "0") });
  const add = () => {
    if (!draft.name.trim() || !draft.no) return;
    const item = withId(draft);
    setList([...list, item]);
    preview(item.name, item.no);
    setDraft({ ...blank, size: draft.size });
  };
  const edit = (id, patch) => {
    const p = list.find((q) => q.id === id);
    if (!p) return;
    const u = { ...p, ...patch };
    setList(list.map((q) => (q.id === id ? u : q)));
    preview(u.name, u.no);
  };

  const total = list.length;
  const recap = SIZES.map((s) => [s, list.filter((p) => p.size === s).length]).filter(([, n]) => n).map(([s, n]) => `${s}: ${n}`).join(", ");
  const subtotal = list.reduce((t, p) => t + active.price + (p.size === "XXL" ? XXL_EXTRA : 0) + (p.long ? LONG_EXTRA : 0), 0);
  const price = Math.round(subtotal * (total >= 24 ? 0.9 : total >= 12 ? 0.95 : 1));
  const complete = list.every((p) => p.name.trim() && p.no);
  const nos = list.map((p) => p.no);
  const dupes = [...new Set(nos.filter((n, i) => n && nos.indexOf(n) !== i))];
  const ready = total >= MIN_ORDER && complete && dupes.length === 0;

  const message = [
    "*ORDER JERSEY CUSTOM — BAGUS*", `Tim: ${team || "-"}`, `Desain: ${label(active)}`, "",
    ...list.map((p, i) => `${i + 1}. ${p.name} | #${p.no} | ${p.size}${p.long ? " | Lengan Panjang" : ""}`),
    "", `Rekap Ukuran: ${recap}`, `Total: ${total} Pcs`, `Estimasi Harga: ${rupiah(price)}`,
  ].join("\n");
  const waHref = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;
  const handlePDF = () => {
    if (!ready) return;
    openPDF({ team, active, list, recap, total, subtotal, discount: subtotal - price, price });
    setPdfNotice(true);
  };

  return (
    <section id="order" className="relative z-20 border-t border-black/[0.06] bg-[#F5F5F7] px-4 py-20 text-[#1D1D1F] sm:py-28">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#1746A2]">Custom NNS & Team Order</span>
            <Title className="mt-1 text-4xl sm:text-6xl">Susun roster tim.</Title>
          </div>
          <button type="button" onClick={() => onJumpToBack(previewPlayer)}
            className="flex min-h-11 items-center gap-2 rounded-full border border-black/10 bg-white px-4 text-xs font-semibold shadow-sm hover:border-[#1746A2] hover:text-[#1746A2] sm:text-sm">
            <Eye size={16} /> Lihat Punggung ({previewPlayer.name} #{previewPlayer.no})
          </button>
        </div>
        <Reveal><p className="text-sm text-[#6E6E73] sm:text-base">Minimal pemesanan {MIN_ORDER} pcs. XXL +{rupiah(XXL_EXTRA)}, lengan panjang +{rupiah(LONG_EXTRA)}. Diskon otomatis 5% (≥12 pcs) dan 10% (≥24 pcs).</p></Reveal>
        <input className={`${field} w-full bg-white shadow-sm`} placeholder="Nama tim atau klub Anda" aria-label="Nama tim" value={team} onChange={(e) => setTeam(e.target.value)} />

        <div className="space-y-4 rounded-[28px] border border-black/[0.06] bg-white p-5 shadow-[0_12px_36px_rgba(0,0,0,0.04)] sm:p-6"
          onKeyDown={(e) => e.key === "Enter" && e.target.tagName === "INPUT" && add()}>
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-[#6E6E73]">
            <span>Ketik nama dan nomor, otomatis tampil di punggung jersey 3D</span>
            {(previewPlayer.name !== DEFAULT_PLAYER.name || previewPlayer.no !== DEFAULT_PLAYER.no) && (
              <button type="button" onClick={() => onPreview(DEFAULT_PLAYER)} className="flex items-center gap-1 font-semibold text-[#1746A2] hover:underline"><RotateCcw size={12} /> Reset Preview</button>
            )}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_80px] gap-2.5 sm:grid-cols-[minmax(0,1fr)_92px]">
            <input className={field} placeholder="NAMA PUNGGUNG" aria-label="Nama punggung" value={draft.name}
              onChange={(e) => { const v = cleanName(e.target.value); setDraft({ ...draft, name: v }); preview(v, draft.no); }} />
            <input className={`${field} text-center font-bold`} placeholder="00" aria-label="Nomor punggung" inputMode="numeric" value={draft.no}
              onChange={(e) => { const v = cleanNo(e.target.value); setDraft({ ...draft, no: v }); preview(draft.name, v); }} />
          </div>
          <SizePills value={draft.size} onChange={(size) => setDraft({ ...draft, size })} />
          <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-[#1746A2]" checked={draft.long} onChange={(e) => setDraft({ ...draft, long: e.target.checked })} />
            <span>Lengan panjang (+{rupiah(LONG_EXTRA)})</span>
          </label>
          <button type="button" onClick={add} disabled={!draft.name.trim() || !draft.no}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1D1D1F] font-semibold text-white hover:bg-[#1746A2] disabled:opacity-30"><Plus size={18} /> Tambah ke Daftar Roster</button>
        </div>

        <div className="flex items-center justify-between px-1">
          <button type="button" className="min-h-10 text-sm font-semibold text-[#1746A2] hover:underline"
            onClick={() => { const a = SAMPLE.map(([name, no, size]) => withId({ name, no, size, long: false })); setList((l) => [...l, ...a]); preview(a[0].name, a[0].no); }}>+ Isi 6 Pemain Contoh</button>
          {list.length > 0 && <button type="button" onClick={() => setList([])} className="text-xs font-medium text-[#6E6E73] hover:text-rose-600">Hapus semua</button>}
        </div>

        <AnimatePresence>
          {list.map((p) => {
            const on = previewPlayer.name === p.name && previewPlayer.no === p.no;
            return (
              <motion.div layout key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}
                className={`space-y-3 rounded-3xl border bg-white p-4 shadow-sm ${dupes.includes(p.no) ? "border-rose-400" : on ? "border-[#1746A2] ring-2 ring-[#1746A2]/15" : "border-black/[0.06]"}`}>
                <div className="flex items-center gap-2">
                  <input aria-label="Nomor" inputMode="numeric" value={p.no} onChange={(e) => edit(p.id, { no: cleanNo(e.target.value) })}
                    onBlur={() => p.no && edit(p.id, { no: p.no.padStart(2, "0") })} style={{ fontFamily: SPORT_DISPLAY }} className="w-12 bg-transparent text-center text-3xl font-black italic text-[#1746A2] sm:w-14" />
                  <input aria-label="Nama" value={p.name} onChange={(e) => edit(p.id, { name: cleanName(e.target.value) })} className={`${field} flex-1 font-semibold`} />
                  <button type="button" aria-label={`Preview 3D ${p.name}`} onClick={() => onJumpToBack({ name: p.name, no: p.no })}
                    className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-2xl border ${on ? "border-[#1746A2] bg-[#1746A2] text-white" : "border-black/10 bg-[#F5F5F7] text-[#1746A2]"}`}><Eye size={18} /></button>
                  <button type="button" aria-label={`Hapus ${p.name}`} onClick={() => setList((l) => l.filter((q) => q.id !== p.id))}
                    className="flex min-h-11 min-w-11 shrink-0 items-center justify-center text-slate-400 hover:text-rose-500"><Trash2 size={18} /></button>
                </div>
                <SizePills value={p.size} onChange={(size) => edit(p.id, { size })} />
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#6E6E73]">
                  <input type="checkbox" className="accent-[#1746A2]" checked={p.long} onChange={(e) => edit(p.id, { long: e.target.checked })} /> Lengan panjang
                </label>
              </motion.div>
            );
          })}
        </AnimatePresence>

        <div className="space-y-4 rounded-[28px] bg-[#1D1D1F] p-6 text-white shadow-[0_24px_60px_rgba(0,0,0,0.16)]" aria-live="polite">
          <div className="flex items-center gap-3.5 rounded-2xl bg-white/[0.07] p-3.5">
            <span className="h-10 w-10 shrink-0 rounded-xl border border-white/20" style={{ background: `linear-gradient(135deg, ${active.base} 50%, ${active.panel} 50%)` }} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{label(active)}</p>
              <p className="text-xs text-[#38BDF8]">{rupiah(active.price)} / pcs (harga dasar)</p>
            </div>
          </div>
          <div className="h-1.5 rounded-full bg-white/15"><motion.div animate={{ width: `${Math.min(100, (total / MIN_ORDER) * 100)}%` }} className="h-full rounded-full bg-[#38BDF8]" /></div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">{total} / {MIN_ORDER} Pcs
                <span className="font-normal text-slate-400">{total < MIN_ORDER ? ` — Tambah ${MIN_ORDER - total} pemain lagi` : dupes.length ? " — Ada nomor kembar" : complete ? " — Siap dikirim" : " — Lengkapi data"}</span>
              </p>
              <p className="mt-1 text-xs text-slate-400">{recap || "Belum ada pemain dipilih"}</p>
              {dupes.length > 0 && <p className="mt-1 text-xs font-semibold text-rose-400">⚠ Nomor kembar: {dupes.map((n) => "#" + n).join(", ")}</p>}
            </div>
            <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">{rupiah(price)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button type="button" disabled={!ready} onClick={handlePDF}
            className="flex min-h-14 items-center justify-center gap-2 rounded-full border border-black/10 bg-white px-3 text-sm font-semibold shadow-sm hover:bg-slate-50 disabled:opacity-35 sm:text-base"><Download size={18} /> Unduh PDF Roster</button>
          <a href={ready ? waHref : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!ready} onClick={(e) => !ready && e.preventDefault()}
            className={`flex min-h-14 items-center justify-center gap-2 rounded-full bg-[#1746A2] px-3 text-sm font-semibold text-white shadow-lg shadow-[#1746A2]/25 hover:bg-[#1E56C5] sm:text-base ${ready ? "" : "pointer-events-none opacity-35"}`}><Send size={18} /> Kirim ke WhatsApp</a>
        </div>
        {!ready && total > 0 && <p className="text-center text-xs text-[#6E6E73]">Tombol aktif setelah minimal {MIN_ORDER} pemain, data lengkap, dan tanpa nomor kembar.</p>}
        {pdfNotice && <p className="flex items-center justify-center gap-1.5 text-center text-xs font-medium text-[#1746A2]"><Check size={14} /> Lembar PDF dibuka. Simpan sebagai PDF, lalu lampirkan di chat WhatsApp.</p>}
      </div>
    </section>
  );
}

/* ==================== APP ==================== */
export default function App() {
  const [active, setActive] = useState(SERIES[0]);
  const [previewPlayer, setPreviewPlayer] = useState(DEFAULT_PLAYER);
  const [fontsReady, setFontsReady] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("hero");
  const [stage, setStage] = useState(null);
  const [auto, setAuto] = useState(false);
  const [side, setSide] = useState("Depan");
  const [touched, setTouched] = useState(false);
  const goal = useRef(0);
  const mouse = useRef([0, 0]);
  const isLight = mode === "tech" || mode === "order";

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:ital,wght@1,700&display=swap";
    link.onload = () => Promise.allSettled([document.fonts.load('italic 700 80px "Space Grotesk"'), document.fonts.load('900 80px "BagusLogo"')]).then(() => setFontsReady(true));
    document.head.appendChild(link);
    const spy = () => {
      let now = "hero";
      ["tech", "catalog", "order"].forEach((id) => { if (document.getElementById(id).getBoundingClientRect().top <= innerHeight * 0.4) now = id; });
      setMode(now);
    };
    const move = (e) => { if (matchMedia("(pointer: fine)").matches) mouse.current = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5]; };
    addEventListener("scroll", spy, { passive: true });
    addEventListener("mousemove", move);
    spy();
    return () => { link.remove(); removeEventListener("scroll", spy); removeEventListener("mousemove", move); };
  }, []);
  useEffect(() => { document.body.style.overflow = loading ? "hidden" : ""; }, [loading]);
  useEffect(() => {
    if (mode === "catalog" && goal.current === null) goal.current = 0;
    else if (mode !== "catalog") setAuto(false);
  }, [mode]);

  // di layar sentuh: geser horizontal = putar jersey, geser vertikal = scroll halaman (tidak terjebak)
  useEffect(() => {
    if (!stage) return;
    const apply = () => { if (stage.style.touchAction !== "pan-y") stage.style.touchAction = "pan-y"; };
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(stage, { attributes: true, attributeFilter: ["style"] });
    return () => mo.disconnect();
  }, [stage]);

  const view = (a) => { setAuto(false); goal.current = a; };
  const jumpToBack = (player) => { setPreviewPlayer(player); setAuto(false); goal.current = Math.PI; go("catalog"); };
  const btn = "min-h-10 rounded-full px-3.5 text-xs font-semibold text-[#1D1D1F] backdrop-blur-md transition sm:min-h-11 sm:px-4 sm:text-sm";

  return (
    <MotionConfig reducedMotion="user">
      <main style={{ fontFamily: APPLE_SANS }} className={`overflow-x-clip transition-colors duration-500 ${isLight ? "bg-[#F5F5F7] text-[#1D1D1F]" : "bg-[#0B1120] text-white"}`}>
        <style>{FONT_FACE}</style>
        <AnimatePresence>{loading && <Preloader onDone={() => setLoading(false)} ready={fontsReady && modelReady} />}</AnimatePresence>
        <Navbar mode={mode} isLight={isLight} />
        <Backdrop isLight={isLight} hero={mode === "hero"} />

        <div className="pointer-events-none fixed inset-0 z-10">
          <Canvas style={{ pointerEvents: "none" }} frameloop={mode === "order" ? "never" : "always"} camera={{ position: [-3, 0, 6], fov: 38 }} dpr={[1, 2]}>
            <ambientLight intensity={isLight ? 0.95 : 0.78} />
            <directionalLight position={[3, 5, 5]} intensity={1.45} />
            <directionalLight position={[-4, 2, -4]} intensity={1.8} color="#38BDF8" />
            <ModelBoundary onFail={() => setModelReady(true)}>
              <Suspense fallback={null}>
                <Jersey series={active} fontsReady={fontsReady} previewPlayer={previewPlayer} onLoaded={() => setModelReady(true)} />
              </Suspense>
            </ModelBoundary>
            <Environment resolution={128}><Lightformer position={[0, 3, 4]} scale={[6, 2, 1]} /></Environment>
            <ContactShadows position={[0, -1.75, 0]} opacity={isLight ? 0.3 : 0.65} blur={2.4} scale={7} far={3} resolution={256} />
            {mode === "catalog" && stage && <OrbitControls domElement={stage} enablePan={false} enableDamping dampingFactor={0.08} minDistance={3} maxDistance={14} minPolarAngle={1.12} maxPolarAngle={2.02} autoRotate={auto} onChange={(e) => setSide(sideOf(e.target.getAzimuthalAngle()))} onStart={() => { goal.current = null; setTouched(true); }} />}
            <Rig mode={mode} goal={goal} mouse={mouse} />
          </Canvas>
        </div>

        {/* 1. HERO */}
        <section id="hero" className="relative z-20 flex h-dvh flex-col items-center px-5 pt-20 text-center sm:pt-24">
          {!loading && (
            <>
              <Reveal><BagusMark className="text-xl text-white" /></Reveal>
              <Reveal delay={0.08}>
                <h1 style={{ fontFamily: APPLE_SANS }} className="mt-3 bg-gradient-to-b from-white to-white/55 bg-clip-text pb-1 text-[13vw] font-bold leading-[1.02] tracking-[-0.04em] text-transparent sm:text-7xl md:text-[6.5vw]">Wear the Best.</h1>
              </Reveal>
              <Reveal delay={0.16}><p className="mt-2 text-base text-slate-300 sm:text-xl">Desain jersey. Putar 360°. Pesan untuk satu tim.</p></Reveal>
              <Reveal delay={0.24}>
                {/* plat gelap transparan: tombol tetap terbaca di atas jersey warna apa pun */}
                <div className="mt-5 flex items-center gap-1 rounded-full border border-white/15 bg-[#0B1120]/70 p-1.5 shadow-[0_10px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl">
                  <button onClick={() => go("order")} className="min-h-11 rounded-full bg-white px-6 text-sm font-semibold text-[#0B1120] transition hover:bg-slate-200 sm:text-base">Pesan Sekarang</button>
                  <button onClick={() => go("catalog")} className="flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-white transition hover:bg-white/10 sm:text-base">Lihat 3D <ChevronRight size={18} /></button>
                </div>
              </Reveal>
              <Reveal delay={0.32}>
                <p className="mt-4 flex items-center gap-2 text-xs text-slate-300 sm:text-sm">
                  <span className="rounded-full bg-[#FACC15] px-3 py-1 font-bold text-[#0B1120]">Mulai {rupiah(Math.min(...SERIES.map((x) => x.price)))} / pcs</span>
                  Min. order {MIN_ORDER} pcs
                </p>
              </Reveal>
              {[["left-[7vw]", "Full Sublimation"], ["right-[7vw]", "Custom Nama & Nomor"]].map(([pos, t], i) => (
                <motion.span key={t} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 + i * 0.15 }}
                  className={`absolute bottom-[26%] hidden rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-sm font-medium text-white/90 backdrop-blur-xl md:block ${pos}`}>{t}</motion.span>
              ))}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="pointer-events-none absolute inset-x-0 bottom-5 flex flex-col items-center gap-1 text-[11px] font-medium tracking-widest text-slate-400">
                SCROLL
                <motion.span animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.6 }} className="block h-6 w-px bg-gradient-to-b from-[#38BDF8] to-transparent" />
              </motion.div>
            </>
          )}
        </section>

        {/* 2. SPESIFIKASI */}
        <section id="tech" className="relative z-20">{TECH.map((t, i) => <TechCard key={t[1]} item={t} index={i} />)}</section>

        {/* 3. KATALOG 3D */}
        <section id="catalog" className="relative z-20 h-[165vh] text-white">
          <div className="sticky top-0 flex h-dvh flex-col md:flex-row">
            <div ref={setStage} className="relative h-[62%] cursor-grab active:cursor-grabbing md:h-full md:flex-1">
              <div className="pointer-events-none absolute inset-x-0 top-16 flex flex-col items-center gap-1.5 md:top-20">
                <span className="rounded-full border border-white/15 bg-[#0B1120]/60 px-3.5 py-1 text-xs font-semibold backdrop-blur-xl">Tampak {side}</span>
                {!touched && <span className="text-[11px] text-slate-300">Geser untuk memutar · cubit untuk zoom</span>}
              </div>
              <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5 px-2 sm:bottom-3 sm:gap-2" onPointerDown={(e) => e.stopPropagation()}>
                <button onClick={() => view(0)} className={`${btn} bg-white/95 hover:bg-white`}>Depan</button>
                <button onClick={() => view(Math.PI)} className={`${btn} bg-white/95 hover:bg-white`}>Belakang</button>
                <button onClick={() => { goal.current = null; setAuto(!auto); }} aria-pressed={auto} className={`${btn} ${auto ? "bg-[#38BDF8]" : "bg-white/95 hover:bg-white"}`}>Auto-Rotate</button>
              </div>
            </div>
            <div className="grid flex-1 grid-cols-2 content-center gap-2 p-3 md:w-96 md:flex-none md:grid-cols-1 md:p-8">
              <div className="col-span-full flex items-center justify-between gap-2 md:block">
                <Title className="text-xl text-white sm:text-2xl md:text-5xl">Pilih seri.</Title>
                <span className="truncate text-[11px] font-medium text-[#38BDF8] md:mt-1.5 md:block">Punggung: {previewPlayer.name} #{previewPlayer.no}</span>
              </div>
              {SERIES.map((s) => (
                <motion.button key={s.id} onClick={() => setActive(s)} aria-pressed={active.id === s.id} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  className={`rounded-2xl border bg-white/[0.06] p-3 text-left text-white backdrop-blur-md ${active.id === s.id ? "border-[#38BDF8] bg-white/[0.12]" : "border-white/10"}`}>
                  <span className="mb-1.5 block h-1.5 rounded-full" style={{ background: `linear-gradient(90deg, ${s.base}, ${s.panel})` }} />
                  <span className="block text-sm font-bold tracking-tight sm:text-base md:text-lg">{s.name}</span>
                  <span className="text-[11px] text-slate-400">Series 0{s.id} • {s.edition}</span>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* 4. ROSTER & ORDER */}
        <Roster active={active} previewPlayer={previewPlayer} onPreview={setPreviewPlayer} onJumpToBack={jumpToBack} />
      </main>
    </MotionConfig>
  );
}
const SPORT_DISPLAY = '"Space Grotesk", "Plus Jakarta Sans", sans-serif';
/* Font logo BAGUS: taruh file di public/fonts/bagus.woff2 (atau .otf / .ttf). Kalau belum ada, otomatis pakai font cadangan. */
const BRAND_FONT = '"BagusLogo", "Space Grotesk", sans-serif';
const FONT_FACE = `@font-face{font-family:"BagusLogo";src:url("/fonts/bagus.woff2") format("woff2"),url("/fonts/bagus.otf") format("opentype"),url("/fonts/bagus.ttf") format("truetype");font-weight:100 900;font-display:swap}`;

function BagusMark({ className = "text-base" }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-black tracking-tight ${className}`} style={{ fontFamily: BRAND_FONT }}>
      <span className="inline-flex gap-0.5 text-[#FACC15]"><span>/</span><span>/</span><span>/</span></span>
      <span>BAGUS</span>
    </span>
  );
}


/* ==================== MODEL 3D JERSEY (GLB) ==================== */
// Taruh file di  public/models/jersey.glb  (di browser diakses sebagai "/models/jersey.glb")
const MODEL_URL = "/models/jersey.glb";
useGLTF.preload(MODEL_URL);

const hexToVec = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

// Tekstur kain dry-fit: lubang mikro berselang-seling. Dipakai sebagai bump map, ukurannya diatur dari kerapatan UV model.
const DRYFIT_CELL = 0.035; // jarak antar lubang di scene (sengaja dibesarkan supaya terlihat di layar)
function makeDryFit() {
  const S = 128, N = 8, cell = S / N; // 8 x 8 sel per ubin
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "#8c8c8c";
  g.fillRect(0, 0, S, S);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = cell * i + cell / 2 + (j % 2 ? cell / 2 : 0), y = cell * j + cell / 2;
      for (const ox of [0, -S]) {
        const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, cell * 0.36);
        gr.addColorStop(0, "#3c3c3c"); gr.addColorStop(0.6, "#555555"); gr.addColorStop(1, "rgba(140,140,140,0)");
        g.fillStyle = gr;
        g.fillRect(x + ox - cell, y - cell, cell * 2, cell * 2);
      }
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return { texture: t, tile: N * DRYFIT_CELL };
}

/* Normal yang mulus: (1) hitung normal per segitiga, (2) satukan vertex yang posisinya sama (jahitan UV tidak lagi kelihatan),
   (3) haluskan dengan tetangganya, tetapi hanya dengan permukaan yang sudut-nya mirip, jadi lipatan kerah tetap tegas. */
function smoothNormals(geo, iterations) {
  geo.computeVertexNormals();
  if (!iterations) return;
  const P = geo.attributes.position.array, I = geo.index.array, N = geo.attributes.normal.array;
  const nv = P.length / 3, group = new Int32Array(nv), keys = new Map();
  for (let i = 0; i < nv; i++) {
    const k = Math.round(P[i * 3] * 1e4) + "_" + Math.round(P[i * 3 + 1] * 1e4) + "_" + Math.round(P[i * 3 + 2] * 1e4);
    let g = keys.get(k);
    if (g === undefined) { g = keys.size; keys.set(k, g); }
    group[i] = g;
  }
  const ng = keys.size;
  let cur = new Float32Array(ng * 3);
  const nbr = Array.from({ length: ng }, () => new Set());
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx; // luas ikut terhitung (area-weighted)
    const ga = group[a], gb = group[b], gc = group[c];
    for (const g of [ga, gb, gc]) { cur[g * 3] += fx; cur[g * 3 + 1] += fy; cur[g * 3 + 2] += fz; }
    if (ga !== gb) { nbr[ga].add(gb); nbr[gb].add(ga); }
    if (gb !== gc) { nbr[gb].add(gc); nbr[gc].add(gb); }
    if (gc !== ga) { nbr[gc].add(ga); nbr[ga].add(gc); }
  }
  const norm = (arr, g) => { const l = Math.hypot(arr[g * 3], arr[g * 3 + 1], arr[g * 3 + 2]) || 1; arr[g * 3] /= l; arr[g * 3 + 1] /= l; arr[g * 3 + 2] /= l; };
  for (let g = 0; g < ng; g++) norm(cur, g);
  for (let it = 0; it < iterations; it++) {
    const next = new Float32Array(ng * 3);
    for (let g = 0; g < ng; g++) {
      const x = cur[g * 3], y = cur[g * 3 + 1], z = cur[g * 3 + 2];
      let sx = 0, sy = 0, sz = 0, cnt = 0;
      for (const h of nbr[g]) {
        const hx = cur[h * 3], hy = cur[h * 3 + 1], hz = cur[h * 3 + 2];
        if (x * hx + y * hy + z * hz > 0.5) { sx += hx; sy += hy; sz += hz; cnt++; }
      }
      const k = cnt ? 0.6 / cnt : 0;
      next[g * 3] = x + sx * k; next[g * 3 + 1] = y + sy * k; next[g * 3 + 2] = z + sz * k;
      norm(next, g);
    }
    cur = next;
  }
  for (let i = 0; i < nv; i++) { N[i * 3] = cur[group[i] * 3]; N[i * 3 + 1] = cur[group[i] * 3 + 1]; N[i * 3 + 2] = cur[group[i] * 3 + 2]; }
  geo.attributes.normal.needsUpdate = true;
}

/* Siapkan geometri dari GLB: pilih 1 mockup (KEEP_SIDE), buang celana (kalau SHOW_SHORTS=false),
   skala + pusatkan ke (0,0,0), lalu hitung ulang normal. Geometri asli di cache useGLTF tidak diubah. */
function buildJersey(src) {
  src.updateWorldMatrix(true, false);
  const g = src.geometry, pa = g.attributes.position, ua = g.attributes.uv;
  const n = pa.count, v = new THREE.Vector3();
  const P = new Float32Array(n * 3), U = new Float32Array(n * 2); // posisi dibaca lewat getX/Y/Z supaya data terkuantisasi (int16) ikut ter-denormalisasi
  let minX = Infinity, maxX = -Infinity;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pa, i).applyMatrix4(src.matrixWorld);
    P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
    U[i * 2] = ua.getX(i); U[i * 2 + 1] = ua.getY(i);
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
  }
  const idx = g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i);
  const midX = (minX + maxX) / 2, wantLeft = KEEP_SIDE === "left";

  // 1) filter segitiga berdasarkan sumbu X: simpan hanya satu sisi
  const sideTris = [], ysSide = [];
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    if (((P[a * 3] + P[b * 3] + P[c * 3]) / 3 < midX) === wantLeft) {
      sideTris.push(t);
      ysSide.push(P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]);
    }
  }
  // 2) cari celah kosong antara jersey dan celana (celah vertikal terbesar di bagian tengah badan)
  const ys = Float32Array.from(ysSide).sort();
  const y0 = ys[0], range = ys[ys.length - 1] - y0;
  let gapAt = -1, gapBest = 0;
  for (let i = 0; i < ys.length - 1; i++) {
    if (ys[i] < y0 + 0.2 * range || ys[i] > y0 + 0.6 * range) continue;
    if (ys[i + 1] - ys[i] > gapBest) { gapBest = ys[i + 1] - ys[i]; gapAt = i; }
  }
  const splitY = gapAt >= 0 ? (ys[gapAt] + ys[gapAt + 1]) / 2 : -Infinity;
  const shortsTopRaw = gapAt >= 0 ? ys[gapAt] : y0;

  // 3) susun ulang vertex + segitiga yang dipertahankan
  const remap = new Int32Array(n).fill(-1);
  const Pn = [], Un = [], tris = [];
  const take = (i) => {
    if (remap[i] < 0) { remap[i] = Pn.length / 3; Pn.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); Un.push(U[i * 2], U[i * 2 + 1]); }
    return remap[i];
  };
  for (const t of sideTris) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const cy = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3;
    if (!SHOW_SHORTS && cy < splitY) continue;
    tris.push(take(a), take(b), take(c));
  }

  // 4) bounding box -> skala -> pusatkan tepat ke (0,0,0)
  const nv = Pn.length / 3;
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  let jMinX = Infinity, jMaxX = -Infinity, jMinY = Infinity, jMaxY = -Infinity;
  for (let i = 0; i < nv; i++)
    for (let k = 0; k < 3; k++) { const x = Pn[i * 3 + k]; if (x < mn[k]) mn[k] = x; if (x > mx[k]) mx[k] = x; }
  for (let i = 0; i < nv; i++) {
    if (Pn[i * 3 + 1] <= splitY) continue; // hanya vertex jersey
    const x = Pn[i * 3], y = Pn[i * 3 + 1];
    if (x < jMinX) jMinX = x; if (x > jMaxX) jMaxX = x; if (y < jMinY) jMinY = y; if (y > jMaxY) jMaxY = y;
  }
  if (!isFinite(jMinY)) { jMinX = mn[0]; jMaxX = mx[0]; jMinY = mn[1]; jMaxY = mx[1]; } // cadangan kalau celah tidak ketemu
  const cen = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
  const s = (SHOW_SHORTS ? KIT_HEIGHT : JERSEY_HEIGHT) / (mx[1] - mn[1]);
  const Pf = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) Pf[i * 3 + k] = (Pn[i * 3 + k] - cen[k]) * s;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(Pf, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(Un), 2));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(tris), 1));
  smoothNormals(geo, NORMAL_SMOOTHING); // computeVertexNormals() + penyatuan jahitan + penghalusan
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  // 5) kerapatan UV (untuk ukuran tekstur dry-fit) dan data posisi area di model
  let aw = 0, au = 0;
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t], b = tris[t + 1], c = tris[t + 2];
    const ux = Pf[b * 3] - Pf[a * 3], uy = Pf[b * 3 + 1] - Pf[a * 3 + 1], uz = Pf[b * 3 + 2] - Pf[a * 3 + 2];
    const vx = Pf[c * 3] - Pf[a * 3], vy = Pf[c * 3 + 1] - Pf[a * 3 + 1], vz = Pf[c * 3 + 2] - Pf[a * 3 + 2];
    aw += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    au += 0.5 * Math.abs((Un[b * 2] - Un[a * 2]) * (Un[c * 2 + 1] - Un[a * 2 + 1]) - (Un[c * 2] - Un[a * 2]) * (Un[b * 2 + 1] - Un[a * 2 + 1]));
  }
  const H = (jMaxY - jMinY) * s, jBottom = (jMinY - cen[1]) * s, jCx = ((jMinX + jMaxX) / 2 - cen[0]) * s;
  return {
    geometry: geo,
    map: src.material.map,
    uvPerUnit: Math.sqrt(au / Math.max(aw, 1e-9)),
    // x tengah, batas bawah jersey, tinggi jersey, batas jersey/celana
    kit: new THREE.Vector4(jCx, jBottom, H, isFinite(splitY) ? (splitY - cen[1]) * s : -1e3),
    // batas atas & bawah celana
    shorts: new THREE.Vector2((shortsTopRaw - cen[1]) * s, (mn[1] - cen[1]) * s),
    // area cetak punggung: x tengah, y tengah, lebar, tinggi (rasio 1:2 sesuai kanvas 1024x2048)
    printRect: new THREE.Vector4(jCx, jBottom + 0.4875 * H, 0.4025 * H, 0.805 * H),
  };
}

// Cetakan nama + nomor punggung (kanvas transparan, diproyeksikan ke punggung jersey oleh shader)
function drawBackPrint(canvas, s, player = DEFAULT_PLAYER) {
  const g = canvas.getContext("2d");
  const W = canvas.width;
  g.clearRect(0, 0, W, canvas.height);
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.lineJoin = "round";
  const name = (player?.name || "").trim() || DEFAULT_PLAYER.name;
  const no = (player?.no || "").trim() || DEFAULT_PLAYER.no;
  const put = (t, cy, size, color, font, maxW, stroke = 0) => {
    g.font = `900 ${size}px ${font}`;
    const y = cy + size * 0.36; // pusat visual huruf kapital
    if (stroke) { g.lineWidth = stroke; g.strokeStyle = s.base; g.strokeText(t, W / 2, y, maxW); }
    g.fillStyle = color;
    g.fillText(t, W / 2, y, maxW);
  };
  put(name, 205, name.length > 10 ? 100 : 130, s.ink, SPORT_DISPLAY, 860);
  put(no, 1170, 640, s.ink, SPORT_DISPLAY, 900, 14);
  put("BAGUS", 1894, 78, s.trim, BRAND_FONT, 520);
  put(IG.toUpperCase(), 1962, 34, s.ink, SPORT_DISPLAY, 420);
}

/* Patch shader MeshStandardMaterial: (1) warna per area (badan / lengan / list) dari seri terpilih, bayangan kain dari tekstur model tetap dipakai,
   (2) proyeksi nama & nomor di punggung. Tekstur bawaan model berupa abu-abu polos, jadi pewarnaan ditentukan dari posisi di jersey. */
const FRAG_HEAD = `
uniform vec3 uTo[3];
uniform sampler2D uDecal;
uniform vec4 uRect;
uniform vec4 uKit;
uniform vec2 uShorts;
varying vec3 vOPos;
varying vec3 vONrm;
vec3 bgToL(vec3 c){ return mix(c / 12.92, pow((max(c, vec3(0.0)) + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
float bgEdge(float d){ float w = fwidth(d) + 0.0015; return smoothstep(-w, w, d); }
`;
const FRAG_BODY = `
{
  // bayangan & lipatan kain dari tekstur (abu-abu rata-rata dianggap 1.0)
  float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  float shade = clamp(lum / 0.32, 0.5, 1.12);
  shade = 1.0 + (shade - 1.0) * 0.85;

  // koordinat relatif terhadap jersey (dinormalkan dengan tinggi jersey)
  float kh = uKit.z;
  vec3 pj = vec3((vOPos.x - uKit.x) / kh, (vOPos.y - uKit.y) / kh, vOPos.z / kh);
  float ax = abs(pj.x);
  float py = pj.y;

  // jersey: lengan = warna panel, list di sambungan lengan, ujung lengan, kerah, kelim = warna trim
  float dsl = ax - 0.277;
  float sleeve = bgEdge(dsl) * bgEdge(py - 0.40);
  float pipe = (1.0 - bgEdge(abs(dsl) - 0.011)) * bgEdge(py - 0.40);
  float cuff = sleeve * bgEdge(length(vec2(ax - 0.277, py - 0.89)) - 0.335);
  float hem = bgEdge(0.060 - py);
  float vb = 0.855 + 0.057 * (1.0 - smoothstep(0.04, 0.11, pj.z)); // kerah depan lebih rendah dari kerah belakang
  float collar = bgEdge(py - vb) * bgEdge(0.135 - ax);
  float jPanel = sleeve;
  float jTrim = max(max(pipe, cuff), max(hem, collar));

  // celana (hanya ada kalau SHOW_SHORTS = true): ban pinggang = panel, kelim bawah = trim
  float sy = (vOPos.y - uShorts.x) / kh;
  float hs = (uShorts.x - uShorts.y) / kh;
  float sPanel = bgEdge(sy + 0.075);
  float sTrim = max(1.0 - bgEdge(abs(sy + 0.075) - 0.008), bgEdge((-hs + 0.045) - sy));
  float isS = 1.0 - bgEdge(vOPos.y - uKit.w);

  float panel = mix(jPanel, sPanel, isS);
  float trim = mix(jTrim, sTrim, isS);
  vec3 col = mix(uTo[0], uTo[1], panel);
  col = mix(col, uTo[2], trim);
  diffuseColor.rgb = bgToL(clamp(col, 0.0, 1.0)) * shade;

  // nama & nomor di punggung (-Z), hanya di permukaan luar
  vec2 duv = vec2(0.5 + (uRect.x - vOPos.x) / uRect.z, 0.5 + (vOPos.y - uRect.y) / uRect.w);
  float inside = step(0.0, duv.x) * step(duv.x, 1.0) * step(0.0, duv.y) * step(duv.y, 1.0);
  float outer = (1.0 - smoothstep(-0.45, -0.15, normalize(vONrm).z)) * step(vOPos.z, 0.0) * (gl_FrontFacing ? 1.0 : 0.0);
  vec4 pr = texture2D(uDecal, duv);
  diffuseColor.rgb = mix(diffuseColor.rgb, pr.rgb, pr.a * inside * outer);
}
`;

function Jersey({ series, fontsReady, previewPlayer, onLoaded }) {
  const group = useRef();
  const spin = useRef(0);
  const { scene } = useGLTF(MODEL_URL);
  const kit = useMemo(() => {
    let m = null;
    scene.traverse((o) => { if (!m && o.isMesh) m = o; });
    return buildJersey(m);
  }, [scene]);
  const [player, setPlayer] = useState(previewPlayer);
  useEffect(() => {
    const t = setTimeout(() => setPlayer(previewPlayer), 120);
    return () => clearTimeout(t);
  }, [previewPlayer]);
  useEffect(() => { onLoaded && onLoaded(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const target = useMemo(() => [series.base, series.panel, series.trim].map(hexToVec), [series]);
  const dryfit = useMemo(() => {
    const d = makeDryFit();
    const rep = 1 / (d.tile * kit.uvPerUnit); // jumlah ulangan ubin per satuan UV, supaya ukuran lubang konsisten di seluruh kain
    d.texture.repeat.set(rep, rep);
    return d.texture;
  }, [kit]);
  const decal = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 2048;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  const uniforms = useMemo(() => ({
    uTo: { value: target.map((v) => v.clone()) },
    uDecal: { value: decal },
    uRect: { value: kit.printRect },
    uKit: { value: kit.kit },
    uShorts: { value: kit.shorts },
  }), [decal, kit]); // eslint-disable-line react-hooks/exhaustive-deps
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: kit.map, bumpMap: dryfit, bumpScale: 0.5, roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vOPos;\nvarying vec3 vONrm;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvOPos = position;\nvONrm = normal;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>\n${FRAG_HEAD}`)
        .replace("#include <map_fragment>", `#include <map_fragment>\n${FRAG_BODY}`);
    };
    m.customProgramCacheKey = () => "bagus-jersey-v2";
    return m;
  }, [kit, dryfit, uniforms]);

  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => dryfit.dispose(), [dryfit]);
  useEffect(() => () => decal.dispose(), [decal]);
  useEffect(() => () => kit.geometry.dispose(), [kit]);
  useEffect(() => { drawBackPrint(decal.image, series, player); decal.needsUpdate = true; }, [decal, series, player, fontsReady]);
  useEffect(() => { spin.current = -Math.PI * 2; }, [series]); // putaran 360° saat ganti desain

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    spin.current = THREE.MathUtils.damp(spin.current, 0, 6, dt);
    group.current.rotation.y = spin.current;
    const k = 1 - Math.exp(-7 * d); // warna berpindah halus saat ganti seri
    uniforms.uTo.value.forEach((v, i) => v.lerp(target[i], k));
  });

  return (
    <group ref={group}>
      <mesh geometry={kit.geometry} material={material} />
    </group>
  );
}

// Kalau file GLB tidak ditemukan, halaman tetap jalan (jersey tidak muncul) dan error tampil di console
class ModelBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err) { console.error("Gagal memuat " + MODEL_URL + ". Pastikan file ada di public/models/jersey.glb", err); this.props.onFail?.(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/* Kamera: posisi mengikuti section, offset layar menggeser jersey tanpa mengubah titik putar */
function Rig({ mode, goal, mouse }) {
  const off = useRef([0, 0]);
  useFrame(({ camera, size, clock }, dt) => {
    const k = 1 - Math.exp(-6 * Math.min(dt, 0.05));
    const wide = size.width >= 900;
    const [fx, fy] = wide
      ? { hero: [0, 0.18], tech: [0.22, 0], catalog: [-0.17, 0], order: [0, 0] }[mode]
      : { hero: [0, 0.2], tech: [0, -0.22], catalog: [0, -0.19], order: [0, 0] }[mode];
    off.current[0] += (fx - off.current[0]) * k;
    off.current[1] += (fy - off.current[1]) * k;
    camera.setViewOffset(size.width, size.height, -off.current[0] * size.width, -off.current[1] * size.height, size.width, size.height);

    const s = new THREE.Spherical().setFromVector3(camera.position);
    let theta, phi = Math.PI / 2, r = wide ? 6.6 : 11.8;
    if (mode === "hero") {
      theta = Math.sin(clock.elapsedTime * 0.45) * 0.55 + mouse.current[0] * 0.3;
      phi += mouse.current[1] * 0.15;
      r = wide ? 8.8 : 11.2;
    } else if (mode === "tech") {
      const el = document.getElementById("tech").getBoundingClientRect();
      theta = 0.2 + THREE.MathUtils.clamp(-el.top / el.height, 0, 1) * 2.2;
      r = wide ? 3.7 : 5.8;
    } else if (goal.current !== null) theta = goal.current;
    else return;
    const diff = Math.atan2(Math.sin(theta - s.theta), Math.cos(theta - s.theta));
    s.theta += diff * k;
    s.phi += (phi - s.phi) * k;
    s.radius += (r - s.radius) * k;
    camera.position.setFromSpherical(s);
    camera.lookAt(0, 0, 0);
    if (mode === "catalog" && Math.abs(diff) < 0.005 && Math.abs(r - s.radius) < 0.02) goal.current = null;
  });
  return null;
}

/* ==================== KOMPONEN UI ==================== */
const sideOf = (a) => { const x = Math.abs(a); return x < 0.79 ? "Depan" : x > 2.36 ? "Belakang" : a > 0 ? "Samping Kiri" : "Samping Kanan"; };
const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

const Reveal = ({ children, className = "", delay = 0 }) => (
  <motion.div initial="hide" whileInView="show" viewport={{ once: true, amount: 0.2 }} className={`overflow-hidden pb-1 ${className}`}>
    <motion.div variants={{ hide: { y: "100%", opacity: 0 }, show: { y: 0, opacity: 1 } }} transition={{ delay, duration: 0.75, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.div>
  </motion.div>
);
const Title = ({ children, className = "text-5xl md:text-7xl" }) => (
  <Reveal><h2 style={{ fontFamily: APPLE_SANS }} className={`font-bold tracking-[-0.035em] leading-[1.05] ${className}`}>{children}</h2></Reveal>
);

function Preloader({ onDone, ready }) {
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const a = animate(0, 100, { duration: 4.5, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setN(Math.round(v)), onComplete: () => setDone(true) });
    return () => a.stop();
  }, []);
  // tunggu font + model 3D siap supaya jersey pertama langsung tampil benar (maksimal 6 detik)
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(onDone, ready ? 450 : 6000);
    return () => clearTimeout(t);
  }, [done, ready]);
  const status = n < 35 ? "Memuat model 3D" : n < 75 ? "Menyiapkan tekstur kain" : n < 100 ? "Hampir siap" : "Siap ditampilkan";
  return (
    <motion.div className="fixed inset-0 z-[100] select-none overflow-hidden" exit={{ opacity: 1, transition: { duration: 0.9 } }}>
      {["top-0", "bottom-0"].map((pos, i) => (
        <motion.div key={pos} exit={{ y: i ? "100%" : "-100%" }} transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1] }} className={`absolute inset-x-0 h-1/2 bg-[#0B1120] ${pos}`} />
      ))}
      <motion.div exit={{ opacity: 0, scale: 1.06 }} transition={{ duration: 0.5 }} className="absolute inset-0 flex flex-col justify-between p-5 text-white sm:p-10">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-50" style={{ background: "radial-gradient(circle, #1746A2 0%, transparent 70%)" }} />
        {/* atas */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="relative flex items-start justify-between text-[10px] font-medium tracking-[0.2em] text-slate-400 sm:text-xs">
          <BagusMark className="text-base text-white sm:text-lg" />
          <span className="text-right leading-relaxed">CUSTOM JERSEY<br />SERIES '26</span>
        </motion.div>
        {/* tengah */}
        <div className="relative flex justify-center overflow-hidden px-4 pb-2">
          <motion.div initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 1.1, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            style={{ fontFamily: BRAND_FONT }} className="text-center text-[22vw] font-black leading-[0.9] sm:text-[12vw]">BAGUS</motion.div>
        </div>
        {/* bawah: loading kecil + tagline */}
        <div className="relative flex flex-col items-center gap-3">
          <div className="w-full max-w-xs space-y-2 sm:max-w-sm">
            <div className="flex items-baseline justify-between text-xs font-medium text-slate-400">
              <span>{status}</span>
              <span className="font-semibold tabular-nums text-white">{String(n).padStart(2, "0")}%</span>
            </div>
            <div className="h-px w-full bg-white/15">
              <div className="h-full bg-gradient-to-r from-[#1746A2] via-[#38BDF8] to-[#FACC15] shadow-[0_0_10px_#38BDF8]" style={{ width: `${n}%` }} />
            </div>
          </div>
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}
            className="px-2 text-center text-[10px] font-semibold tracking-[0.3em] text-[#38BDF8] sm:text-xs">BUILD ATHLETIC GEAR UNMATCHED STYLE</motion.p>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Navbar({ mode, isLight }) {
  const [small, setSmall] = useState(false);
  const timer = useRef();
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => {
    setSmall(y - scrollY.getPrevious() > 12);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSmall(false), 200);
  });
  return (
    <div className="fixed left-1/2 top-4 z-50 w-max max-w-[95vw] -translate-x-1/2 sm:top-5">
      <motion.nav animate={{ scale: small ? 0.94 : 1, opacity: small ? 0.75 : 1 }}
        className={`flex items-center gap-0.5 whitespace-nowrap rounded-full border p-1 text-[11px] backdrop-blur-2xl transition-colors duration-500 sm:gap-1 sm:p-1.5 sm:text-sm ${
          isLight ? "border-black/10 bg-white/75 text-[#1D1D1F] shadow-[0_8px_30px_rgba(0,0,0,0.08)]" : "border-white/15 bg-[#0B1120]/75 text-white shadow-[0_8px_30px_rgba(0,0,0,0.3)]"}`}>
        <span className="hidden px-2.5 sm:block"><BagusMark /></span>
        <span className="px-2 font-black italic tracking-tighter text-[#FACC15] sm:hidden">///</span>
        {[["hero", "Overview", "Home"], ["tech", "Spesifikasi", "Spek"], ["catalog", "3D Preview", "3D"]].map(([id, t, short]) => (
          <button key={id} onClick={() => go(id)} className="relative rounded-full px-2.5 py-2 font-medium sm:px-4">
            {mode === id && <motion.span layoutId="liquidNavPill" transition={{ type: "spring", stiffness: 400, damping: 30 }} className={`absolute inset-0 rounded-full ${isLight ? "bg-black/[0.06]" : "bg-white/15"}`} />}
            <span className="relative"><span className="sm:hidden">{short}</span><span className="hidden sm:inline">{t}</span></span>
          </button>
        ))}
        <button onClick={() => go("order")} className="rounded-full bg-[#1746A2] px-3.5 py-2 font-semibold text-white hover:bg-[#1E56C5]">Pesan<span className="hidden sm:inline"> Sekarang</span></button>
      </motion.nav>
    </div>
  );
}

function Backdrop({ isLight, hero }) {
  const { scrollY } = useScroll();
  const gridY = useTransform(scrollY, (v) => -(v * 0.1) % 64);
  const x = useTransform(scrollY, (v) => 120 - v * 0.3);
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 transition-opacity duration-700" style={{ opacity: hero ? 1 : 0, background: "radial-gradient(ellipse 42% 36% at 50% 70%, #1746A28C 0%, transparent 72%)" }} />
      <motion.div style={{ y: gridY, backgroundImage: `radial-gradient(${isLight ? "#1746A222" : "#38BDF826"} 1px, transparent 1px)`, backgroundSize: "32px 32px" }} className="absolute -inset-16" />
      <motion.div style={{ x, fontFamily: SPORT_DISPLAY, WebkitTextStroke: isLight ? "1px #1746A21A" : "1px #38BDF824" }} className="absolute top-1/3 whitespace-nowrap text-[20vw] font-black italic text-transparent">
        WEAR THE BEST • WEAR BAGUS
      </motion.div>
    </div>
  );
}

const TECH = [
  [Layers, "Jersey Full Printing", "Sublimasi menyeluruh di seluruh bagian kain, warna tajam, menyatu dengan serat, dan anti pudar.", "01 • FULL SUBLIMATION"],
  [Hash, "Sponsor & NNS Printing", "Bebas pasang logo tim, sponsor, nama punggung, dan nomor sesuai identitas klub Anda.", "02 • CUSTOM NNS & SPONSOR"],
  [Sparkles, "Milano Coolmax / Emboss", "Pilihan kain premium Milano Coolmax, Rhabit, hingga Emboss Topo yang sejuk dan ringan.", "03 • PREMIUM DRY-FIT FABRIC"],
  [Scissors, "Banyak Pilihan Pola", "Tersedia beragam pola potongan kerah dan jahitan ergonomis untuk kenyamanan gerak maksimal.", "04 • ERGONOMIC STITCH PATTERNS"],
];
function TechCard({ item: [Icon, title, text, spec], index }) {
  const ref = useRef();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1]);
  return (
    <div ref={ref} className="flex h-dvh items-end px-4 pb-6 md:items-center md:px-16 md:pb-8">
      <motion.article style={{ scale }} className="w-full max-w-md rounded-[32px] border border-white/60 bg-white/70 p-6 text-[#1D1D1F] shadow-[0_30px_80px_rgba(0,0,0,0.08)] backdrop-blur-2xl sm:p-8">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1746A2]/10 text-[#1746A2]"><Icon size={22} /></div>
          <span className="text-xs font-semibold tracking-wider text-slate-400">0{index + 1} / 0{TECH.length}</span>
        </div>
        <Title className="text-3xl sm:text-4xl md:text-5xl">{title}</Title>
        <Reveal delay={0.1}><p className="mt-3 text-sm leading-relaxed text-[#6E6E73] sm:text-base">{text}</p></Reveal>
        <Reveal delay={0.2}><p className="mt-5 inline-block rounded-full bg-[#F5F5F7] px-3.5 py-1.5 text-xs font-semibold text-[#1746A2]">{spec}</p></Reveal>
      </motion.article>
    </div>
  );
}

/* ==================== LEMBAR PESANAN PDF (cetak / Save as PDF) ==================== */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function openPDF({ team, active, list, recap, total, subtotal, discount, price }) {
  const code = "BGS-" + Date.now().toString(36).toUpperCase().slice(-6);
  const date = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const rows = list.map((p, i) => `<tr><td>${i + 1}</td><td><b>${esc(p.name)}</b></td><td class="n">${esc(p.no)}</td><td>${p.size}</td><td>${p.long ? "Panjang" : "Pendek"}</td></tr>`).join("");
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Order Roster - ${esc(team || "Tim")} - BAGUS</title><style>
@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:13px/1.5 -apple-system,"Helvetica Neue",Arial,sans-serif;color:#1d1d1f;margin:0}
header{display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:14px;border-bottom:3px solid #1746A2}
.b{font-size:30px;font-weight:900;font-style:italic;color:#1746A2;letter-spacing:-.03em}.m{color:#6e6e73;font-size:11px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:16px 0}.c{background:#f5f5f7;border-radius:12px;padding:10px 12px}
.c small{display:block;color:#6e6e73;font-size:10px;text-transform:uppercase;letter-spacing:.06em}
table{width:100%;border-collapse:collapse}th{text-align:left;font-size:10px;text-transform:uppercase;color:#6e6e73;border-bottom:1px solid #d2d2d7;padding:6px 8px}
td{padding:7px 8px;border-bottom:1px solid #eee}.n{font-weight:800;color:#1746A2}
.t{margin:16px 0 0 auto;width:58%}.t div{display:flex;justify-content:space-between;padding:3px 0}.t .g{border-top:2px solid #1d1d1f;margin-top:6px;padding-top:8px;font-size:17px;font-weight:800}
footer{margin-top:22px;color:#6e6e73;font-size:11px;text-align:center}</style></head><body>
<header><div><div class="b">/// BAGUS</div><div class="m">Build Athletic Gear Unmatched Style · ${IG}</div></div>
<div style="text-align:right"><b>LEMBAR PESANAN TIM</b><div class="m">${code} · ${date}</div></div></header>
<div class="grid"><div class="c"><small>Tim</small>${esc(team || "-")}</div><div class="c"><small>Desain</small>${esc(label(active))}</div><div class="c"><small>Total</small>${total} pcs · ${recap}</div></div>
<table><thead><tr><th>#</th><th>Nama Punggung</th><th>No.</th><th>Ukuran</th><th>Lengan</th></tr></thead><tbody>${rows}</tbody></table>
<div class="t"><div><span>Subtotal</span><span>${rupiah(subtotal)}</span></div><div><span>Diskon</span><span>- ${rupiah(discount)}</span></div><div class="g"><span>Estimasi Total</span><span>${rupiah(price)}</span></div></div>
<footer>Lampirkan PDF ini saat konfirmasi di WhatsApp BAGUS ${WA_LABEL}. Harga final dikonfirmasi admin.</footer>
<script>onload=()=>setTimeout(print,300)</script></body></html>`;
  const w = window.open("", "_blank");
  if (w) { w.document.open(); w.document.write(html); w.document.close(); }
}

/* ==================== ROSTER TIM ==================== */
const SAMPLE = [["ANDI", "01", "L"], ["BIMA", "04", "M"], ["CAHYO", "07", "L"], ["DIMAS", "09", "XL"], ["EKO", "10", "M"], ["FAJAR", "11", "L"]];
const cleanName = (v) => v.toUpperCase().slice(0, 14);
const cleanNo = (v) => v.replace(/\D/g, "").slice(0, 2);
const field = "min-h-11 min-w-0 rounded-2xl border border-black/10 bg-[#F5F5F7] px-3.5 text-base text-[#1D1D1F] placeholder:text-slate-400 focus:border-[#1746A2] focus:bg-white focus:outline-none sm:text-sm";
const blank = { name: "", no: "", size: "M", long: false };

const SizePills = ({ value, onChange }) => (
  <div className="flex gap-1.5">
    {SIZES.map((s) => (
      <button key={s} type="button" onClick={() => onChange(s)} aria-pressed={value === s}
        className={`min-h-10 flex-1 rounded-full px-2 text-xs font-semibold transition sm:text-sm ${value === s ? "bg-[#1746A2] text-white shadow-sm" : "bg-[#F5F5F7] text-[#1D1D1F] hover:bg-slate-200/80"}`}>{s}</button>
    ))}
  </div>
);

function Roster({ active, previewPlayer, onPreview, onJumpToBack }) {
  const [list, setList] = useState([]);
  const [draft, setDraft] = useState(blank);
  const [team, setTeam] = useState("");
  const [pdfNotice, setPdfNotice] = useState(false);
  const uid = useRef(0);
  const loaded = useRef(false);

  // simpan otomatis di browser, jadi roster tidak hilang saat refresh
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("bagus-roster") || "null");
      if (s) { setList(s.list || []); setTeam(s.team || ""); uid.current = Math.max(0, ...(s.list || []).map((p) => p.id)); }
    } catch {}
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (loaded.current) try { localStorage.setItem("bagus-roster", JSON.stringify({ list, team })); } catch {}
  }, [list, team]);

  const preview = (name, no) => onPreview({ name: name.trim() || DEFAULT_PLAYER.name, no: no ? no.padStart(2, "0") : DEFAULT_PLAYER.no });
  const withId = (p) => ({ ...p, id: ++uid.current, no: p.no.padStart(2, "0") });
  const add = () => {
    if (!draft.name.trim() || !draft.no) return;
    const item = withId(draft);
    setList([...list, item]);
    preview(item.name, item.no);
    setDraft({ ...blank, size: draft.size });
  };
  const edit = (id, patch) => {
    const p = list.find((q) => q.id === id);
    if (!p) return;
    const u = { ...p, ...patch };
    setList(list.map((q) => (q.id === id ? u : q)));
    preview(u.name, u.no);
  };

  const total = list.length;
  const recap = SIZES.map((s) => [s, list.filter((p) => p.size === s).length]).filter(([, n]) => n).map(([s, n]) => `${s}: ${n}`).join(", ");
  const subtotal = list.reduce((t, p) => t + active.price + (p.size === "XXL" ? XXL_EXTRA : 0) + (p.long ? LONG_EXTRA : 0), 0);
  const price = Math.round(subtotal * (total >= 24 ? 0.9 : total >= 12 ? 0.95 : 1));
  const complete = list.every((p) => p.name.trim() && p.no);
  const nos = list.map((p) => p.no);
  const dupes = [...new Set(nos.filter((n, i) => n && nos.indexOf(n) !== i))];
  const ready = total >= MIN_ORDER && complete && dupes.length === 0;

  const message = [
    "*ORDER JERSEY CUSTOM — BAGUS*", `Tim: ${team || "-"}`, `Desain: ${label(active)}`, "",
    ...list.map((p, i) => `${i + 1}. ${p.name} | #${p.no} | ${p.size}${p.long ? " | Lengan Panjang" : ""}`),
    "", `Rekap Ukuran: ${recap}`, `Total: ${total} Pcs`, `Estimasi Harga: ${rupiah(price)}`,
  ].join("\n");
  const waHref = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;
  const handlePDF = () => {
    if (!ready) return;
    openPDF({ team, active, list, recap, total, subtotal, discount: subtotal - price, price });
    setPdfNotice(true);
  };

  return (
    <section id="order" className="relative z-20 border-t border-black/[0.06] bg-[#F5F5F7] px-4 py-20 text-[#1D1D1F] sm:py-28">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#1746A2]">Custom NNS & Team Order</span>
            <Title className="mt-1 text-4xl sm:text-6xl">Susun roster tim.</Title>
          </div>
          <button type="button" onClick={() => onJumpToBack(previewPlayer)}
            className="flex min-h-11 items-center gap-2 rounded-full border border-black/10 bg-white px-4 text-xs font-semibold shadow-sm hover:border-[#1746A2] hover:text-[#1746A2] sm:text-sm">
            <Eye size={16} /> Lihat Punggung ({previewPlayer.name} #{previewPlayer.no})
          </button>
        </div>
        <Reveal><p className="text-sm text-[#6E6E73] sm:text-base">Minimal pemesanan {MIN_ORDER} pcs. XXL +{rupiah(XXL_EXTRA)}, lengan panjang +{rupiah(LONG_EXTRA)}. Diskon otomatis 5% (≥12 pcs) dan 10% (≥24 pcs).</p></Reveal>
        <input className={`${field} w-full bg-white shadow-sm`} placeholder="Nama tim atau klub Anda" aria-label="Nama tim" value={team} onChange={(e) => setTeam(e.target.value)} />

        <div className="space-y-4 rounded-[28px] border border-black/[0.06] bg-white p-5 shadow-[0_12px_36px_rgba(0,0,0,0.04)] sm:p-6"
          onKeyDown={(e) => e.key === "Enter" && e.target.tagName === "INPUT" && add()}>
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-[#6E6E73]">
            <span>Ketik nama dan nomor, otomatis tampil di punggung jersey 3D</span>
            {(previewPlayer.name !== DEFAULT_PLAYER.name || previewPlayer.no !== DEFAULT_PLAYER.no) && (
              <button type="button" onClick={() => onPreview(DEFAULT_PLAYER)} className="flex items-center gap-1 font-semibold text-[#1746A2] hover:underline"><RotateCcw size={12} /> Reset Preview</button>
            )}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_80px] gap-2.5 sm:grid-cols-[minmax(0,1fr)_92px]">
            <input className={field} placeholder="NAMA PUNGGUNG" aria-label="Nama punggung" value={draft.name}
              onChange={(e) => { const v = cleanName(e.target.value); setDraft({ ...draft, name: v }); preview(v, draft.no); }} />
            <input className={`${field} text-center font-bold`} placeholder="00" aria-label="Nomor punggung" inputMode="numeric" value={draft.no}
              onChange={(e) => { const v = cleanNo(e.target.value); setDraft({ ...draft, no: v }); preview(draft.name, v); }} />
          </div>
          <SizePills value={draft.size} onChange={(size) => setDraft({ ...draft, size })} />
          <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-[#1746A2]" checked={draft.long} onChange={(e) => setDraft({ ...draft, long: e.target.checked })} />
            <span>Lengan panjang (+{rupiah(LONG_EXTRA)})</span>
          </label>
          <button type="button" onClick={add} disabled={!draft.name.trim() || !draft.no}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1D1D1F] font-semibold text-white hover:bg-[#1746A2] disabled:opacity-30"><Plus size={18} /> Tambah ke Daftar Roster</button>
        </div>

        <div className="flex items-center justify-between px-1">
          <button type="button" className="min-h-10 text-sm font-semibold text-[#1746A2] hover:underline"
            onClick={() => { const a = SAMPLE.map(([name, no, size]) => withId({ name, no, size, long: false })); setList((l) => [...l, ...a]); preview(a[0].name, a[0].no); }}>+ Isi 6 Pemain Contoh</button>
          {list.length > 0 && <button type="button" onClick={() => setList([])} className="text-xs font-medium text-[#6E6E73] hover:text-rose-600">Hapus semua</button>}
        </div>

        <AnimatePresence>
          {list.map((p) => {
            const on = previewPlayer.name === p.name && previewPlayer.no === p.no;
            return (
              <motion.div layout key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}
                className={`space-y-3 rounded-3xl border bg-white p-4 shadow-sm ${dupes.includes(p.no) ? "border-rose-400" : on ? "border-[#1746A2] ring-2 ring-[#1746A2]/15" : "border-black/[0.06]"}`}>
                <div className="flex items-center gap-2">
                  <input aria-label="Nomor" inputMode="numeric" value={p.no} onChange={(e) => edit(p.id, { no: cleanNo(e.target.value) })}
                    onBlur={() => p.no && edit(p.id, { no: p.no.padStart(2, "0") })} style={{ fontFamily: SPORT_DISPLAY }} className="w-12 bg-transparent text-center text-3xl font-black italic text-[#1746A2] sm:w-14" />
                  <input aria-label="Nama" value={p.name} onChange={(e) => edit(p.id, { name: cleanName(e.target.value) })} className={`${field} flex-1 font-semibold`} />
                  <button type="button" aria-label={`Preview 3D ${p.name}`} onClick={() => onJumpToBack({ name: p.name, no: p.no })}
                    className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-2xl border ${on ? "border-[#1746A2] bg-[#1746A2] text-white" : "border-black/10 bg-[#F5F5F7] text-[#1746A2]"}`}><Eye size={18} /></button>
                  <button type="button" aria-label={`Hapus ${p.name}`} onClick={() => setList((l) => l.filter((q) => q.id !== p.id))}
                    className="flex min-h-11 min-w-11 shrink-0 items-center justify-center text-slate-400 hover:text-rose-500"><Trash2 size={18} /></button>
                </div>
                <SizePills value={p.size} onChange={(size) => edit(p.id, { size })} />
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#6E6E73]">
                  <input type="checkbox" className="accent-[#1746A2]" checked={p.long} onChange={(e) => edit(p.id, { long: e.target.checked })} /> Lengan panjang
                </label>
              </motion.div>
            );
          })}
        </AnimatePresence>

        <div className="space-y-4 rounded-[28px] bg-[#1D1D1F] p-6 text-white shadow-[0_24px_60px_rgba(0,0,0,0.16)]" aria-live="polite">
          <div className="flex items-center gap-3.5 rounded-2xl bg-white/[0.07] p-3.5">
            <span className="h-10 w-10 shrink-0 rounded-xl border border-white/20" style={{ background: `linear-gradient(135deg, ${active.base} 50%, ${active.panel} 50%)` }} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{label(active)}</p>
              <p className="text-xs text-[#38BDF8]">{rupiah(active.price)} / pcs (harga dasar)</p>
            </div>
          </div>
          <div className="h-1.5 rounded-full bg-white/15"><motion.div animate={{ width: `${Math.min(100, (total / MIN_ORDER) * 100)}%` }} className="h-full rounded-full bg-[#38BDF8]" /></div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">{total} / {MIN_ORDER} Pcs
                <span className="font-normal text-slate-400">{total < MIN_ORDER ? ` — Tambah ${MIN_ORDER - total} pemain lagi` : dupes.length ? " — Ada nomor kembar" : complete ? " — Siap dikirim" : " — Lengkapi data"}</span>
              </p>
              <p className="mt-1 text-xs text-slate-400">{recap || "Belum ada pemain dipilih"}</p>
              {dupes.length > 0 && <p className="mt-1 text-xs font-semibold text-rose-400">⚠ Nomor kembar: {dupes.map((n) => "#" + n).join(", ")}</p>}
            </div>
            <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">{rupiah(price)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button type="button" disabled={!ready} onClick={handlePDF}
            className="flex min-h-14 items-center justify-center gap-2 rounded-full border border-black/10 bg-white px-3 text-sm font-semibold shadow-sm hover:bg-slate-50 disabled:opacity-35 sm:text-base"><Download size={18} /> Unduh PDF Roster</button>
          <a href={ready ? waHref : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!ready} onClick={(e) => !ready && e.preventDefault()}
            className={`flex min-h-14 items-center justify-center gap-2 rounded-full bg-[#1746A2] px-3 text-sm font-semibold text-white shadow-lg shadow-[#1746A2]/25 hover:bg-[#1E56C5] sm:text-base ${ready ? "" : "pointer-events-none opacity-35"}`}><Send size={18} /> Kirim ke WhatsApp</a>
        </div>
        {!ready && total > 0 && <p className="text-center text-xs text-[#6E6E73]">Tombol aktif setelah minimal {MIN_ORDER} pemain, data lengkap, dan tanpa nomor kembar.</p>}
        {pdfNotice && <p className="flex items-center justify-center gap-1.5 text-center text-xs font-medium text-[#1746A2]"><Check size={14} /> Lembar PDF dibuka. Simpan sebagai PDF, lalu lampirkan di chat WhatsApp.</p>}
      </div>
    </section>
  );
}

/* ==================== APP ==================== */
export default function App() {
  const [active, setActive] = useState(SERIES[0]);
  const [previewPlayer, setPreviewPlayer] = useState(DEFAULT_PLAYER);
  const [fontsReady, setFontsReady] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("hero");
  const [stage, setStage] = useState(null);
  const [auto, setAuto] = useState(false);
  const [side, setSide] = useState("Depan");
  const [touched, setTouched] = useState(false);
  const goal = useRef(0);
  const mouse = useRef([0, 0]);
  const isLight = mode === "tech" || mode === "order";

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:ital,wght@1,700&display=swap";
    link.onload = () => Promise.allSettled([document.fonts.load('italic 700 80px "Space Grotesk"'), document.fonts.load('900 80px "BagusLogo"')]).then(() => setFontsReady(true));
    document.head.appendChild(link);
    const spy = () => {
      let now = "hero";
      ["tech", "catalog", "order"].forEach((id) => { if (document.getElementById(id).getBoundingClientRect().top <= innerHeight * 0.4) now = id; });
      setMode(now);
    };
    const move = (e) => { if (matchMedia("(pointer: fine)").matches) mouse.current = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5]; };
    addEventListener("scroll", spy, { passive: true });
    addEventListener("mousemove", move);
    spy();
    return () => { link.remove(); removeEventListener("scroll", spy); removeEventListener("mousemove", move); };
  }, []);
  useEffect(() => { document.body.style.overflow = loading ? "hidden" : ""; }, [loading]);
  useEffect(() => {
    if (mode === "catalog" && goal.current === null) goal.current = 0;
    else if (mode !== "catalog") setAuto(false);
  }, [mode]);

  // di layar sentuh: geser horizontal = putar jersey, geser vertikal = scroll halaman (tidak terjebak)
  useEffect(() => {
    if (!stage) return;
    const apply = () => { if (stage.style.touchAction !== "pan-y") stage.style.touchAction = "pan-y"; };
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(stage, { attributes: true, attributeFilter: ["style"] });
    return () => mo.disconnect();
  }, [stage]);

  const view = (a) => { setAuto(false); goal.current = a; };
  const jumpToBack = (player) => { setPreviewPlayer(player); setAuto(false); goal.current = Math.PI; go("catalog"); };
  const btn = "min-h-10 rounded-full px-3.5 text-xs font-semibold text-[#1D1D1F] backdrop-blur-md transition sm:min-h-11 sm:px-4 sm:text-sm";

  return (
    <MotionConfig reducedMotion="user">
      <main style={{ fontFamily: APPLE_SANS }} className={`overflow-x-clip transition-colors duration-500 ${isLight ? "bg-[#F5F5F7] text-[#1D1D1F]" : "bg-[#0B1120] text-white"}`}>
        <style>{FONT_FACE}</style>
        <AnimatePresence>{loading && <Preloader onDone={() => setLoading(false)} ready={fontsReady && modelReady} />}</AnimatePresence>
        <Navbar mode={mode} isLight={isLight} />
        <Backdrop isLight={isLight} hero={mode === "hero"} />

        <div className="pointer-events-none fixed inset-0 z-10">
          <Canvas style={{ pointerEvents: "none" }} frameloop={mode === "order" ? "never" : "always"} camera={{ position: [-3, 0, 6], fov: 38 }} dpr={[1, 2]}>
            <ambientLight intensity={isLight ? 0.95 : 0.78} />
            <directionalLight position={[3, 5, 5]} intensity={1.45} />
            <directionalLight position={[-4, 2, -4]} intensity={1.8} color="#38BDF8" />
            <ModelBoundary onFail={() => setModelReady(true)}>
              <Suspense fallback={null}>
                <Jersey series={active} fontsReady={fontsReady} previewPlayer={previewPlayer} onLoaded={() => setModelReady(true)} />
              </Suspense>
            </ModelBoundary>
            <Environment resolution={128}><Lightformer position={[0, 3, 4]} scale={[6, 2, 1]} /></Environment>
            <ContactShadows position={[0, -1.75, 0]} opacity={isLight ? 0.3 : 0.65} blur={2.4} scale={7} far={3} resolution={256} />
            {mode === "catalog" && stage && <OrbitControls domElement={stage} enablePan={false} enableDamping dampingFactor={0.08} minDistance={3} maxDistance={14} minPolarAngle={1.12} maxPolarAngle={2.02} autoRotate={auto} onChange={(e) => setSide(sideOf(e.target.getAzimuthalAngle()))} onStart={() => { goal.current = null; setTouched(true); }} />}
            <Rig mode={mode} goal={goal} mouse={mouse} />
          </Canvas>
        </div>

        {/* 1. HERO */}
        <section id="hero" className="relative z-20 flex h-dvh flex-col items-center px-5 pt-20 text-center sm:pt-24">
          {!loading && (
            <>
              <Reveal><BagusMark className="text-xl text-white" /></Reveal>
              <Reveal delay={0.08}>
                <h1 style={{ fontFamily: APPLE_SANS }} className="mt-3 bg-gradient-to-b from-white to-white/55 bg-clip-text pb-1 text-[13vw] font-bold leading-[1.02] tracking-[-0.04em] text-transparent sm:text-7xl md:text-[6.5vw]">Wear the Best.</h1>
              </Reveal>
              <Reveal delay={0.16}><p className="mt-2 text-base text-slate-300 sm:text-xl">Desain jersey. Putar 360°. Pesan untuk satu tim.</p></Reveal>
              <Reveal delay={0.24}>
                {/* plat gelap transparan: tombol tetap terbaca di atas jersey warna apa pun */}
                <div className="mt-5 flex items-center gap-1 rounded-full border border-white/15 bg-[#0B1120]/70 p-1.5 shadow-[0_10px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl">
                  <button onClick={() => go("order")} className="min-h-11 rounded-full bg-white px-6 text-sm font-semibold text-[#0B1120] transition hover:bg-slate-200 sm:text-base">Pesan Sekarang</button>
                  <button onClick={() => go("catalog")} className="flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-white transition hover:bg-white/10 sm:text-base">Lihat 3D <ChevronRight size={18} /></button>
                </div>
              </Reveal>
              <Reveal delay={0.32}>
                <p className="mt-4 flex items-center gap-2 text-xs text-slate-300 sm:text-sm">
                  <span className="rounded-full bg-[#FACC15] px-3 py-1 font-bold text-[#0B1120]">Mulai {rupiah(Math.min(...SERIES.map((x) => x.price)))} / pcs</span>
                  Min. order {MIN_ORDER} pcs
                </p>
              </Reveal>
              {[["left-[7vw]", "Full Sublimation"], ["right-[7vw]", "Custom Nama & Nomor"]].map(([pos, t], i) => (
                <motion.span key={t} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 + i * 0.15 }}
                  className={`absolute bottom-[26%] hidden rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-sm font-medium text-white/90 backdrop-blur-xl md:block ${pos}`}>{t}</motion.span>
              ))}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="pointer-events-none absolute inset-x-0 bottom-5 flex flex-col items-center gap-1 text-[11px] font-medium tracking-widest text-slate-400">
                SCROLL
                <motion.span animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.6 }} className="block h-6 w-px bg-gradient-to-b from-[#38BDF8] to-transparent" />
              </motion.div>
            </>
          )}
        </section>

        {/* 2. SPESIFIKASI */}
        <section id="tech" className="relative z-20">{TECH.map((t, i) => <TechCard key={t[1]} item={t} index={i} />)}</section>

        {/* 3. KATALOG 3D */}
        <section id="catalog" className="relative z-20 h-[165vh] text-white">
          <div className="sticky top-0 flex h-dvh flex-col md:flex-row">
            <div ref={setStage} className="relative h-[62%] cursor-grab active:cursor-grabbing md:h-full md:flex-1">
              <div className="pointer-events-none absolute inset-x-0 top-16 flex flex-col items-center gap-1.5 md:top-20">
                <span className="rounded-full border border-white/15 bg-[#0B1120]/60 px-3.5 py-1 text-xs font-semibold backdrop-blur-xl">Tampak {side}</span>
                {!touched && <span className="text-[11px] text-slate-300">Geser untuk memutar · cubit untuk zoom</span>}
              </div>
              <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5 px-2 sm:bottom-3 sm:gap-2" onPointerDown={(e) => e.stopPropagation()}>
                <button onClick={() => view(0)} className={`${btn} bg-white/95 hover:bg-white`}>Depan</button>
                <button onClick={() => view(Math.PI)} className={`${btn} bg-white/95 hover:bg-white`}>Belakang</button>
                <button onClick={() => { goal.current = null; setAuto(!auto); }} aria-pressed={auto} className={`${btn} ${auto ? "bg-[#38BDF8]" : "bg-white/95 hover:bg-white"}`}>Auto-Rotate</button>
              </div>
            </div>
            <div className="grid flex-1 grid-cols-2 content-center gap-2 p-3 md:w-96 md:flex-none md:grid-cols-1 md:p-8">
              <div className="col-span-full flex items-center justify-between gap-2 md:block">
                <Title className="text-xl text-white sm:text-2xl md:text-5xl">Pilih seri.</Title>
                <span className="truncate text-[11px] font-medium text-[#38BDF8] md:mt-1.5 md:block">Punggung: {previewPlayer.name} #{previewPlayer.no}</span>
              </div>
              {SERIES.map((s) => (
                <motion.button key={s.id} onClick={() => setActive(s)} aria-pressed={active.id === s.id} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  className={`rounded-2xl border bg-white/[0.06] p-3 text-left text-white backdrop-blur-md ${active.id === s.id ? "border-[#38BDF8] bg-white/[0.12]" : "border-white/10"}`}>
                  <span className="mb-1.5 block h-1.5 rounded-full" style={{ background: `linear-gradient(90deg, ${s.base}, ${s.panel})` }} />
                  <span className="block text-sm font-bold tracking-tight sm:text-base md:text-lg">{s.name}</span>
                  <span className="text-[11px] text-slate-400">Series 0{s.id} • {s.edition}</span>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* 4. ROSTER & ORDER */}
        <Roster active={active} previewPlayer={previewPlayer} onPreview={setPreviewPlayer} onJumpToBack={jumpToBack} />
      </main>
    </MotionConfig>
  );
}
