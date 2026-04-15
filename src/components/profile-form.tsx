"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type ProfileData = {
  industry: string | null;
  job_type: string | null;
  age: number | null;
  speech_style: string | null;
};

type Props = {
  initialProfile: ProfileData | null;
};

const INDUSTRY_OPTIONS = [
  "製造業",
  "IT・通信",
  "金融・保険",
  "医療・福祉",
  "小売・流通",
  "サービス業",
  "建設・不動産",
  "教育",
  "公務員",
  "その他",
];

const JOB_TYPE_OPTIONS = [
  "営業",
  "エンジニア・開発",
  "管理職・マネージャー",
  "企画・マーケティング",
  "経理・財務",
  "人事・総務",
  "研究・開発",
  "デザイン",
  "その他",
];

const SPEECH_STYLE_OPTIONS = [
  { value: "真面目・論理的", desc: "根拠・数字・論理を重視した落ち着いた話し方" },
  { value: "親しみやすい", desc: "身近な例え・ユーモアを交えた温かみのある話し方" },
  { value: "簡潔", desc: "余計な説明を省いたシンプルでテンポよい話し方" },
];

const headingColor = "#0F2540";
const mutedColor = "#64748B";

export function ProfileForm({ initialProfile }: Props) {
  const [industry, setIndustry] = useState(initialProfile?.industry ?? "");
  const [jobType, setJobType] = useState(initialProfile?.job_type ?? "");
  const [age, setAge] = useState(initialProfile?.age?.toString() ?? "");
  const [speechStyle, setSpeechStyle] = useState(
    initialProfile?.speech_style ?? "",
  );

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isProfileFilled = industry || jobType || age || speechStyle;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          industry: industry || null,
          job_type: jobType || null,
          age: age ? Number(age) : null,
          speech_style: speechStyle || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "保存に失敗しました");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 業種 */}
      <div className="space-y-1.5">
        <label
          className="text-sm font-semibold"
          style={{ color: headingColor }}
        >
          業種
        </label>
        <select
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2540]/20"
          style={{ color: industry ? headingColor : mutedColor }}
        >
          <option value="">選択してください</option>
          {INDUSTRY_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      {/* 職種 */}
      <div className="space-y-1.5">
        <label
          className="text-sm font-semibold"
          style={{ color: headingColor }}
        >
          職種
        </label>
        <select
          value={jobType}
          onChange={(e) => setJobType(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2540]/20"
          style={{ color: jobType ? headingColor : mutedColor }}
        >
          <option value="">選択してください</option>
          {JOB_TYPE_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      {/* 年齢 */}
      <div className="space-y-1.5">
        <label
          className="text-sm font-semibold"
          style={{ color: headingColor }}
        >
          年齢
        </label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={18}
            max={80}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="例: 35"
            className="w-28 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2540]/20"
            style={{ color: headingColor }}
          />
          <span className="text-sm" style={{ color: mutedColor }}>
            歳
          </span>
        </div>
      </div>

      {/* 話し方の好み */}
      <div className="space-y-2">
        <label
          className="text-sm font-semibold"
          style={{ color: headingColor }}
        >
          話し方の好み
        </label>
        <div className="space-y-2">
          {SPEECH_STYLE_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                speechStyle === opt.value
                  ? "border-[#0F2540] bg-slate-50"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name="speech_style"
                value={opt.value}
                checked={speechStyle === opt.value}
                onChange={() => setSpeechStyle(opt.value)}
                className="mt-0.5 accent-[#0F2540]"
              />
              <div>
                <p
                  className="text-sm font-semibold"
                  style={{ color: headingColor }}
                >
                  {opt.value}
                </p>
                <p className="mt-0.5 text-xs" style={{ color: mutedColor }}>
                  {opt.desc}
                </p>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* フィードバック */}
      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {saved && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          ✓ プロフィールを保存しました
        </p>
      )}

      {/* 送信ボタン */}
      <Button
        type="submit"
        disabled={saving || !isProfileFilled}
        className="w-full rounded-full py-5 font-bold text-white disabled:opacity-50"
        style={{ backgroundColor: "#0F2540", border: "none" }}
      >
        {saving ? "保存中..." : "プロフィールを保存"}
      </Button>
    </form>
  );
}
