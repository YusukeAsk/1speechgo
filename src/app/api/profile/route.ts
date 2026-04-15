import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function generateReferralCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function GET() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("industry,job_type,age,speech_style,referral_code")
    .eq("user_id", user.id)
    .maybeSingle();

  return NextResponse.json({ profile });
}

export async function POST(req: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { industry, job_type, age, speech_style } = body;

  // 既存プロフィール確認（referral_code を上書きしないため）
  const { data: existing } = await supabase
    .from("user_profiles")
    .select("referral_code")
    .eq("user_id", user.id)
    .maybeSingle();

  const profileFields = {
    industry: industry || null,
    job_type: job_type || null,
    age: age ? Number(age) : null,
    speech_style: speech_style || null,
    updated_at: new Date().toISOString(),
  };

  let error;
  if (existing) {
    ({ error } = await supabase
      .from("user_profiles")
      .update(profileFields)
      .eq("user_id", user.id));
  } else {
    ({ error } = await supabase.from("user_profiles").insert({
      user_id: user.id,
      referral_code: generateReferralCode(),
      ...profileFields,
    }));
  }

  if (error) {
    console.error("Profile save error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
