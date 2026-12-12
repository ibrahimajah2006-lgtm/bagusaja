import sys, shutil
if len(sys.argv) < 2:
    sys.exit("Cara pakai: python3 terapkan-revisi.py /lokasi/App.jsx")
PATH = sys.argv[1].strip().strip("'\"")
src = open(PATH).read()
fails = []
def rep(old, new):
    global src
    if src.count(old) != 1:
        fails.append(old[:60].replace("\n", " "))
        return
    src = src.replace(old, new)
def cut(a, b, new):
    global src
    if a not in src or b not in src or src.index(a) > src.index(b):
        fails.append(a[:60])
        return
    i = src.index(a); j = src.index(b)
    src = src[:i] + new + src[j:]

rep('Send, Plus, Trash2, Eye, RotateCcw, Check }', 'Send, Plus, Trash2, Eye, RotateCcw, Check, Download, ChevronRight }')
rep("'\"Plus Jakarta Sans\", -apple-system, BlinkMacSystemFont, \"SF Pro Display\", sans-serif';",
    "'-apple-system, BlinkMacSystemFont, \"SF Pro Display\", \"Plus Jakarta Sans\", sans-serif';")
rep('''const SPORT_DISPLAY = '"Space Grotesk", "Plus Jakarta Sans", sans-serif';''',
'''const SPORT_DISPLAY = '"Space Grotesk", "Plus Jakarta Sans", sans-serif';
/* Font logo BAGUS: taruh file di public/fonts/bagus.woff2 (atau .otf / .ttf) */
const BRAND_FONT = '"BagusLogo", "Space Grotesk", sans-serif';
const FONT_FACE = `@font-face{font-family:"BagusLogo";src:url("/fonts/bagus.woff2") format("woff2"),url("/fonts/bagus.otf") format("opentype"),url("/fonts/bagus.ttf") format("truetype");font-weight:100 900;font-display:swap}`;''')
cut('function BagusMark', '/* ---------- Bump Map', '''function BagusMark({ className = "text-base" }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-black tracking-tight ${className}`} style={{ fontFamily: BRAND_FONT }}>
      <span className="inline-flex gap-0.5 text-[#FACC15]"><span>/</span><span>/</span><span>/</span></span>
      <span>BAGUS</span>
    </span>
  );
}

''')
rep('g.font = `${italic ? "italic " : ""}900 ${size}px ${SPORT_DISPLAY}`;',
    'g.font = `${italic && t !== "BAGUS" ? "italic " : ""}900 ${size}px ${t === "BAGUS" ? BRAND_FONT : SPORT_DISPLAY}`;')

