"use client";

import { useEffect, useRef, useState } from "react";

import { CharacterMascot } from "@/components/CharacterMascot";

interface StoryStep {
  eyebrow: string;
  title: string;
  paragraphs: string[];
  visual: React.ReactNode;
  mood: "confused" | "concerned" | "surprised" | "neutral" | "happy";
  caption: string;
}

export function StoryScroller({ steps }: { steps: StoryStep[] }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const stepEls = Array.from(
      section.querySelectorAll<HTMLElement>("[data-step]")
    );

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-step"));
            if (!Number.isNaN(idx)) setActive(idx);
          }
        }
      },
      { threshold: 0.5 }
    );

    stepEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="story" aria-label="Product story">
      <div className="story-track">
        {steps.map((step, i) => (
          <div key={step.eyebrow} data-step={i} className="story-step">
            <div className="story-copy">
              <p className="story-eyebrow">{step.eyebrow}</p>
              <h2 className="h1" style={{ fontSize: "clamp(1.8rem, 3.4vw, 2.7rem)" }}>
                {step.title}
              </h2>
              {step.paragraphs.map((p, j) => (
                <p key={j} className="story-text">
                  {p}
                </p>
              ))}
            </div>

            <div className="story-side">
              <div className="story-visual">{step.visual}</div>
              <div className="mascot-slot">
                <CharacterMascot mood={step.mood} line={step.caption} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="story-progress" aria-hidden="true">
        {steps.map((_, i) => (
          <span
            key={i}
            className={i === active ? "active" : ""}
          />
        ))}
      </div>
    </section>
  );
}
