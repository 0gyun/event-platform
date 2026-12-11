import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { DiscoveryProvider } from "@/components/discovery-state";
import "./globals.css";
export const metadata: Metadata = { title: { default: "오프비트 | 가까이에서 만나는 라이브", template: "%s | 오프비트" }, description: "작은 무대, 커다란 취향. 내 곁의 다양한 공연을 발견하세요." };
export default function RootLayout({ children }: {
    children: React.ReactNode;
}) {
    return <html lang="ko">
    <body>
    <a className="skip-link" href="#main">본문으로 이동</a>
    <Header /><DiscoveryProvider>{children}</DiscoveryProvider><Footer />
    </body>
    </html>;
}
