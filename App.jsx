import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, MotionConfig, animate, useScroll, useTransform, useMotionValueEvent } from "framer-motion";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { Wind, Ruler, Layers, Send, Plus, Trash2, Eye, RotateCcw } from "lucide-react";

const XXL_EXTRA = 15000;
const LONG_EXTRA = 20000;
const WA_NUMBER = "6281234567890"; // GANTI dengan nomor WhatsApp BAGUS (format 62...)
const MIN_ORDER = 6;
const SIZES = ["S", "M", "L", "XL", "XXL"];
const DEFAULT_PLAYER = { name: "PRATAMA", no: "10" };

const SERIES = [
  { id: 1, name: "Aero Sky", edition: "Home Edition", base: "#38BDF8", alt: "#0284C7", ink: "#FFFFFF", price: 185000, pattern: "stripes" },
  { id: 2, name: "Midnight Stealth", edition: "Away Edition", base: "#0F172A", alt: "#090D16", ink: "#38BDF8", price: 195000, pattern: "chevron" },
  { id: 3, name: "Arctic Pulse", edition: "Third Kit", base: "#FFFFFF", alt: "#BAE6FD", ink: "#0F172A", price: 190000, pattern: "pulse" },
  { id: 4, name: "Electric Cyan", edition: "Pro Training", base: "#06B6D4", alt: "#0F172A", ink: "#FFFFFF", price: 165000, pattern: "speed" },
];

const label = (s) => `Series 0${s.id} — ${s.name} (${s.edition})`;
const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");
const DISPLAY = '"Barlow Condensed", Impact, sans-serif';

