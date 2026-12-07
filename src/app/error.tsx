"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="wrap" style={{ padding: "120px 0", textAlign: "center" }}>
      <h2>화면을 불러오지 못했습니다</h2>
      <p className="muted">잠시 뒤 다시 시도해 주세요.</p>
      <button className="btn primary" onClick={reset}>다시 시도</button>
    </div>
  );
}
