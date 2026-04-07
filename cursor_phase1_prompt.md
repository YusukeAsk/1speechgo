# Cursor Phase 1 実装プロンプト集

このファイルを Cursor の Composer（Agent モード）に貼り付けて使用してください。
各ステップを順番に実行していきます。

---

## 【STEP 0】プロジェクト全体を把握してもらう（最初に必ず実行）

Cursorに貼り付けるプロンプト：

```
このプロジェクト「朝礼スピーチGO」の実装を始めます。
まず以下のファイルをすべて読んで、プロジェクト全体を理解してください。

- requirements.md（機能要件・DB設計・開発フェーズ）
- planning.md（企画・ターゲット）
- .cursorrules（技術スタック・設計決定事項・コーディング規約）

読み終えたら、Phase 1 の実装タスクを箇条書きで整理して確認させてください。
コードはまだ書かないでください。
```

---

## 【STEP 1】Next.js プロジェクトを初期化する

```
以下の構成で Next.js プロジェクトを新規作成してください。

- フレームワーク: Next.js 14（App Router）
- 言語: TypeScript
- スタイリング: Tailwind CSS
- src/ ディレクトリ使用: Yes
- App Router: Yes

作成後、shadcn/ui を初期化して以下のコンポーネントを追加してください:
button, card, tabs, badge, avatar, dropdown-menu, separator

また .env.local を作成し、以下の変数の空テンプレートを用意してください:
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
RESEND_API_KEY=

最後に @supabase/ssr と @supabase/supabase-js をインストールしてください。
```

---

## 【STEP 2】Supabase クライアントのセットアップ

```
Supabase の接続ファイルを以下の構成で作成してください。

src/lib/supabase/client.ts   → createBrowserClient（クライアントサイド用）
src/lib/supabase/server.ts   → createServerClient（Server Component / Route Handler 用）
src/lib/supabase/middleware.ts → セッション管理用

src/middleware.ts を作成して、Supabase のセッションをすべてのルートで維持するよう設定してください。
認証が必要なルートは /mypage, /profile, /referral, /admin とします。
```

---

## 【STEP 3】Supabase の DB スキーマを作成する SQL

以下の SQL を Supabase の SQL Editor で実行してください（コピーして貼り付けるだけでOK）。
ファイル: `supabase_setup.sql`