# ---- 3D jersey: dua panel yang bertemu di jahitan samping ----
cut('/* ---------- Geometri 3D Jersey', '/* Kamera: posisi mengikuti section */', r'''/* ---------- Geometri jersey: panel depan & belakang bertemu rapat di jahitan samping ---------- */
const shoulderY = (ax) => 1.5 - 0.26 * Math.pow(Math.max(0, ax - 0.36) / 0.6, 1.15);
function panelGeometry(front) {
  const geo = new THREE.PlaneGeometry(1, 1, 72, 90);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = uv.getY(i), s = u * 2 - 1;
    const hw = 0.94 * (1 - 0.09 * Math.sin(Math.PI * Math.min(1, v * 1.3))) * (1 + 0.05 * Math.exp(-(((v - 0.7) / 0.2) ** 2)));
    const x = s * hw, ax = Math.abs(x);
    const nx = ax < 0.37 ? 1 - ax / 0.37 : 0;
    const cut = front ? 0.4 * Math.pow(nx, 1.3) : 0.09 * Math.pow(nx, 1.6); // V-neck depan, leher bulat belakang
    const hem = -1.5 - 0.07 * (1 - s * s);
    const y = hem + v * (shoulderY(ax) - cut - hem);
    const f = Math.pow(THREE.MathUtils.clamp((shoulderY(ax) - y) / 0.5, 0, 1), 0.6); // 0 di garis bahu agar depan & belakang menyatu
    pos.setXYZ(i, x, y, 0.34 * Math.pow(Math.max(0, 1 - s * s), 0.4) * f);
  }
  geo.computeVertexNormals();
  return front ? geo : geo.rotateY(Math.PI); // belakang diputar 180° supaya teks tidak terbalik
}

function Jersey({ series, fontsReady, previewPlayer }) {
  const group = useRef();
  const spin = useRef(0);
  const [player, setPlayer] = useState(previewPlayer);
  useEffect(() => {
    const t = setTimeout(() => setPlayer(previewPlayer), 120);
    return () => clearTimeout(t);
  }, [previewPlayer]);

  const bump = useMemo(() => makeFabricBump(), []);
  useEffect(() => () => bump.dispose(), [bump]);

  const geo = useMemo(() => {
    const pts = [[-0.37, 1.5, 0], [-0.185, 1.338, 0.17], [0, 1.1, 0.3], [0.185, 1.338, 0.17], [0.37, 1.5, 0], [0.2, 1.47, -0.06], [0, 1.41, -0.12], [-0.2, 1.47, -0.06]];
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true);
    return {
      front: panelGeometry(true),
      back: panelGeometry(false),
      collar: new THREE.TubeGeometry(curve, 96, 0.05, 14, true),
      trim: new THREE.TubeGeometry(curve, 96, 0.017, 8, true),
    };
  }, []);

  const frontTex = useMemo(() => makeTexture(series, "front"), [series, fontsReady]);
  const sleeveTex = useMemo(() => makeTexture(series, "sleeve"), [series, fontsReady]);
  const backTex = useMemo(() => makeTexture(series, "back", player), [series, fontsReady, player]);
  useEffect(() => () => frontTex.dispose(), [frontTex]);
  useEffect(() => () => sleeveTex.dispose(), [sleeveTex]);
  useEffect(() => () => backTex.dispose(), [backTex]);
  useEffect(() => { spin.current = -Math.PI * 2; }, [series]);
  useFrame((_, dt) => {
    spin.current = THREE.MathUtils.damp(spin.current, 0, 6, dt);
    group.current.rotation.y = spin.current;
  });

  /* GANTI DENGAN MODEL ASLI: const { nodes } = useGLTF('/models/jersey.glb') (import useGLTF dari drei),
     lalu render nodes.* dan pasang frontTex / backTex / sleeveTex (set texture.flipY = false untuk GLB). */
  const fabric = (map) => <meshStandardMaterial map={map} bumpMap={bump} bumpScale={0.012} roughness={0.76} metalness={0.04} side={THREE.DoubleSide} />;
  return (
    <group ref={group}>
      <mesh geometry={geo.front}>{fabric(frontTex)}</mesh>
      <mesh geometry={geo.back}>{fabric(backTex)}</mesh>
      <mesh geometry={geo.collar} scale={[1, 1, 1.03]}><meshStandardMaterial color={series.base} roughness={0.7} /></mesh>
      <mesh geometry={geo.trim} position={[0, 0.03, 0.01]} scale={[1.02, 1, 1.04]}><meshStandardMaterial color={series.trim} roughness={0.55} /></mesh>
      {[-1, 1].map((d) => (
        <group key={d} position={[d * 1.14, 0.79, 0]} rotation={[0, 0, d * 1.0]} scale={[1, 1, 0.6]}>
          <mesh>
            <cylinderGeometry args={[0.34, 0.215, 0.85, 48, 1, true]} />
            {fabric(sleeveTex)}
          </mesh>
          <mesh position={[0, -0.425, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.215, 0.026, 12, 48]} />
            <meshStandardMaterial color={series.base} roughness={0.75} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

''')

