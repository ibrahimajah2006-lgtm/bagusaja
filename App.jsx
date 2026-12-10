import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, MotionConfig, animate, useScroll, useTransform, useMotionValueEvent } from "framer-motion";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { Wind, Ruler, Layers, Send, Plus, Trash2 } from "lucide-react";

const XXL_EXTRA = 15000;
const LONG_EXTRA = 20000;
const WA_NUMBER = "6281234567890"; // GANTI dengan nomor WhatsApp BAGUS (format 62...)
const MIN_ORDER = 6;
const SIZES = ["S", "M", "L", "XL", "XXL"];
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
function makeTexture(s, side) {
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
    text("NUSANTARA", 512, 695, 140, s.id === 3 ? "#0F172A" : "#FFFFFF"); // sponsor contoh
    text(String(s.id * 7).padStart(2, "0"), 512, 920, 170);
  } else {
    text("BAGUS", 512, 130, 54);
    text("PRATAMA", 512, 400, 140);
    text("10", 512, 930, 540);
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

function Jersey({ series, fontsReady }) {
  const group = useRef();
  const spin = useRef(0);
  const geo = useMemo(() => {
    const collar = new THREE.CatmullRomCurve3(
      [[-0.38, 1.5, 0], [0, 1.22, 0.03], [0.38, 1.5, 0], [0, 1.4, -0.03]].map((p) => new THREE.Vector3(...p)), true);
    return {
      front: panelGeometry(0.28),
      back: panelGeometry(0.1).rotateY(Math.PI),
      collar: new THREE.TubeGeometry(collar, 80, 0.045, 12, true),
    };
  }, []);
  const tex = useMemo(() => ({
    front: makeTexture(series, "front"),
    back: makeTexture(series, "back"),
    sleeve: makeTexture(series, "sleeve"),
  }), [series, fontsReady]);
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);
  useEffect(() => { spin.current = -Math.PI * 2; }, [series]);
  useFrame((_, dt) => {
    spin.current = THREE.MathUtils.damp(spin.current, 0, 6, dt);
    group.current.rotation.y = spin.current;
  });
  const fabric = (map) => <meshStandardMaterial map={map} roughness={0.72} side={THREE.DoubleSide} />;

  /* GANTI DENGAN MODEL ASLI:
     const { nodes } = useGLTF('/models/jersey.glb')   // import { useGLTF } dari drei
     lalu render nodes.Front / nodes.Back / nodes.Sleeves (sesuaikan nama mesh)
     dan pasang tex.front / tex.back / tex.sleeve (set texture.flipY = false untuk GLB).
     Bungkus <Jersey /> dengan <Suspense>. Mesh di bawah adalah fallback prosedural. */
  return (
    <group ref={group}>
      <mesh geometry={geo.front}>{fabric(tex.front)}</mesh>
      <mesh geometry={geo.back}>{fabric(tex.back)}</mesh>
      <mesh geometry={geo.collar}><meshStandardMaterial color={series.ink} /></mesh>
      {[-1, 1].map((d) => (
        <group key={d} position={[d * 1.14, 0.79, 0]} rotation={[0, 0, d * 1.0]} scale={[1, 1, 0.6]}>
          <mesh>
            <cylinderGeometry args={[0.34, 0.215, 0.85, 40, 1, true]} />
            {fabric(tex.sleeve)}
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
      : { hero: [0, 0.17], tech: [0, -0.2], catalog: [0, -0.17], order: [0, 0] }[mode];
    off.current[0] += (fx - off.current[0]) * k;
    off.current[1] += (fy - off.current[1]) * k;
    camera.setViewOffset(size.width, size.height, -off.current[0] * size.width, -off.current[1] * size.height, size.width, size.height);

    const s = new THREE.Spherical().setFromVector3(camera.position);
    const far = wide ? 6.6 : 8.8;
    let theta, phi = Math.PI / 2, r = far;
    if (mode === "hero") {
      theta = -0.55 + Math.sin(clock.elapsedTime * 0.4) * 0.35 + mouse.current[0] * 0.25;
      phi += mouse.current[1] * 0.15;
    } else if (mode === "tech") {
      const el = document.getElementById("tech").getBoundingClientRect();
      theta = 0.2 + THREE.MathUtils.clamp(-el.top / el.height, 0, 1) * 2.2;
      r = wide ? 3.7 : 5.5;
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

function Preloader({ onDone }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const a = animate(0, 100, { duration: 1.8, ease: "easeInOut", onUpdate: (v) => setN(Math.round(v)), onComplete: onDone });
    return () => a.stop();
  }, []);
  return (
    <motion.div className="fixed inset-0 z-[100]" exit={{ opacity: 1, transition: { duration: 0.9 } }}>
      {["top-0", "bottom-0"].map((pos, i) => (
        <motion.div key={pos} exit={{ y: i ? "100%" : "-100%" }} transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }} className={`absolute inset-x-0 h-1/2 bg-[#090D16] ${pos}`} />
      ))}
      <motion.div exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-white">
        <span className="font-mono text-6xl">{String(n).padStart(2, "0")}%</span>
        <div className="h-0.5 w-64 bg-white/10"><div className="h-full bg-[#38BDF8] shadow-[0_0_18px_#38BDF8]" style={{ width: `${n}%` }} /></div>
      </motion.div>
    </motion.div>
  );
}

const go = (id) => document.getElementById(id).scrollIntoView({ behavior: "smooth" });
function Navbar({ mode }) {
  const [small, setSmall] = useState(false);
  const timer = useRef();
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => {
    setSmall(y - scrollY.getPrevious() > 12);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSmall(false), 200);
  });
  return (
    <div className="fixed left-1/2 top-5 z-50 -translate-x-1/2">
      <motion.nav animate={{ scale: small ? 0.9 : 1, opacity: small ? 0.55 : 1 }}
        className="flex items-center gap-1 whitespace-nowrap rounded-full border border-white/15 bg-[#090D16]/65 p-1.5 text-[11px] text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.25)] backdrop-blur-xl sm:text-sm">
        <b style={{ fontFamily: DISPLAY }} className="px-2 text-base italic sm:text-xl">BAGUS</b>
        {[["hero", "Overview"], ["tech", "Tech"], ["catalog", "3D Catalog"]].map(([id, t]) => (
          <button key={id} onClick={() => go(id)} className="relative rounded-full px-2 py-2 sm:px-4">
            {mode === id && <motion.span layoutId="liquidNavPill" transition={{ type: "spring", stiffness: 380, damping: 28 }} className="absolute inset-0 rounded-full bg-white/15" />}
            <span className="relative">{t}</span>
          </button>
        ))}
        <button onClick={() => go("order")} className="rounded-full bg-[#38BDF8] px-3 py-2 font-bold text-[#090D16]">Order<span className="hidden sm:inline"> Team</span></button>
      </motion.nav>
    </div>
  );
}

