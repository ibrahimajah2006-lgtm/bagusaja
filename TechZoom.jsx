import { useRef } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
import { DISPLAY, TECH } from "./config";

/* ---------- Scroll-zoom teknologi ---------- */
function TechCard({ item, i, p }) {
  const s = i / 3, range = [s, s + 0.12, s + 0.25, s + 0.33];
  const scale = useTransform(p, range, [0.55, 1, 1.04, i === 2 ? 1.08 : 1.35]);
  const opacity = useTransform(p, range, [i ? 0 : 1, 1, 1, i === 2 ? 1 : 0]);
  const Icon = item.icon;
  return (
    <motion.article style={{ scale, opacity }} className={`absolute flex h-[65vh] w-[86vw] max-w-3xl flex-col justify-between rounded-3xl p-8 md:p-12 ${item.bg}`}>
      <Icon size={56} />
      <div>
        <h2 style={{ fontFamily: DISPLAY }} className="text-5xl font-black italic uppercase md:text-8xl">{item.title}</h2>
        <p className="mt-3 max-w-md text-lg">{item.text}</p>
        <p className="mt-6 font-mono text-sm">{item.spec}</p>
      </div>
    </motion.article>
  );
}
export default function TechZoom() {
  const ref = useRef();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 28 });
  return (
    <section ref={ref} className="relative h-[320vh] bg-[#0F172A]">
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden">
        {TECH.map((t, i) => <TechCard key={t.title} item={t} i={i} p={p} />)}
      </div>
    </section>
  );
}