# ---- kamera: hero tengah ala Apple ----
rep('{ hero: [0.22, 0.02], tech', '{ hero: [0, 0.15], tech')
rep('{ hero: [0, 0.14], tech', '{ hero: [0, 0.2], tech')
rep('theta = -0.55 + Math.sin(clock.elapsedTime * 0.4) * 0.35 + mouse.current[0] * 0.25;',
    'theta = Math.sin(clock.elapsedTime * 0.45) * 0.55 + mouse.current[0] * 0.3;\n      r = wide ? 8.2 : 11;')

rep('''style={{ fontFamily: SPORT_DISPLAY }}
          className="relative text-center text-[21vw] font-black italic leading-none text-white sm:text-[12vw]"''',
    '''style={{ fontFamily: BRAND_FONT }}
          className="relative text-center text-[21vw] font-black leading-none text-white sm:text-[12vw]"''')
rep('font-extrabold tracking-tight leading-[1.03]', 'font-bold tracking-[-0.035em] leading-[1.05]')
rep('rounded-[28px] border border-black/[0.06] bg-white/95 p-6 text-[#1D1D1F] shadow-[0_20px_50px_rgba(0,0,0,0.06)] backdrop-blur-xl sm:p-8',
    'rounded-[32px] border border-white/60 bg-white/70 p-6 text-[#1D1D1F] shadow-[0_30px_80px_rgba(0,0,0,0.08)] backdrop-blur-2xl sm:p-8')

cut('{/* SECTION 1: HERO */}', '{/* SECTION 2:', '''{/* SECTION 1: HERO (tengah, ala Apple) */}
        <section id="hero" className="relative z-20 flex h-dvh flex-col items-center px-5 pt-24 text-center sm:pt-28">
          {!loading && (
            <>
              <Reveal><BagusMark className="text-xl text-white" /></Reveal>
              <Reveal delay={0.08}>
                <h1 style={{ fontFamily: APPLE_SANS }} className="mt-3 bg-gradient-to-b from-white to-white/55 bg-clip-text pb-1 text-[13vw] font-bold leading-[1.02] tracking-[-0.04em] text-transparent sm:text-7xl md:text-[6.5vw]">
                  Wear the Best.
                </h1>
              </Reveal>
              <Reveal delay={0.16}><p className="mt-2 text-base text-slate-300 sm:text-xl">Desain jersey. Putar 360°. Pesan untuk satu tim.</p></Reveal>
              <Reveal delay={0.24}>
                <div className="mt-5 flex items-center gap-4">
                  <button onClick={() => go("order")} className="min-h-11 rounded-full bg-[#1746A2] px-6 text-sm font-semibold text-white hover:bg-[#1E56C5] sm:text-base">Pesan Sekarang</button>
                  <button onClick={() => go("catalog")} className="flex min-h-11 items-center text-sm font-medium text-[#38BDF8] sm:text-base">Lihat 3D <ChevronRight size={18} /></button>
                </div>
              </Reveal>
            </>
          )}
        </section>

        ''')

# ---- roster: simpan otomatis, deteksi nomor kembar, tombol terpisah ----
rep('const uid = useRef(0);\n', '''const uid = useRef(0);
  const loaded = useRef(false);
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
''')
rep('const ready = total >= MIN_ORDER && complete;', '''const nos = list.map((p) => p.no);
  const dupes = nos.filter((n, i) => n && nos.indexOf(n) !== i);
  const ready = total >= MIN_ORDER && complete && dupes.length === 0;''')
rep(r'''    `Estimasi Harga: ${rupiah(price)}`,
    "",
    "_(File PDF Roster terlampir)_",
  ]''', r'''    `Estimasi Harga: ${rupiah(price)}`,
  ]''')
