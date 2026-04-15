# 朝礼スピーチGO — 要件定義 v1.1

> 更新日: 2026-03-22 / ステータス: 要件定義確定
> v1.0 → v1.1 変更点: スピーチフレームワーク 5種→3種に削減、友達紹介機能を追加、DB設計を最新化

---

## 1. サービス概要

| 項目 | 内容 |
|------|------|
| サービス名 | 朝礼スピーチGO |
| キャッチコピー | 今日のスピーチを1分で準備 |
| ターゲット | 朝礼スピーチ当番のある日本の会社員 |
| UI参考 | https://nikkei-speech-go.vercel.app/ （シンプルデザイン） |

---

## 2. プランと機能制限

### 無料プラン
- 会員登録不要
- 毎日1件のみ、直近のニュース記事を表示
- その記事のスピーチ事例を **全3フレーム分** 閲覧可能
- フレーム選択はできないが、3種すべてを読んで参考にできる
- パーソナライズ不可（汎用スピーチのみ表示）
- 「自分ごと化」パートは個人データがないため、**万人に当てはまる汎用的な仮の自分ごと化（作り話形式）** で生成する

### 有料プラン
- 会員登録 + Stripe決済で利用可能
- 毎日配信の3件すべてを閲覧可能
- 過去の全記事・スピーチ事例を閲覧可能
- 3種のスピーチフレームから選択可能
- プロフィール登録によるパーソナライズスピーチを生成

#### 料金

| プラン | 金額 | 備考 |
|--------|------|------|
| 月額プロ | ¥300 / 月 | `pro_monthly` |
| 年額プロ | ¥2,000 / 年（¥167/月相当） | `pro_yearly` |

#### トライアル・特典
- 新規有料登録時のトライアル期間は別途設定可（例: 初月無料）
- 友達紹介特典: 詳細は「8. 友達紹介機能」参照

---

## 3. スピーチフレームワーク仕様

**3種類** のスピーチフレームワークを定義する。記事詳細画面に汎用版を常時表示し、有料ユーザーはボタン操作でパーソナライズ版を追加生成できる。

| # | フレーム名 | DBカラム | 概要 | 向いている場面 |
|---|-----------|---------|------|--------------|
| 1 | **王道3ステップ型** | `speech_f1` | ニュース紹介 → 自分ごと化 → 仕事への転用 | 迷ったらこれ。汎用性最高 |
| 2 | **共感・問い型** | `speech_f2` | 共感から入る → 問いを立てる → 自分の仮説 | チームに考えてほしいテーマ |
| 3 | **ミクロ→マクロ型** | `speech_f3` | 地味なニュース → 本質論へ広げる → 着地 | 「視点が違う」と思わせたいとき |

**表示仕様**:
- 無料プラン: 3フレームすべてを **読み物として一覧表示**（切り替えUI なし）。「自分ごと化」パートは汎用的な仮の状況設定（作り話）で代替
- 有料プラン: 3フレームを一覧表示（汎用版）＋ **【Personalized Speech】ボタン** を設置

**【Personalized Speech】ボタンの動作**:

```
ボタンをタップ
  ├─ プロフィール登録済み → Claude API でパーソナライズスピーチを3フレーム分生成
  │    └─ 生成完了後、汎用スピーチの下にパーソナライズスピーチ3種を追加表示
  │         （セッション中はページを離れない限り表示を保持）
  └─ プロフィール未登録 → プロフィール設定画面（/profile）へ誘導
```

**生成仕様**:
- 1回のボタン押下で3フレーム分をまとめてClaude APIで生成（1回のAPIコール）
- 生成中はローディング表示
- 生成結果はクライアント側のstateで保持（DBには保存しない・ページリロードでリセット）

---

## 4. パーソナライズ機能仕様（有料プラン限定）

有料登録ユーザーはプロフィールを登録することで、自分の仕事・属性に合わせたスピーチをAIが生成する。

### 登録できるプロフィール情報

| フィールド | 内容 | 例 |
|-----------|------|----|
| `referral_code` | 招待コード（自動生成・変更不可） | `ABC12345` |
| `industry` | 業種 | 製造業、IT、金融、医療など |
| `job_type` | 職種 | 営業、エンジニア、管理職、企画など |
| `age` | 年齢（具体的な数値） | `42`（歳） |
| `speech_style` | 話し方の好み | 真面目・論理的 / 親しみやすい / 簡潔 |

