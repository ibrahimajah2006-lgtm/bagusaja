import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, MotionConfig, animate, useScroll, useTransform, useMotionValueEvent } from "framer-motion";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { Layers, Hash, Sparkles, Scissors, Send, Plus, Trash2, Eye, RotateCcw, Check } from "lucide-react";

/* ==================== PENGATURAN HARGA & KONTAK ==================== */
const XXL_EXTRA = 15000;
const LONG_EXTRA = 20000;
const WA_NUMBER = "6285831896537"; // +62 858-3189-6537
const MIN_ORDER = 6;
const SIZES = ["S", "M", "L", "XL", "XXL"];
const DEFAULT_PLAYER = { name: "PRATAMA", no: "10" };

const SERIES = [
  { id: 1, name: "Royal Azure", edition: "Signature Home", base: "#1746A2", panel: "#38BDF8", trim: "#FACC15", ink: "#FFFFFF", price: 185000 },
  { id: 2, name: "Obsidian Slate", edition: "Pro Kit (Ref)", base: "#111318", panel: "#93B1C6", trim: "#DFDFC8", ink: "#DFDFC8", price: 195000 },
  { id: 3, name: "Arctic Ice", edition: "Clean White Kit", base: "#F8FAFC", panel: "#1746A2", trim: "#38BDF8", ink: "#0F172A", price: 185000 },
  { id: 4, name: "Electric Sky", edition: "Training Series", base: "#0284C7", panel: "#0F172A", trim: "#FACC15", ink: "#FFFFFF", price: 170000 },
];

const label = (s) => `Series 0${s.id} — ${s.name} (${s.edition})`;
const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");

const APPLE_SANS = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
const SPORT_DISPLAY = '"Space Grotesk", "Plus Jakarta Sans", sans-serif';