/* ---------- Tekstur canvas prosedural ---------- */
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

  const text = (t, x, y, size, color = s.ink, maxW = 760) => {
    g.fillStyle = color;
    g.font = `italic 900 ${size}px ${DISPLAY}`;
    g.textAlign = "center";
    g.fillText(t, x, y, maxW);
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

  g.fillStyle = s.alt;
  g.fillRect(0, 500, 55, H);
  g.fillRect(W - 55, 500, 55, H);
  g.fillStyle = s.ink;
  g.fillRect(0, H - 45, W, 12);

  if (side === "front") {
    line([[345, 340], [385, 270], [405, 305], [445, 235]], s.ink, 20);
    text("BAGUS", 345, 400, 64);
    g.beginPath();
    g.arc(690, 320, 62, 0, Math.PI * 2);
    g.fillStyle = s.ink;
    g.fill();
    text("B", 686, 350, 90, s.base);
    g.fillStyle = s.alt;
    g.fillRect(152, 565, 720, 180);
    text("NUSANTARA", 512, 695, 140, s.id === 3 ? "#0F172A" : "#FFFFFF");
    text(String(s.id * 7).padStart(2, "0"), 512, 920, 170);
  } else {
    const backName = (player?.name || DEFAULT_PLAYER.name).trim() || DEFAULT_PLAYER.name;
    const backNo = (player?.no || DEFAULT_PLAYER.no).trim() || DEFAULT_PLAYER.no;
    text("BAGUS", 512, 130, 54);
    text(backName, 512, 405, backName.length > 10 ? 115 : 140);
    text(backNo, 512, 930, 540);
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

  const fabric = (map) => <meshStandardMaterial map={map} roughness={0.72} side={THREE.DoubleSide} />;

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

/* Kamera: posisi mengikuti section, offset layar menggeser jersey tanpa mengubah titik putar */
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

/* Teks muncul dari balik masker */
const Reveal = ({ children, className = "", delay = 0 }) => (
  <motion.div initial="hide" whileInView="show" viewport={{ once: true }} className={`overflow-hidden pb-1 pr-2 ${className}`}>
    <motion.div variants={{ hide: { y: "110%", opacity: 0 }, show: { y: 0, opacity: 1 } }} transition={{ delay, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}>{children}</motion.div>
  </motion.div>
);
const Title = ({ children, className = "text-6xl md:text-8xl" }) => (
  <Reveal><h2 style={{ fontFamily: DISPLAY }} className={`font-black italic uppercase leading-none ${className}`}>{children}</h2></Reveal>
);

/* ---------- Preloader 4.5 Detik (Optimized 60fps Mobile & Desktop) ---------- */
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

  const marqueeText = "BUILD ATHLETIC GEAR UNMATCHED STYLE  •  ";

  return (
    <motion.div
      className="fixed inset-0 z-[100] select-none overflow-hidden"
      exit={{ opacity: 1, transition: { duration: 0.9 } }}
    >
      {/* Tirai Split Atas & Bawah */}
      {["top-0", "bottom-0"].map((pos, i) => (
        <motion.div
          key={pos}
          exit={{ y: i ? "100%" : "-100%" }}
          transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1] }}
          className={`absolute inset-x-0 h-1/2 bg-[#090D16] ${pos}`}
        />
      ))}

      {/* Konten Utama Preloader (GPU-friendly transform & opacity only) */}
      <motion.div
        exit={{ scale: 1.3, opacity: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 flex flex-col items-center justify-center px-4 text-white"
      >
        <div
          className="pointer-events-none absolute h-64 w-64 rounded-full opacity-35"
          style={{ background: "radial-gradient(circle, #38BDF8 0%, transparent 70%)" }}
        />

        {/* Wordmark "BAGUS" Maju ke Depan */}
        <motion.div
          initial={{ scale: 0.3, opacity: 0, letterSpacing: "0.35em" }}
          animate={{ scale: 1.05, opacity: 1, letterSpacing: "0.02em" }}
          transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
          style={{ fontFamily: DISPLAY }}
          className="relative text-center text-[24vw] font-black italic leading-none text-white drop-shadow-[0_0_28px_rgba(56,189,248,0.45)] sm:text-[13vw]"
        >
          BAGUS
        </motion.div>

        {/* Pita Kepanjangan yang Terus Bergulir */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.7 }}
          className="relative mt-2 w-full max-w-2xl overflow-hidden border-y border-[#38BDF8]/30 bg-[#38BDF8]/5 py-2 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]"
        >
          <motion.div
            animate={{ x: ["0%", "-50%"] }}
            transition={{ repeat: Infinity, duration: 7.5, ease: "linear" }}
            className="flex w-max whitespace-nowrap font-mono text-[11px] font-bold tracking-[0.22em] text-[#38BDF8] sm:text-sm sm:tracking-[0.28em]"
          >
            <span>{marqueeText.repeat(4)}</span>
            <span>{marqueeText.repeat(4)}</span>
          </motion.div>
        </motion.div>

        {/* Progress Bar & Counter Dinamis */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.55 }}
          className="mt-8 flex w-full max-w-[260px] flex-col items-center gap-2 sm:max-w-[300px]"
        >
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-[#0284C7] to-[#38BDF8] shadow-[0_0_16px_#38BDF8]"
              style={{ width: `${n}%` }}
            />
          </div>
          <div className="flex w-full justify-between font-mono text-[10px] text-slate-400 sm:text-[11px]">
            <span>
              {n < 35 ? "LOADING 3D MESH" : n < 75 ? "WEAVING AERO-DRY TEXTURE" : "READY TO KICKOFF"}
            </span>
            <span className="font-bold text-white">{String(n).padStart(2, "0")}%</span>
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
        animate={{ scale: small ? 0.92 : 1, opacity: small ? 0.7 : 1 }}
        className={`flex items-center gap-0.5 whitespace-nowrap rounded-full border p-1 text-[11px] backdrop-blur-xl transition-colors duration-500 sm:gap-1 sm:p-1.5 sm:text-sm ${
          isLight
            ? "border-slate-900/15 bg-white/85 text-[#090D16] shadow-[0_10px_30px_rgba(15,23,42,0.12),inset_0_1px_0_0_rgba(255,255,255,0.9)]"
            : "border-white/15 bg-[#090D16]/70 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.25)]"
        }`}
      >
        <b style={{ fontFamily: DISPLAY }} className="px-2 text-base italic sm:text-xl">BAGUS</b>
        {[["hero", "Overview"], ["tech", "Tech"], ["catalog", "3D Catalog"]].map(([id, t]) => (
          <button key={id} onClick={() => go(id)} className="relative rounded-full px-2 py-2 sm:px-4">
            {mode === id && (
              <motion.span
                layoutId="liquidNavPill"
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                className={`absolute inset-0 rounded-full ${isLight ? "bg-slate-900/10" : "bg-white/15"}`}
              />
            )}
            <span className="relative">{t}</span>
          </button>
        ))}
        <button
          onClick={() => go("order")}
          className={`rounded-full px-3 py-2 font-bold transition-colors ${
            isLight ? "bg-[#0284C7] text-white" : "bg-[#38BDF8] text-[#090D16]"
          }`}
        >
          Order<span className="hidden sm:inline"> Team</span>
        </button>
      </motion.nav>
    </div>
  );
}