```sql
-- ============================================================
-- 朝礼スピーチGO — Supabase DB セットアップ SQL
-- Supabase SQL Editor で実行してください
-- ============================================================

-- ────────────────────────────────────────
-- 1. articles テーブル
-- ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.articles (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  published_at    date,
  source_url      text,
  title           text NOT NULL,
  category        text,
  summary         text,
  background      text,
  supplement      text,
  speech_f1       text,
  speech_f2       text,
  speech_f3       text,
  deeper_question text,
  is_free         boolean NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- articles インデックス
CREATE INDEX IF NOT EXISTS idx_articles_published_at ON public.articles(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_is_free      ON public.articles(is_free);
CREATE INDEX IF NOT EXISTS idx_articles_category     ON public.articles(category);

-- articles RLS
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "free_articles_public"
  ON public.articles FOR SELECT
  USING (is_free = true);

CREATE POLICY "all_articles_for_auth"
  ON public.articles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "admin_insert"
  ON public.articles FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "admin_update"
  ON public.articles FOR UPDATE
  TO service_role
  USING (true);

CREATE POLICY "admin_delete"
  ON public.articles FOR DELETE
  TO service_role
  USING (true);

-- ────────────────────────────────────────
-- 2. user_profiles テーブル
-- ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code text NOT NULL UNIQUE,
  industry      text,
  job_type      text,
  age           integer,
  company_size  text,
  speech_style  text,
  keywords      text[],
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- user_profiles インデックス
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_profiles_user_id      ON public.user_profiles(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_profiles_referral_code ON public.user_profiles(referral_code);

-- user_profiles RLS
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own_profile_select"
  ON public.user_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "own_profile_insert"
  ON public.user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own_profile_update"
  ON public.user_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "own_profile_delete"
  ON public.user_profiles FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ────────────────────────────────────────
-- 3. subscriptions テーブル
-- ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_customer_id      text UNIQUE,
  stripe_subscription_id  text UNIQUE,
  plan                    text NOT NULL DEFAULT 'free',
  status                  text NOT NULL DEFAULT 'inactive',
  current_period_start    timestamptz,
  current_period_end      timestamptz,
  cancel_at_period_end    boolean NOT NULL DEFAULT false,
  referral_rewarded_at    timestamptz,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);

-- subscriptions インデックス
CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_user_id    ON public.subscriptions(user_id);
CREATE INDEX        IF NOT EXISTS idx_subscriptions_stripe_cid ON public.subscriptions(stripe_customer_id);

-- subscriptions RLS
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own_subscription_select"
  ON public.subscriptions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "service_role_all"
  ON public.subscriptions FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ────────────────────────────────────────
-- 4. referrals テーブル
-- ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.referrals (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id   uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_id   uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code text NOT NULL,
  status        text NOT NULL DEFAULT 'pending',
  rewarded_at   timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- referrals インデックス
CREATE INDEX        IF NOT EXISTS idx_referrals_referrer_id ON public.referrals(referrer_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_referrals_referred_id ON public.referrals(referred_id);
CREATE INDEX        IF NOT EXISTS idx_referrals_status      ON public.referrals(status);

-- referrals RLS
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "view_own_referrals"
  ON public.referrals FOR SELECT
  TO authenticated
  USING (auth.uid() = referrer_id OR auth.uid() = referred_id);

CREATE POLICY "insert_as_referred"
  ON public.referrals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = referred_id);

CREATE POLICY "service_role_update"
  ON public.referrals FOR UPDATE
  TO service_role
  USING (true);

-- ────────────────────────────────────────
-- 5. ユーザー登録時のトリガー
--    （user_profiles と subscriptions を自動作成）
-- ────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  new_referral_code text;
BEGIN
  -- 8文字のランダム招待コードを生成（大文字英数字）
  new_referral_code := upper(substring(gen_random_uuid()::text from 1 for 8));

  -- user_profiles を作成
  INSERT INTO public.user_profiles (user_id, referral_code)
  VALUES (NEW.id, new_referral_code)
  ON CONFLICT (user_id) DO NOTHING;

  -- subscriptions を作成（デフォルト: free / inactive）
  INSERT INTO public.subscriptions (user_id, plan, status)
  VALUES (NEW.id, 'free', 'inactive')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- トリガー登録
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

---

## 【STEP 4】認証画面を実装する

```
Supabase Auth を使ってメール/パスワード認証を実装してください。
requirements.md の画面構成を参照し、以下のページを作成してください。

作成するページ:
- src/app/(auth)/login/page.tsx     → ログイン画面
- src/app/(auth)/register/page.tsx  → 会員登録画面（招待コード入力欄あり）
- src/app/(auth)/logout/route.ts    → ログアウト（Route Handler）

仕様:
- shadcn/ui の Card / Button / Input を使う
- ログイン成功後は / にリダイレクト
- 登録成功後はメール確認を促すメッセージを表示
- 招待コード入力欄は任意項目（スキップ可）
- 登録時に招待コードがあれば referrals テーブルにレコードを作成する
  （referrer_id は招待コードに対応する user_profiles.user_id を検索して取得）

エラーハンドリング:
- メールアドレス重複: 「このメールアドレスは既に登録されています」
- パスワード6文字未満: 「パスワードは6文字以上で入力してください」
- 招待コード無効: 「招待コードが正しくありません」（登録は続行可能）
```

---

## 【STEP 5】記事一覧・詳細画面を実装する

```
requirements.md の仕様に従い、以下の画面を実装してください。

【トップページ: src/app/page.tsx】
- 未ログイン: is_free=true の記事を1件表示
- ログイン済み（有料）: published_at が最新の3件を表示
- ログイン済み（無料）: is_free=true の記事を1件表示 + 「有料プランで3件閲覧」のCTA
- Supabase の Server Component でデータ取得（SSR）