function BagusMark({ className = "h-6" }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-black italic tracking-tighter ${className}`} style={{ fontFamily: SPORT_DISPLAY }}>
      <span className="inline-flex gap-0.5 text-[#FACC15]">
        <span>/</span><span>/</span><span>/</span>
      </span>
      <span>BAGUS</span>
    </span>
  );
}

/* ---------- Bump Map Pori Kain Dry-Fit (Biar Terlihat Seperti Kain Asli) ---------- */
function makeFabricBump() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#808080";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const offset = (y % 8 === 0) ? 2 : 0;
      g.fillStyle = "#626262";
      g.beginPath();
      g.arc(x + offset, y, 1.15, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(22, 26);
  return t;
}

/* ---------- Tekstur Desain Jersey (Panel Lengkung Anatomis Seperti Referensi) ---------- */
function makeTexture(s, side, player = DEFAULT_PLAYER) {
  const c = document.createElement("canvas");
  const W = (c.width = 1024);
  const H = (c.height = side === "sleeve" ? 512 : 1536);
  const g = c.getContext("2d");

  g.fillStyle = s.base;
  g.fillRect(0, 0, W, H);

  const text = (t, x, y, size, color = s.ink, maxW = 740, italic = true) => {
    g.fillStyle = color;
    g.font = `${italic ? "italic " : ""}900 ${size}px ${SPORT_DISPLAY}`;
    g.textAlign = "center";
    g.fillText(t, x, y, maxW);
  };

  if (side === "sleeve") {
    // Pola lengkung bahu ke lengan
    g.fillStyle = s.panel;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(W, 0);
    g.lineTo(W, H * 0.72);
    g.quadraticCurveTo(W * 0.5, H * 0.55, 0, H * 0.72);
    g.closePath();
    g.fill();

    // Manset ujung lengan + garis ganda
    g.fillStyle = s.base;
    g.fillRect(0, H - 88, W, 88);
    g.fillStyle = s.trim;
    g.fillRect(0, H - 68, W, 10);
    g.fillRect(0, H - 46, W, 10);
    return finish(c);
  }

  // Panel lengkung sisi kiri & kanan (mengikuti gaya referensi jersey)
  const drawSidePanels = () => {
    // Lapisan aksen krem/trim luar
    g.fillStyle = s.trim;
    // Kiri
    g.beginPath();
    g.moveTo(0, 420);
    g.bezierCurveTo(220, 620, 240, 1050, 195, H);
    g.lineTo(0, H);
    g.closePath();
    g.fill();
    // Kanan
    g.beginPath();
    g.moveTo(W, 420);
    g.bezierCurveTo(W - 220, 620, W - 240, 1050, W - 195, H);
    g.lineTo(W, H);
    g.closePath();
    g.fill();

    // Lapisan utama panel bahu-rusuk
    g.fillStyle = s.panel;
    // Kiri atas & sisi
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(310, 0);
    g.bezierCurveTo(180, 160, 290, 260, 240, 390);
    g.bezierCurveTo(160, 580, 195, 1020, 145, H);
    g.lineTo(0, H);
    g.closePath();
    g.fill();

    // Kanan atas & sisi
    g.beginPath();
    g.moveTo(W, 0);
    g.lineTo(W - 310, 0);
    g.bezierCurveTo(W - 180, 160, W - 290, 260, W - 240, 390);
    g.bezierCurveTo(W - 160, 580, W - 195, 1020, W - 145, H);
    g.lineTo(W, H);
    g.closePath();
    g.fill();

    // Garis jahitan tipis pemisah panel
    g.strokeStyle = s.base;
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(235, 390);
    g.bezierCurveTo(160, 580, 195, 1020, 145, H);
    g.moveTo(W - 235, 390);
    g.bezierCurveTo(W - 160, 580, W - 195, 1020, W - 145, H);
    g.stroke();
  };

  drawSidePanels();

  // Keliman bawah (Bottom Hem)
  g.fillStyle = s.base;
  g.fillRect(0, H - 36, W, 36);
  g.strokeStyle = s.trim;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(0, H - 34);
  g.lineTo(W, H - 34);
  g.stroke();

  if (side === "front") {
    // Segitiga inner collar di area dada atas
    g.fillStyle = s.trim;
    g.beginPath();
    g.moveTo(395, 0);
    g.lineTo(629, 0);
    g.lineTo(512, 235);
    g.closePath();
    g.fill();

    // Logo 3 garis miring BAGUS di dada kanan (kiri layar)
    g.strokeStyle = s.ink;
    g.lineWidth = 14;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.moveTo(320 + k * 24, 390);
      g.lineTo(342 + k * 24, 338);
      g.stroke();
    }

    // Crest / Emblem Klub di dada kiri (kanan layar)
    g.beginPath();
    g.arc(670, 365, 54, 0, Math.PI * 2);
    g.fillStyle = s.panel;
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = s.trim;
    g.stroke();
    text("BAGUS", 670, 376, 26, s.base, 90, false);

    // Sponsor Tengah Utama
    text("WEAR THE BEST", 512, 625, 76, s.ink, 540, false);
    text("BAGUS ATHLETIC", 512, 680, 30, s.trim, 480, true);

    // Authentic Woven Tag di kiri bawah (seperti di referensi)
    g.fillStyle = "#090D16";
    g.beginPath();
    g.roundRect(725, H - 155, 42, 95, 6);
    g.fill();
    g.strokeStyle = s.trim;
    g.lineWidth = 3;
    g.stroke();
    text("B", 746, H - 95, 34, s.trim, 36, true);
  } else {
    const backName = (player?.name || DEFAULT_PLAYER.name).trim() || DEFAULT_PLAYER.name;
    const backNo = (player?.no || DEFAULT_PLAYER.no).trim() || DEFAULT_PLAYER.no;

    // Nama Punggung
    text(backName, 512, 355, backName.length > 10 ? 96 : 122, s.ink, 580, false);

    // Nomor Punggung Besar dengan Outline Halus
    g.font = `900 470px ${SPORT_DISPLAY}`;
    g.textAlign = "center";
    g.lineWidth = 14;
    g.strokeStyle = s.base;
    g.strokeText(backNo, 512, 860);
    g.fillStyle = s.ink;
    g.fillText(backNo, 512, 860);

    // Wordmark bawah punggung
    text("BAGUS", 512, 1060, 74, s.trim, 460, true);
    text("@BAGUS.SWID", 512, 1115, 28, s.ink, 400, false);
  }
  return finish(c);
}

function finish(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- Geometri 3D Jersey Anatomis Tertutup (Torso + Kerah Polo V-Neck + Lengan) ---------- */
function buildTorsoGeometry() {
  const segX = 96;
  const segY = 84;
  const geo = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i); // 0..1 keliling tubuh (0 = belakang tengah, 0.5 = depan tengah, 1 = belakang tengah)
    const v = uv.getY(i); // 0 = bawah, 1 = bahu/kerah

    // Sudut melingkar penuh: theta = 0 di +Z (depan tengah)
    const theta = (u - 0.5) * Math.PI * 2;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    // Lebar & ketebalan anatomis tubuh (lebih bidang di dada, ramping di pinggang)
    const waistTaper = 1 - 0.08 * Math.sin(Math.PI * Math.pow(v, 0.85));
    const chestBoost = 1 + 0.08 * Math.exp(-Math.pow((v - 0.68) / 0.22, 2));
    const rx = 0.94 * waistTaper * chestBoost;
    const rz = 0.44 * waistTaper * chestBoost;

    let x = rx * sinT;
    let z = rz * cosT;

    // Lekukan pundak turun ke arah lengan (shoulder slope)
    const absX = Math.abs(x);
    const shoulderDrop = absX > 0.36 ? 0.34 * Math.pow((absX - 0.36) / 0.65, 1.15) : 0;

    // Lubang leher (depan V-neck lebih dalam, belakang melengkung rendah)
    let neckCut = 0;
    if (absX < 0.37) {
      const nx = 1 - absX / 0.37;
      if (cosT > 0) {
        // V-neck depan
        neckCut = 0.36 * Math.pow(nx, 1.35) * Math.pow(cosT, 0.7);
      } else {
        // Crew neck belakang
        neckCut = 0.1 * Math.pow(nx, 1.6) * Math.pow(-cosT, 0.7);
      }
    }

    // Keliman bawah melengkung (drop-tail hem seperti jersey bola asli)
    const bottomHem = -1.48 - 0.09 * Math.cos(theta) * (1 - v);
    const topY = 1.48 - shoulderDrop - neckCut;

    // Sedikit lipatan kain natural di bagian perut/punggung
    const drape = 0.014 * Math.sin(theta * 5 + v * 6) * (1 - v * 0.6);
    x += sinT * drape;
    z += cosT * drape;

    const y = bottomHem + v * (topY - bottomHem);
    pos.setXYZ(i, x, y, z);

    // Petakan UV: separuh tengah (u: 0.25..0.75) = depan penuh (0..1), sisanya = belakang (0..1)
    if (u >= 0.25 && u <= 0.75) {
      uv.setXY(i, (u - 0.25) * 2, v);
    } else {
      const backU = u < 0.25 ? 0.5 - u * 2 : 1.5 - u * 2;
      uv.setXY(i, backU, v);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

function Jersey({ series, fontsReady, previewPlayer }) {
  const group = useRef();
  const spin = useRef(0);

  const [debouncedPlayer, setDebouncedPlayer] = useState(previewPlayer);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedPlayer(previewPlayer), 120);
    return () => clearTimeout(t);
  }, [previewPlayer]);

  const bumpMap = useMemo(() => makeFabricBump(), []);
  useEffect(() => () => bumpMap.dispose(), [bumpMap]);

  const geo = useMemo(() => {
    // Kerah Polo V-Neck Berlipat (Folded Collar)
    const collarCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.34, 1.44, 0.05),
        new THREE.Vector3(-0.22, 1.33, 0.29),
        new THREE.Vector3(0, 1.13, 0.43),
        new THREE.Vector3(0.22, 1.33, 0.29),
        new THREE.Vector3(0.34, 1.44, 0.05),
        new THREE.Vector3(0.24, 1.47, -0.25),
        new THREE.Vector3(0, 1.42, -0.34),
        new THREE.Vector3(-0.24, 1.47, -0.25),
      ],
      true
    );

    const trimCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.36, 1.41, 0.05),
        new THREE.Vector3(-0.23, 1.30, 0.30),
        new THREE.Vector3(0, 1.10, 0.44),
        new THREE.Vector3(0.23, 1.30, 0.30),
        new THREE.Vector3(0.36, 1.41, 0.05),
        new THREE.Vector3(0.25, 1.44, -0.26),
        new THREE.Vector3(0, 1.39, -0.35),
        new THREE.Vector3(-0.25, 1.44, -0.26),
      ],
      true
    );

    return {
      torso: buildTorsoGeometry(),
      collar: new THREE.TubeGeometry(collarCurve, 96, 0.052, 14, true),
      collarTrim: new THREE.TubeGeometry(trimCurve, 96, 0.016, 10, true),
    };
  }, []);

  const frontTex = useMemo(() => makeTexture(series, "front"), [series, fontsReady]);
  const sleeveTex = useMemo(() => makeTexture(series, "sleeve"), [series, fontsReady]);
  const backTex = useMemo(() => makeTexture(series, "back", debouncedPlayer), [series, fontsReady, debouncedPlayer]);

  useEffect(() => () => frontTex.dispose(), [frontTex]);
  useEffect(() => () => sleeveTex.dispose(), [sleeveTex]);
  useEffect(() => () => backTex.dispose(), [backTex]);
  useEffect(() => { spin.current = -Math.PI * 2; }, [series]);

  useFrame((_, dt) => {
    spin.current = THREE.MathUtils.damp(spin.current, 0, 6, dt);
    group.current.rotation.y = spin.current;
  });

  // Pisahkan bagian depan dan belakang menggunakan clipping plane halus agar UV depan & belakang masing-masing penuh 100%
  const frontPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0.001), []);
  const backPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.001), []);

  return (
    <group ref={group}>
      {/* Torso Depan (dengan pori kain bumpMap) */}
      <mesh geometry={geo.torso}>
        <meshStandardMaterial
          map={frontTex}
          bumpMap={bumpMap}
          bumpScale={0.012}
          roughness={0.76}
          metalness={0.04}
          clippingPlanes={[frontPlane]}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Torso Belakang (dengan nama & nomor dinamis) */}
      <mesh geometry={geo.torso}>
        <meshStandardMaterial
          map={backTex}
          bumpMap={bumpMap}
          bumpScale={0.012}
          roughness={0.76}
          metalness={0.04}
          clippingPlanes={[backPlane]}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Kerah Polo V-Neck + List Garis */}
      <mesh geometry={geo.collar} scale={[1, 1, 0.96]}>
        <meshStandardMaterial color={series.base} roughness={0.7} />
      </mesh>
      <mesh geometry={geo.collarTrim} scale={[1.01, 1, 0.97]}>
        <meshStandardMaterial color={series.trim} roughness={0.55} />
      </mesh>

      {/* Lengan Kiri & Kanan Raglan dengan Manset */}
      {[-1, 1].map((d) => (
        <group key={d} position={[d * 1.08, 0.84, 0.02]} rotation={[0.06, 0, d * 0.88]} scale={[1, 1, 0.72]}>
          <mesh>
            <cylinderGeometry args={[0.37, 0.24, 0.86, 48, 1, true]} />
            <meshStandardMaterial
              map={sleeveTex}
              bumpMap={bumpMap}
              bumpScale={0.012}
              roughness={0.76}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Rib Manset Bawah Lengan */}
          <mesh position={[0, -0.43, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.24, 0.024, 12, 48]} />
            <meshStandardMaterial color={series.base} roughness={0.75} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* Kamera: posisi mengikuti section */
function Rig({ mode, goal, mouse }) {
  const off = useRef([0, 0]);
  useFrame(({ camera, size, clock }, dt) => {
    const k = 1 - Math.exp(-6 * Math.min(dt, 0.05));
    const wide = size.width >= 900;
    const [fx, fy] = wide
      ? { hero: [0.22, 0.02], tech: [0.22, 0], catalog: [-0.17, 0], order: [0, 0] }[mode]
      : { hero: [0, 0.14], tech: [0, -0.22], catalog: [0, -0.22], order: [0, 0] }[mode];
    off.current[0] += (fx - off.current[0]) * k;
    off.current[1] += (fy - off.current[1]) * k;
    camera.setViewOffset(size.width, size.height, -off.current[0] * size.width, -off.current[1] * size.height, size.width, size.height);

    const s = new THREE.Spherical().setFromVector3(camera.position);
    const far = wide ? 6.6 : 9.4;
    let theta, phi = Math.PI / 2, r = far;
    if (mode === "hero") {
      theta = -0.55 + Math.sin(clock.elapsedTime * 0.4) * 0.35 + mouse.current[0] * 0.25;
      phi += mouse.current[1] * 0.15;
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

const Reveal = ({ children, className = "", delay = 0 }) => (
  <motion.div initial="hide" whileInView="show" viewport={{ once: true, amount: 0.2 }} className={`overflow-hidden pb-1 ${className}`}>
    <motion.div
      variants={{ hide: { y: "100%", opacity: 0 }, show: { y: 0, opacity: 1 } }}
      transition={{ delay, duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  </motion.div>
);

const Title = ({ children, className = "text-5xl md:text-7xl" }) => (
  <Reveal>
    <h2 style={{ fontFamily: APPLE_SANS }} className={`font-extrabold tracking-tight leading-[1.03] ${className}`}>
      {children}
    </h2>
  </Reveal>
);

function Preloader({ onDone }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let holdTimer;
    const a = animate(0, 100, {
      duration: 4.5,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setN(Math.round(v)),
      onComplete: () => {
        holdTimer = setTimeout(onDone, 400);
      },
    });
    return () => {
      a.stop();
      clearTimeout(holdTimer);
    };
  }, []);

  const marqueeText = "BUILD ATHLETIC GEAR UNMATCHED STYLE  •  WEAR THE BEST  •  ";

  return (
    <motion.div
      className="fixed inset-0 z-[100] select-none overflow-hidden"
      exit={{ opacity: 1, transition: { duration: 0.9 } }}
    >
      {["top-0", "bottom-0"].map((pos, i) => (
        <motion.div
          key={pos}
          exit={{ y: i ? "100%" : "-100%" }}
          transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1] }}
          className={`absolute inset-x-0 h-1/2 bg-[#0B1120] ${pos}`}
        />
      ))}

      <motion.div
        exit={{ scale: 1.25, opacity: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 flex flex-col items-center justify-center px-4 text-white"
      >
        <div
          className="pointer-events-none absolute h-80 w-80 rounded-full opacity-40"
          style={{ background: "radial-gradient(circle, #1746A2 0%, transparent 70%)" }}
        />

        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="mb-2 flex gap-1.5 text-xl font-black italic text-[#FACC15]"
        >
          <span>/</span><span>/</span><span>/</span>
        </motion.div>

        <motion.div
          initial={{ scale: 0.35, opacity: 0, letterSpacing: "0.3em" }}
          animate={{ scale: 1.04, opacity: 1, letterSpacing: "-0.03em" }}
          transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
          style={{ fontFamily: SPORT_DISPLAY }}
          className="relative text-center text-[21vw] font-black italic leading-none text-white sm:text-[12vw]"
        >
          BAGUS
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.7 }}
          className="relative mt-3 w-full max-w-xl overflow-hidden rounded-full border border-white/15 bg-white/5 py-2 backdrop-blur-md [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]"
        >
          <motion.div
            animate={{ x: ["0%", "-50%"] }}
            transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
            className="flex w-max whitespace-nowrap text-[11px] font-semibold tracking-[0.22em] text-[#38BDF8] sm:text-xs"
          >
            <span>{marqueeText.repeat(4)}</span>
            <span>{marqueeText.repeat(4)}</span>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.55 }}
          className="mt-8 flex w-full max-w-[260px] flex-col items-center gap-2 sm:max-w-[300px]"
        >
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#1746A2] via-[#38BDF8] to-[#FACC15]"
              style={{ width: `${n}%` }}
            />
          </div>
          <div className="flex w-full justify-between text-[11px] font-medium text-slate-400">
            <span>
              {n < 35 ? "Memuat Model 3D..." : n < 75 ? "Menyiapkan Tekstur Kain..." : "Siap Ditampilkan"}
            </span>
            <span className="font-semibold text-white">{String(n).padStart(2, "0")}%</span>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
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
      <motion.nav
        animate={{ scale: small ? 0.94 : 1, opacity: small ? 0.75 : 1 }}
        className={`flex items-center gap-0.5 whitespace-nowrap rounded-full border p-1 text-[11px] backdrop-blur-2xl transition-colors duration-500 sm:gap-1 sm:p-1.5 sm:text-sm ${
          isLight
            ? "border-black/10 bg-white/75 text-[#1D1D1F] shadow-[0_8px_30px_rgba(0,0,0,0.08)]"
            : "border-white/15 bg-[#0B1120]/75 text-white shadow-[0_8px_30px_rgba(0,0,0,0.3)]"
        }`}
      >
        <span className="px-2.5 text-sm sm:text-base">
          <BagusMark />
        </span>
        {[["hero", "Overview"], ["tech", "Spesifikasi"], ["catalog", "3D Preview"]].map(([id, t]) => (
          <button key={id} onClick={() => go(id)} className="relative rounded-full px-2.5 py-2 font-medium sm:px-4">
            {mode === id && (
              <motion.span
                layoutId="liquidNavPill"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
                className={`absolute inset-0 rounded-full ${isLight ? "bg-black/[0.06]" : "bg-white/15"}`}
              />
            )}
            <span className="relative">{t}</span>
          </button>
        ))}
        <button
          onClick={() => go("order")}
          className="rounded-full bg-[#1746A2] px-3.5 py-2 font-semibold text-white transition hover:bg-[#1E56C5]"
        >
          Pesan<span className="hidden sm:inline"> Sekarang</span>
        </button>
      </motion.nav>
    </div>
  );
}

