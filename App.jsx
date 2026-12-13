import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, MotionConfig, animate, useScroll, useTransform, useMotionValueEvent } from "framer-motion";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { Layers, Hash, Sparkles, Scissors, Send, Plus, Trash2, Eye, RotateCcw, Check, Download, ChevronRight, Palette } from "lucide-react";

/* ==================== PENGATURAN HARGA, KONTAK & BRAND ==================== */
const WA_NUMBER = "6285831896537";
const WA_LABEL = "+62 858-3189-6537";
const IG = "@bagus.swid";
const MIN_ORDER = 6;
const XXL_EXTRA = 15000;
const LONG_EXTRA = 20000;
const SIZES = ["S", "M", "L", "XL", "XXL"];
const DEFAULT_PLAYER = { name: "PRATAMA", no: "10" };

/* Pengaturan Sponsor (bisa diubah sesuai kebutuhan) */
const SPONSOR_MAIN = "APEX ENERGY";
const SPONSOR_SLEEVE = "VORTEX";

const SERIES = [
  { id: 1, name: "Royal Azure", edition: "Signature Home", base: "#1746A2", panel: "#38BDF8", trim: "#FACC15", ink: "#FFFFFF", price: 185000 },
  { id: 2, name: "Obsidian Slate", edition: "Pro Kit", base: "#111318", panel: "#334155", trim: "#E2E8F0", ink: "#F8FAFC", price: 195000 },
  { id: 3, name: "Arctic Ice", edition: "Clean White Kit", base: "#F8FAFC", panel: "#1746A2", trim: "#38BDF8", ink: "#0F172A", price: 185000 },
  { id: 4, name: "Electric Sky", edition: "Training Series", base: "#0284C7", panel: "#0F172A", trim: "#FACC15", ink: "#FFFFFF", price: 170000 },
];

const label = (s) => (s.id === 0 ? `Custom Edition — ${s.name}` : `Series 0${s.id} — ${s.name} (${s.edition})`);
const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");

const APPLE_SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Plus Jakarta Sans", sans-serif';
const SPORT_DISPLAY = '"Space Grotesk", "Plus Jakarta Sans", sans-serif';

/* ==================== LOGO SVG BAGUS ==================== */
function BagusLogoSVG({ className = "h-5 w-5", accent = "#FACC15" }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <path d="M6 8H24L30 14L24 20H6V8Z" fill="currentColor" />
      <path d="M6 20H26L33 26L26 32H6V20Z" fill="currentColor" fillOpacity="0.85" />
      <path d="M27 8H34L28 32H21L27 8Z" fill={accent} />
    </svg>
  );
}

function BagusMark({ className = "text-base", accent = "#FACC15" }) {
  return (
    <span className={`inline-flex items-center gap-2 font-black tracking-tight ${className}`} style={{ fontFamily: SPORT_DISPLAY }}>
      <BagusLogoSVG className="h-5 w-5 shrink-0" accent={accent} />
      <span>BAGUS</span>
    </span>
  );
}

/* ==================== GENERATOR TEKSTUR KAIN, LOGO, SPONSOR & NNS ==================== */
function makeFabricBump() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#808080";
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#686868";
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      g.beginPath();
      g.arc(x + (y % 8 ? 0 : 2), y, 1.1, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(28, 28);
  return t;
}

