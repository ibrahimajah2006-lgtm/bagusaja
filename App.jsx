import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, MotionConfig, animate, useScroll, useTransform, useMotionValueEvent } from "framer-motion";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { Layers, Hash, Sparkles, Scissors, Send, Plus, Trash2, Eye, RotateCcw, FileText, Check } from "lucide-react";

const XXL_EXTRA = 15000;
const LONG_EXTRA = 20000;
const WA_NUMBER = "6285831896537"; // Nomor resmi BAGUS (+62 858-3189-6537)
const MIN_ORDER = 6;
const SIZES = ["S", "M", "L", "XL", "XXL"];
const DEFAULT_PLAYER = { name: "PRATAMA", no: "10" };

const SERIES = [
  { id: 1, name: "Royal Azure", edition: "Signature Home", base: "#1746A2", alt: "#38BDF8", ink: "#FFFFFF", accent: "#FACC15", price: 185000, pattern: "stripes" },
  { id: 2, name: "Arctic Ice", edition: "Clean White Kit", base: "#FFFFFF", alt: "#1746A2", ink: "#0F172A", accent: "#38BDF8", price: 185000, pattern: "chevron" },
  { id: 3, name: "Obsidian Pro", edition: "Midnight Edition", base: "#111827", alt: "#1746A2", ink: "#FFFFFF", accent: "#FACC15", price: 195000, pattern: "pulse" },
  { id: 4, name: "Electric Sky", edition: "Training Series", base: "#0284C7", alt: "#0F172A", ink: "#FFFFFF", accent: "#FACC15", price: 170000, pattern: "speed" },
];

const label = (s) => `Series 0${s.id} — ${s.name} (${s.edition})`;
const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");

/* Font Apple-style & Sport Display */
const APPLE_SANS = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
const SPORT_DISPLAY = '"Space Grotesk", "Plus Jakarta Sans", sans-serif';

/* ---------- Wordmark SVG khas BAGUS (sesuai poster) ---------- */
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

/* ---------- Tekstur canvas prosedural (mengadopsi motif poster BAGUS) ---------- */
function makeTexture(s, side, player = DEFAULT_PLAYER) {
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

  const text = (t, x, y, size, color = s.ink, maxW = 760, italic = true) => {
    g.fillStyle = color;
    g.font = `${italic ? "italic " : ""}900 ${size}px ${SPORT_DISPLAY}`;
    g.textAlign = "center";
    g.fillText(t, x, y, maxW);
  };

  if (side === "sleeve") {
    g.fillStyle = s.alt;
    g.fillRect(0, H - 110, W, 110);
    g.fillStyle = s.accent;
    g.fillRect(0, H - 135, W, 16);
    return finish(c);
  }

  g.globalAlpha = side === "back" ? 0.45 : 0.85;
  for (let i = 0; i < 12; i++) {
    if (s.pattern === "stripes") line([[i * 150 - 250, H], [i * 150 + 180, 620]], s.alt, 54);
    if (s.pattern === "chevron") line([[0, 680 + i * 80], [512, 880 + i * 80], [W, 680 + i * 80]], s.alt, 22);
    if (s.pattern === "pulse") {
      const y = 760 + i * 65;
      line([[0, y], [330, y], [400, y - 80], [500, y + 70], [570, y], [W, y]], i % 2 ? s.alt : "#38BDF8", 12);
    }
    if (s.pattern === "speed") line([[(i * 233) % 800, 600 + i * 65], [W, 480 + i * 65]], s.alt, 10 + (i % 3) * 10);
  }
  g.globalAlpha = 1;

  // Panel samping & trim bawah
  g.fillStyle = s.alt;
  g.fillRect(0, 480, 58, H);
  g.fillRect(W - 58, 480, 58, H);
  g.fillStyle = s.accent;
  g.fillRect(0, H - 42, W, 14);

  if (side === "front") {
    // Tiga garis miring khas BAGUS di dada kanan
    for (let k = 0; k < 3; k++) {
      line([[285 + k * 26, 355], [305 + k * 26, 305]], s.ink, 14);
    }
    // Emblem "B" geometris di dada kiri
    g.fillStyle = s.ink;
    g.beginPath();
    g.roundRect(650, 290, 82, 82, 16);
    g.fill();
    text("B", 691, 355, 68, s.base);

    // Sub-brand & Sponsor tengah
    text("BAGUS", 512, 470, 56, s.ink);
    g.fillStyle = s.alt;
    g.beginPath();
    g.roundRect(162, 550, 700, 165, 28);
    g.fill();
    text("WEAR THE BEST", 512, 660, 96, s.id === 2 ? "#FFFFFF" : s.ink);
    text(String(s.id * 7).padStart(2, "0"), 512, 900, 165, s.ink);
  } else {
    const backName = (player?.name || DEFAULT_PLAYER.name).trim() || DEFAULT_PLAYER.name;
    const backNo = (player?.no || DEFAULT_PLAYER.no).trim() || DEFAULT_PLAYER.no;
    text("BAGUS", 512, 135, 50, s.ink);
    text(backName, 512, 400, backName.length > 10 ? 105 : 132, s.ink);
    text(backNo, 512, 920, 510, s.ink);
    text("@BAGUS.SWID", 512, 1110, 46, s.accent);
  }
  return finish(c);
}