> `referral_code` はユーザー登録時に自動生成される8文字の英数字コード。友達紹介に使用。
> `age` は「20代」などの年代区分ではなく **実際の年齢を整数で入力** する。AIがより精度の高いトーン調整・自分ごと化に活用するため。
> `company_size`（会社規模）と `keywords`（仕事キーワード）は廃止。DBカラムは残すが、UIおよびAIプロンプトでは使用しない。

### パーソナライズの活用方法

AIはスピーチ生成時にプロフィール情報をプロンプトに組み込み、以下のような個人最適化を行う。

- 業種・職種に合わせた具体例や比喩を使用（例: 営業なら「顧客との商談」に置き換える）
- 実年齢に応じたトーン・語彙・立場感の調整（例: 42歳管理職なら部下への語りかけを意識したスピーチに）
- 話し方の好み（`speech_style`）に応じたトーン調整

**プロフィール未登録の場合**: ボタン押下時に `/profile` へ誘導（汎用スピーチは引き続き閲覧可能）
**プロフィール登録済みの場合**: ボタン押下でリアルタイム生成（Claude API）→ 汎用スピーチの下に追加表示

---

## 5. バッチ処理仕様

**実行タイミング**: 毎朝 6:00 に自動実行（Supabase Edge Functions + cron）

**収集対象ジャンル**: **ビジネス系記事に限定**（経済・企業・産業・経営・マーケット・テクノロジービジネスなど）。社会・スポーツ・芸能などは除外する。

**処理内容**: ビジネス系の最新ニュースを3件収集し、各記事に対して以下の **7フィールド** をAI生成してDBへ保存する。

| # | フィールド名 | 内容 |
|---|-------------|------|
| 1 | `summary` | 記事の要約（200字程度） |
| 2 | `background` | 背景情報・基本用語の説明 |
| 3 | `supplement` | 記事外の補足情報・関連情報 |
| 4 | `speech_f1` | フレーム①（王道3ステップ型）スピーチ汎用版 |
| 5 | `speech_f2` | フレーム②（共感・問い型）スピーチ汎用版 |
| 6 | `speech_f3` | フレーム③（ミクロ→マクロ型）スピーチ汎用版 |
| 7 | `deeper_question` | 記事から一歩踏み込んだ問題提起 |

**1日あたりの生成量**: 3記事 × 7フィールド = **21件** のAI生成コンテンツをDB保存。

**パーソナライズスピーチについて**: バッチでは汎用版のみ保存。ユーザーがフレームを選択してリクエストした際に、プロフィール情報をプロンプトに加えてリアルタイムでClaude APIを呼び出して生成する（都度生成方式）。

---

## 6. DB設計（Supabase / PostgreSQL）

### テーブル一覧

| # | テーブル名 | 論理名 | 主な役割 |
|---|-----------|--------|---------|
| 1 | `auth.users` | ユーザー | Supabase Auth が管理するアカウント情報（直接操作不可） |
| 2 | `articles` | 記事 | バッチ収集したニュース記事 + AI生成コンテンツ |
| 3 | `user_profiles` | ユーザープロフィール | パーソナライズ情報 + 招待コード |
| 4 | `subscriptions` | サブスクリプション | Stripe課金状態・プラン情報 |
| 5 | `referrals` | 友達紹介 | 紹介者・被紹介者の関係と特典付与状態 |

### テーブル: `articles`

| カラム | 型 | NULL | 説明 |
|--------|----|------|------|
| `id` | uuid | NO | PK / 自動生成 |
| `published_at` | date | YES | 配信日（バッチで設定） |
| `source_url` | text | YES | 元記事URL |
| `title` | text | NO | 記事タイトル（必須） |
| `category` | text | YES | カテゴリ（経済・テック・社会など） |
| `summary` | text | YES | AI生成: 要約 |
| `background` | text | YES | AI生成: 背景・用語説明 |
| `supplement` | text | YES | AI生成: 補足・関連情報 |
| `speech_f1` | text | YES | AI生成: フレーム①（王道3ステップ）汎用版 |
| `speech_f2` | text | YES | AI生成: フレーム②（共感・問い）汎用版 |
| `speech_f3` | text | YES | AI生成: フレーム③（ミクロ→マクロ）汎用版 |
| `deeper_question` | text | YES | AI生成: 問題提起 |
| `is_free` | boolean | NO | 無料公開フラグ（1日3件中1件のみ `true`） |
| `created_at` | timestamptz | NO | 作成日時（自動） |

### テーブル: `user_profiles`

