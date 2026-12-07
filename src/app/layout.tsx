import type { Metadata } from "next";
import "./globals.css";

const title = "CLOID Studio – 그림과 대사로 만드는 말하는 AI 영상";
const description =
  "첫 장면 그림과 대사 한 줄을 넣으면 인물이 그 말을 하는 영상을 만듭니다. 받아쓰기로 대사를 검증하고, 같은 장면을 여러 언어판으로 만듭니다. 곧 오픈합니다.";

export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL("https://cloid.ai"),
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }], shortcut: "/icon.svg" },
  manifest: "/manifest.json",
  alternates: { canonical: "https://cloid.ai" },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: "https://cloid.ai",
    siteName: "CLOID Studio",
    title,
    description,
    images: [{ url: "/demo/ja-compare.jpg", width: 960, height: 540, alt: "CLOID Studio 예시 영상" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/demo/ja-compare.jpg"] },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <meta name="theme-color" content="#0a0a0a" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-YFNXBBN14Q" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-YFNXBBN14Q');`,
          }}
        />
      </head>
      <body>
        <noscript>
          <style>{`.rv{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