【記事詳細: src/app/article/[id]/page.tsx】
- 記事タイトル・summary・background・supplement を表示
- スピーチ表示:
  - 未ログイン / 無料ユーザー: speech_f1, speech_f2, speech_f3 を縦に並べて表示（読み物形式・タブUI なし）
  - 有料ユーザー: shadcn/ui の Tabs でフレームを切り替え表示
- フレーム名の表示:
  - speech_f1 → 「①王道3ステップ型」
  - speech_f2 → 「②共感・問い型」
  - speech_f3 → 「③ミクロ→マクロ型」
- deeper_question を最下部に表示

ユーザーのプラン判定方法:
const isPro = subscription?.plan !== 'free' && subscription?.status === 'active'
```

---

## 【STEP 6】バッチ処理（Edge Function）を実装する

```
以下の仕様で Supabase Edge Function を作成してください。

関数名: fetch-daily-articles
実行: 毎朝6:00（JST）cron で自動実行

処理フロー:
1. NewsAPI または RSS からビジネス系ニュースを3件取得
   - カテゴリ: business / economy / corporate / market
   - 日本語記事を優先
   - 取得できない場合は英語記事でも可

2. 各記事に対して Anthropic Claude API を呼び出し、以下を日本語で生成:
   - summary: 記事の要約（200字程度）
   - background: 背景情報・基本用語の説明（300字程度）
   - supplement: 記事外の補足・関連情報（200字程度）
   - speech_f1: 王道3ステップ型スピーチ（「ニュース紹介→自分ごと化→仕事への転用」構成・400字程度）
   - speech_f2: 共感・問い型スピーチ（「共感→問い→自分の仮説」構成・400字程度）
   - speech_f3: ミクロ→マクロ型スピーチ（「具体的事象→本質論へ展開→着地」構成・400字程度）
   - deeper_question: この記事から考えるべき本質的な問い（100字程度）

   ※ speech_f1 の「自分ごと化」パートは個人データなしのため、
     万人に当てはまる汎用的な仮の状況設定（作り話）で生成する

3. 3件のうち1件に is_free=true を設定（最初の1件）、残り2件は false

4. articles テーブルに INSERT（service_role を使用）

5. 失敗した場合はエラーログを出力（後でSlack通知を追加予定）

使用する環境変数:
- ANTHROPIC_API_KEY
- NEWS_API_KEY（またはRSSのURL）
- SUPABASE_SERVICE_ROLE_KEY
```

---

## 確認・テスト手順

各ステップ完了後に以下を確認してください:

### STEP 3 確認（DB）
```sql
-- Supabase SQL Editor で確認
SELECT tablename FROM pg_tables WHERE schemaname = 'public';
-- articles, user_profiles, subscriptions, referrals が表示されること

SELECT * FROM pg_policies WHERE schemaname = 'public';
-- 各テーブルのRLSポリシーが表示されること
```

### STEP 4 確認（認証）
1. `/register` で新規登録 → `user_profiles` と `subscriptions` が自動作成されること
2. `referral_code` が8文字の英数字で生成されていること
3. `/login` でログイン → セッションが維持されること
4. `/logout` でログアウト → セッションが削除されること

### STEP 5 確認（表示）
1. 未ログインで `/` → is_free=true の記事が1件のみ表示されること
2. ログイン済みで `/` → 最新3件が表示されること
3. 記事詳細で無料ユーザー → 3フレームが縦並びで表示されること

---

## よくある問題と対処

**「RLS で取得できない」**
→ `supabase.auth.getSession()` でセッションを確認。Server Component では `createServerClient` を使っているか確認。

**「auth.users へのアクセスエラー」**
→ `auth.users` は直接クエリできない。`auth.uid()` や `auth.getUser()` を使う。

**「Edge Function が起動しない」**
→ `supabase functions serve` でローカル確認。環境変数が `supabase secrets set` で設定されているか確認。