| カラム | 型 | NULL | 制約 | 説明 |
|--------|----|------|------|------|
| `id` | uuid | NO | PK | 自動生成 |
| `user_id` | uuid | NO | FK / UNIQUE | → `auth.users(id)` / 1ユーザー1件 |
| `referral_code` | text | NO | UNIQUE | 招待コード（登録時に自動生成・8文字英数字） |
| `industry` | text | YES | | 業種 |
| `job_type` | text | YES | | 職種 |
| `age` | integer | YES | | 年齢（具体的な数値。例: 42） |
| `company_size` | text | YES | | 会社規模 |
| `speech_style` | text | YES | | 話し方の好み |
| `keywords` | text[] | YES | | 仕事キーワード配列 |
| `updated_at` | timestamptz | NO | | 最終更新日時 |

### テーブル: `subscriptions`

| カラム | 型 | NULL | 制約 | 説明 |
|--------|----|------|------|------|
| `id` | uuid | NO | PK | 自動生成 |
| `user_id` | uuid | NO | FK / UNIQUE | → `auth.users(id)` |
| `stripe_customer_id` | text | YES | UNIQUE | Stripe顧客ID（例: `cus_xxx`） |
| `stripe_subscription_id` | text | YES | UNIQUE | StripeサブスクID（例: `sub_xxx`） |
| `plan` | text | NO | default `'free'` | `free` / `pro_monthly` / `pro_yearly` |
| `status` | text | NO | default `'inactive'` | `active` / `inactive` / `canceled` / `past_due` |
| `current_period_start` | timestamptz | YES | | 課金期間開始日時 |
| `current_period_end` | timestamptz | YES | | 課金期間終了日時 |
| `cancel_at_period_end` | boolean | NO | default `false` | 期末解約フラグ |
| `referral_rewarded_at` | timestamptz | YES | | 友達紹介特典（クーポン）をStripeに適用した日時 |
| `created_at` | timestamptz | NO | | 作成日時 |
| `updated_at` | timestamptz | NO | | Stripe Webhook で自動更新 |

### テーブル: `referrals`（新規）

| カラム | 型 | NULL | 制約 | 説明 |
|--------|----|------|------|------|
| `id` | uuid | NO | PK | 自動生成 |
| `referrer_id` | uuid | NO | FK | 招待した側 → `auth.users(id)` |
| `referred_id` | uuid | NO | FK / UNIQUE | 招待された側 → `auth.users(id)` / 1人は1回のみ |
| `referral_code` | text | NO | | 使用した招待コード（`user_profiles.referral_code` と対応） |
| `status` | text | NO | default `'pending'` | `pending` / `rewarded` / `expired` |
| `rewarded_at` | timestamptz | YES | | 特典付与完了日時 |
| `created_at` | timestamptz | NO | | 招待コード入力・登録日時 |

### テーブルリレーション

```
auth.users
    ├── user_profiles  (1:1)  ← user_id
    ├── subscriptions  (1:1)  ← user_id
    └── referrals      (1:N)  ← referrer_id / referred_id

articles  ※ユーザーとの直接FK関係なし（RLS + is_free フラグでアクセス制御）
```

---

## 7. 画面構成

```
/ （トップ）
  └─ 今日の記事一覧（無料: 1件 / 有料: 3件）

/article/[id]
  ├─ 記事タイトル・要約
  ├─ 背景・用語解説
  ├─ 補足情報
  ├─ スピーチフレーム選択（有料: 3種をタブで切り替え / 無料: 3種を読み物として一覧表示・切り替えUI なし）
  ├─ スピーチ生成・表示（汎用 or パーソナライズ）
  └─ 問題提起

/login        ─ ログイン
/register     ─ 会員登録（招待コード入力欄あり）
/pricing      ─ 料金プラン（友達紹介特典の説明含む）
/mypage       ─ マイページ（プラン管理・アーカイブ・紹介状況確認）
/profile      ─ スピーチプロフィール設定（有料限定）
/referral     ─ 友達紹介ページ（招待コード表示・共有・紹介状況）
/admin        ─ 管理画面
```

---

## 8. 友達紹介機能

### 概要

有料プランのユーザーが友人を紹介し、紹介された友人が有料プランに登録した場合、**紹介者・被紹介者の双方に1年間無料** の特典を付与する。

### 特典内容

| 対象 | 特典 | 実装方法 |
|------|------|---------|
| 被紹介者（新規登録者） | 1年間無料（trial_period_days: 365） | Stripe Checkout 作成時に `trial_period_days` を設定 |
| 紹介者（既存有料ユーザー） | 次の12ヶ月分無料 | Stripe coupon API（100%オフ・12ヶ月）をサブスクに適用 |

### 友達紹介フロー

