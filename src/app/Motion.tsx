"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

function useSeen<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (setSeen(true), io.disconnect())), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen] as const;
}

export function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const [ref, seen] = useSeen<HTMLDivElement>();
  return (
    <div ref={ref} className={`rv${seen ? " in" : ""}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

export function Count({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [ref, seen] = useSeen<HTMLSpanElement>(0.6);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(to);
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 1400);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [seen, to]);
  return <span ref={ref}>{n}{suffix}</span>;
}

const LINE = "りんごとみかんと、どちらが高いですか";
const LANGS = [
  ["日本語", "りんごと みかんと、どちらが 高いですか。"],
  ["中文", "苹果和橘子，哪个更贵？"],
  ["English", "Which costs more, the apples or the oranges?"],
  ["한국어", "사과와 귤 중에 어느 쪽이 더 비싼가요?"],
];

export function Verify() {
  return (
    <div className="vVerify" aria-hidden="true">
      <small>대본</small>
      <p>{LINE}</p>
      <small>영상에서 들린 말</small>
      <p className="heard">
        {LINE.split("").map((ch, n) => (
          <span key={n} style={{ animationDelay: `${n * 0.14}s` }}>{ch}</span>
        ))}
      </p>
      <b>일치 100%</b>
    </div>
  );
}

export function Langs() {
  return (
    <div className="vLangs" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/demo/ja-compare.jpg" alt="" loading="lazy" />
      <div className="sub">
        {LANGS.map(([k, t], n) => (
          <p key={k} style={{ animationDelay: `${n * 2.4}s` }}>
            <span>{k}</span>
            {t}
          </p>
        ))}
      </div>
    </div>
  );
}

export function Batch() {
  return (
    <div className="vBatch" aria-hidden="true">
      {Array.from({ length: 16 }, (_, n) => (
        <i key={n} style={{ animationDelay: `${n * 0.3}s` }}>{n + 1}</i>
      ))}
    </div>
  );
}
