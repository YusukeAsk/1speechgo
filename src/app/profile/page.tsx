import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export default async function ProfilePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>プロフィール</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <div>
            <p className="font-medium text-foreground">ログイン中のメールアドレス</p>
            <p className="break-all">{user?.email ?? "取得できませんでした"}</p>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Button asChild variant="outline">
              <Link href="/">トップへ戻る</Link>
            </Button>
            <Button asChild>
              <Link href="/logout">ログアウト</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

