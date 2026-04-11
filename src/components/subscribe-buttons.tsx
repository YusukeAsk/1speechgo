"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export function SubscribeButtons() {
  const [loading, setLoading] = useState<false | "monthly" | "yearly">(false);

  async function startCheckout(billing: "monthly" | "yearly") {
    setLoading(billing);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billing }),
        credentials: "same-origin",
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok) {
        window.alert(data.error ?? "チェックアウトを開始できませんでした");
        return;
      }
      if (data.url) {
        window.location.href = data.url;
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        disabled={loading !== false}
        className="rounded-full font-bold"
        style={{ backgroundColor: "#3B82F6" }}
        onClick={() => startCheckout("monthly")}
      >
        {loading === "monthly" ? "処理中…" : "プロプラン（月額）"}
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={loading !== false}
        className="rounded-full border-[#3B82F6] font-bold text-[#1D4ED8]"
        onClick={() => startCheckout("yearly")}
      >
        {loading === "yearly" ? "処理中…" : "プロプラン（年額）"}
      </Button>
    </div>
  );
}
