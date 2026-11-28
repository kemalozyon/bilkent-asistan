import { useEffect, useState } from "react";

const SECTIONS = ["ozellikler", "gizlilik", "kurulum", "sss"] as const;
export type SectionId = (typeof SECTIONS)[number];

export function useScrollState() {
  const [progress, setProgress] = useState(0);
  const [activeSection, setActiveSection] = useState<SectionId | null>(null);

  useEffect(() => {
    let ticking = false;

    const update = () => {
      ticking = false;
      const doc = document.documentElement;
      const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1);
      setProgress(Math.min(Math.max(window.scrollY / maxScroll, 0), 1));

      let current: SectionId | null = null;
      const offset = window.innerHeight * 0.32;
      for (const id of SECTIONS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= offset && rect.bottom > 120) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return { progress, activeSection };
}
