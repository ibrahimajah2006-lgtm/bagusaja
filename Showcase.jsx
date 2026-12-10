import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { RotateCw } from "lucide-react";
import { Jersey, CameraRig } from "./Jersey";
import { SERIES, rupiah, DISPLAY } from "./config";

/* ---------- Showcase 3D ---------- */
export default function Showcase({ active, setActive, fontsReady }) {
  const controls = useRef();
  const goal = useRef(null);
  const [auto, setAuto] = useState(false);
  const view = (angle) => { setAuto(false); goal.current = angle; };
  const btn = "rounded-full px-4 py-2 text-sm font-bold";
  return (
    <section id="showcase" className="bg-white px-4 py-20 text-[#090D16] md:px-10">
      <h2 style={{ fontFamily: DISPLAY }} className="text-6xl font-black italic uppercase md:text-8xl">Putar. Periksa. Pilih.</h2>
      <p className="mb-8 mt-2 text-slate-600">Tahan dan geser untuk memutar 360°, scroll atau cubit di area jersey untuk zoom.</p>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="relative h-[70vh] min-h-[460px] cursor-grab overflow-hidden rounded-3xl bg-gradient-to-b from-[#1E293B] to-[#090D16] active:cursor-grabbing">
          <Canvas camera={{ position: [0, 0, 6.2], fov: 38 }} dpr={[1, 2]}>
            <ambientLight intensity={0.7} />
            <directionalLight position={[3, 4, 5]} intensity={1.4} />
            <directionalLight position={[-4, 2, -4]} intensity={2} color="#38BDF8" />
            <Jersey series={active} fontsReady={fontsReady} />
            <Environment resolution={256}>
              <Lightformer position={[0, 3, 4]} scale={[6, 2, 1]} intensity={1} />
              <Lightformer position={[-4, 1, -2]} scale={[2, 5, 1]} intensity={2} color="#38BDF8" />
            </Environment>
            <ContactShadows position={[0, -1.75, 0]} opacity={0.65} blur={2.4} scale={7} far={3} />
            <OrbitControls ref={controls} makeDefault enablePan={false} enableDamping dampingFactor={0.08}
              minDistance={3} maxDistance={9} autoRotate={auto} autoRotateSpeed={2.5} onStart={() => (goal.current = null)} />
            <CameraRig controls={controls} goal={goal} />
          </Canvas>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
            <button onClick={() => view(0)} className={`${btn} bg-white`}>Front View</button>
            <button onClick={() => view(Math.PI)} className={`${btn} bg-white`}>Back View</button>
            <button onClick={() => { goal.current = null; setAuto(!auto); }} aria-pressed={auto}
              className={`${btn} flex items-center gap-1 ${auto ? "bg-[#38BDF8]" : "bg-white"}`}>
              <RotateCw size={15} /> Auto-Rotate
            </button>
          </div>
        </div>
        <div className="grid content-start gap-3">
          {SERIES.map((s) => (
            <motion.button key={s.id} onClick={() => setActive(s)} aria-pressed={active.id === s.id}
              whileHover={{ scale: 1.03, x: -6 }} whileTap={{ scale: 0.96 }} transition={{ type: "spring", stiffness: 420, damping: 18 }}
              className={`flex items-center gap-4 rounded-2xl border-2 p-4 text-left ${active.id === s.id ? "border-[#0284C7] bg-sky-50" : "border-slate-200"}`}>
              <span className="h-16 w-12 shrink-0 rounded-lg border border-slate-300" style={{ background: `linear-gradient(150deg, ${s.base} 55%, ${s.alt} 55%)` }} />
              <span>
                <span style={{ fontFamily: DISPLAY }} className="block text-2xl font-black italic uppercase">{s.name}</span>
                <span className="font-mono text-xs text-slate-500">Series 0{s.id}, {s.edition}<br />{rupiah(s.price)} / pcs</span>
              </span>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
}