function Backdrop() {
  const { scrollY } = useScroll();
  const gridY = useTransform(scrollY, (v) => -(v * 0.12) % 64);
  const x = useTransform(scrollY, (v) => 100 - v * 0.35);
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <motion.div style={{ y: gridY, backgroundImage: "linear-gradient(#38BDF81c 1px,transparent 1px),linear-gradient(90deg,#38BDF81c 1px,transparent 1px)", backgroundSize: "64px 64px" }} className="absolute -inset-16" />
      <motion.div style={{ x, fontFamily: DISPLAY, WebkitTextStroke: "1px #38BDF844" }} className="absolute top-1/3 whitespace-nowrap text-[22vw] font-black italic text-transparent">BAGUS // SERIES '26 BAGUS</motion.div>
    </div>
  );
}

const TECH = [
  [Wind, "Aero-Dry Mesh", "Rajutan berpori untuk melepas panas.", "POLYESTER MESH / 135 GSM"],
  [Ruler, "Pro-Fit Ergonomic Cut", "Pola mengikuti gerak lari dan putar.", "ATHLETIC FIT / S–XXL"],
  [Layers, "High-Density Sublimation", "Warna menyatu ke serat kain.", "FULL PRINT DEPAN & BELAKANG"],
];
function TechCard({ item: [Icon, title, text, spec] }) {
  const ref = useRef();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.7, 1]);
  return (
    <div ref={ref} className="flex h-screen items-end px-4 pb-8 md:items-center md:px-16">
      <motion.article style={{ scale }} className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0F172A]/85 p-6">
        <Icon className="mb-4 text-[#38BDF8]" size={36} />
        <Title className="text-4xl md:text-6xl">{title}</Title>
        <Reveal delay={0.12}><p className="mt-2">{text}</p></Reveal>
        <Reveal delay={0.24}><p className="mt-4 font-mono text-xs text-[#38BDF8]">{spec}</p></Reveal>
      </motion.article>
    </div>
  );
}