function Backdrop({ isLight }) {
  const { scrollY } = useScroll();
  const gridY = useTransform(scrollY, (v) => -(v * 0.12) % 64);
  const x = useTransform(scrollY, (v) => 100 - v * 0.35);
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <motion.div
        style={{
          y: gridY,
          backgroundImage: isLight
            ? "linear-gradient(#0284C718 1px,transparent 1px),linear-gradient(90deg,#0284C718 1px,transparent 1px)"
            : "linear-gradient(#38BDF81c 1px,transparent 1px),linear-gradient(90deg,#38BDF81c 1px,transparent 1px)",
          backgroundSize: "64px 64px",
        }}
        className="absolute -inset-16 transition-opacity duration-500"
      />
      <motion.div
        style={{
          x,
          fontFamily: DISPLAY,
          WebkitTextStroke: isLight ? "1px #0284C733" : "1px #38BDF844",
        }}
        className="absolute top-1/3 whitespace-nowrap text-[22vw] font-black italic text-transparent"
      >
        BAGUS // SERIES '26 BAGUS
      </motion.div>
    </div>
  );
}

const TECH = [
  [Wind, "Aero-Dry Mesh", "Rajutan berpori mikro yang mempercepat penguapan keringat saat intensitas tinggi.", "POLYESTER MESH / 135 GSM"],
  [Ruler, "Pro-Fit Ergonomic Cut", "Pola potongan anatomis yang mengikuti gerak sprint, manuver, dan putaran bahu.", "ATHLETIC FIT / S–XXL"],
  [Layers, "High-Density Sublimation", "Tinta menyatu permanen ke serat kain—anti pecah, ringan, dan tajam dari dekat.", "FULL PRINT DEPAN & BELAKANG"],
];
function TechCard({ item: [Icon, title, text, spec], index }) {
  const ref = useRef();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.88, 1]);
  return (
    <div ref={ref} className="flex h-dvh items-end px-4 pb-6 md:items-center md:px-16 md:pb-8">
      <motion.article
        style={{ scale }}
        className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white/95 p-5 text-[#090D16] shadow-[0_24px_60px_rgba(15,23,42,0.1)] backdrop-blur-md sm:p-7"
      >
        <div className="mb-3 flex items-center justify-between sm:mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0284C7]/10 text-[#0284C7] sm:h-12 sm:w-12">
            <Icon size={24} />
          </div>
          <span className="font-mono text-xs font-bold tracking-widest text-slate-400">0{index + 1} / 03</span>
        </div>
        <Title className="text-3xl text-[#090D16] sm:text-4xl md:text-6xl">{title}</Title>
        <Reveal delay={0.12}><p className="mt-2 text-sm text-slate-600 sm:mt-3 sm:text-base">{text}</p></Reveal>
        <Reveal delay={0.24}>
          <p className="mt-4 inline-block rounded-full bg-slate-100 px-3 py-1 font-mono text-[11px] font-semibold text-[#0284C7] sm:mt-5 sm:text-xs">
            {spec}
          </p>
        </Reveal>
      </motion.article>
    </div>
  );
}

const SAMPLE = [["ANDI", "01", "L"], ["BIMA", "04", "M"], ["CAHYO", "07", "L"], ["DIMAS", "09", "XL"], ["EKO", "10", "M"], ["FAJAR", "11", "L"]];
const cleanName = (v) => v.toUpperCase().slice(0, 14);
const cleanNo = (v) => v.replace(/\D/g, "").slice(0, 2);
const lightField = "min-h-11 min-w-0 rounded-xl border border-slate-300 bg-slate-50 px-3 text-base text-[#090D16] placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none sm:text-sm";

