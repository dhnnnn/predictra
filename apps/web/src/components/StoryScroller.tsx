"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [active, setActive] = useState(0);

  const recompute = useCallback(() => {
    const stepEls = stepRefs.current;
    if (!stepEls.length) return;

    const viewportCenter = window.innerHeight / 2;
    let bestIdx = 0;
    let bestDist = Number.POSITIVE_INFINITY;

    stepEls.forEach((el, i) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const dist = Math.abs(rect.top + rect.height / 2 - viewportCenter);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    });

    setActive(bestIdx);
  }, []);

  useEffect(() => {
    recompute();
    window.addEventListener("scroll", recompute, { passive: true });
    window.addEventListener("resize", recompute);
    return () => {
      window.removeEventListener("scroll", recompute);
      window.removeEventListener("resize", recompute);
    };
  }, [recompute]);

  return (
    <section className="story" aria-label="Product story">
      <div className="story-grid">
        {/* Left: scrolling text steps */}
        <div className="story-texts">
          {steps.map((step, i) => (
            <div
              key={step.eyebrow}
              ref={(el) => {
                stepRefs.current[i] = el;
              }}
              data-step={i}
              className={`story-text-step ${i === active ? "is-active" : ""}`}
            >
              <p className="story-eyebrow">{step.eyebrow}</p>
              <h2
                className="h1"
                style={{ fontSize: "clamp(1.8rem, 3.4vw, 2.7rem)" }}
              >
                {step.title}
              </h2>
              {step.paragraphs.map((p, j) => (
                <p key={j} className="story-text">
                  {p}
                </p>
              ))}
            </div>
          ))}
        </div>

        {/* Right: sticky visual stage — image stays pinned while text scrolls,
            and crossfades to the next visual when the next step activates */}
        <div className="story-visuals">
          <div className="story-visual-sticky">
            <div className="story-visual-stack">
              {steps.map((step, i) => (
                <div
                  key={step.eyebrow}
                  data-visual={i}
                  className={`story-visual-cell ${i === active ? "is-active" : ""}`}
                  aria-hidden={i !== active}
                >
                  <div className="story-visual">{step.visual}</div>
                  <div className="mascot-slot">
                    <CharacterMascot mood={step.mood} line={step.caption} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="story-progress" aria-hidden="true">
        {steps.map((_, i) => (
          <span key={i} className={i === active ? "active" : ""} />
        ))}
      </div>
    </section>
  );
}
