"use client";

import { useEffect, useRef } from "react";

export function CharacterMascot({
  mood,
  line,
}: {
  mood: "confused" | "concerned" | "surprised" | "neutral" | "happy";
  line: string;
}) {
  const bubbleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bubble = bubbleRef.current;
    if (!bubble) return;
    bubble.classList.remove("pop-in");
    // force reflow to restart the CSS animation
    void bubble.offsetWidth;
    bubble.classList.add("pop-in");
  }, [line]);

  return (
    <div className="mascot">
      <svg
        width="96"
        height="110"
        viewBox="0 0 96 110"
        fill="none"
        aria-hidden="true"
      >
        {/* head */}
        <path
          d="M24 42 C24 22 38 10 50 10 C62 10 74 22 74 42 C74 60 64 72 50 72 C36 72 24 60 24 42 Z"
          fill="#fff"
          stroke="var(--ink)"
          strokeWidth="3"
        />
        {/* hair */}
        <path
          d="M26 34 C28 16 42 8 54 10 C66 12 72 22 73 34 C64 28 56 26 50 26 C42 26 34 30 26 34 Z"
          fill="var(--ink)"
        />
        {/* ears */}
        <circle cx="24" cy="44" r="4" fill="#fff" stroke="var(--ink)" strokeWidth="2.5" />
        <circle cx="76" cy="44" r="4" fill="#fff" stroke="var(--ink)" strokeWidth="2.5" />
        {/* eyes */}
        {mood === "happy" ? (
          <>
            <path d="M38 44 q4 -5 8 0" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M56 44 q4 -5 8 0" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" fill="none" />
          </>
        ) : mood === "surprised" ? (
          <>
            <circle cx="42" cy="44" r="5" fill="var(--ink)" />
            <circle cx="60" cy="44" r="5" fill="var(--ink)" />
          </>
        ) : (
          <>
            <circle cx="42" cy="44" r="3" fill="var(--ink)" />
            <circle cx="60" cy="44" r="3" fill="var(--ink)" />
          </>
        )}
        {/* eyebrows */}
        {mood === "confused" && (
          <>
            <path d="M36 34 l12 4" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
            <path d="M64 34 l-10 6" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
          </>
        )}
        {mood === "concerned" && (
          <path d="M38 32 q8 -3 14 1" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" fill="none" />
        )}
        {/* mouth */}
        {mood === "happy" && (
          <path d="M44 56 q6 6 12 0" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" fill="none" />
        )}
        {mood === "neutral" && (
          <path d="M46 58 h8" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
        )}
        {mood === "concerned" && (
          <path d="M46 60 q5 -3 10 0" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" fill="none" />
        )}
        {mood === "confused" && (
          <path d="M45 58 q4 3 9 1" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" fill="none" />
        )}
        {mood === "surprised" && (
          <ellipse cx="50" cy="58" rx="5" ry="6" fill="var(--ink)" />
        )}
        {/* body */}
        <path
          d="M30 108 C30 88 40 78 50 78 C60 78 70 88 70 108 Z"
          fill="#fff"
          stroke="var(--ink)"
          strokeWidth="3"
        />
        {/* phone */}
        <rect x="62" y="86" width="12" height="18" rx="2.5" fill="#fff" stroke="var(--ink)" strokeWidth="2.5" />
        <rect
          x="64.5"
          y="89"
          width="7"
          height="12"
          rx="1.5"
          fill={mood === "happy" ? "var(--good)" : mood === "confused" || mood === "concerned" ? "var(--bad)" : "var(--slate)"}
        />
      </svg>

      <div ref={bubbleRef} className="mascot-bubble">
        {line}
      </div>
    </div>
  );
}
