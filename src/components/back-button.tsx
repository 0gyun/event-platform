"use client";

import Link from "next/link";
import { useDiscovery } from "./discovery-state";

export default function BackButton() {
  const { requestScrollRestore } = useDiscovery();

  return (
    <Link
      href="/"
      scroll={false}
      onNavigate={requestScrollRestore}
      className="back-link"
    >
      ← 공연 둘러보기
    </Link>
  );
}