function Backdrop({ isLight }) {
  const { scrollY } = useScroll();
  const gridY = useTransform(scrollY, (v) => -(v * 0.1) % 64);
  const x = useTransform(scrollY, (v) => 120 - v * 0.3);
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <motion.div
        style={{
          y: gridY,
          backgroundImage: isLight
            ? "radial-gradient(#1746A222 1px, transparent 1px)"
            : "radial-gradient(#38BDF826 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
        className="absolute -inset-16 transition-opacity duration-500"
      />
      <motion.div
        style={{
          x,
          fontFamily: SPORT_DISPLAY,
          WebkitTextStroke: isLight ? "1px #1746A21A" : "1px #38BDF824",
        }}
        className="absolute top-1/3 whitespace-nowrap text-[20vw] font-black italic text-transparent"
      >
        WEAR THE BEST • WEAR BAGUS
      </motion.div>
    </div>
  );
}

const TECH = [
  [Layers, "Jersey Full Printing", "Sublimasi menyeluruh di seluruh bagian kain—warna tajam, menyatu dengan serat, dan anti pudar.", "01 • FULL SUBLIMATION"],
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
      <motion.article
        style={{ scale }}
        className="w-full max-w-md rounded-[28px] border border-black/[0.06] bg-white/95 p-6 text-[#1D1D1F] shadow-[0_20px_50px_rgba(0,0,0,0.06)] backdrop-blur-xl sm:p-8"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1746A2]/10 text-[#1746A2]">
            <Icon size={22} />
          </div>
          <span className="text-xs font-semibold tracking-wider text-slate-400">0{index + 1} / 04</span>
        </div>
        <Title className="text-3xl text-[#1D1D1F] sm:text-4xl md:text-5xl">{title}</Title>
        <Reveal delay={0.1}><p className="mt-3 text-sm leading-relaxed text-[#6E6E73] sm:text-base">{text}</p></Reveal>
        <Reveal delay={0.2}>
          <p className="mt-5 inline-block rounded-full bg-[#F5F7FA] px-3.5 py-1.5 text-xs font-semibold text-[#1746A2]">
            {spec}
          </p>
        </Reveal>
      </motion.article>
    </div>
  );
}

