import Link from "next/link";
export default function NotFound() {
    return <main id="main" className="container empty not-found">
    <p className="eyebrow">404 / OFF STAGE</p>
    <h1>이 무대는 찾을 수 없어요.</h1>
    <p>주소를 확인하거나 다른 공연을 둘러보세요.</p>
    <Link className="primary-button" href="/">공연 둘러보기</Link>
    </main>;
}
