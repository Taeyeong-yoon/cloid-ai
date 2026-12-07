import Demo from "./Demo";

const FEATURES = [
  ["첫 장면 그대로", "올린 그림이 영상의 첫 장면이 됩니다. 인물과 배경이 문항마다 달라지지 않습니다."],
  ["대사 자동 검증", "완성된 영상을 받아써서 대본과 글자 단위로 대조합니다. 다른 말이 섞이면 걸러 냅니다."],
  ["여러 언어판", "같은 장면으로 일본어, 중국어, 영어, 한국어판을 만듭니다. 대본 번역 초안도 함께 만듭니다."],
  ["한 편 일괄 제작", "열여섯 문항을 한 번에 줄 세워 만들고, 틀린 문항만 골라 다시 만듭니다."],
  ["이전 판 보관", "다시 만들어도 예전 영상은 지워지지 않습니다. 언제든 되돌릴 수 있습니다."],
  ["비용 미리 보기", "만들기 전에 길이와 예상 금액을 보여 주고, 프로젝트별 사용량을 모아 봅니다."],
];

const STEPS = [
  ["그림을 고릅니다", "인물이 있는 첫 장면 그림 한 장을 올립니다."],
  ["대사를 적습니다", "인물이 할 말과 언어, 길이를 정합니다."],
  ["영상을 받습니다", "받아쓰기 검증을 통과한 영상만 남깁니다."],
];

export default function Home() {
  return (
    <>
      <div className="aura" aria-hidden="true" />
      <header className="top">
        <div className="wrap bar">
          <a className="brand" href="#top" aria-label="CLOID Studio">
            <span><em>CLOID</em> AI</span>
            <i />
            <small>Studio</small>
          </a>
          <nav aria-label="주 메뉴">
            <a href="#features">기능</a>
            <a href="#how">만드는 순서</a>
            <a href="#made">만든 것</a>
          </nav>
          <a className="btn primary sm" href="/studio">스튜디오 열기</a>
        </div>
      </header>

      <main id="top">
        <section className="wrap hero">
          <div className="copy">
            <h1>
              그림과 대사를 넣으면 <span className="gt">인물이 말합니다</span>
            </h1>
            <p>
              말하기 시험과 회화 교재에 쓰는 질문 영상을 만드는 스튜디오입니다. 대사를 받아써서 검증하고, 같은 장면을
              여러 언어로 만듭니다.
            </p>
            <div className="cta">
              <a className="btn primary" href="/studio">스튜디오 둘러보기</a>
              <a className="btn" href="#features">기능 보기</a>
            </div>
            <p className="note">지금은 둘러보기만 됩니다. 영상 생성은 공개 준비 중입니다.</p>
          </div>
          <Demo />
        </section>

        <section className="wrap" id="features">
          <h2>제작에 필요한 것을 한곳에</h2>
          <div className="grid">
            {FEATURES.map(([t, d], n) => (
              <article className="card" key={t}>
                <span className="num">{String(n + 1).padStart(2, "0")}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="wrap" id="how">
          <h2>만드는 순서</h2>
          <ol className="steps">
            {STEPS.map(([t, d], n) => (
              <li key={t}>
                <span>{n + 1}</span>
                <div>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="wrap" id="made">
          <div className="made">
            <div>
              <h2>이 스튜디오로 만든 것</h2>
              <p>
                일본어 말하기 시험 앱 「이누짱」의 영상 흐름형 테스트 10편, 160문항을 이 방식으로 만들었습니다. 위 예시는
                그중 1편의 일부입니다.
              </p>
            </div>
            <a
              className="btn primary"
              href="https://play.google.com/store/apps/details?id=com.inuchan.sjpt"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google Play에서 이누짱 보기
            </a>
          </div>
        </section>
      </main>

      <footer className="wrap foot">
        <span>© 2026 CLOID Studio</span>
        <a href="https://openvoiceai.kr" target="_blank" rel="noopener noreferrer">운영 openvoiceai.kr</a>
      </footer>
    </>
  );
}