function finish(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- Geometri jersey ---------- */
function panelGeometry(neckDepth) {
  const geo = new THREE.PlaneGeometry(1, 1, 64, 80);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = uv.getY(i), s = u * 2 - 1;
    const half = 0.96 - 0.09 * Math.sin(Math.PI * Math.min(1, v * 1.4));
    const x = s * half, ax = Math.abs(x);
    const top = ax < 0.38 ? 1.5 - neckDepth * (1 - (ax / 0.38) ** 2) : 1.5 - 0.37 * (ax - 0.38);
    const z = 0.34 * Math.pow(Math.max(0, 1 - s * s), 0.4) * (1 - v ** 6);
    pos.setXYZ(i, x, -1.5 + v * (top + 1.5), z);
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

  const geo = useMemo(() => {
    const collar = new THREE.CatmullRomCurve3(
      [[-0.38, 1.5, 0], [0, 1.22, 0.03], [0.38, 1.5, 0], [0, 1.4, -0.03]].map((p) => new THREE.Vector3(...p)),
      true
    );
    return {
      front: panelGeometry(0.28),
      back: panelGeometry(0.1).rotateY(Math.PI),
      collar: new THREE.TubeGeometry(collar, 80, 0.045, 12, true),
    };
  }, []);

  const baseTex = useMemo(() => ({
    front: makeTexture(series, "front"),
    sleeve: makeTexture(series, "sleeve"),
  }), [series, fontsReady]);

  const backTex = useMemo(
    () => makeTexture(series, "back", debouncedPlayer),
    [series, fontsReady, debouncedPlayer]
  );

  useEffect(() => () => Object.values(baseTex).forEach((t) => t.dispose()), [baseTex]);
  useEffect(() => () => backTex.dispose(), [backTex]);
  useEffect(() => { spin.current = -Math.PI * 2; }, [series]);

  useFrame((_, dt) => {
    spin.current = THREE.MathUtils.damp(spin.current, 0, 6, dt);
    group.current.rotation.y = spin.current;
  });

  const fabric = (map) => <meshStandardMaterial map={map} roughness={0.68} side={THREE.DoubleSide} />;

  return (
    <group ref={group}>
      <mesh geometry={geo.front}>{fabric(baseTex.front)}</mesh>
      <mesh geometry={geo.back}>{fabric(backTex)}</mesh>
      <mesh geometry={geo.collar}><meshStandardMaterial color={series.ink} /></mesh>
      {[-1, 1].map((d) => (
        <group key={d} position={[d * 1.14, 0.79, 0]} rotation={[0, 0, d * 1.0]} scale={[1, 1, 0.6]}>
          <mesh>
            <cylinderGeometry args={[0.34, 0.215, 0.85, 40, 1, true]} />
            {fabric(baseTex.sleeve)}
          </mesh>
          <mesh position={[0, -0.425, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.215, 0.022, 10, 48]} />
            <meshStandardMaterial color={series.ink} />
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

/* Apple-style Clean Masked Reveal */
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

/* ---------- Preloader Apple-Style + Wordmark BAGUS Maju ke Muka ---------- */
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

        {/* Tiga Garis Aksen Kuning Poster */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="mb-2 flex gap-1.5 text-xl font-black italic text-[#FACC15]"
        >
          <span>/</span><span>/</span><span>/</span>
        </motion.div>

        {/* Wordmark "BAGUS" Maju ke Muka */}
        <motion.div
          initial={{ scale: 0.35, opacity: 0, letterSpacing: "0.3em" }}
          animate={{ scale: 1.04, opacity: 1, letterSpacing: "-0.03em" }}
          transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
          style={{ fontFamily: SPORT_DISPLAY }}
          className="relative text-center text-[21vw] font-black italic leading-none text-white sm:text-[12vw]"
        >
          BAGUS
        </motion.div>

        {/* Kepanjangan Bergulir */}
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

        {/* Apple-style Minimalist Progress Bar */}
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

/* Spesifikasi 01 - 04 sesuai poster BAGUS */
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
      @media print { .no-print { display: none; } body { padding: 16px; } }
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

        {/* Form Tambah Pemain Bergaya Kartu Apple */}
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
              style={{ background: `linear-gradient(135deg, ${active.base} 50%, ${active.alt} 50%)` }}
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

        {/* Tombol Checkout: Simpan PDF & Kirim ke WhatsApp */}
        <div className="grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={!ready}
            onClick={() => openPrintableOrderPDF({ team, active, list, recap, total, price })}
            className="flex min-h-14 items-center justify-center gap-2 rounded-full border border-black/15 bg-white font-semibold text-[#1D1D1F] shadow-sm transition hover:border-[#1746A2] hover:text-[#1746A2] disabled:opacity-35"
          >
            <FileText size={18} /> Unduh PDF Roster
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={handleCheckoutWithPDF}
            className="flex min-h-14 items-center justify-center gap-2 rounded-full bg-[#1746A2] font-semibold text-white shadow-lg shadow-[#1746A2]/25 transition hover:bg-[#1E56C5] disabled:opacity-35"
          >
            <Send size={18} /> PDF & Kirim ke WhatsApp
          </button>
        </div>

        {pdfNotice && (
          <p className="flex items-center justify-center gap-1.5 text-center text-xs font-medium text-[#1746A2]">
            <Check size={14} /> Lembar PDF dibuka untuk disimpan, dan WhatsApp ke +62 858-3189-6537 telah disiapkan.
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
          <Canvas style={{ pointerEvents: "none" }} frameloop={mode === "order" ? "never" : "always"} camera={{ position: [-3, 0, 6], fov: 38 }} dpr={[1, 2]}>
            <ambientLight intensity={isLight ? 0.95 : 0.75} />
            <directionalLight position={[3, 4, 5]} intensity={1.4} />
            <directionalLight position={[-4, 2, -4]} intensity={2} color="#38BDF8" />
            <Jersey series={active} fontsReady={fontsReady} previewPlayer={previewPlayer} />
            <Environment resolution={128}><Lightformer position={[0, 3, 4]} scale={[6, 2, 1]} /></Environment>
            <ContactShadows position={[0, -1.75, 0]} opacity={isLight ? 0.3 : 0.65} blur={2.4} scale={7} far={3} resolution={256} />
            {mode === "catalog" && stage && <OrbitControls domElement={stage} enablePan={false} enableDamping dampingFactor={0.08} minDistance={3} maxDistance={10} autoRotate={auto} onStart={() => (goal.current = null)} />}
            <Rig mode={mode} goal={goal} mouse={mouse} />
          </Canvas>
        </div>

        {/* SECTION 1: HERO (ROYAL COBALT & OBSIDIAN) */}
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
                  <span className="mb-1.5 block h-1.5 rounded-full" style={{ background: `linear-gradient(90deg, ${s.base}, ${s.alt})` }} />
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
