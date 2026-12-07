"use client";

import { useEffect, useState } from "react";

const CLIPS = [
  { id: "ja-compare", lang: "日本語", line: "りんごと みかんと、どちらが 高いですか。" },
  { id: "ep05-04", lang: "日本語", line: "この 本、読んだ ことが ありますか。とても おもしろいですよ。" },
  { id: "zh-compare", lang: "中文", line: "苹果和橘子，哪个更贵？" },
  { id: "ep08-05", lang: "日本語", line: "この 青い カーテン、どう 思いますか。" },
  { id: "ep09-04", lang: "日本語", line: "これから カレーを 作ります。料理は とくいですか。" },
  { id: "ep06-06", lang: "日本語", line: "おなかが すきましたね。フードコートは どこか 知って いますか。" },
  { id: "ep10-03", lang: "日本語", line: "スリッパは 何足 ありますか。" },
  { id: "ep02-05", lang: "日本語", line: "にもつが 多いですね。手伝いましょうか。" },
];

export default function Hero() {
  const [i, setI] = useState(0);
  const [dur, setDur] = useState(8);
  const [muted, setMuted] = useState(true);
  const [typed, setTyped] = useState(0);
  const c = CLIPS[i];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(c.line.length);
      return;
    }
    setTyped(0);
    const t = setInterval(() => setTyped((n) => (n >= c.line.length ? n : n + 1)), 75);
    return () => clearInterval(t);
  }, [i, c.line.length]);

  return (
    <section className="hero" id="top">
      <video
        key={c.id}
        className="bgv"
        src={`/demo/${c.id}.mp4`}
        poster={`/demo/${c.id}.jpg`}
        autoPlay
        muted={muted}
        playsInline
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 8)}
        onEnded={() => setI((n) => (n + 1) % CLIPS.length)}
        aria-label="CLOID Studio로 만든 예시 영상"
      />
      <div className="shade" aria-hidden="true" />
      <div className="wrap heroIn">
        <div className="say">
          <span>{c.lang}</span>
          <p lang={c.lang === "中文" ? "zh" : "ja"} aria-label={c.line}>
            {c.line.slice(0, typed)}
            <i className="caret" aria-hidden="true" />
          </p>
        </div>
        <h1>
          그림 한 장이
          <br />
          말을 겁니다
        </h1>
        <div className="heroFoot">
          <p>첫 장면 그림과 대사 한 줄로, 인물이 직접 묻는 영상을 만듭니다.</p>
          <a className="cta" href="/studio">스튜디오 둘러보기<span aria-hidden="true">→</span></a>
        </div>
        <div className="reel">
          {CLIPS.map((x, n) => (
            <button key={x.id} onClick={() => setI(n)} aria-label={`예시 ${n + 1} 보기`} aria-current={n === i}>
              <b>{String(n + 1).padStart(2, "0")}</b>
              <u>{n === i && <em key={x.id + dur} style={{ animationDuration: `${dur}s` }} />}</u>
            </button>
          ))}
          <button className="snd" onClick={() => setMuted((m) => !m)} aria-pressed={!muted}>
            {muted ? "소리 켜기" : "소리 끄기"}
          </button>
        </div>
      </div>
    </section>
  );
}
