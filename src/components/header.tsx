"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import Link from "next/link";

interface HeaderProps {
  isLoggedIn?: boolean;
  userName?: string;
}

export function Header({ isLoggedIn = false, userName = "田中" }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (menuRef.current && !menuRef.current.contains(target)) {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 w-full font-sans" style={{ backgroundColor: "#0B1F3A" }}>
      <div className="h-[2px] w-full" style={{ backgroundColor: "#3B82F6" }} />

      <div className="flex items-center justify-between px-5" style={{ height: "72px" }}>
        <div className="flex items-center gap-3">
          <div className="relative flex shrink-0 items-center justify-center" style={{ width: "44px", height: "44px" }}>
            <div
              className="absolute inset-0 rounded-xl"
              style={{
                background: "linear-gradient(135deg, #1E4A8A 0%, #0B1F3A 100%)",
                border: "1.5px solid rgba(59,130,246,0.45)",
              }}
            />
            <div
              className="absolute"
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "8px",
                background: "linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)",
                boxShadow: "0 0 14px rgba(59,130,246,0.55)",
              }}
            />
            <svg className="relative z-10" width="14" height="18" viewBox="0 0 14 18" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="4" y="0" width="6" height="10" rx="3" fill="white" />
              <path d="M1 8C1 11.866 4.134 15 8 15M8 15C11.866 15 15 11.866 15 8" stroke="white" strokeWidth="1.5" strokeLinecap="round" transform="translate(-1, -1)" />
              <line x1="7" y1="14" x2="7" y2="17" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="5" y1="17" x2="9" y2="17" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>

          <div className="flex flex-col gap-[3px] leading-none">
            <div className="flex items-baseline gap-[1px]">
              <span className="font-black tracking-tight text-white" style={{ fontSize: "18px", letterSpacing: "-0.02em" }}>
                朝礼Speech
              </span>
              <span
                className="font-black"
                style={{
                  fontSize: "20px",
                  letterSpacing: "-0.02em",
                  color: "#60A5FA",
                  textShadow: "0 0 18px rgba(96,165,250,0.5)",
                }}
              >
                GO
              </span>
              <span className="font-black text-white" style={{ fontSize: "18px" }}>
                ！
              </span>
            </div>
            <span className="font-semibold uppercase tracking-[0.22em]" style={{ fontSize: "9px", color: "#4A7CB5", letterSpacing: "0.22em" }}>
              Daily Briefing
            </span>
          </div>
        </div>

        {isLoggedIn ? (
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={open}
              className="rounded-full"
            >
              <Avatar className="cursor-pointer shrink-0" style={{ width: "36px", height: "36px" }}>
                <AvatarFallback className="text-xs font-bold text-white" style={{ backgroundColor: "#1E3A5F", fontSize: "13px" }}>
                  {userName.charAt(0)}
                </AvatarFallback>
              </Avatar>
            </button>

            {open ? (
              <div
                role="menu"
                aria-label="ユーザーメニュー"
                className="absolute right-0 mt-2 w-44 overflow-hidden rounded-xl border bg-white shadow-lg"
              >
                <Link
                  role="menuitem"
                  href="/profile"
                  className="block px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  onClick={() => setOpen(false)}
                >
                  プロフィール
                </Link>
                <div className="h-px bg-slate-100" />
                <Link
                  role="menuitem"
                  href="/logout"
                  className="block px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  onClick={() => setOpen(false)}
                >
                  ログアウト
                </Link>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="shrink-0 rounded-full font-bold transition-all"
              style={{
                height: "34px",
                padding: "0 18px",
                fontSize: "12px",
                letterSpacing: "0.04em",
                borderColor: "rgba(59,130,246,0.55)",
                color: "#93C5FD",
                backgroundColor: "rgba(59,130,246,0.08)",
              }}
            >
              <Link href="/login">ログイン</Link>
            </Button>

            <Button
              asChild
              size="sm"
              className="shrink-0 rounded-full font-bold transition-all"
              style={{
                height: "34px",
                padding: "0 18px",
                fontSize: "12px",
                letterSpacing: "0.04em",
                backgroundColor: "#3B82F6",
                color: "white",
              }}
            >
              <Link href="/register">会員登録</Link>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