/* Menggambar motif sublimasi depan & sponsor */
function drawFrontTexture(canvas, s) {
  const g = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  // Warna dasar
  g.fillStyle = s.base;
  g.fillRect(0, 0, W, H);

  // Motif geometris sublimasi halus
  g.save();
  g.fillStyle = s.panel;
  g.globalAlpha = 0.28;
  g.beginPath();
  g.moveTo(0, H * 0.18);
  g.lineTo(W, H * 0.42);
  g.lineTo(W, H * 0.72);
  g.lineTo(0, H * 0.48);
  g.closePath();
  g.fill();

  g.globalAlpha = 0.14;
  g.beginPath();
  g.moveTo(W, H * 0.1);
  g.lineTo(0, H * 0.55);
  g.lineTo(0, H * 0.85);
  g.lineTo(W, H * 0.4);
  g.closePath();
  g.fill();
  g.restore();

  // Garis trim vertikal samping
  g.fillStyle = s.trim;
  g.fillRect(0, 0, 34, H);
  g.fillRect(W - 34, 0, 34, H);

  // Crest / Logo Tim di dada kiri (sisi kanan viewer: x ~ 660)
  const cx = 665;
  const cy = 330;
  g.save();
  g.beginPath();
  g.arc(cx, cy, 46, 0, Math.PI * 2);
  g.fillStyle = s.panel;
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = s.trim;
  g.stroke();

  g.fillStyle = s.ink;
  g.font = `900 22px ${SPORT_DISPLAY}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("FC", cx, cy + 2);
  g.restore();

  // Logo Apparel BAGUS di dada kanan (sisi kiri viewer: x ~ 355)
  g.save();
  g.translate(325, 305);
  g.fillStyle = s.ink;
  g.beginPath();
  g.moveTo(0, 0); g.lineTo(36, 0); g.lineTo(44, 10); g.lineTo(36, 20); g.lineTo(0, 20);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(0, 22); g.lineTo(40, 22); g.lineTo(48, 32); g.lineTo(40, 42); g.lineTo(0, 42);
  g.closePath();
  g.fill();
  g.fillStyle = s.trim;
  g.beginPath();
  g.moveTo(42, 0); g.lineTo(54, 0); g.lineTo(44, 42); g.lineTo(32, 42);
  g.closePath();
  g.fill();

  g.fillStyle = s.ink;
  g.font = `900 18px ${SPORT_DISPLAY}`;
  g.textAlign = "center";
  g.fillText("BAGUS", 26, 62);
  g.restore();

  // Sponsor Utama di Tengah Dada
  g.save();
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = s.trim;
  g.beginPath();
  g.moveTo(W / 2, 435);
  g.lineTo(W / 2 + 22, 457);
  g.lineTo(W / 2, 479);
  g.lineTo(W / 2 - 22, 457);
  g.closePath();
  g.fill();

  g.fillStyle = s.ink;
  g.font = `900 54px ${SPORT_DISPLAY}`;
  g.fillText(SPONSOR_MAIN, W / 2, 525, 620);

  g.fillStyle = s.trim;
  g.font = `700 18px ${APPLE_SANS}`;
  g.fillText("OFFICIAL PERFORMANCE PARTNER", W / 2, 566, 520);
  g.restore();
}

/* Menggambar punggung jersey + Nama & Nomor Pemain */
function drawBackTexture(canvas, s, player = DEFAULT_PLAYER) {
  const g = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  g.fillStyle = s.base;
  g.fillRect(0, 0, W, H);

  // Motif sublimasi halus di punggung
  g.save();
  g.fillStyle = s.panel;
  g.globalAlpha = 0.22;
  g.beginPath();
  g.moveTo(0, H * 0.25);
  g.lineTo(W, H * 0.5);
  g.lineTo(W, H * 0.85);
  g.lineTo(0, H * 0.6);
  g.closePath();
  g.fill();
  g.restore();

  // List trim samping
  g.fillStyle = s.trim;
  g.fillRect(0, 0, 34, H);
  g.fillRect(W - 34, 0, 34, H);

  // Logo kecil di tengkuk belakang
  g.fillStyle = s.trim;
  g.font = `900 22px ${SPORT_DISPLAY}`;
  g.textAlign = "center";
  g.fillText("/// BAGUS", W / 2, 165);

  // Nama & Nomor Punggung
  const name = (player?.name || "").trim() || DEFAULT_PLAYER.name;
  const no = (player?.no || "").trim() || DEFAULT_PLAYER.no;

  g.lineJoin = "round";
  g.textBaseline = "middle";

  // Nama Punggung
  const nameSize = name.length > 10 ? 64 : 82;
  g.font = `900 ${nameSize}px ${SPORT_DISPLAY}`;
  g.fillStyle = s.ink;
  g.fillText(name, W / 2, 275, 660);

  // Nomor Punggung
  g.font = `900 340px ${SPORT_DISPLAY}`;
  g.lineWidth = 10;
  g.strokeStyle = s.panel;
  g.strokeText(no, W / 2, 540, 680);
  g.fillStyle = s.ink;
  g.fillText(no, W / 2, 540, 680);

  // Sponsor Bawah Punggung
  g.fillStyle = s.trim;
  g.font = `800 32px ${SPORT_DISPLAY}`;
  g.fillText(SPONSOR_SLEEVE + " PRO", W / 2, 825, 500);
  g.fillStyle = s.ink;
  g.globalAlpha = 0.75;
  g.font = `600 18px ${APPLE_SANS}`;
  g.fillText(IG.toUpperCase(), W / 2, 865);
  g.globalAlpha = 1;
}

/* Tekstur Celana (Logo BAGUS & Nomor Paha) */
function drawShortsTexture(canvas, s, player = DEFAULT_PLAYER) {
  const g = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  g.fillStyle = s.base;
  g.fillRect(0, 0, W, H);

  // Panel & trim samping celana
  g.fillStyle = s.panel;
  g.fillRect(0, 0, 75, H);
  g.fillRect(W - 75, 0, 75, H);
  g.fillStyle = s.trim;
  g.fillRect(75, 0, 18, H);
  g.fillRect(W - 93, 0, 18, H);
  g.fillRect(0, H - 36, W, 36);

  // Logo BAGUS di paha kiri & Nomor di paha kanan
  const no = (player?.no || "").trim() || DEFAULT_PLAYER.no;
  g.textAlign = "center";
  g.textBaseline = "middle";

  g.fillStyle = s.trim;
  g.font = `900 34px ${SPORT_DISPLAY}`;
  g.fillText("/// BAGUS", W * 0.28, H * 0.65);

  g.fillStyle = s.ink;
  g.font = `900 72px ${SPORT_DISPLAY}`;
  g.fillText(no, W * 0.72, H * 0.64);
}

/* ==================== MODEL 3D PROCEDURAL (HALUS, TANPA BOLONG, KERAH V-NECK RAPI) ==================== */
function buildTorsoGeometry(isFront = true) {
  // Membangun mesh badan jersey melengkung 3D yang mulus & tertutup rapat di sisi samping
  const segX = 48;
  const segY = 56;
  const geo = new THREE.PlaneGeometry(1.16, 1.54, segX, segY);
  const pos = geo.attributes.position;
  const dir = isFront ? 1 : -1;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / 0.58; // -1 .. 1
    const ny = (y + 0.77) / 1.54; // 0 (bawah) .. 1 (bahu atas)

    // Lebar tubuh ergonomis (pinggang sedikit ramping, dada bidang, bahu pas)
    let widthScale = 0.92 + 0.08 * Math.sin(ny * Math.PI * 0.85);
    if (ny > 0.68) {
      // Meruncing halus ke arah bahu atas
      const t = (ny - 0.68) / 0.32;
      widthScale *= 1 - 0.16 * t * t;
    }

    // Potongan kerah V-neck di depan, kerah bulat tinggi di belakang
    let finalY = y;
    if (ny > 0.76 && Math.abs(nx) < 0.36) {
      const neckT = 1 - Math.abs(nx) / 0.36; // 1 di tengah leher, 0 di tepi kerah
      const drop = isFront ? 0.21 * Math.pow(neckT, 1.35) : 0.06 * Math.pow(neckT, 1.8);
      finalY -= drop * ((ny - 0.76) / 0.24);
    }

    // Ketebalan/kedalaman dada & punggung (elips 3D penuh sampai bertemu tepat di z=0 agar 0% bolong!)
    const clampedNx = THREE.MathUtils.clamp(nx, -1, 1);
    const depthProfile = Math.sqrt(Math.max(0, 1 - clampedNx * clampedNx));
    const chestBulge = isFront ? 0.26 * (0.78 + 0.22 * Math.sin(ny * Math.PI)) : 0.24 * (0.8 + 0.2 * Math.sin(ny * Math.PI));

    // Lipatan kain alami yang lembut
    const drape = Math.sin(nx * 9 + ny * 5) * 0.004 * (1 - ny * 0.5);

    const finalX = x * widthScale;
    const finalZ = dir * (depthProfile * chestBulge + drape);

    pos.setXYZ(i, finalX, finalY, finalZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildSleeveGeometry() {
  // Lengan raglan silinder mulus yang menyatu masuk ke dalam rongga bahu (tanpa celah)
  const geo = new THREE.CylinderGeometry(0.175, 0.225, 0.58, 36, 16, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Sedikit pipih depan-belakang mengikuti anatomi lengan
    pos.setXYZ(i, x * 0.96, y, z * 1.08);
  }
  geo.computeVertexNormals();
  return geo;
}

function Kit3DModel({ series, previewPlayer, viewTarget, onLoaded }) {
  const rootRef = useRef();
  const frontGroup = useRef();
  const backGroup = useRef();
  const shortsGroup = useRef();
  const spin = useRef(0);

  useEffect(() => {
    onLoaded && onLoaded();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Geometri mulus
  const frontGeo = useMemo(() => buildTorsoGeometry(true), []);
  const backGeo = useMemo(() => buildTorsoGeometry(false), []);
  const sleeveGeo = useMemo(() => buildSleeveGeometry(), []);
  const bumpMap = useMemo(() => makeFabricBump(), []);

  // Kanvas tekstur dinamis
  const frontTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1280;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

  const backTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1280;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

  const shortsTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

  // Update tekstur saat seri atau nama/nomor berubah
  useEffect(() => {
    drawFrontTexture(frontTex.image, series);
    frontTex.needsUpdate = true;
    drawBackTexture(backTex.image, series, previewPlayer);
    backTex.needsUpdate = true;
    drawShortsTexture(shortsTex.image, series, previewPlayer);
    shortsTex.needsUpdate = true;
  }, [series, previewPlayer, frontTex, backTex, shortsTex]);

  // Putaran halus 360° saat ganti seri warna
  useEffect(() => {
    spin.current = -Math.PI * 2;
  }, [series.id, series.base, series.panel, series.trim]);

  // Material PBR kain dry-fit
  const frontMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: frontTex, bumpMap, bumpScale: 0.008, roughness: 0.72, metalness: 0.05, side: THREE.DoubleSide }),
    [frontTex, bumpMap]
  );
  const backMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: backTex, bumpMap, bumpScale: 0.008, roughness: 0.72, metalness: 0.05, side: THREE.DoubleSide }),
    [backTex, bumpMap]
  );
  const panelMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: series.panel, bumpMap, bumpScale: 0.008, roughness: 0.74, metalness: 0.04, side: THREE.DoubleSide }),
    [series.panel, bumpMap]
  );
  const trimMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: series.trim, roughness: 0.65, metalness: 0.08, side: THREE.DoubleSide }),
    [series.trim]
  );
  const shortsMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: shortsTex, bumpMap, bumpScale: 0.008, roughness: 0.75, metalness: 0.04, side: THREE.DoubleSide }),
    [shortsTex, bumpMap]
  );

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    const k = 1 - Math.exp(-7 * d);

    // Transisi spin ganti seri
    spin.current = THREE.MathUtils.damp(spin.current, 0, 6, d);
    if (rootRef.current) rootRef.current.rotation.y = spin.current;

    // Transisi fokus smooth antara Depan, Belakang, dan Celana di mode 3D Preview
    const isShorts = viewTarget === "shorts";
    if (frontGroup.current && backGroup.current && shortsGroup.current) {
      // Jersey naik sedikit & mengecil halus saat fokus ke celana, atau penuh saat fokus ke jersey
      const jerseyScale = isShorts ? 0.68 : 1.0;
      const jerseyY = isShorts ? 0.58 : 0.06;
      frontGroup.current.scale.lerp(new THREE.Vector3(jerseyScale, jerseyScale, jerseyScale), k);
      backGroup.current.scale.lerp(new THREE.Vector3(jerseyScale, jerseyScale, jerseyScale), k);
      frontGroup.current.position.y = THREE.MathUtils.lerp(frontGroup.current.position.y, jerseyY, k);
      backGroup.current.position.y = THREE.MathUtils.lerp(backGroup.current.position.y, jerseyY, k);

      // Celana muncul penuh & terpusat saat tombol "Celana" aktif, tersembunyi rapi saat di Hero/Spek/Depan/Belakang
      const shortsScale = isShorts ? 1.05 : 0.001;
      const shortsY = isShorts ? -0.35 : -1.1;
      shortsGroup.current.scale.lerp(new THREE.Vector3(shortsScale, shortsScale, shortsScale), k);
      shortsGroup.current.position.y = THREE.MathUtils.lerp(shortsGroup.current.position.y, shortsY, k);
      shortsGroup.current.visible = shortsGroup.current.scale.x > 0.02;
    }
  });

  // Komponen satu set jersey utuh (dipakai untuk mesh utama)
  const JerseyMesh = () => (
    <group>
      {/* Badan Depan & Belakang (tersambung rapat di z=0) */}
      <mesh geometry={frontGeo} material={frontMat} castShadow receiveShadow />
      <mesh geometry={backGeo} material={backMat} castShadow receiveShadow />

      {/* Penutup bahu atas agar 100% tertutup dari sudut atas */}
      <mesh position={[0, 0.74, 0]} rotation={[Math.PI / 2, 0, 0]} material={panelMat}>
        <cylinderGeometry args={[0.23, 0.23, 0.94, 24, 1, false, 0, Math.PI]} />
      </mesh>

      {/* Kerah V-Neck Ribbed Rapi & Halus */}
      <group position={[0, 0.69, 0.03]}>
        {/* Kerah belakang melingkar */}
        <mesh position={[0, 0.04, -0.04]} rotation={[0.35, 0, 0]} material={trimMat}>
          <torusGeometry args={[0.185, 0.024, 16, 40, Math.PI * 1.15]} />
        </mesh>
        {/* Rib V-Neck Kiri & Kanan menyilang rapi */}
        <mesh position={[-0.085, -0.045, 0.135]} rotation={[0.28, -0.25, -0.52]} material={trimMat}>
          <boxGeometry args={[0.042, 0.24, 0.028]} />
        </mesh>
        <mesh position={[0.085, -0.045, 0.135]} rotation={[0.28, 0.25, 0.52]} material={trimMat}>
          <boxGeometry args={[0.042, 0.24, 0.028]} />
        </mesh>
        {/* Lis dalam kerah */}
        <mesh position={[0, -0.115, 0.145]} rotation={[0.22, 0, 0]} material={panelMat}>
          <boxGeometry args={[0.065, 0.05, 0.022]} />
        </mesh>
      </group>

      {/* Lengan Kiri (dengan manset trim + sponsor lengan) */}
      <group position={[-0.63, 0.45, 0]} rotation={[0, 0, 0.64]}>
        <mesh geometry={sleeveGeo} material={panelMat} castShadow />
        {/* Manset ujung lengan */}
        <mesh position={[0, -0.285, 0]} material={trimMat}>
          <cylinderGeometry args={[0.178, 0.178, 0.042, 36]} />
        </mesh>
      </group>

      {/* Lengan Kanan (dengan manset trim) */}
      <group position={[0.63, 0.45, 0]} rotation={[0, 0, -0.64]}>
        <mesh geometry={sleeveGeo} material={panelMat} castShadow />
        <mesh position={[0, -0.285, 0]} material={trimMat}>
          <cylinderGeometry args={[0.178, 0.178, 0.042, 36]} />
        </mesh>
      </group>

      {/* Hem / Jahitan bawah jersey */}
      <mesh position={[0, -0.765, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.0, 0.43, 1]} material={trimMat}>
        <torusGeometry args={[0.535, 0.012, 12, 48]} />
      </mesh>
    </group>
  );

  return (
    <group ref={rootRef}>
      {/* Grup Jersey Utama */}
      <group ref={frontGroup}>
        <JerseyMesh />
      </group>
      <group ref={backGroup} />

      {/* Grup Celana + Kaos Kaki (Tampil mulus saat memilih mode "Celana" di 3D Preview) */}
      <group ref={shortsGroup} visible={false}>
        {/* Pinggang / Waistband Elastis */}
        <mesh position={[0, 0.42, 0]} scale={[1.08, 1, 0.68]} material={trimMat} castShadow>
          <cylinderGeometry args={[0.42, 0.43, 0.11, 36]} />
        </mesh>
        {/* Panggul Celana */}
        <mesh position={[0, 0.25, 0]} scale={[1.08, 1, 0.7]} material={shortsMat} castShadow>
          <cylinderGeometry args={[0.43, 0.46, 0.26, 36]} />
        </mesh>
        {/* Paha Kanan (Tampak dari depan sisi kiri) */}
        <group position={[-0.24, -0.08, 0]} rotation={[0, 0, -0.06]}>
          <mesh material={shortsMat} castShadow>
            <cylinderGeometry args={[0.24, 0.255, 0.52, 32]} />
          </mesh>
          <mesh position={[0, -0.26, 0]} material={trimMat}>
            <cylinderGeometry args={[0.257, 0.257, 0.032, 32]} />
          </mesh>
        </group>
        {/* Paha Kiri */}
        <group position={[0.24, -0.08, 0]} rotation={[0, 0, 0.06]}>
          <mesh material={shortsMat} castShadow>
            <cylinderGeometry args={[0.24, 0.255, 0.52, 32]} />
          </mesh>
          <mesh position={[0, -0.26, 0]} material={trimMat}>
            <cylinderGeometry args={[0.257, 0.257, 0.032, 32]} />
          </mesh>
        </group>

        {/* Kaos Kaki / Gaiter Sepasang di bawah celana */}
        {[-0.24, 0.24].map((xPos, idx) => (
          <group key={idx} position={[xPos, -0.68, 0]}>
            <mesh material={panelMat}>
              <cylinderGeometry args={[0.095, 0.075, 0.46, 24]} />
            </mesh>
            <mesh position={[0, 0.2, 0]} material={trimMat}>
              <cylinderGeometry args={[0.098, 0.098, 0.05, 24]} />
            </mesh>
            <mesh position={[0, -0.22, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={panelMat}>
              <capsuleGeometry args={[0.072, 0.14, 12, 20]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/* ==================== RIG KAMERA ==================== */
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
    let theta,
      phi = Math.PI / 2,
      r = wide ? 4.4 : 6.4;
    if (mode === "hero") {
      theta = Math.sin(clock.elapsedTime * 0.45) * 0.55 + mouse.current[0] * 0.3;
      phi += mouse.current[1] * 0.15;
      r = wide ? 5.2 : 6.8;
    } else if (mode === "tech") {
      const el = document.getElementById("tech").getBoundingClientRect();
      theta = 0.2 + THREE.MathUtils.clamp(-el.top / el.height, 0, 1) * 2.2;
      r = wide ? 3.2 : 4.6;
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
const sideOf = (a) => {
  const x = Math.abs(a);
  return x < 0.79 ? "Depan" : x > 2.36 ? "Belakang" : a > 0 ? "Samping Kiri" : "Samping Kanan";
};
const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

const Reveal = ({ children, className = "", delay = 0 }) => (
  <motion.div initial="hide" whileInView="show" viewport={{ once: true, amount: 0.2 }} className={`overflow-hidden pb-1 ${className}`}>
    <motion.div variants={{ hide: { y: "100%", opacity: 0 }, show: { y: 0, opacity: 1 } }} transition={{ delay, duration: 0.75, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.div>
  </motion.div>
);
const Title = ({ children, className = "text-5xl md:text-7xl" }) => (
  <Reveal>
    <h2 style={{ fontFamily: APPLE_SANS }} className={`font-bold tracking-[-0.035em] leading-[1.05] ${className}`}>
      {children}
    </h2>
  </Reveal>
);

function Preloader({ onDone, ready }) {
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const a = animate(0, 100, { duration: 3.2, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setN(Math.round(v)), onComplete: () => setDone(true) });
    return () => a.stop();
  }, []);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(onDone, ready ? 350 : 4000);
    return () => clearTimeout(t);
  }, [done, ready, onDone]);

  const status = n < 35 ? "Memuat model 3D" : n < 75 ? "Menyiapkan tekstur kain" : n < 100 ? "Hampir siap" : "Siap ditampilkan";
  return (
    <motion.div className="fixed inset-0 z-[100] select-none overflow-hidden" exit={{ opacity: 1, transition: { duration: 0.9 } }}>
      {["top-0", "bottom-0"].map((pos, i) => (
        <motion.div key={pos} exit={{ y: i ? "100%" : "-100%" }} transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1] }} className={`absolute inset-x-0 h-1/2 bg-[#0B1120] ${pos}`} />
      ))}
      <motion.div exit={{ opacity: 0, scale: 1.06 }} transition={{ duration: 0.5 }} className="absolute inset-0 flex flex-col justify-between p-5 text-white sm:p-10">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-50" style={{ background: "radial-gradient(circle, #1746A2 0%, transparent 70%)" }} />
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="relative flex items-start justify-between text-[10px] font-medium tracking-[0.2em] text-slate-400 sm:text-xs">
          <BagusMark className="text-base text-white sm:text-lg" />
          <span className="text-right leading-relaxed">
            CUSTOM JERSEY
            <br />
            SERIES '26
          </span>
        </motion.div>
        <div className="relative flex flex-col items-center justify-center overflow-hidden px-4 pb-2">
          <motion.div initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 1.0, delay: 0.1, ease: [0.16, 1, 0.3, 1] }} className="flex items-center gap-4">
            <BagusLogoSVG className="h-14 w-14 text-white sm:h-24 sm:w-24" />
            <span style={{ fontFamily: SPORT_DISPLAY }} className="text-center text-[18vw] font-black leading-[0.9] sm:text-[10vw]">
              BAGUS
            </span>
          </motion.div>
        </div>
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
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="px-2 text-center text-[10px] font-semibold tracking-[0.3em] text-[#38BDF8] sm:text-xs">
            BUILD ATHLETIC GEAR UNMATCHED STYLE
          </motion.p>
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
      <motion.nav
        animate={{ scale: small ? 0.94 : 1, opacity: small ? 0.75 : 1 }}
        className={`flex items-center gap-0.5 whitespace-nowrap rounded-full border p-1 text-[11px] backdrop-blur-2xl transition-colors duration-500 sm:gap-1 sm:p-1.5 sm:text-sm ${
          isLight ? "border-black/10 bg-white/75 text-[#1D1D1F] shadow-[0_8px_30px_rgba(0,0,0,0.08)]" : "border-white/15 bg-[#0B1120]/75 text-white shadow-[0_8px_30px_rgba(0,0,0,0.3)]"
        }`}
      >
        <span className="hidden px-2.5 sm:block">
          <BagusMark />
        </span>
        <span className="px-2 sm:hidden">
          <BagusLogoSVG className="h-4 w-4" />
        </span>
        {[
          ["hero", "Overview", "Home"],
          ["tech", "Spesifikasi", "Spek"],
          ["catalog", "3D Preview", "3D"],
        ].map(([id, t, short]) => (
          <button key={id} onClick={() => go(id)} className="relative rounded-full px-2.5 py-2 font-medium sm:px-4">
            {mode === id && <motion.span layoutId="liquidNavPill" transition={{ type: "spring", stiffness: 400, damping: 30 }} className={`absolute inset-0 rounded-full ${isLight ? "bg-black/[0.06]" : "bg-white/15"}`} />}
            <span className="relative">
              <span className="sm:hidden">{short}</span>
              <span className="hidden sm:inline">{t}</span>
            </span>
          </button>
        ))}
        <button onClick={() => go("order")} className="rounded-full bg-[#1746A2] px-3.5 py-2 font-semibold text-white hover:bg-[#1E56C5]">
          Pesan<span className="hidden sm:inline"> Sekarang</span>
        </button>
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
  [Scissors, "Kerah V-Neck Ergonomis", "Potongan kerah V-Neck crossover dan jahitan bahu mulus tanpa celah untuk kenyamanan gerak.", "04 • ERGONOMIC STITCH PATTERNS"],
];
function TechCard({ item: [Icon, title, text, spec], index }) {
  const ref = useRef();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1]);
  return (
    <div ref={ref} className="flex h-dvh items-end px-4 pb-6 md:items-center md:px-16 md:pb-8">
      <motion.article style={{ scale }} className="w-full max-w-md rounded-[32px] border border-white/60 bg-white/70 p-6 text-[#1D1D1F] shadow-[0_30px_80px_rgba(0,0,0,0.08)] backdrop-blur-2xl sm:p-8">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1746A2]/10 text-[#1746A2]">
            <Icon size={22} />
          </div>
          <span className="text-xs font-semibold tracking-wider text-slate-400">
            0{index + 1} / 0{TECH.length}
          </span>
        </div>
        <Title className="text-3xl sm:text-4xl md:text-5xl">{title}</Title>
        <Reveal delay={0.1}>
          <p className="mt-3 text-sm leading-relaxed text-[#6E6E73] sm:text-base">{text}</p>
        </Reveal>
        <Reveal delay={0.2}>
          <p className="mt-5 inline-block rounded-full bg-[#F5F5F7] px-3.5 py-1.5 text-xs font-semibold text-[#1746A2]">{spec}</p>
        </Reveal>
      </motion.article>
    </div>
  );
}

