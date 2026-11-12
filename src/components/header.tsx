import Link from "next/link";
export function Header() {
    return <header className="site-header">
    <div className="container header-inner">
    <Link href="/" className="brand" aria-label="오프비트 홈">
    <span className="brand-icon" aria-hidden="true">≋</span> offbeat<span className="brand-dot">.</span>
    </Link>
    <nav aria-label="주 메뉴">
    <Link href="/#discover" className="nav-active">공연 둘러보기</Link>
    <span className="header-note">취향이 모이는 작은 무대</span>
    </nav>
    <div className="header-actions">
    <button disabled title="프로토타입에서 준비 중입니다">공연 등록</button>
    <button disabled className="login" title="프로토타입에서 준비 중입니다">로그인</button>
    </div>
    </div>
    </header>;
}
