import "./globals.css";

export const metadata = {
  title: "교회 봄소풍 미션 앱",
  description: "교회 봄소풍 행사 미션 사진 제출 앱입니다.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        <main className="app-container">
          {children}
        </main>
      </body>
    </html>
  );
}
