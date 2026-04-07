"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    if (password.length < 6) {
      setError("パスワードは6文字以上で入力してください");
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (signUpError) {
      if (signUpError.message.toLowerCase().includes("already registered")) {
        setError("このメールアドレスは既に登録されています");
      } else {
        setError(signUpError.message);
      }
      setLoading(false);
      return;
    }

    if (referralCode.trim() && data.user?.id) {
      const { data: profile } = await supabase
        .from("user_profiles")
        .select("user_id")
        .eq("referral_code", referralCode.trim().toUpperCase())
        .maybeSingle();

      if (!profile?.user_id) {
        setMessage(
          "登録しました。招待コードが正しくありませんでしたが、アカウントは作成済みです。メール確認をお願いします。",
        );
      } else {
        await supabase.from("referrals").insert({
          referrer_id: profile.user_id,
          referred_id: data.user.id,
          referral_code: referralCode.trim().toUpperCase(),
          status: "pending",
        });
        setMessage("登録しました。メール確認をお願いします。");
      }
    } else {
      setMessage("登録しました。メール確認をお願いします。");
    }

    setLoading(false);
  };

  return (
    <main className="mx-auto flex min-h-[calc(100vh-80px)] w-full max-w-md items-center px-4">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>会員登録</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">メールアドレス</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">パスワード</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="referral">招待コード（任意）</Label>
              <Input
                id="referral"
                value={referralCode}
                onChange={(event) => setReferralCode(event.target.value)}
                placeholder="例: ABC12345"
              />
            </div>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            {message ? <p className="text-sm text-emerald-600">{message}</p> : null}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "登録中..." : "登録する"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

