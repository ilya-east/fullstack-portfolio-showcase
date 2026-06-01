import type { Metadata } from "next";
import { IBM_Plex_Sans, Rubik } from "next/font/google";
import "./globals.css";

const heading = Rubik({
  subsets: ["latin", "cyrillic"],
  variable: "--font-heading",
  weight: ["500", "700", "800"]
});

const body = IBM_Plex_Sans({
  subsets: ["latin", "cyrillic"],
  variable: "--font-body",
  weight: ["400", "500", "600"]
});

export const metadata: Metadata = {
  title: "IQGO",
  description: "Быстрый brain-check в Telegram"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body className={`${heading.variable} ${body.variable}`}>
        <script src="https://telegram.org/js/telegram-web-app.js" defer />
        {children}
      </body>
    </html>
  );
}
