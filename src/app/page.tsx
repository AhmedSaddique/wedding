"use client";

import { useState } from "react";
import Invitation from "@/components/Invitation";
import ParticleIntro from "@/components/ParticleIntro";

export default function Home() {
  const [opened, setOpened] = useState(false);

  if (!opened) return <ParticleIntro onOpen={() => setOpened(true)} />;
  return <Invitation />;
}
