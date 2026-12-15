"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Kata yang berganti bergiliran. Semua kata ditumpuk di satu sel grid supaya lebarnya
 * tetap (tidak ada lompatan layout).
 */
export function RotatingWord({
  words,
  interval = 2400,
}: {
  words: readonly { text: string; className: string }[];
  interval?: number;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % words.length), interval);
    return () => window.clearInterval(id);
  }, [words.length, interval]);

  return (
    <span className="relative inline-grid">
      <span className="sr-only">{words.map((w) => w.text).join(", ")}</span>
      {words.map((w, i) => (
        <span
          key={w.text}
          aria-hidden
          className={cn(
            "col-start-1 row-start-1 whitespace-nowrap transition-all duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
            i === index
              ? "translate-y-0 opacity-100 blur-0"
              : i === (index - 1 + words.length) % words.length
                ? "-translate-y-[0.5em] opacity-0 blur-[6px]"
                : "translate-y-[0.5em] opacity-0 blur-[6px]",
            w.className,
          )}
        >
          {w.text}
        </span>
      ))}
    </span>
  );
}