cut('const handleCheckoutWithPDF', '  return (\n    <section id="order"', '''const waHref = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;
  const handlePDF = () => {
    if (!ready) return;
    openPrintableOrderPDF({ team, active, list, recap, total, price });
    setPdfNotice(true);
  };

''')
rep(' : complete ? " — Siap dikirim"', ' : dupes.length ? " — Ada nomor kembar" : complete ? " — Siap dikirim"')
rep('<p className="mt-1 text-xs text-slate-400">{recap || "Belum ada pemain dipilih"}</p>',
    '''<p className="mt-1 text-xs text-slate-400">{recap || "Belum ada pemain dipilih"}</p>
              {dupes.length > 0 && <p className="mt-1 text-xs font-semibold text-rose-400">⚠ Nomor kembar: {[...new Set(dupes)].map((n) => "#" + n).join(", ")}</p>}''')
cut('{/* Satu Tombol Utama', '      </div>\n    </section>\n  );\n}\n\nexport default function App', '''<div className="grid grid-cols-2 gap-3">
          <button type="button" disabled={!ready} onClick={handlePDF}
            className="flex min-h-14 items-center justify-center gap-2 rounded-full border border-black/10 bg-white px-3 text-sm font-semibold text-[#1D1D1F] shadow-sm transition hover:bg-slate-50 disabled:opacity-35 sm:text-base">
            <Download size={18} /> Unduh PDF Roster
          </button>
          <a href={ready ? waHref : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!ready} onClick={(e) => !ready && e.preventDefault()}
            className={`flex min-h-14 items-center justify-center gap-2 rounded-full bg-[#1746A2] px-3 text-sm font-semibold text-white shadow-lg shadow-[#1746A2]/25 transition hover:bg-[#1E56C5] sm:text-base ${ready ? "" : "pointer-events-none opacity-35"}`}>
            <Send size={18} /> Kirim ke WhatsApp
          </a>
        </div>
        {!ready && total > 0 && <p className="text-center text-xs text-[#6E6E73]">Tombol aktif setelah minimal {MIN_ORDER} pemain, data lengkap, dan tanpa nomor kembar.</p>}
        {pdfNotice && (
          <p className="flex items-center justify-center gap-1.5 text-center text-xs font-medium text-[#1746A2]">
            <Check size={14} /> Lembar PDF dibuka. Simpan sebagai PDF, lalu lampirkan di chat WhatsApp.
          </p>
        )}
''')

# ---- PDF: amankan teks ----
rep('/* ---------- Generator Lembar Order PDF', '''const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- Generator Lembar Order PDF''')
rep('<td><strong>${p.name}</strong></td>', '<td><strong>${esc(p.name)}</strong></td>')
rep('<title>Order Roster - ${team || "Tim"} - BAGUS</title>', '<title>Order Roster - ${esc(team || "Tim")} - BAGUS</title>')
rep('<div><strong>Nama Tim:</strong> ${team || "-"}</div>', '<div><strong>Nama Tim:</strong> ${esc(team || "-")}</div>')

# ---- App: font logo ----
rep("""link.onload = () => document.fonts.load('italic 700 80px "Space Grotesk"').then(() => setFontsReady(true));""",
    """link.onload = () => Promise.allSettled([document.fonts.load('italic 700 80px "Space Grotesk"'), document.fonts.load('900 80px "BagusLogo"')]).then(() => setFontsReady(true));""")
rep('<AnimatePresence>{loading && <Preloader', '<style>{FONT_FACE}</style>\n        <AnimatePresence>{loading && <Preloader')
src = src.replace('#F5F7FA', '#F5F5F7')
if fails:
    print("GAGAL. Bagian berikut tidak ditemukan di file kamu (file asli TIDAK diubah):")
    for f in fails: print(" -", f)
    print("Kirim file App.jsx terbaru ke chat supaya skripnya disesuaikan.")
    sys.exit(1)
shutil.copy(PATH, PATH.replace(".jsx", ".backup.jsx"))
open(PATH, "w").write(src)
print("BERHASIL. Cadangan file lama: App.backup.jsx")