```
① 有料ユーザーが /referral ページで招待コードを確認・共有
   （user_profiles.referral_code = 自動生成8文字コード）

② 新規ユーザーが /register 画面で招待コードを入力して登録
   → referrals テーブルに status='pending' でレコード作成

③ 被紹介者が有料プランに申し込む
   → Stripe Checkout に trial_period_days: 365 を付与して作成

④ 決済完了 Webhook を受信
   → referred_id = 被紹介者 AND status = 'pending' のレコードを検索

⑤ 該当レコードあり → 紹介者の subscriptions から stripe_subscription_id を取得
   → Stripe coupon API で 100%オフ・12ヶ月のクーポンを発行
   → 紹介者のサブスクリプションにクーポンを適用

⑥ referrals.status = 'rewarded' / rewarded_at = now() に更新
   → 紹介者・被紹介者それぞれの subscriptions.referral_rewarded_at を記録
   → 両ユーザーにメール通知（Resend など）
```

### 制限・ルール

- 招待コードは1ユーザーに1つ（`user_profiles.referral_code`）
- 1人のユーザーが招待を受けられるのは1回のみ（`referrals.referred_id` に UNIQUE 制約）
- 紹介者は何人でも紹介可能（`referrals.referrer_id` に UNIQUE 制約なし）
- 紹介者が有料プランでない場合の特典付与は保留（`status = 'pending'` のまま）
- 被紹介者が一定期間（例: 30日）内に有料プランに移行しない場合は `status = 'expired'` に更新

---

## 9. 技術スタック

| レイヤー | 技術 | 備考 |
|---------|------|------|
| フロントエンド | Next.js（App Router） | v0 で UI 生成 |
| スタイリング | Tailwind CSS + shadcn/ui | v0 デフォルト |
| ロジック実装 | Cursor | APIルート・バッチ等 |
| AI生成 | Claude API（Anthropic） | コンテンツ生成・パーソナライズ |
| ニュース収集 | NewsAPI or RSS | バッチ処理で使用 |
| DB | Supabase（PostgreSQL） | RLS によるアクセス制御 |
| 認証 | **Supabase Auth**（確定） | DBと同一プラットフォーム / FamilyBridge と技術統一 |
| 決済 | Stripe | Subscription API + coupon API（友達紹介特典） |
| メール送信 | Resend | 特典付与通知・リマインドメール |
| デプロイ | Vercel | CI/CD 自動化 |

---

## 10. 非機能要件

| 項目 | 要件 |
|------|------|
| レスポンシブ | モバイルファースト（通勤電車での利用想定） |
| 表示速度 | 記事一覧: 2秒以内 |
| バッチ信頼性 | 失敗時のリトライ・Slack/メールへのエラー通知 |
| セキュリティ | Stripe Webhook 署名検証、RLS（Row Level Security）設定 |
| PWA対応 | ホーム画面追加・オフラインキャッシュ（MVP後） |

---

## 11. 開発フェーズ

| Phase | 内容 | 完了条件 |
|-------|------|---------|
| Phase 1（MVP） | **DB構築 + Supabase認証 + 記事表示 + 無料/有料制限（RLS）+ バッチ処理** | ログイン/未ログインで見える記事が切り替わる。バッチで毎朝3記事が自動追加される |
| Phase 2 | Stripe 決済・サブスク管理（Webhook 処理） | 月額・年額プランの課金フローが動く。plan/statusがDBに反映される |
| Phase 3 | プロフィール登録・パーソナライズスピーチ生成（Claude API 連携） | プロフィールを基にリアルタイムでスピーチが生成される |
| Phase 4 | 友達紹介機能（referrals テーブル + Stripe coupon API 連携） | 招待コード入力→双方に1年無料クーポンが付与される |
| Phase 5 | 過去記事アーカイブ・マイページ・お気に入り・PWA 対応 | 過去記事が検索・閲覧できる。PWAでホーム追加できる |

### Phase 1（MVP）の詳細スコープ

```
[DB層]
- Supabase プロジェクト作成
- テーブル作成（articles / user_profiles / subscriptions）
- RLS ポリシー設定
- インデックス作成

[認証]
- Supabase Auth メール/パスワード認証
- ログイン / 会員登録 / ログアウト画面
- セッション管理（Next.js middleware）

[記事表示]
- トップ画面（無料: 1件 / ログイン済み: 3件）
- 記事詳細画面（3フレームのスピーチ表示）
- 無料ユーザー: 3フレームを読み物として一覧表示
- ログインユーザー: タブ切り替えで3フレーム閲覧

[バッチ処理]
- Supabase Edge Functions + cron（毎朝6:00）
- ビジネス系ニュース3件収集 → Claude API で7フィールド生成 → DB保存
```
