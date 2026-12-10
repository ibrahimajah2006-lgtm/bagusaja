import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import Hero from "./Hero";
import TechZoom from "./TechZoom";
import Showcase from "./Showcase";
import Order from "./Order";
import { SERIES } from "./config";

export default function App() {
  const [active, setActive] = useState(SERIES[0]);
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@1,900&display=swap";
    link.onload = () => document.fonts.load('italic 900 100px "Barlow Condensed"').then(() => setFontsReady(true));
    document.head.appendChild(link);
    return () => link.remove();
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <main className="overflow-x-clip font-sans">
        <Hero />
        <TechZoom />
        <Showcase active={active} setActive={setActive} fontsReady={fontsReady} />
        <Order active={active} setActive={setActive} />
      </main>
    </MotionConfig>
  );
}
