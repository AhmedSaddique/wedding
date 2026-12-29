"use client";

import { useEffect, useState } from "react";
import Invitation from "@/components/Invitation";
import ParticleIntro from "@/components/ParticleIntro";

export default function Home() {
  const [opened, setOpened] = useState(false);

  // While the intro plays, fetch what the next screen needs so it appears at once.
  useEffect(() => {
    const warm = ["/scenes/stage.webp", "/scenes/couple.webp", "/scenes/mehndi.webp"].map((src) => {
      const img = new window.Image();
      img.src = src;
      return img;
    });
    return () => warm.forEach((img) => (img.src = ""));
  }, []);

  if (!opened) return <ParticleIntro onOpen={() => setOpened(true)} />;
  return <Invitation />;
}
