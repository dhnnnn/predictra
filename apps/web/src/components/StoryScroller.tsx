"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CharacterMascot } from "@/components/CharacterMascot";

interface StoryStep {
  eyebrow: string;
  title: string;
  paragraphs: string[];
  visual: ReactNode;
  mood: "confused" | "concerned" | "surprised" | "neutral" | "happy";
  caption: string;
}

/**
 * Renew-style scrollytelling: chapters scroll in the left column and activate
 * via an IntersectionObserver band at the viewport center (-45%/+45%); the
 * visual stage is sticky on the right and crossfades between slides.
 */
export function StoryScroller({ steps }: { steps: StoryStep[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setActive(Number((e.target as HTMLElement).dataset.i));
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="story-grid">
      <ol className="chapters">
        {steps.map((step, i) => (
          <li
            key={step.eyebrow}
            ref={(el) => {
              refs.current[i] = el as HTMLDivElement | null;
            }}
            data-i={i}
            className={i === active ? "on" : ""}
          >
            <span className="ch-n">{step.eyebrow}</span>
            <h3>{step.title}</h3>
            <div className="ch-text">
              {step.paragraphs.map((p, j) => (
                <p key={j}>{p}</p>
              ))}
            </div>
          </li>
        ))}
      </ol>

      <div className="story-stage" aria-hidden="true">
        <div className="stage-frame">
          {steps.map((step, i) => (
            <div
              key={step.eyebrow}
              className={`stage-slide${i === active ? " on" : ""}`}
            >
              {step.visual}
            </div>
          ))}
        </div>
        <div className="stage-foot">
          <CharacterMascot key={active} mood={steps[active].mood} line={steps[active].caption} />
          <div className="stage-dots">
            {steps.map((_, i) => (
              <i key={i} className={i === active ? "on" : ""} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
