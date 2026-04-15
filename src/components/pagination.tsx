"use client";

import Link from "next/link";

type Props = {
  currentPage: number;
  totalPages: number;
};

export function Pagination({ currentPage, totalPages }: Props) {
  if (totalPages <= 1) return null;

  // 表示するページ番号の範囲（現在ページの前後2ページ）
  const delta = 2;
  const pages: (number | "...")[] = [];

  const rangeStart = Math.max(2, currentPage - delta);
  const rangeEnd = Math.min(totalPages - 1, currentPage + delta);

  pages.push(1);

  if (rangeStart > 2) pages.push("...");

  for (let i = rangeStart; i <= rangeEnd; i++) {
    pages.push(i);
  }

  if (rangeEnd < totalPages - 1) pages.push("...");

  if (totalPages > 1) pages.push(totalPages);

  return (
    <nav className="mt-8 flex items-center justify-center gap-1">
      {/* 前へ */}
      {currentPage > 1 ? (
        <Link
          href={`/?page=${currentPage - 1}`}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-medium transition-colors"
          style={{ color: "#0F2540" }}
        >
          ‹
        </Link>
      ) : (
        <span
          className="flex h-9 w-9 items-center justify-center rounded-lg text-sm"
          style={{ color: "#CBD5E1" }}
        >
          ‹
        </span>
      )}

      {/* ページ番号 */}
      {pages.map((p, i) =>
        p === "..." ? (
          <span
            key={`ellipsis-${i}`}
            className="flex h-9 w-9 items-center justify-center text-sm"
            style={{ color: "#94A3B8" }}
          >
            …
          </span>
        ) : p === currentPage ? (
          <span
            key={p}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold"
            style={{ backgroundColor: "#0F2540", color: "#FFFFFF" }}
          >
            {p}
          </span>
        ) : (
          <Link
            key={p}
            href={`/?page=${p}`}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-medium transition-colors hover:bg-slate-200"
            style={{ color: "#0F2540" }}
          >
            {p}
          </Link>
        )
      )}

      {/* 次へ */}
      {currentPage < totalPages ? (
        <Link
          href={`/?page=${currentPage + 1}`}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-medium transition-colors"
          style={{ color: "#0F2540" }}
        >
          ›
        </Link>
      ) : (
        <span
          className="flex h-9 w-9 items-center justify-center rounded-lg text-sm"
          style={{ color: "#CBD5E1" }}
        >
          ›
        </span>
      )}
    </nav>
  );
}