const SizePills = ({ value, onChange }) => (
  <div className="flex gap-1.5">
    {SIZES.map((s) => (
      <button
        key={s}
        type="button"
        onClick={() => onChange(s)}
        aria-pressed={value === s}
        className={`min-h-10 flex-1 rounded-full px-2 font-mono text-xs font-bold transition sm:text-sm ${
          value === s
            ? "bg-[#090D16] text-white shadow-sm"
            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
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
    "*ORDER JERSEY TIM BAGUS*", `Tim: ${team || "-"}`, `Desain: ${label(active)}`, "",
    ...list.map((p, i) => `${i + 1}. ${p.name} | #${p.no} | ${p.size}${p.long ? " | Lengan panjang" : ""}`),
    "", `Rekap: ${recap}`, `Total: ${total} pcs`, `Estimasi: ${rupiah(price)}`,
  ].join("\n");

  return (
    <section id="order" className="relative z-20 border-t border-slate-200 bg-[#F8FAFC] px-4 py-20 text-[#090D16] sm:py-24">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#0284C7]">Team Sheet Builder</span>
            <Title className="text-5xl text-[#090D16] sm:text-6xl md:text-8xl">Susun roster tim</Title>
          </div>
          <button
            type="button"
            onClick={() => onJumpToBack(previewPlayer)}
            className="flex min-h-11 items-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-xs font-bold text-[#090D16] shadow-sm transition hover:border-[#0284C7] hover:bg-[#0284C7] hover:text-white sm:text-sm"
          >
            <Eye size={16} />
            <span>Preview Punggung ({previewPlayer.name} #{previewPlayer.no})</span>
          </button>
        </div>

        <Reveal><p className="text-sm text-slate-600 sm:text-base">Minimal {MIN_ORDER} pcs. XXL +{rupiah(XXL_EXTRA)}, lengan panjang +{rupiah(LONG_EXTRA)}. Diskon 5% mulai 12 pcs, 10% mulai 24 pcs.</p></Reveal>
        <input className={`${lightField} w-full bg-white shadow-sm`} placeholder="Nama tim / klub (contoh: GARUDA FC)" aria-label="Nama tim" value={team} onChange={(e) => setTeam(e.target.value)} />

        <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-[0_12px_36px_rgba(15,23,42,0.06)] sm:p-5" onKeyDown={(e) => e.key === "Enter" && e.target.tagName === "INPUT" && add()}>
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-500">
            <span>Ketik nama & nomor — otomatis tampil di punggung 3D</span>
            {(previewPlayer.name !== DEFAULT_PLAYER.name || previewPlayer.no !== DEFAULT_PLAYER.no) && (
              <button
                type="button"
                onClick={() => onPreview(DEFAULT_PLAYER)}
                className="flex items-center gap-1 font-semibold text-[#0284C7] hover:underline"
              >
                <RotateCcw size={12} /> Reset Preview
              </button>
            )}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_76px] gap-2 sm:grid-cols-[minmax(0,1fr)_84px]">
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
              className={`${lightField} text-center font-mono font-bold`}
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
          <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" className="accent-[#0284C7]" checked={draft.long} onChange={(e) => setDraft({ ...draft, long: e.target.checked })} /> Lengan panjang (+{rupiah(LONG_EXTRA)})
          </label>
          <button
            type="button"
            onClick={add}
            disabled={!draft.name.trim() || !draft.no}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#090D16] font-bold text-white transition hover:bg-[#0284C7] disabled:opacity-35"
          >
            <Plus size={18} /> Tambah pemain ke roster
          </button>
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              const added = SAMPLE.map(([name, no, size]) => withId({ name, no, size, long: false }));
              setList((l) => [...l, ...added]);
              onPreview({ name: added[0].name, no: added[0].no });
            }}
            className="min-h-10 text-sm font-semibold text-[#0284C7] underline"
          >
            + Auto-Fill 6 Pemain Contoh
          </button>
          {list.length > 0 && (
            <button type="button" onClick={() => setList([])} className="text-xs text-slate-500 hover:text-rose-600">
              Kosongkan daftar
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
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 30 }}
                className={`space-y-2.5 rounded-2xl border border-slate-200 border-l-4 bg-white p-3.5 shadow-sm ${
                  isPreviewing ? "border-l-[#090D16] ring-2 ring-[#0284C7]/40" : "border-l-[#0284C7]"
                }`}
              >
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <input
                    aria-label="Nomor"
                    inputMode="numeric"
                    value={p.no}
                    onChange={(e) => edit(p.id, { no: cleanNo(e.target.value) })}
                    onBlur={() => p.no && edit(p.id, { no: p.no.padStart(2, "0") })}
                    style={{ fontFamily: DISPLAY }}
                    className="w-12 bg-transparent text-center text-3xl font-black italic text-[#0284C7] sm:w-16 sm:text-4xl"
                  />
                  <input
                    aria-label="Nama"
                    value={p.name}
                    onChange={(e) => edit(p.id, { name: cleanName(e.target.value) })}
                    className={`${lightField} flex-1 font-mono font-semibold`}
                  />
                  <button
                    type="button"
                    title="Lihat nama & nomor ini di Jersey 3D"
                    aria-label={`Preview 3D ${p.name}`}
                    onClick={() => onJumpToBack({ name: p.name, no: p.no })}
                    className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                      isPreviewing
                        ? "border-[#0284C7] bg-[#0284C7] text-white"
                        : "border-slate-200 bg-slate-50 text-[#0284C7] hover:bg-slate-100"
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
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                  <input type="checkbox" className="accent-[#0284C7]" checked={p.long} onChange={(e) => edit(p.id, { long: e.target.checked })} /> Lengan panjang
                </label>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Kartu Ringkasan Kontras Gelap di Tengah Section Putih */}
        <div className="space-y-3 rounded-3xl bg-[#090D16] p-5 text-white shadow-[0_20px_50px_rgba(9,13,22,0.2)] sm:p-6" aria-live="polite">
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
            <span
              className="h-9 w-9 shrink-0 rounded-xl border border-white/20"
              style={{ background: `linear-gradient(135deg, ${active.base} 50%, ${active.alt} 50%)` }}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold leading-tight text-white">{label(active)}</p>
              <p className="font-mono text-xs text-[#38BDF8]">{rupiah(active.price)} / pcs (harga dasar)</p>
            </div>
          </div>

          <div className="h-2 rounded-full bg-white/10">
            <motion.div animate={{ width: `${Math.min(100, (total / MIN_ORDER) * 100)}%` }} className="h-full rounded-full bg-[#38BDF8]" />
          </div>
          <p className="font-bold text-white">
            {total} / {MIN_ORDER} Pcs
            <span className="font-normal text-slate-300">
              {total < MIN_ORDER ? ` — Tambah ${MIN_ORDER - total} pemain lagi` : complete ? " — Siap dikirim" : " — Lengkapi nama dan nomor"}
            </span>
          </p>
          <p className="font-mono text-sm text-slate-300">{recap || "Belum ada pemain"}</p>
          <p style={{ fontFamily: DISPLAY }} className="text-4xl font-black italic text-[#38BDF8] sm:text-5xl">{rupiah(price)}</p>
        </div>

        <a
          href={ready ? `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}` : undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!ready}
          className={`flex min-h-14 items-center justify-center gap-2 rounded-full bg-[#0284C7] font-bold text-white shadow-lg shadow-[#0284C7]/25 transition hover:bg-[#0369A1] ${
            ready ? "" : "pointer-events-none opacity-40"
          }`}
        >
          <Send size={18} /> Kirim Roster ke WhatsApp
        </a>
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
    link.href = "https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@1,900&display=swap";
    link.onload = () => document.fonts.load('italic 900 100px "Barlow Condensed"').then(() => setFontsReady(true));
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
  useEffect(() => { if (mode === "catalog" && goal.current === null) goal.current = 0; else if (mode !== "catalog") setAuto(false); }, [mode]);

  const view = (a) => { setAuto(false); goal.current = a; };
  const handleJumpToBack = (player) => {
    setPreviewPlayer(player);
    setAuto(false);
    goal.current = Math.PI;
    go("catalog");
  };

  const btn = "min-h-10 rounded-full px-3 text-xs font-bold text-[#090D16] sm:min-h-11 sm:px-4 sm:text-sm";

  return (
    <MotionConfig reducedMotion="user">
      <main
        className={`overflow-x-clip font-sans transition-colors duration-500 ${
          isLight ? "bg-[#F8FAFC] text-[#090D16]" : "bg-[#090D16] text-white"
        }`}
      >
        <AnimatePresence>{loading && <Preloader onDone={() => setLoading(false)} />}</AnimatePresence>
        <Navbar mode={mode} isLight={isLight} />
        <Backdrop isLight={isLight} />

        <div className="pointer-events-none fixed inset-0 z-10">
          <Canvas style={{ pointerEvents: "none" }} frameloop={mode === "order" ? "never" : "always"} camera={{ position: [-3, 0, 6], fov: 38 }} dpr={[1, 2]}>
            <ambientLight intensity={isLight ? 0.9 : 0.7} />
            <directionalLight position={[3, 4, 5]} intensity={1.4} />
            <directionalLight position={[-4, 2, -4]} intensity={2} color="#38BDF8" />
            <Jersey series={active} fontsReady={fontsReady} previewPlayer={previewPlayer} />
            <Environment resolution={128}><Lightformer position={[0, 3, 4]} scale={[6, 2, 1]} /></Environment>
            <ContactShadows position={[0, -1.75, 0]} opacity={isLight ? 0.35 : 0.65} blur={2.4} scale={7} far={3} resolution={256} />
            {mode === "catalog" && stage && <OrbitControls domElement={stage} enablePan={false} enableDamping dampingFactor={0.08} minDistance={3} maxDistance={10} autoRotate={auto} onStart={() => (goal.current = null)} />}
            <Rig mode={mode} goal={goal} mouse={mouse} />
          </Canvas>
        </div>

        {/* SECTION 1: HERO (DARK) */}
        <section id="hero" className="relative z-20 flex h-dvh flex-col justify-start px-4 pt-24 sm:pt-28 md:justify-center md:px-16">
          {!loading && <>
            <Title className="text-[25vw] text-white md:text-[13vw]">BAGUS</Title>
            <Reveal delay={0.2}><p className="max-w-sm font-mono text-xs tracking-widest text-[#38BDF8] sm:text-sm md:text-lg">BUILD ATHLETIC GEAR UNMATCHED STYLE</p></Reveal>
          </>}
        </section>

        {/* SECTION 2: TECH SPECS (LIGHT / WHITE CONTRAST) */}
        <section id="tech" className="relative z-20">
          {TECH.map((t, idx) => <TechCard key={t[1]} item={t} index={idx} />)}
        </section>

        {/* SECTION 3: 3D CATALOG (DARK) */}
        <section id="catalog" className="relative z-20 h-[165vh] text-white">
          <div className="sticky top-0 flex h-dvh flex-col md:flex-row">
            <div ref={setStage} className="relative h-[50%] cursor-grab touch-none active:cursor-grabbing sm:h-[55%] md:h-full md:flex-1">
              <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5 px-2 sm:bottom-3 sm:gap-2" onPointerDown={(e) => e.stopPropagation()}>
                <button onClick={() => view(0)} className={`${btn} bg-white`}>Front View</button>
                <button onClick={() => view(Math.PI)} className={`${btn} bg-white`}>Back View</button>
                <button onClick={() => { goal.current = null; setAuto(!auto); }} aria-pressed={auto} className={`${btn} ${auto ? "bg-[#38BDF8]" : "bg-white"}`}>Auto-Rotate</button>
              </div>
            </div>
            <div className="grid flex-1 grid-cols-2 content-center gap-2 p-3 md:w-96 md:flex-none md:grid-cols-1 md:p-8">
              <div className="col-span-full flex items-center justify-between gap-2 md:block">
                <Title className="text-xl text-white sm:text-2xl md:text-6xl">Pilih seri</Title>
                <span className="truncate font-mono text-[10px] text-[#38BDF8] sm:text-[11px] md:mt-1 md:block">
                  Punggung: {previewPlayer.name} #{previewPlayer.no}
                </span>
              </div>
              {SERIES.map((s) => (
                <motion.button key={s.id} onClick={() => setActive(s)} aria-pressed={active.id === s.id} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }}
                  className={`rounded-2xl border-2 bg-[#0F172A]/90 p-2.5 text-left text-white sm:p-3 ${active.id === s.id ? "border-[#38BDF8]" : "border-white/10"}`}>
                  <span className="mb-1 block h-1.5 rounded-full" style={{ background: `linear-gradient(90deg, ${s.base}, ${s.alt})` }} />
                  <span style={{ fontFamily: DISPLAY }} className="block text-base font-black italic uppercase sm:text-lg md:text-2xl">{s.name}</span>
                  <span className="font-mono text-[10px] text-slate-400 md:text-xs">Series 0{s.id}, {s.edition}</span>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: TEAM ROSTER (LIGHT / WHITE CONTRAST) */}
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
