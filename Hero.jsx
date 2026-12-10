import { useRef } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
import { DISPLAY } from "./config";

/* ---------- Hero ---------- */
export default function Hero() {
  const ref = useRef();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  const gridY = useTransform(p, [0, 1], [0, 140]);
  const ghostX = useTransform(p, [0, 1], [0, -420]);
  const ringY = useTransform(p, [0, 1], [0, -300]);
  const left = useTransform(p, [0, 1], [0, -180]);
  const right = useTransform(p, [0, 1], [0, 180]);
  const Half = ({ clip, y, x }) => (
    <motion.div style={{ x }} className="col-start-1 row-start-1">
      <motion.div initial={{ y: 0 }} animate={{ y }} transition={{ delay: 0.5, type: "spring", stiffness: 140, damping: 18 }}
        style={{ clipPath: clip, fontFamily: DISPLAY }} className="text-[31vw] font-black italic leading-none">
        BAGUS
      </motion.div>
    </motion.div>
  );
  return (
    <header ref={ref} className="relative flex h-screen items-center justify-center overflow-hidden bg-[#090D16] text-white">
      <motion.div style={{ y: gridY, backgroundImage: "linear-gradient(#38BDF822 1px,transparent 1px),linear-gradient(90deg,#38BDF822 1px,transparent 1px)", backgroundSize: "64px 64px" }} className="absolute -inset-40" />
      <motion.div style={{ x: ghostX, fontFamily: DISPLAY, WebkitTextStroke: "1px #38BDF855" }} className="absolute top-16 left-0 whitespace-nowrap text-[14vw] font-black italic text-transparent">
        UNMATCHED STYLE UNMATCHED STYLE
      </motion.div>
      <motion.div style={{ y: ringY }} className="absolute -right-20 bottom-0 h-72 w-72 rounded-full border-[36px] border-[#0284C7]/60" />
      <div className="relative grid place-items-center">
        {Half({ clip: "inset(0 -10% 50% -10%)", y: "-14%", x: left })}
        {Half({ clip: "inset(50% -10% 0 -10%)", y: "14%", x: right })}
        <h1 className="col-start-1 row-start-1 flex flex-wrap justify-center gap-x-2 px-4 font-mono text-[11px] font-bold tracking-widest text-[#38BDF8] md:text-xl">
          {"BUILD ATHLETIC GEAR UNMATCHED STYLE".split(" ").map((w, i) => (
            <motion.span key={w} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 + i * 0.09 }}>{w}</motion.span>
          ))}
        </h1>
      </div>
      <a href="#showcase" className="absolute bottom-8 rounded-full bg-[#38BDF8] px-7 py-3 font-bold text-[#090D16]">Lihat jersey 3D</a>
    </header>
  );
}
