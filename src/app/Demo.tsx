"use client";

import { useRef, useState } from "react";

const CLIPS = [
  { id: "ja-compare", lang: "JA", kind: "비교", line: "りんごと みかんと、どちらが 高いですか。", ko: "사과와 귤 중에 어느 쪽이 더 비싼가요?" },
  { id: "zh-compare", lang: "ZH", kind: "같은 장면 · 중국어판", line: "苹果和橘子，哪个更贵？", ko: "같은 그림으로 만든 중국어판입니다." },
  { id: "ja-offer", lang: "JA", kind: "권유", line: "あ、たいやきですね。ひとつ 食べて みませんか。", ko: "붕어빵이네요. 하나 먹어 볼래요?" },
  { id: "ja-request", lang: "JA", kind: "상황 대응", line: "アイスコーヒーを たのんだのに、ホットが 来ました。", ko: "주문과 다른 음료가 나온 상황을 말해 달라고 합니다." },
];

export default function Demo() {
  const [i, setI] = useState(0);
  const v = useRef<HTMLVideoElement>(null);
  const c = CLIPS[i];
  return (
    <div className="demo">
      <div className="player">
        <video
          ref={v}
          key={c.id}
          src={`/demo/${c.id}.mp4`}
          poster={`/demo/${c.id}.jpg`}
          controls
          playsInline
          preload="none"
          aria-label={`예시 영상: ${c.ko}`}
        />
      </div>
      <div className="caption">
        <span className={`lg ${c.lang.toLowerCase()}`}>{c.lang}</span>
        <div>
          <b lang={c.lang === "ZH" ? "zh" : "ja"}>{c.line}</b>
          <span>{c.ko}</span>
        </div>
      </div>
      <div className="thumbs" role="tablist" aria-label="예시 영상 고르기">
        {CLIPS.map((x, n) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={n === i}
            className={n === i ? "on" : ""}
            onClick={() => {
              setI(n);
              setTimeout(() => v.current?.play().catch(() => {}), 60);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/demo/${x.id}.jpg`} alt="" loading="lazy" />
            <span>{x.kind}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
