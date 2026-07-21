import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import Navbar from "@/components/Navbar";
import SideDecorations from "@/components/SideDecorations";
import GlobalNotificationManager from "@/components/GlobalNotificationManager";
import AiAdvisorWidget from "@/components/AiAdvisorWidget";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Worm-Place | Crypto Worms Marketplace",
  description: "Купуй, продавай та вирощуй крипто-черв'яків. Стань першим, хто здобуде легендарного боса Володимира Попова!",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="uk">
      <body className={inter.className}>
        <Providers>
          <GlobalNotificationManager />
          <Navbar />
          <SideDecorations />
          <AiAdvisorWidget />
          <main className="container">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