const SAMPLE = [["ANDI", "01", "L"], ["BIMA", "04", "M"], ["CAHYO", "07", "L"], ["DIMAS", "09", "XL"], ["EKO", "10", "M"], ["FAJAR", "11", "L"]];
const cleanName = (v) => v.toUpperCase().slice(0, 14);
const cleanNo = (v) => v.replace(/\D/g, "").slice(0, 2);
const field = "min-h-11 min-w-0 rounded-xl border border-slate-700 bg-[#090D16] px-3 text-white";
const SizePills = ({ value, onChange }) => (
  <div className="flex gap-1">
    {SIZES.map((s) => (
      <button key={s} onClick={() => onChange(s)} aria-pressed={value === s} className={`min-h-11 flex-1 rounded-full px-2 font-mono text-sm ${value === s ? "bg-[#38BDF8] text-[#090D16]" : "bg-white/10"}`}>{s}</button>
    ))}
  </div>
);
const blank = { name: "", no: "", size: "M", long: false };

function Roster({ active }) {
  const [list, setList] = useState([]);
  const [draft, setDraft] = useState(blank);
  const [team, setTeam] = useState("");
  const uid = useRef(0);
  const withId = (p) => ({ ...p, id: ++uid.current, no: p.no.padStart(2, "0") });
  const add = () => {
    if (!draft.name.trim() || !draft.no) return;
    setList([...list, withId(draft)]);
    setDraft({ ...blank, size: draft.size });
  };
  const edit = (id, patch) => setList((l) => l.map((p) => (p.id === id ? { ...p, ...patch } : p)));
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
    <section id="order" className="relative z-20 bg-[#0F172A] px-4 py-24">
      <div className="mx-auto max-w-3xl space-y-4">
        <Title>Susun roster tim</Title>
        <Reveal><p className="text-slate-300">Minimal {MIN_ORDER} pcs. XXL +{rupiah(XXL_EXTRA)}, lengan panjang +{rupiah(LONG_EXTRA)}. Diskon 5% mulai 12 pcs, 10% mulai 24 pcs.</p></Reveal>
        <input className={`${field} w-full`} placeholder="Nama tim" aria-label="Nama tim" value={team} onChange={(e) => setTeam(e.target.value)} />

        <div className="space-y-3 rounded-2xl border border-[#38BDF8]/40 p-4" onKeyDown={(e) => e.key === "Enter" && e.target.tagName === "INPUT" && add()}>
          <div className="grid grid-cols-[minmax(0,1fr)_80px] gap-2">
            <input className={field} placeholder="NAMA PUNGGUNG" aria-label="Nama punggung" value={draft.name} onChange={(e) => setDraft({ ...draft, name: cleanName(e.target.value) })} />
            <input className={field} placeholder="00" aria-label="Nomor punggung" inputMode="numeric" value={draft.no} onChange={(e) => setDraft({ ...draft, no: cleanNo(e.target.value) })} />
          </div>
          <SizePills value={draft.size} onChange={(size) => setDraft({ ...draft, size })} />
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={draft.long} onChange={(e) => setDraft({ ...draft, long: e.target.checked })} /> Lengan panjang</label>
          <button onClick={add} disabled={!draft.name.trim() || !draft.no} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-white font-bold text-[#090D16] disabled:opacity-40"><Plus size={18} /> Tambah pemain</button>
        </div>
        <button onClick={() => setList((l) => [...l, ...SAMPLE.map(([name, no, size]) => withId({ name, no, size, long: false }))])} className="min-h-11 text-[#38BDF8] underline">Auto-Fill 6 Pemain Contoh</button>

        <AnimatePresence>
          {list.map((p) => (
            <motion.div layout key={p.id} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} className="space-y-2 rounded-2xl border-l-4 border-[#38BDF8] bg-[#090D16] p-3">
              <div className="flex gap-2">
                <input aria-label="Nomor" inputMode="numeric" value={p.no} onChange={(e) => edit(p.id, { no: cleanNo(e.target.value) })} onBlur={() => p.no && edit(p.id, { no: p.no.padStart(2, "0") })} style={{ fontFamily: DISPLAY }} className="w-16 bg-transparent text-center text-4xl font-black italic text-[#38BDF8]" />
                <input aria-label="Nama" value={p.name} onChange={(e) => edit(p.id, { name: cleanName(e.target.value) })} className={`${field} flex-1 font-mono`} />
                <button aria-label={`Hapus ${p.name}`} onClick={() => setList((l) => l.filter((q) => q.id !== p.id))} className="min-w-11"><Trash2 size={18} /></button>
              </div>
              <SizePills value={p.size} onChange={(size) => edit(p.id, { size })} />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.long} onChange={(e) => edit(p.id, { long: e.target.checked })} /> Lengan panjang</label>
            </motion.div>
          ))}
        </AnimatePresence>

        <div className="space-y-2 rounded-2xl bg-white p-5 text-[#090D16]" aria-live="polite">
          <div className="h-2 rounded-full bg-slate-200"><motion.div animate={{ width: `${Math.min(100, (total / MIN_ORDER) * 100)}%` }} className="h-full rounded-full bg-[#0284C7]" /></div>
          <p className="font-bold">{total} / {MIN_ORDER} Pcs{total < MIN_ORDER ? ` — Tambah ${MIN_ORDER - total} pemain lagi` : complete ? " — Siap dikirim" : " — Lengkapi nama dan nomor"}</p>
          <p className="font-mono text-sm">{label(active)}<br />{recap || "Belum ada pemain"}</p>
          <p style={{ fontFamily: DISPLAY }} className="text-5xl font-black italic">{rupiah(price)}</p>
        </div>
        <a href={ready ? `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}` : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!ready}
          className={`flex min-h-14 items-center justify-center gap-2 rounded-full bg-[#38BDF8] font-bold text-[#090D16] ${ready ? "" : "opacity-40"}`}><Send size={18} /> Kirim Roster ke WhatsApp</a>
      </div>
    </section>
  );
}

