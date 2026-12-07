import Hero from "./Hero";
import { Batch, Count, Langs, Reveal, Verify, Wall } from "./Motion";

const TICKER = ["日本語", "中文", "English", "한국어", "말하기 시험", "회화 교재", "면접 연습", "발음 훈련"];

export default function Home() {
  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <a className="brand" href="#top" aria-label="CLOID Studio">CLOID<span>Studio</span></a>
          <nav aria-label="주 메뉴">
            <a href="#how">원리</a>
            <a href="#features">기능</a>
            <a href="#made">만든 것</a>
          </nav>
          <a className="open" href="/studio">스튜디오 열기</a>
        </div>
      </header>

      <main>
        <Hero />

        <div className="ticker" aria-hidden="true">
          <div>
            {[...TICKER, ...TICKER, ...TICKER].map((t, n) => (
              <span key={n}>{t}</span>
            ))}
          </div>
        </div>

        <section className="wrap sec" id="how">
          <Reveal>
            <p className="kicker">원리</p>
            <h2>그림에 대사를 더하면 영상이 됩니다</h2>
          </Reveal>
          <Reveal delay={150}>
            <div className="eq">
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/demo/ja-offer.jpg" alt="인물이 있는 첫 장면 그림" loading="lazy" />
                <figcaption>첫 장면 그림</figcaption>
              </figure>
              <span className="op" aria-hidden="true">+</span>
              <figure className="quote">
                <blockquote lang="ja">「あ、たいやきですね。ひとつ 食べて みませんか。」</blockquote>
                <figcaption>대사 한 줄</figcaption>
              </figure>
              <span className="op" aria-hidden="true">=</span>
              <figure>
                <video src="/demo/ja-offer.mp4" poster="/demo/ja-offer.jpg" autoPlay muted loop playsInline preload="metadata" aria-label="완성된 영상" />
                <figcaption>말하는 영상</figcaption>
              </figure>
            </div>
          </Reveal>
        </section>

        <section className="wrap sec" id="features">
          <Reveal>
            <p className="kicker">기능</p>
          </Reveal>
          <Reveal>
            <div className="row">
              <div>
                <h2>말한 대사를 다시 받아씁니다</h2>
                <p>완성된 영상을 받아써서 대본과 글자 단위로 대조합니다. 다른 말이 섞인 영상은 걸러 냅니다.</p>
              </div>
              <Verify />
            </div>
          </Reveal>
          <Reveal>
            <div className="row flip">
              <div>
                <h2>같은 장면, 다른 언어</h2>
                <p>한 번 그린 장면으로 일본어, 중국어, 영어, 한국어판을 만듭니다. 대본 번역 초안도 함께 만듭니다.</p>
              </div>
              <Langs />
            </div>
          </Reveal>
          <Reveal>
            <div className="row">
              <div>
                <h2>열여섯 문항을 한 번에</h2>
                <p>한 편을 통째로 줄 세워 만들고, 틀린 문항만 골라 다시 만듭니다. 예전 영상은 지워지지 않아 언제든 되돌립니다.</p>
              </div>
              <Batch />
            </div>
          </Reveal>
        </section>

        <section className="sec" id="made">
          <div className="wrap">
            <Reveal>
              <p className="kicker">만든 것</p>
              <h2>열 편의 이야기, 열 명의 인물</h2>
            </Reveal>
          </div>
          <Reveal delay={120}>
            <Wall />
          </Reveal>
          <div className="wrap">
          <Reveal>
            <div className="big">
              <div><b><Count to={10} /></b><span>편</span></div>
              <div><b><Count to={160} /></b><span>문항</span></div>
            </div>
            <div className="madeFoot">
              <p>일본어 말하기 시험 앱 「이누짱」의 영상 흐름형 테스트를 이 방식으로 만들었습니다. 이 페이지의 영상은 그중 일부입니다.</p>
              <a className="cta dark" href="https://play.google.com/store/apps/details?id=com.inuchan.sjpt" target="_blank" rel="noopener noreferrer">
                Google Play에서 이누짱 보기<span aria-hidden="true">→</span>
              </a>
            </div>
          </Reveal>
          </div>
        </section>
      </main>

      <footer className="wrap foot">
        <span>© 2026 CLOID Studio</span>
        <span>영상 생성은 공개 준비 중입니다</span>
        <a href="https://openvoiceai.kr" target="_blank" rel="noopener noreferrer">openvoiceai.kr</a>
      </footer>
    </>
  );
}