/* ---------- Generator Lembar Order PDF (Printable / Save as PDF) ---------- */
function openPrintableOrderPDF({ team, active, list, recap, total, price }) {
  const rows = list
    .map(
      (p, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${p.name}</strong></td>
        <td>#${p.no}</td>
        <td>${p.size}</td>
        <td>${p.long ? "Lengan Panjang" : "Lengan Pendek"}</td>
      </tr>`
    )
    .join("");

  const html = `<!doctype html>
  <html lang="id">
  <head>
    <meta charset="utf-8" />
    <title>Order Roster - ${team || "Tim"} - BAGUS</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1d1d1f; padding: 36px; max-width: 780px; margin: auto; }
      .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #1746A2; padding-bottom: 16px; margin-bottom: 24px; }
      .brand { font-size: 28px; font-weight: 900; font-style: italic; color: #1746A2; letter-spacing: -0.03em; }
      .sub { font-size: 12px; color: #6e6e73; }
      .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: #f5f7fa; padding: 16px; border-radius: 14px; margin-bottom: 20px; font-size: 14px; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 14px; }
      th { background: #1746A2; color: #fff; text-align: left; padding: 10px 12px; }
      td { border-bottom: 1px solid #e5e7eb; padding: 10px 12px; }
      .summary { background: #0b1120; color: #fff; padding: 18px 22px; border-radius: 16px; display: flex; justify-content: space-between; align-items: center; }
      .total { font-size: 24px; font-weight: 800; color: #38bdf8; }
      .note { margin-top: 18px; font-size: 12px; color: #6e6e73; text-align: center; }
      @media print { body { padding: 16px; } }
    </style>
  </head>
  <body>
    <div class="header">
      <div>
        <div class="brand">/// BAGUS</div>
        <div class="sub">Build Athletic Gear Unmatched Style • @bagus.swid</div>
      </div>
      <div style="text-align:right">
        <strong>LEMBAR PEMESANAN TIM</strong><br/>
        <span class="sub">WhatsApp: 0858-3189-6537</span>
      </div>
    </div>
    <div class="meta">
      <div><strong>Nama Tim:</strong> ${team || "-"}</div>
      <div><strong>Seri Desain:</strong> ${label(active)}</div>
      <div><strong>Rekap Ukuran:</strong> ${recap}</div>
      <div><strong>Total Kuantitas:</strong> ${total} Pcs</div>
    </div>
    <table>
      <thead><tr><th>No</th><th>Nama Punggung</th><th>Nomor</th><th>Ukuran</th><th>Lengan</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="summary">
      <div>
        <div style="font-size:12px;opacity:0.8">ESTIMASI TOTAL PEMBAYARAN</div>
        <div style="font-size:13px;margin-top:2px">${total} Pcs (${recap})</div>
      </div>
      <div class="total">${rupiah(price)}</div>
    </div>
    <p class="note">Simpan halaman ini sebagai PDF (Ctrl+P / Save as PDF), lalu lampirkan file PDF-nya ke chat WhatsApp BAGUS (+62 858-3189-6537).</p>
    <script>window.onload = () => setTimeout(() => window.print(), 250);</script>
  </body>
  </html>`;

  const w = window.open("", "_blank");
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
}

const SAMPLE = [["ANDI", "01", "L"], ["BIMA", "04", "M"], ["CAHYO", "07", "L"], ["DIMAS", "09", "XL"], ["EKO", "10", "M"], ["FAJAR", "11", "L"]];
const cleanName = (v) => v.toUpperCase().slice(0, 14);
const cleanNo = (v) => v.replace(/\D/g, "").slice(0, 2);
const lightField = "min-h-11 min-w-0 rounded-2xl border border-black/10 bg-[#F5F7FA] px-3.5 text-base text-[#1D1D1F] placeholder:text-slate-400 focus:border-[#1746A2] focus:bg-white focus:outline-none sm:text-sm";

const SizePills = ({ value, onChange }) => (
  <div className="flex gap-1.5">
    {SIZES.map((s) => (
      <button
        key={s}
        type="button"
        onClick={() => onChange(s)}
        aria-pressed={value === s}
        className={`min-h-10 flex-1 rounded-full px-2 text-xs font-semibold transition sm:text-sm ${
          value === s
            ? "bg-[#1746A2] text-white shadow-sm"
            : "bg-[#F5F7FA] text-[#1D1D1F] hover:bg-slate-200/80"
        }`}
      >
        {s}
      </button>
    ))}
  </div>
);
const blank = { name: "", no: "", size: "M", long: false };

function Roster({ active, previewPlayer, onPreview, onJumpToBack }) {
  const [list, setList] = useState([]);
  const [draft, setDraft] = useState(blank);
  const [team, setTeam] = useState("");
  const [pdfNotice, setPdfNotice] = useState(false);
  const uid = useRef(0);

  const syncPreview = (name, no) => {
    const cleanN = (name || "").trim();
    const cleanNum = (no || "").trim();
    if (!cleanN && !cleanNum) {
      onPreview(DEFAULT_PLAYER);
    } else {
      onPreview({
        name: cleanN || DEFAULT_PLAYER.name,
        no: cleanNum ? cleanNum.padStart(2, "0") : DEFAULT_PLAYER.no,
      });
    }
  };

  const withId = (p) => ({ ...p, id: ++uid.current, no: p.no.padStart(2, "0") });

  const add = () => {
    if (!draft.name.trim() || !draft.no) return;
    const item = withId(draft);
    setList([...list, item]);
    onPreview({ name: item.name, no: item.no });
    setDraft({ ...blank, size: draft.size });
  };

  const edit = (id, patch) => {
    setList((l) =>
      l.map((p) => {
        if (p.id !== id) return p;
        const updated = { ...p, ...patch };
        syncPreview(updated.name, updated.no);
        return updated;
      })
    );
  };

  const total = list.length;
  const recap = SIZES.map((s) => [s, list.filter((p) => p.size === s).length]).filter(([, n]) => n).map(([s, n]) => `${s}: ${n}`).join(", ");
  const subtotal = list.reduce((t, p) => t + active.price + (p.size === "XXL" ? XXL_EXTRA : 0) + (p.long ? LONG_EXTRA : 0), 0);
  const price = Math.round(subtotal * (total >= 24 ? 0.9 : total >= 12 ? 0.95 : 1));
  const complete = list.every((p) => p.name.trim() && p.no);
  const ready = total >= MIN_ORDER && complete;

  const message = [
    "*ORDER JERSEY CUSTOM — BAGUS*",
    `Tim: ${team || "-"}`,
    `Desain: ${label(active)}`,
    "",
    ...list.map((p, i) => `${i + 1}. ${p.name} | #${p.no} | ${p.size}${p.long ? " | Lengan Panjang" : ""}`),
    "",
    `Rekap Ukuran: ${recap}`,
    `Total: ${total} Pcs`,
    `Estimasi Harga: ${rupiah(price)}`,
    "",
    "_(File PDF Roster terlampir)_",
  ].join("\n");

  const handleCheckoutWithPDF = () => {
    if (!ready) return;
    openPrintableOrderPDF({ team, active, list, recap, total, price });
    setPdfNotice(true);
    setTimeout(() => {
      window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    }, 600);
  };

  return (
    <section id="order" className="relative z-20 border-t border-black/[0.06] bg-[#F5F7FA] px-4 py-20 text-[#1D1D1F] sm:py-28">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#1746A2]">Custom NNS & Team Order</span>
            <Title className="mt-1 text-4xl text-[#1D1D1F] sm:text-6xl">Susun roster tim.</Title>
          </div>
          <button
            type="button"
            onClick={() => onJumpToBack(previewPlayer)}
            className="flex min-h-11 items-center gap-2 rounded-full border border-black/10 bg-white px-4 text-xs font-semibold text-[#1D1D1F] shadow-sm transition hover:border-[#1746A2] hover:text-[#1746A2] sm:text-sm"
          >
            <Eye size={16} />
            <span>Lihat Punggung ({previewPlayer.name} #{previewPlayer.no})</span>
          </button>
        </div>

        <Reveal>
          <p className="text-sm text-[#6E6E73] sm:text-base">
            Minimal pemesanan {MIN_ORDER} pcs. Ukuran XXL +{rupiah(XXL_EXTRA)}, lengan panjang +{rupiah(LONG_EXTRA)}. Diskon otomatis 5% (≥12 pcs) dan 10% (≥24 pcs).
          </p>
        </Reveal>

        <input
          className={`${lightField} w-full bg-white shadow-sm`}
          placeholder="Nama tim atau klub Anda"
          aria-label="Nama tim"
          value={team}
          onChange={(e) => setTeam(e.target.value)}
        />

        <div
          className="space-y-4 rounded-[28px] border border-black/[0.06] bg-white p-5 shadow-[0_12px_36px_rgba(0,0,0,0.04)] sm:p-6"
          onKeyDown={(e) => e.key === "Enter" && e.target.tagName === "INPUT" && add()}
        >
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-[#6E6E73]">
            <span>Ketik nama & nomor — otomatis tampil di punggung jersey 3D</span>
            {(previewPlayer.name !== DEFAULT_PLAYER.name || previewPlayer.no !== DEFAULT_PLAYER.no) && (
              <button
                type="button"
                onClick={() => onPreview(DEFAULT_PLAYER)}
                className="flex items-center gap-1 font-semibold text-[#1746A2] hover:underline"
              >
                <RotateCcw size={12} /> Reset Preview
              </button>
            )}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_80px] gap-2.5 sm:grid-cols-[minmax(0,1fr)_92px]">
            <input
              className={lightField}
              placeholder="NAMA PUNGGUNG"
              aria-label="Nama punggung"
              value={draft.name}
              onChange={(e) => {
                const val = cleanName(e.target.value);
                setDraft({ ...draft, name: val });
                syncPreview(val, draft.no);
              }}
            />
            <input
              className={`${lightField} text-center font-bold`}
              placeholder="00"
              aria-label="Nomor punggung"
              inputMode="numeric"
              value={draft.no}
              onChange={(e) => {
                const val = cleanNo(e.target.value);
                setDraft({ ...draft, no: val });
                syncPreview(draft.name, val);
              }}
            />
          </div>
          <SizePills value={draft.size} onChange={(size) => setDraft({ ...draft, size })} />
          <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm text-[#1D1D1F]">
            <input type="checkbox" className="h-4 w-4 accent-[#1746A2]" checked={draft.long} onChange={(e) => setDraft({ ...draft, long: e.target.checked })} />
            <span>Lengan panjang (+{rupiah(LONG_EXTRA)})</span>
          </label>
          <button
            type="button"
            onClick={add}
            disabled={!draft.name.trim() || !draft.no}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1D1D1F] font-semibold text-white transition hover:bg-[#1746A2] disabled:opacity-30"
          >
            <Plus size={18} /> Tambah ke Daftar Roster
          </button>
        </div>

        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => {
              const added = SAMPLE.map(([name, no, size]) => withId({ name, no, size, long: false }));
              setList((l) => [...l, ...added]);
              onPreview({ name: added[0].name, no: added[0].no });
            }}
            className="min-h-10 text-sm font-semibold text-[#1746A2] hover:underline"
          >
            + Isi 6 Pemain Contoh
          </button>
          {list.length > 0 && (
            <button type="button" onClick={() => setList([])} className="text-xs font-medium text-[#6E6E73] hover:text-rose-600">
              Hapus semua
            </button>
          )}
        </div>

        <AnimatePresence>
          {list.map((p) => {
            const isPreviewing = previewPlayer.name === p.name && previewPlayer.no === p.no;
            return (
              <motion.div
                layout
                key={p.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className={`space-y-3 rounded-3xl border bg-white p-4 shadow-sm transition ${
                  isPreviewing ? "border-[#1746A2] ring-2 ring-[#1746A2]/15" : "border-black/[0.06]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    aria-label="Nomor"
                    inputMode="numeric"
                    value={p.no}
                    onChange={(e) => edit(p.id, { no: cleanNo(e.target.value) })}
                    onBlur={() => p.no && edit(p.id, { no: p.no.padStart(2, "0") })}
                    style={{ fontFamily: SPORT_DISPLAY }}
                    className="w-12 bg-transparent text-center text-3xl font-black italic text-[#1746A2] sm:w-14"
                  />
                  <input
                    aria-label="Nama"
                    value={p.name}
                    onChange={(e) => edit(p.id, { name: cleanName(e.target.value) })}
                    className={`${lightField} flex-1 font-semibold`}
                  />
                  <button
                    type="button"
                    title="Lihat nama & nomor ini di Jersey 3D"
                    aria-label={`Preview 3D ${p.name}`}
                    onClick={() => onJumpToBack({ name: p.name, no: p.no })}
                    className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-2xl border transition ${
                      isPreviewing
                        ? "border-[#1746A2] bg-[#1746A2] text-white"
                        : "border-black/10 bg-[#F5F7FA] text-[#1746A2] hover:bg-slate-200/70"
                    }`}
                  >
                    <Eye size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus ${p.name}`}
                    onClick={() => setList((l) => l.filter((q) => q.id !== p.id))}
                    className="flex min-h-11 min-w-11 shrink-0 items-center justify-center text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                <SizePills value={p.size} onChange={(size) => edit(p.id, { size })} />
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#6E6E73]">
                  <input type="checkbox" className="accent-[#1746A2]" checked={p.long} onChange={(e) => edit(p.id, { long: e.target.checked })} /> Lengan panjang
                </label>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Kartu Ringkasan Apple Dark Card */}
        <div className="space-y-4 rounded-[28px] bg-[#1D1D1F] p-6 text-white shadow-[0_24px_60px_rgba(0,0,0,0.16)]" aria-live="polite">
          <div className="flex items-center gap-3.5 rounded-2xl bg-white/[0.07] p-3.5">
            <span
              className="h-10 w-10 shrink-0 rounded-xl border border-white/20"
              style={{ background: `linear-gradient(135deg, ${active.base} 50%, ${active.panel} 50%)` }}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-white">{label(active)}</p>
              <p className="text-xs text-[#38BDF8]">{rupiah(active.price)} / pcs (harga dasar)</p>
            </div>
          </div>

          <div className="h-1.5 rounded-full bg-white/15">
            <motion.div animate={{ width: `${Math.min(100, (total / MIN_ORDER) * 100)}%` }} className="h-full rounded-full bg-[#38BDF8]" />
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-white">
                {total} / {MIN_ORDER} Pcs
                <span className="font-normal text-slate-400">
                  {total < MIN_ORDER ? ` — Tambah ${MIN_ORDER - total} pemain lagi` : complete ? " — Siap dikirim" : " — Lengkapi data"}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-400">{recap || "Belum ada pemain dipilih"}</p>
            </div>
            <p className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{rupiah(price)}</p>
          </div>
        </div>

        {/* Satu Tombol Utama: Unduh PDF Roster & Langsung Kirim ke WA */}
        <button
          type="button"
          disabled={!ready}
          onClick={handleCheckoutWithPDF}
          className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-full bg-[#1746A2] px-6 text-base font-bold text-white shadow-lg shadow-[#1746A2]/25 transition hover:bg-[#1E56C5] disabled:opacity-35"
        >
          <Send size={18} /> Unduh PDF Roster & Kirim ke WA
        </button>

        {pdfNotice && (
          <p className="flex items-center justify-center gap-1.5 text-center text-xs font-medium text-[#1746A2]">
            <Check size={14} /> Lembar PDF dibuka untuk disimpan & WhatsApp ke +62 858-3189-6537 telah terbuka.
          </p>
        )}
      </div>
    </section>
  );
}

export default function App() {
  const [active, setActive] = useState(SERIES[0]);
  const [previewPlayer, setPreviewPlayer] = useState(DEFAULT_PLAYER);
  const [fontsReady, setFontsReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("hero");
  const [stage, setStage] = useState(null);
  const [auto, setAuto] = useState(false);
  const goal = useRef(0);
  const mouse = useRef([0, 0]);

  const isLight = mode === "tech" || mode === "order";

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:ital,wght@1,700&display=swap";
    link.onload = () => document.fonts.load('italic 700 80px "Space Grotesk"').then(() => setFontsReady(true));
    document.head.appendChild(link);

    const spy = () => {
      let now = "hero";
      ["tech", "catalog", "order"].forEach((id) => {
        if (document.getElementById(id).getBoundingClientRect().top <= innerHeight * 0.4) now = id;
      });
      setMode(now);
    };
    const move = (e) => {
      if (matchMedia("(pointer: fine)").matches) mouse.current = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5];
    };
    addEventListener("scroll", spy, { passive: true });
    addEventListener("mousemove", move);
    spy();
    return () => {
      link.remove();
      removeEventListener("scroll", spy);
      removeEventListener("mousemove", move);
    };
  }, []);

  useEffect(() => { document.body.style.overflow = loading ? "hidden" : ""; }, [loading]);
  useEffect(() => {
    if (mode === "catalog" && goal.current === null) goal.current = 0;
    else if (mode !== "catalog") setAuto(false);
  }, [mode]);

  const view = (a) => { setAuto(false); goal.current = a; };
  const handleJumpToBack = (player) => {
    setPreviewPlayer(player);
    setAuto(false);
    goal.current = Math.PI;
    go("catalog");
  };

  const btn = "min-h-10 rounded-full px-3.5 text-xs font-semibold text-[#1D1D1F] backdrop-blur-md transition sm:min-h-11 sm:px-4 sm:text-sm";

  return (
    <MotionConfig reducedMotion="user">
      <main
        style={{ fontFamily: APPLE_SANS }}
        className={`overflow-x-clip transition-colors duration-500 ${
          isLight ? "bg-[#F5F7FA] text-[#1D1D1F]" : "bg-[#0B1120] text-white"
        }`}
      >
        <AnimatePresence>{loading && <Preloader onDone={() => setLoading(false)} />}</AnimatePresence>
        <Navbar mode={mode} isLight={isLight} />
        <Backdrop isLight={isLight} />

        <div className="pointer-events-none fixed inset-0 z-10">
          <Canvas
            style={{ pointerEvents: "none" }}
            frameloop={mode === "order" ? "never" : "always"}
            camera={{ position: [-3, 0, 6], fov: 38 }}
            dpr={[1, 2]}
            gl={{ localClippingEnabled: true }}
          >
            <ambientLight intensity={isLight ? 0.95 : 0.78} />
            <directionalLight position={[3, 5, 5]} intensity={1.45} />
            <directionalLight position={[-4, 2, -4]} intensity={1.8} color="#38BDF8" />
            <Jersey series={active} fontsReady={fontsReady} previewPlayer={previewPlayer} />
            <Environment resolution={128}><Lightformer position={[0, 3, 4]} scale={[6, 2, 1]} /></Environment>
            <ContactShadows position={[0, -1.75, 0]} opacity={isLight ? 0.3 : 0.65} blur={2.4} scale={7} far={3} resolution={256} />
            {mode === "catalog" && stage && <OrbitControls domElement={stage} enablePan={false} enableDamping dampingFactor={0.08} minDistance={3} maxDistance={10} autoRotate={auto} onStart={() => (goal.current = null)} />}
            <Rig mode={mode} goal={goal} mouse={mouse} />
          </Canvas>
        </div>

        {/* SECTION 1: HERO */}
        <section id="hero" className="relative z-20 flex h-dvh flex-col justify-start px-5 pt-24 sm:pt-28 md:justify-center md:px-16">
          {!loading && (
            <>
              <Reveal>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-semibold text-white/90 backdrop-blur-md">
                  <span className="text-[#FACC15]">///</span> #WearTheBest Wear BAGUS
                </span>
              </Reveal>
              <Reveal delay={0.08}>
                <h1
                  style={{ fontFamily: SPORT_DISPLAY }}
                  className="mt-3 text-[19vw] font-black italic leading-[0.95] tracking-tight text-white md:text-[10vw]"
                >
                  BAGUS
                </h1>
              </Reveal>
              <Reveal delay={0.16}>
                <p className="mt-2 max-w-md text-lg font-bold tracking-tight text-white/90 sm:text-2xl">
                  Wear the Best. <span className="text-[#38BDF8]">Grab Yours Now.</span>
                </p>
              </Reveal>
              <Reveal delay={0.24}>
                <p className="mt-1 max-w-sm text-xs tracking-wide text-slate-400 sm:text-sm">
                  Build Athletic Gear Unmatched Style — @bagus.swid
                </p>
              </Reveal>
            </>
          )}
        </section>

        {/* SECTION 2: SPESIFIKASI (APPLE CLEAN WHITE) */}
        <section id="tech" className="relative z-20">
          {TECH.map((t, idx) => <TechCard key={t[1]} item={t} index={idx} />)}
        </section>

        {/* SECTION 3: 3D CATALOG (DARK STUDIO) */}
        <section id="catalog" className="relative z-20 h-[165vh] text-white">
          <div className="sticky top-0 flex h-dvh flex-col md:flex-row">
            <div ref={setStage} className="relative h-[50%] cursor-grab touch-none active:cursor-grabbing sm:h-[55%] md:h-full md:flex-1">
              <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5 px-2 sm:bottom-3 sm:gap-2" onPointerDown={(e) => e.stopPropagation()}>
                <button onClick={() => view(0)} className={`${btn} bg-white/95 hover:bg-white`}>Depan</button>
                <button onClick={() => view(Math.PI)} className={`${btn} bg-white/95 hover:bg-white`}>Belakang</button>
                <button
                  onClick={() => { goal.current = null; setAuto(!auto); }}
                  aria-pressed={auto}
                  className={`${btn} ${auto ? "bg-[#38BDF8] text-[#0B1120]" : "bg-white/95 hover:bg-white"}`}
                >
                  Auto-Rotate
                </button>
              </div>
            </div>
            <div className="grid flex-1 grid-cols-2 content-center gap-2 p-3 md:w-96 md:flex-none md:grid-cols-1 md:p-8">
              <div className="col-span-full flex items-center justify-between gap-2 md:block">
                <Title className="text-xl text-white sm:text-2xl md:text-5xl">Pilih seri.</Title>
                <span className="truncate text-[11px] font-medium text-[#38BDF8] md:mt-1.5 md:block">
                  Punggung: {previewPlayer.name} #{previewPlayer.no}
                </span>
              </div>
              {SERIES.map((s) => (
                <motion.button
                  key={s.id}
                  onClick={() => setActive(s)}
                  aria-pressed={active.id === s.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className={`rounded-2xl border bg-white/[0.06] p-3 text-left text-white backdrop-blur-md transition ${
                    active.id === s.id ? "border-[#38BDF8] bg-white/[0.12]" : "border-white/10"
                  }`}
                >
                  <span className="mb-1.5 block h-1.5 rounded-full" style={{ background: `linear-gradient(90deg, ${s.base}, ${s.panel})` }} />
                  <span className="block text-sm font-bold tracking-tight sm:text-base md:text-lg">{s.name}</span>
                  <span className="text-[11px] text-slate-400">Series 0{s.id} • {s.edition}</span>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: TEAM ROSTER & PDF CHECKOUT (APPLE CLEAN WHITE) */}
        <Roster
          active={active}
          previewPlayer={previewPlayer}
          onPreview={setPreviewPlayer}
          onJumpToBack={handleJumpToBack}
        />
      </main>
    </MotionConfig>
  );
}