export default function App() {
  const [active, setActive] = useState(SERIES[0]);
  const [fontsReady, setFontsReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("hero");
  const [stage, setStage] = useState(null);
  const [auto, setAuto] = useState(false);
  const goal = useRef(0);
  const mouse = useRef([0, 0]);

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
  useEffect(() => { if (mode === "catalog") goal.current = 0; else setAuto(false); }, [mode]);
  const view = (a) => { setAuto(false); goal.current = a; };
  const btn = "min-h-11 rounded-full px-4 text-sm font-bold text-[#090D16]";

  return (
    <MotionConfig reducedMotion="user">
      <main className="overflow-x-clip bg-[#090D16] font-sans text-white">
        <AnimatePresence>{loading && <Preloader onDone={() => setLoading(false)} />}</AnimatePresence>
        <Navbar mode={mode} />
        <Backdrop />
        <div className="pointer-events-none fixed inset-0 z-10">
          <Canvas style={{ pointerEvents: "none" }} frameloop={mode === "order" ? "never" : "always"} camera={{ position: [-3, 0, 6], fov: 38 }} dpr={[1, 2]}>
            <ambientLight intensity={0.7} />
            <directionalLight position={[3, 4, 5]} intensity={1.4} />
            <directionalLight position={[-4, 2, -4]} intensity={2} color="#38BDF8" />
            <Jersey series={active} fontsReady={fontsReady} />
            <Environment resolution={128}><Lightformer position={[0, 3, 4]} scale={[6, 2, 1]} /></Environment>
            <ContactShadows position={[0, -1.75, 0]} opacity={0.65} blur={2.4} scale={7} far={3} resolution={256} />
            {mode === "catalog" && stage && <OrbitControls domElement={stage} enablePan={false} enableDamping dampingFactor={0.08} minDistance={3} maxDistance={10} autoRotate={auto} onStart={() => (goal.current = null)} />}
            <Rig mode={mode} goal={goal} mouse={mouse} />
          </Canvas>
        </div>

        <section id="hero" className="relative z-20 flex h-screen flex-col justify-start px-4 pt-28 md:justify-center md:px-16">
          {!loading && <>
            <Title className="text-[26vw] md:text-[13vw]">BAGUS</Title>
            <Reveal delay={0.2}><p className="max-w-sm font-mono text-sm tracking-widest text-[#38BDF8] md:text-lg">BUILD ATHLETIC GEAR UNMATCHED STYLE</p></Reveal>
          </>}
        </section>
        <section id="tech" className="relative z-20">{TECH.map((t) => <TechCard key={t[1]} item={t} />)}</section>

        <section id="catalog" className="relative z-20 h-[170vh]">
          <div className="sticky top-0 flex h-screen flex-col md:flex-row">
            <div ref={setStage} className="relative h-[60%] cursor-grab touch-none active:cursor-grabbing md:h-full md:flex-1">
              <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2" onPointerDown={(e) => e.stopPropagation()}>
                <button onClick={() => view(0)} className={`${btn} bg-white`}>Front View</button>
                <button onClick={() => view(Math.PI)} className={`${btn} bg-white`}>Back View</button>
                <button onClick={() => { goal.current = null; setAuto(!auto); }} aria-pressed={auto} className={`${btn} ${auto ? "bg-[#38BDF8]" : "bg-white"}`}>Auto-Rotate</button>
              </div>
            </div>
            <div className="grid flex-1 grid-cols-2 content-center gap-2 p-3 md:w-96 md:flex-none md:grid-cols-1 md:p-8">
              <div className="col-span-full hidden md:block"><Title className="text-6xl">Pilih seri</Title></div>
              {SERIES.map((s) => (
                <motion.button key={s.id} onClick={() => setActive(s)} aria-pressed={active.id === s.id} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }}
                  className={`rounded-2xl border-2 bg-[#0F172A]/90 p-3 text-left ${active.id === s.id ? "border-[#38BDF8]" : "border-white/10"}`}>
                  <span className="mb-1 block h-1.5 rounded-full" style={{ background: `linear-gradient(90deg, ${s.base}, ${s.alt})` }} />
                  <span style={{ fontFamily: DISPLAY }} className="block text-lg font-black italic uppercase md:text-2xl">{s.name}</span>
                  <span className="font-mono text-[10px] text-slate-400 md:text-xs">Series 0{s.id}, {s.edition}</span>
                </motion.button>
              ))}
            </div>
          </div>
        </section>
        <Roster active={active} />
      </main>
    </MotionConfig>
  );
}