/* ==================== LEMBAR PESANAN PDF ==================== */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function openPDF({ team, active, list, recap, total, subtotal, discount, price }) {
  const code = "BGS-" + Date.now().toString(36).toUpperCase().slice(-6);
  const date = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const rows = list
    .map((p, i) => `<tr><td>${i + 1}</td><td><b>${esc(p.name)}</b></td><td class="n">${esc(p.no)}</td><td>${p.size}</td><td>${p.long ? "Panjang" : "Pendek"}</td></tr>`)
    .join("");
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
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
}

/* ==================== ROSTER TIM ==================== */
const SAMPLE = [
  ["ANDI", "01", "L"],
  ["BIMA", "04", "M"],
  ["CAHYO", "07", "L"],
  ["DIMAS", "09", "XL"],
  ["EKO", "10", "M"],
  ["FAJAR", "11", "L"],
];
const cleanName = (v) => v.toUpperCase().slice(0, 14);
const cleanNo = (v) => v.replace(/\D/g, "").slice(0, 2);
const field = "min-h-11 min-w-0 rounded-2xl border border-black/10 bg-[#F5F5F7] px-3.5 text-base text-[#1D1D1F] placeholder:text-slate-400 focus:border-[#1746A2] focus:bg-white focus:outline-none sm:text-sm";
const blank = { name: "", no: "", size: "M", long: false };

const SizePills = ({ value, onChange }) => (
  <div className="flex gap-1.5">
    {SIZES.map((s) => (
      <button
        key={s}
        type="button"
        onClick={() => onChange(s)}
        aria-pressed={value === s}
        className={`min-h-10 flex-1 rounded-full px-2 text-xs font-semibold transition sm:text-sm ${value === s ? "bg-[#1746A2] text-white shadow-sm" : "bg-[#F5F5F7] text-[#1D1D1F] hover:bg-slate-200/80"}`}
      >
        {s}
      </button>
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

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("bagus-roster") || "null");
      if (s) {
        setList(s.list || []);
        setTeam(s.team || "");
        uid.current = Math.max(0, ...(s.list || []).map((p) => p.id));
      }
    } catch {}
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (loaded.current)
      try {
        localStorage.setItem("bagus-roster", JSON.stringify({ list, team }));
      } catch {}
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
  const recap = SIZES.map((s) => [s, list.filter((p) => p.size === s).length])
    .filter(([, n]) => n)
    .map(([s, n]) => `${s}: ${n}`)
    .join(", ");
  const subtotal = list.reduce((t, p) => t + active.price + (p.size === "XXL" ? XXL_EXTRA : 0) + (p.long ? LONG_EXTRA : 0), 0);
  const price = Math.round(subtotal * (total >= 24 ? 0.9 : total >= 12 ? 0.95 : 1));
  const complete = list.every((p) => p.name.trim() && p.no);
  const nos = list.map((p) => p.no);
  const dupes = [...new Set(nos.filter((n, i) => n && nos.indexOf(n) !== i))];
  const ready = total >= MIN_ORDER && complete && dupes.length === 0;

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
          <button
            type="button"
            onClick={() => onJumpToBack(previewPlayer)}
            className="flex min-h-11 items-center gap-2 rounded-full border border-black/10 bg-white px-4 text-xs font-semibold shadow-sm hover:border-[#1746A2] hover:text-[#1746A2] sm:text-sm"
          >
            <Eye size={16} /> Lihat Punggung ({previewPlayer.name} #{previewPlayer.no})
          </button>
        </div>
        <Reveal>
          <p className="text-sm text-[#6E6E73] sm:text-base">
            Minimal pemesanan {MIN_ORDER} pcs. XXL +{rupiah(XXL_EXTRA)}, lengan panjang +{rupiah(LONG_EXTRA)}. Diskon otomatis 5% (≥12 pcs) dan 10% (≥24 pcs).
          </p>
        </Reveal>
        <input className={`${field} w-full bg-white shadow-sm`} placeholder="Nama tim atau klub Anda" aria-label="Nama tim" value={team} onChange={(e) => setTeam(e.target.value)} />

        <div className="space-y-4 rounded-[28px] border border-black/[0.06] bg-white p-5 shadow-[0_12px_36px_rgba(0,0,0,0.04)] sm:p-6" onKeyDown={(e) => e.key === "Enter" && e.target.tagName === "INPUT" && add()}>
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-[#6E6E73]">
            <span>Ketik nama dan nomor, otomatis tampil di punggung jersey 3D</span>
            {(previewPlayer.name !== DEFAULT_PLAYER.name || previewPlayer.no !== DEFAULT_PLAYER.no) && (
              <button type="button" onClick={() => onPreview(DEFAULT_PLAYER)} className="flex items-center gap-1 font-semibold text-[#1746A2] hover:underline">
                <RotateCcw size={12} /> Reset Preview
              </button>
            )}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_80px] gap-2.5 sm:grid-cols-[minmax(0,1fr)_92px]">
            <input
              className={field}
              placeholder="NAMA PUNGGUNG"
              aria-label="Nama punggung"
              value={draft.name}
              onChange={(e) => {
                const v = cleanName(e.target.value);
                setDraft({ ...draft, name: v });
                preview(v, draft.no);
              }}
            />
            <input
              className={`${field} text-center font-bold`}
              placeholder="00"
              aria-label="Nomor punggung"
              inputMode="numeric"
              value={draft.no}
              onChange={(e) => {
                const v = cleanNo(e.target.value);
                setDraft({ ...draft, no: v });
                preview(draft.name, v);
              }}
            />
          </div>
          <SizePills value={draft.size} onChange={(size) => setDraft({ ...draft, size })} />
          <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-[#1746A2]" checked={draft.long} onChange={(e) => setDraft({ ...draft, long: e.target.checked })} />
            <span>Lengan panjang (+{rupiah(LONG_EXTRA)})</span>
          </label>
          <button
            type="button"
            onClick={add}
            disabled={!draft.name.trim() || !draft.no}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1D1D1F] font-semibold text-white hover:bg-[#1746A2] disabled:opacity-30"
          >
            <Plus size={18} /> Tambah ke Daftar Roster
          </button>
        </div>

        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            className="min-h-10 text-sm font-semibold text-[#1746A2] hover:underline"
            onClick={() => {
              const a = SAMPLE.map(([name, no, size]) => withId({ name, no, size, long: false }));
              setList((l) => [...l, ...a]);
              preview(a[0].name, a[0].no);
            }}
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
            const on = previewPlayer.name === p.name && previewPlayer.no === p.no;
            return (
              <motion.div
                layout
                key={p.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className={`space-y-3 rounded-3xl border bg-white p-4 shadow-sm ${dupes.includes(p.no) ? "border-rose-400" : on ? "border-[#1746A2] ring-2 ring-[#1746A2]/15" : "border-black/[0.06]"}`}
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
                  <input aria-label="Nama" value={p.name} onChange={(e) => edit(p.id, { name: cleanName(e.target.value) })} className={`${field} flex-1 font-semibold`} />
                  <button
                    type="button"
                    aria-label={`Preview 3D ${p.name}`}
                    onClick={() => onJumpToBack({ name: p.name, no: p.no })}
                    className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-2xl border ${on ? "border-[#1746A2] bg-[#1746A2] text-white" : "border-black/10 bg-[#F5F5F7] text-[#1746A2]"}`}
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

        <div className="space-y-4 rounded-[28px] bg-[#1D1D1F] p-6 text-white shadow-[0_24px_60px_rgba(0,0,0,0.16)]" aria-live="polite">
          <div className="flex items-center gap-3.5 rounded-2xl bg-white/[0.07] p-3.5">
            <span className="h-10 w-10 shrink-0 rounded-xl border border-white/20" style={{ background: `linear-gradient(135deg, ${active.base} 50%, ${active.panel} 50%)` }} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{label(active)}</p>
              <p className="text-xs text-[#38BDF8]">{rupiah(active.price)} / pcs (harga dasar)</p>
            </div>
          </div>
          <div className="h-1.5 rounded-full bg-white/15">
            <motion.div animate={{ width: `${Math.min(100, (total / MIN_ORDER) * 100)}%` }} className="h-full rounded-full bg-[#38BDF8]" />
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">
                {total} / {MIN_ORDER} Pcs
                <span className="font-normal text-slate-400">
                  {total < MIN_ORDER ? ` — Tambah ${MIN_ORDER - total} pemain lagi` : dupes.length ? " — Ada nomor kembar" : complete ? " — Siap dikirim" : " — Lengkapi data"}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-400">{recap || "Belum ada pemain dipilih"}</p>
              {dupes.length > 0 && <p className="mt-1 text-xs font-semibold text-rose-400">⚠ Nomor kembar: {dupes.map((n) => "#" + n).join(", ")}</p>}
            </div>
            <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">{rupiah(price)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!ready}
            onClick={handlePDF}
            className="flex min-h-14 items-center justify-center gap-2 rounded-full border border-black/10 bg-white px-3 text-sm font-semibold shadow-sm hover:bg-slate-50 disabled:opacity-35 sm:text-base"
          >
            <Download size={18} /> Unduh PDF Roster
          </button>
          <a
            href={ready ? waHref : undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!ready}
            onClick={(e) => !ready && e.preventDefault()}
            className={`flex min-h-14 items-center justify-center gap-2 rounded-full bg-[#1746A2] px-3 text-sm font-semibold text-white shadow-lg shadow-[#1746A2]/25 hover:bg-[#1E56C5] sm:text-base ${
              ready ? "" : "pointer-events-none opacity-35"
            }`}
          >
            <Send size={18} /> Kirim ke WhatsApp
          </a>
        </div>
        {!ready && total > 0 && <p className="text-center text-xs text-[#6E6E73]">Tombol aktif setelah minimal {MIN_ORDER} pemain, data lengkap, dan tanpa nomor kembar.</p>}
        {pdfNotice && (
          <p className="flex items-center justify-center gap-1.5 text-center text-xs font-medium text-[#1746A2]">
            <Check size={14} /> Lembar PDF dibuka. Simpan sebagai PDF, lalu lampirkan di chat WhatsApp.
          </p>
        )}
      </div>
    </section>
  );
}

/* ==================== APP ==================== */
export default function App() {
  const [active, setActive] = useState(SERIES[0]);
  const [previewPlayer, setPreviewPlayer] = useState(DEFAULT_PLAYER);
  const [modelReady, setModelReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("hero");
  const [viewTarget, setViewTarget] = useState("front"); // "front" | "back" | "shorts"
  const [stage, setStage] = useState(null);
  const [auto, setAuto] = useState(false);
  const [side, setSide] = useState("Depan");
  const [touched, setTouched] = useState(false);
  const [showCustomColor, setShowCustomColor] = useState(false);

  const goal = useRef(0);
  const mouse = useRef([0, 0]);
  const isLight = mode === "tech" || mode === "order";

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:ital,wght@0,700;1,700&display=swap";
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

  useEffect(() => {
    document.body.style.overflow = loading ? "hidden" : "";
  }, [loading]);

  // Saat keluar dari section 3D Preview, kembalikan fokus ke jersey saja
  useEffect(() => {
    if (mode === "catalog" && goal.current === null) {
      goal.current = 0;
    } else if (mode !== "catalog") {
      setAuto(false);
      setViewTarget("front");
    }
  }, [mode]);

  useEffect(() => {
    if (!stage) return;
    const apply = () => {
      if (stage.style.touchAction !== "pan-y") stage.style.touchAction = "pan-y";
    };
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(stage, { attributes: true, attributeFilter: ["style"] });
    return () => mo.disconnect();
  }, [stage]);

  const setCatalogView = (target, angle) => {
    setAuto(false);
    setViewTarget(target);
    goal.current = angle;
  };

  const jumpToBack = (player) => {
    setPreviewPlayer(player);
    setAuto(false);
    setViewTarget("back");
    goal.current = Math.PI;
    go("catalog");
  };

  const updateCustomColor = (key, val) => {
    // Otomatis sesuaikan warna teks kontras jika warna dasar diubah
    let nextInk = active.ink;
    if (key === "base") {
      const hex = val.replace("#", "");
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      nextInk = lum > 0.62 ? "#0F172A" : "#FFFFFF";
    }
    setActive({
      ...active,
      id: 0,
      name: "Custom Team Kit",
      edition: "Bespoke",
      price: 195000,
      [key]: val,
      ink: nextInk,
    });
  };

  const btn = "min-h-10 rounded-full px-3.5 text-xs font-semibold backdrop-blur-md transition sm:min-h-11 sm:px-4 sm:text-sm";

  return (
    <MotionConfig reducedMotion="user">
      <main style={{ fontFamily: APPLE_SANS }} className={`overflow-x-clip transition-colors duration-500 ${isLight ? "bg-[#F5F5F7] text-[#1D1D1F]" : "bg-[#0B1120] text-white"}`}>
        <AnimatePresence>{loading && <Preloader onDone={() => setLoading(false)} ready={modelReady} />}</AnimatePresence>
        <Navbar mode={mode} isLight={isLight} />
        <Backdrop isLight={isLight} hero={mode === "hero"} />

        {/* CANVAS 3D */}
        <div className="pointer-events-none fixed inset-0 z-10">
          <Canvas style={{ pointerEvents: "none" }} frameloop={mode === "order" ? "never" : "always"} camera={{ position: [0, 0, 5.2], fov: 38 }} dpr={[1, 2]}>
            <ambientLight intensity={isLight ? 0.95 : 0.85} />
            <directionalLight position={[3, 5, 5]} intensity={1.45} />
            <directionalLight position={[-4, 2, -4]} intensity={1.7} color="#38BDF8" />
            <Suspense fallback={null}>
              <Kit3DModel series={active} previewPlayer={previewPlayer} viewTarget={mode === "catalog" ? viewTarget : "front"} onLoaded={() => setModelReady(true)} />
            </Suspense>
            <Environment resolution={128}>
              <Lightformer position={[0, 3, 4]} scale={[6, 2, 1]} />
            </Environment>
            <ContactShadows position={[0, -1.35, 0]} opacity={isLight ? 0.28 : 0.6} blur={2.4} scale={6} far={3} resolution={256} />
            {mode === "catalog" && stage && (
              <OrbitControls
                domElement={stage}
                enablePan={false}
                enableDamping
                dampingFactor={0.08}
                minDistance={2.6}
                maxDistance={8.5}
                minPolarAngle={1.05}
                maxPolarAngle={2.05}
                autoRotate={auto}
                onChange={(e) => setSide(sideOf(e.target.getAzimuthalAngle()))}
                onStart={() => {
                  goal.current = null;
                  setTouched(true);
                }}
              />
            )}
            <Rig mode={mode} goal={goal} mouse={mouse} />
          </Canvas>
        </div>

        {/* 1. HERO (Fokus Jersey Utama) */}
        <section id="hero" className="relative z-20 flex h-dvh flex-col items-center px-5 pt-20 text-center sm:pt-24">
          {!loading && (
            <>
              <Reveal>
                <BagusMark className="text-xl text-white" />
              </Reveal>
              <Reveal delay={0.08}>
                <h1 style={{ fontFamily: APPLE_SANS }} className="mt-3 bg-gradient-to-b from-white to-white/55 bg-clip-text pb-1 text-[13vw] font-bold leading-[1.02] tracking-[-0.04em] text-transparent sm:text-7xl md:text-[6.5vw]">
                  Wear the Best.
                </h1>
              </Reveal>
              <Reveal delay={0.16}>
                <p className="mt-2 text-base text-slate-300 sm:text-xl">Desain jersey. Putar 360°. Pesan untuk satu tim.</p>
              </Reveal>
              <Reveal delay={0.24}>
                <div className="mt-5 flex items-center gap-1 rounded-full border border-white/15 bg-[#0B1120]/70 p-1.5 shadow-[0_10px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl">
                  <button onClick={() => go("order")} className="min-h-11 rounded-full bg-white px-6 text-sm font-semibold text-[#0B1120] transition hover:bg-slate-200 sm:text-base">
                    Pesan Sekarang
                  </button>
                  <button onClick={() => go("catalog")} className="flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-white transition hover:bg-white/10 sm:text-base">
                    Lihat 3D <ChevronRight size={18} />
                  </button>
                </div>
              </Reveal>
              <Reveal delay={0.32}>
                <p className="mt-4 flex items-center gap-2 text-xs text-slate-300 sm:text-sm">
                  <span className="rounded-full bg-[#FACC15] px-3 py-1 font-bold text-[#0B1120]">Mulai {rupiah(Math.min(...SERIES.map((x) => x.price)))} / pcs</span>
                  Min. order {MIN_ORDER} pcs
                </p>
              </Reveal>
              {[
                ["left-[7vw]", "Full Sublimation"],
                ["right-[7vw]", "Custom Nama & Nomor"],
              ].map(([pos, t], i) => (
                <motion.span
                  key={t}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1 + i * 0.15 }}
                  className={`absolute bottom-[26%] hidden rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-sm font-medium text-white/90 backdrop-blur-xl md:block ${pos}`}
                >
                  {t}
                </motion.span>
              ))}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="pointer-events-none absolute inset-x-0 bottom-5 flex flex-col items-center gap-1 text-[11px] font-medium tracking-widest text-slate-400">
                SCROLL
                <motion.span animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.6 }} className="block h-6 w-px bg-gradient-to-b from-[#38BDF8] to-transparent" />
              </motion.div>
            </>
          )}
        </section>

        {/* 2. SPESIFIKASI */}
        <section id="tech" className="relative z-20">
          {TECH.map((t, i) => (
            <TechCard key={t[1]} item={t} index={i} />
          ))}
        </section>

        {/* 3. KATALOG 3D (Khusus 3 Mockup: Depan, Belakang, Celana + Custom Warna & NNS) */}
        <section id="catalog" className="relative z-20 h-[175vh] text-white">
          <div className="sticky top-0 flex h-dvh flex-col md:flex-row">
            <div ref={setStage} className="relative h-[58%] cursor-grab active:cursor-grabbing md:h-full md:flex-1">
              <div className="pointer-events-none absolute inset-x-0 top-16 flex flex-col items-center gap-1.5 md:top-20">
                <span className="rounded-full border border-white/15 bg-[#0B1120]/60 px-3.5 py-1 text-xs font-semibold backdrop-blur-xl">
                  {viewTarget === "shorts" ? "Setelan Celana & Gaiter" : `Jersey Tampak ${side}`}
                </span>
                {!touched && <span className="text-[11px] text-slate-300">Geser untuk memutar · cubit untuk zoom</span>}
              </div>

              {/* Tombol Navigasi 3 Mockup (Depan, Belakang, Celana) + Auto-Rotate */}
              <div className="absolute inset-x-0 bottom-2 flex flex-wrap justify-center gap-1.5 px-2 sm:bottom-4 sm:gap-2" onPointerDown={(e) => e.stopPropagation()}>
                <button
                  onClick={() => setCatalogView("front", 0)}
                  className={`${btn} ${viewTarget === "front" && !auto ? "bg-[#38BDF8] text-[#0B1120]" : "bg-white/95 text-[#1D1D1F] hover:bg-white"}`}
                >
                  Depan
                </button>
                <button
                  onClick={() => setCatalogView("back", Math.PI)}
                  className={`${btn} ${viewTarget === "back" && !auto ? "bg-[#38BDF8] text-[#0B1120]" : "bg-white/95 text-[#1D1D1F] hover:bg-white"}`}
                >
                  Belakang
                </button>
                <button
                  onClick={() => setCatalogView("shorts", 0)}
                  className={`${btn} ${viewTarget === "shorts" && !auto ? "bg-[#FACC15] text-[#0B1120]" : "bg-white/95 text-[#1D1D1F] hover:bg-white"}`}
                >
                  Celana
                </button>
                <button
                  onClick={() => {
                    goal.current = null;
                    setAuto(!auto);
                  }}
                  aria-pressed={auto}
                  className={`${btn} ${auto ? "bg-[#38BDF8] text-[#0B1120]" : "bg-white/20 text-white hover:bg-white/30"}`}
                >
                  360°
                </button>
              </div>
            </div>

            {/* Panel Kanan: Pilihan Seri + Custom Warna + Quick NNS */}
            <div className="flex flex-1 flex-col justify-center gap-2.5 overflow-y-auto p-3 md:w-[410px] md:flex-none md:p-8">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <Title className="text-xl text-white sm:text-2xl md:text-4xl">Custom 3D Kit.</Title>
                  <span className="mt-0.5 block text-[11px] font-medium text-[#38BDF8]">
                    Punggung: {previewPlayer.name} #{previewPlayer.no}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCustomColor(!showCustomColor)}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    showCustomColor || active.id === 0 ? "border-[#FACC15] bg-[#FACC15] text-[#0B1120]" : "border-white/20 bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  <Palette size={14} /> Custom Warna
                </button>
              </div>

              {/* Custom Color Picker */}
              {showCustomColor && (
                <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/15 bg-white/[0.08] p-2.5 backdrop-blur-md">
                  {[
                    ["base", "Utama"],
                    ["panel", "Lengan"],
                    ["trim", "Kerah/List"],
                  ].map(([key, title]) => (
                    <label key={key} className="flex cursor-pointer flex-col items-center gap-1 text-[11px] text-slate-300">
                      <input
                        type="color"
                        value={active[key]}
                        onChange={(e) => updateCustomColor(key, e.target.value)}
                        className="h-7 w-full cursor-pointer rounded-lg border-0 bg-transparent"
                      />
                      <span>{title}</span>
                    </label>
                  ))}
                </div>
              )}

              {/* Quick Live NNS Preview di dalam 3D Preview */}
              <div className="grid grid-cols-[1fr_72px] gap-2 rounded-2xl border border-white/10 bg-white/[0.06] p-2 backdrop-blur-md">
                <input
                  value={previewPlayer.name}
                  onChange={(e) => {
                    setPreviewPlayer({ ...previewPlayer, name: cleanName(e.target.value) });
                    if (viewTarget !== "back") setCatalogView("back", Math.PI);
                  }}
                  placeholder="NAMA PUNGGUNG"
                  className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold uppercase text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#38BDF8]"
                />
                <input
                  value={previewPlayer.no}
                  inputMode="numeric"
                  onChange={(e) => {
                    setPreviewPlayer({ ...previewPlayer, no: cleanNo(e.target.value) });
                    if (viewTarget !== "back") setCatalogView("back", Math.PI);
                  }}
                  placeholder="10"
                  className="rounded-xl bg-white/10 px-2 py-1.5 text-center text-xs font-black text-[#FACC15] placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#38BDF8]"
                />
              </div>

              {/* 4 Pilihan Seri Bawaan */}
              <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
                {SERIES.map((s) => (
                  <motion.button
                    key={s.id}
                    onClick={() => setActive(s)}
                    aria-pressed={active.id === s.id}
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.98 }}
                    className={`rounded-2xl border bg-white/[0.06] p-2.5 text-left text-white backdrop-blur-md sm:p-3 ${
                      active.id === s.id ? "border-[#38BDF8] bg-white/[0.14]" : "border-white/10"
                    }`}
                  >
                    <span className="mb-1.5 block h-1.5 rounded-full" style={{ background: `linear-gradient(90deg, ${s.base}, ${s.panel}, ${s.trim})` }} />
                    <span className="block text-xs font-bold tracking-tight sm:text-sm md:text-base">{s.name}</span>
                    <span className="text-[10px] text-slate-400 sm:text-[11px]">
                      Series 0{s.id} • {s.edition}
                    </span>
                  </motion.button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. ROSTER & ORDER */}
        <Roster active={active} previewPlayer={previewPlayer} onPreview={setPreviewPlayer} onJumpToBack={jumpToBack} />
      </main>
    </MotionConfig>
  );
}
