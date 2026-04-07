# 朝礼スピーチGO — v0 デザイン指示プロンプト集

> **使い方**
> 1. [v0.dev](https://v0.dev) を開く
> 2. 各STEPのプロンプトをコピーして v0 のチャットに貼り付ける
> 3. 気に入ったデザインが出たら「Open in v0」→ Cursor にエクスポート
> 4. STEP 1（デザインシステム）を最初に生成し、以降の画面はそれを参照して統一感を保つ

---

## ✅ 共通デザイン方針（すべてのプロンプトに前提として読み込まれる）

```
サービス名: 朝礼スピーチGO
キャッチコピー: 今日のスピーチを1分で準備
ターゲット: 朝礼スピーチ当番のある日本の会社員（30〜50代男性が中心）
用途: 通勤電車の中でサッと開いて、今日の朝礼スピーチを素早く準備する

デザイン方針:
- フレームワーク: Next.js + Tailwind CSS + shadcn/ui
- 言語: 日本語UI
- デバイス: モバイルファースト（スマートフォン縦画面を基本）
- カラーパレット:
    - Primary: ネイビー (#1E3A5F) — 信頼・ビジネス感
    - Accent: スカイブルー (#3B82F6) — ボタン・ハイライト
    - Background: ホワイト (#FFFFFF) / ライトグレー (#F8FAFC)
    - Text: ダークグレー (#1E293B)
    - Success: グリーン (#10B981)
    - Premium badge: ゴールド (#F59E0B)
- トーン: クリーン・プロフェッショナル・使いやすい（派手さ不要）
- フォント: システムフォント（日本語表示を考慮）
- カード型レイアウトを多用する
- 余白を広めにとる（ゆとりのあるUI）
```

---

## STEP 1｜トップページ（記事一覧）

> **このページの目的**: アプリのメイン画面。ログイン状態によって表示記事数が変わる。

```
Create a mobile-first Japanese business app called "朝礼スピーチGO" (Morning Assembly Speech GO).

Design the TOP PAGE (article list) with these requirements:

**Header:**
- Logo text "朝礼スピーチGO" on the left (navy #1E3A5F, bold)
- Tagline below logo: "今日のスピーチを1分で準備"（small, gray）
- Login button on the right (for non-logged-in users) OR user avatar icon (for logged-in users)
- Clean white header with subtle bottom border

**Today's date display:**
- Show current date in Japanese format: "2026年3月22日（日）今日のニュース"
- Left-aligned, below header

**Article cards (3 cards total):**
- Each card shows:
  - Category badge (e.g., "経済" "テック" "経営") — small colored pill badge
  - Article title (bold, 2 lines max with ellipsis)
  - Short summary (2 lines, gray text)
  - "スピーチを読む →" link button at bottom right

- Card #1: Fully visible and clickable (this is the free article)
- Card #2 and #3: Shown with a premium blur/lock overlay:
  - Dimmed card with a lock icon (🔒) in the center
  - Text overlay: "有料プランで閲覧"
  - "プランを見る" button in gold (#F59E0B)

**Bottom CTA section (for non-logged-in users):**
- Banner: "3記事すべて読む + パーソナライズスピーチ"
- Price: "月額 ¥300〜"
- Button: "プランを見る"（Primary navy button）
- Small text: "友達を紹介すると1年無料"

**Design:**
- White background with light gray card backgrounds
- Generous padding and spacing
- Mobile width: 390px
- shadcn/ui Card, Badge, Button components
- Tailwind CSS
- Japanese text throughout
```

---

## STEP 2｜記事詳細ページ（スピーチ表示）— 無料ユーザー版

> **このページの目的**: 記事の内容とスピーチ事例を表示。無料ユーザーは3フレームを読み物として一覧表示（タブUI なし）。

```
Design the ARTICLE DETAIL PAGE for a Japanese business speech preparation app "朝礼スピーチGO".

This is the FREE USER version (no tabs, all 3 speech frameworks shown as reading material).

**Header:**
- Back button (←) on the left
- "朝礼スピーチGO" logo centered
- Login button on the right

**Article section:**
- Category badge (e.g., "経済") + Published date ("2026年3月22日")
- Article title (large, bold, 2-3 lines)
- Thin divider

**Content sections (in order, with clear section headers):**

1. 📰 **記事要約**
   - Short paragraph summarizing the news article (about 150 characters)
   - Light blue background card

2. 📚 **背景・用語解説**
   - Background information and term explanations
   - White card with subtle left border accent

3. 💡 **補足情報**
   - Related additional context
   - White card

4. **スピーチ事例（3種）** — Section header with subtitle: "3つのフレームで読んでみましょう"
   - NOTE: For free users, NO tabs. All 3 frames shown vertically as reading material.
   - Each frame displayed as a card with:
     - Frame number badge + Frame name (e.g., "①王道3ステップ型", "②共感・問い型", "③ミクロ→マクロ型")
     - Short description of the frame style (1 line, gray italic)
     - The speech text in a readable format (monospace-like, with good line height)
     - ⚠️ Small note at bottom of frame: "※自分ごと化は汎用的なサンプルです。有料登録でパーソナライズされます。"

5. 🤔 **今日の問い**
   - "deeper_question" — a thought-provoking question about the article
   - Highlighted box with accent color left border

**Bottom CTA:**
- Sticky bottom bar: "有料登録でフレームを選んで使える + パーソナライズ対応"
- Button: "プランを見る（月額¥300〜）" — gold/primary button

**Design:**
- Clean reading-focused layout
- Generous line height for Japanese text (1.8)
- Mobile-optimized, 390px wide
- shadcn/ui components (Card, Badge, Separator)
- Navy + blue accent color scheme
```

---

## STEP 3｜記事詳細ページ（スピーチ表示）— 有料ユーザー版

> **このページの目的**: 有料ユーザー向け。タブでフレームを切り替え、パーソナライズされたスピーチを生成できる。

```
Design the ARTICLE DETAIL PAGE for a Japanese business speech preparation app "朝礼スピーチGO".

This is the PAID USER (Pro) version with tab switching and personalized speech generation.

**Header:**
- Back button (←) on the left
- "朝礼スピーチGO" logo centered
- User avatar/icon with small "Pro" badge on the right

**Article section:**
- Category badge + date
- Article title (large, bold)

**Content sections (same as free version):**
1. 📰 記事要約 (in a light blue card)
2. 📚 背景・用語解説
3. 💡 補足情報

**Speech Framework Tabs:**
- Tab bar with 3 tabs:
  - "①王道3ステップ"
  - "②共感・問い"
  - "③ミクロ→マクロ"
- Active tab: navy background with white text
- Inactive tabs: white background with gray text
- Each tab panel shows:
  - Frame description (1 line, italic gray)
  - Speech text content (pre-formatted, good line height)

**Personalization section (below speech text):**
- Section: "パーソナライズして生成"
- Shows current profile summary: "42歳 / 営業 / IT業界" (in small gray chips/badges)
- Button: "✨ 自分用に生成" — accent blue, with AI sparkle icon
- Loading state: show spinner with "AIが生成中..." text
- Generated result appears below in a highlighted card (slightly different background)
- "📋 コピーする" button at bottom of generated text

**🤔 今日の問い section:**
- Same as free version

**Design:**
- Clean professional look
- Tab transition animation suggested
- Copy button with toast notification: "コピーしました！"
- Mobile-first, 390px
- shadcn/ui Tabs, Card, Button, Badge components
- Navy (#1E3A5F) + blue (#3B82F6) color scheme
```

---

## STEP 4｜ログイン・会員登録ページ

> **このページの目的**: メール/パスワード認証。登録画面には招待コード入力欄あり。

```
Design a LOGIN and REGISTRATION page for a Japanese business app "朝礼スピーチGO".

Create TWO screens side by side for reference:

**Screen A: ログイン (Login)**
- App logo + name at top center: "朝礼スピーチGO" with small icon
- Card centered on page
- Form fields:
  - メールアドレス (email input with envelope icon)
  - パスワード (password input with eye toggle)
- Button: "ログイン" (full-width, navy primary)
- Separator: "または"
- Social login (optional/future): Google button (outlined)
- Link: "パスワードを忘れた方はこちら"
- Bottom link: "アカウントをお持ちでない方は → 新規登録"

**Screen B: 新規登録 (Registration)**
- Same header as login
- Form fields:
  - メールアドレス (email input)
  - パスワード (password input with strength indicator)
  - パスワード確認 (confirm password)
  - 招待コード（任意）:
    - Label: "友達の招待コードをお持ちの方"
    - Placeholder: "例: ABC12345"
    - Helper text: "✨ 入力すると1年間無料で利用できます！"
    - Input with a gold/yellow highlight border to draw attention
- Button: "登録する" (full-width, navy primary)
- Small text: "登録することで利用規約・プライバシーポリシーに同意したものとみなします"
- Bottom link: "すでにアカウントをお持ちの方は → ログイン"

**Design:**
- Clean, minimal form design
- The referral code input should visually stand out (gold/yellow border or background tint)
- Mobile-first card layout with white card on light gray background
- Form validation states: error (red), success (green)
- shadcn/ui Input, Button, Card, Label components
- Japanese text throughout
```

---

## STEP 5｜料金プランページ

> **このページの目的**: プラン比較と申し込み。友達紹介特典もここで訴求する。

```
Design a PRICING PAGE for a Japanese business app "朝礼スピーチGO".

**Header:**
- Back button
- Title: "プランを選ぶ"

**Plan comparison section:**

Free Plan card:
- Label: "無料プラン"
- Price: "¥0"
- Features list:
  - ✅ 今日の記事1件を閲覧
  - ✅ 3種のスピーチフレームを読み物として閲覧
  - ❌ 3記事すべて閲覧（有料）
  - ❌ フレーム切り替え・選択（有料）
  - ❌ パーソナライズスピーチ（有料）
  - ❌ 過去記事アーカイブ（有料）
- Button: "現在のプラン" (disabled, gray)

Pro Monthly card (highlighted with navy border):
- Badge: "人気" (gold badge top right)
- Label: "月額プロ"
- Price: "¥300 / 月"
- Features list (all green checkmarks):
  - ✅ 毎日3記事すべて閲覧
  - ✅ 3フレームを切り替えて使える
  - ✅ パーソナライズスピーチ生成
  - ✅ 過去の全記事アーカイブ
- Button: "月額プランに登録" (navy, full-width)

Pro Yearly card:
- Badge: "お得！44%OFF" (green badge)
- Label: "年額プロ"
- Price: "¥2,000 / 年" + subtext "（月167円相当）"
- Same feature list as monthly
- Button: "年額プランに登録" (outlined navy button)

**Friend Referral Banner (below plan cards):**
- Section with a warm gold/yellow background
- Icon: 🎁
- Title: "友達を紹介して、お互い1年間無料！"
- Body text: "あなたの招待コードを友達にシェアするだけ。友達が有料プランに登録すると、あなたも友達も1年間無料になります。"
- Small print: "※特典は友達の初回有料プラン登録完了後に付与されます"
- Button: "招待コードを確認する →" (gold outlined button)

**Design:**
- Mobile-first vertical card layout (stack all 3 plans vertically)
- Monthly plan slightly highlighted with a navy border
- Clear feature comparison with ✅ and ❌ icons
- Warm gold CTA for the referral section
- shadcn/ui Card, Badge, Button, Separator
- Japanese text throughout
```

---

## STEP 6｜マイページ

> **このページの目的**: プラン確認・紹介コード・プロフィール設定へのリンクを集約したハブページ。

```
Design a MY PAGE (マイページ) for a Japanese business app "朝礼スピーチGO".

**Header:**
- "マイページ" title centered
- Settings icon (gear) on the right

**User info section:**
- User avatar (initials-based circle avatar, navy background)
- Email address (partially masked: ya***@gmail.com)
- Plan badge: "Proプラン" (gold badge) OR "無料プラン" (gray badge)
- Plan status: "有効期限: 2027年3月22日まで" (small gray text)

**Menu cards (list of action items):**
Use Card or list rows with arrow (→) for each:

1. 👤 スピーチプロフィール設定
   - Subtitle: "業種・職種・年齢などを登録"
   - Shows completion: "設定済み: 5/6項目" (with progress bar)

2. 🎁 友達紹介
   - Subtitle: "招待コードをシェアして1年無料"
   - Shows: "あなたの招待コード: ABC12345" (in a small code chip with copy icon)
   - Subtext: "紹介実績: 2名 招待済み"

3. 📚 過去記事アーカイブ
   - Subtitle: "これまでの全記事を検索・閲覧"

4. 💳 プラン・お支払い管理
   - Subtitle: "プランの変更・解約はこちら"

5. 📬 メール通知設定
   - Subtitle: "通知の ON/OFF を設定"

**Logout button:**
- At the bottom, text link style: "ログアウト" (gray, not prominent)

**Design:**
- Clean list-style menu with card rows
- Each row: icon + title + subtitle + arrow
- The referral code should be displayed prominently with a tap-to-copy chip
- Mobile-first, lots of vertical whitespace
- shadcn/ui Card, Avatar, Badge, Progress, Separator
- Japanese text
```

---

## STEP 7｜友達紹介ページ

> **このページの目的**: 招待コードの確認・共有と、紹介状況の一覧。

```
Design a FRIEND REFERRAL PAGE (友達紹介) for a Japanese business app "朝礼スピーチGO".

**Header:**
- Back button
- Title: "友達紹介"

**Hero section:**
- Large gift icon 🎁 or illustration
- Title: "友達を紹介してお互い1年無料！"
- Body: "あなたの招待コードを友達にシェアしましょう。友達が有料プランに登録すると、あなたも友達も1年間完全無料になります。"

**Your referral code box:**
- Label: "あなたの招待コード"
- Large code display: "ABC12345" (large monospace font, navy on light blue background)
- Two action buttons below:
  - "📋 コードをコピー" (outlined button)
  - "📱 LINEでシェア" (green LINE-colored button)
- Share URL text: "https://speechgo.app/register?ref=ABC12345" (small, copyable)

**How it works (ステップ説明):**
- 3-step visual:
  - Step 1: "招待コードをシェア"
  - Step 2: "友達が登録・有料プランに申し込み"
  - Step 3: "あなたと友達、両方に1年間無料が付与！"
- Simple horizontal step indicator with icons

**Referral status section:**
- Title: "紹介状況"
- Stats row:
  - "紹介済み: 2名"
  - "特典付与済み: 1名"
- List of referred users (anonymized):
  - "ya***@gmail.com — 特典付与済み ✅ (2026年2月15日)"
  - "ta***@yahoo.co.jp — 審査中 ⏳ (2026年3月10日)"
- Empty state (if no referrals):
  - Illustration or emoji
  - "まだ紹介実績はありません。友達にシェアしてみましょう！"

**Terms note:**
- Small gray text at bottom: "※特典は友達の初回有料プラン登録完了後に付与。紹介コードは1回のみ使用可能です。"

**Design:**
- Friendly, slightly warmer tone than other pages (this is celebratory)
- Gold/yellow accents for the reward theme
- Code display box should be visually prominent (easy to find and copy)
- Clear step-by-step guide
- Mobile-first
- shadcn/ui Card, Badge, Button, Separator
- Japanese text
```

---

## STEP 8｜スピーチプロフィール設定ページ

> **このページの目的**: パーソナライズスピーチのための情報を登録するフォーム（有料ユーザー限定）。

```
Design a SPEECH PROFILE SETTINGS PAGE (スピーチプロフィール設定) for a Japanese business app "朝礼スピーチGO".

This page is for paid users to personalize their AI-generated speeches.

**Header:**
- Back button
- Title: "スピーチプロフィール"
- Save button on the right: "保存" (navy text button)

**Intro section:**
- Small info box: "プロフィールを登録すると、あなたの業種・職種・年齢に合わせたスピーチをAIが生成します。"
- Progress indicator: "5 / 6 項目 入力済み" with a thin progress bar

**Form fields:**

1. 業種 (Industry)
   - Label: "業種"
   - Select dropdown or segmented options:
     IT / 製造業 / 金融・保険 / 医療・福祉 / 小売・流通 / サービス業 / 教育 / 不動産 / その他

2. 職種 (Job Type)
   - Label: "職種"
   - Select dropdown:
     営業 / エンジニア・技術職 / 管理職・マネージャー / 企画・マーケティング / 経理・財務 / 人事・総務 / 経営者・役員 / その他

3. 年齢 (Age)
   - Label: "年齢"
   - Number input (integer only): placeholder "42"
   - Helper text: "AIがあなたの立場に合ったトーンでスピーチを作成します"

4. 会社規模 (Company Size)
   - Label: "会社規模"
   - Radio buttons or pill selector:
     スタートアップ（〜30名）/ 中小企業（30〜300名）/ 大企業（300名以上）

5. 話し方の好み (Speech Style)
   - Label: "話し方の好み"
   - 3 cards to choose from (radio-style):
     - "真面目・論理的" — "データや根拠を重視したスタイル"
     - "親しみやすい" — "話しかけるような温かみのあるスタイル"
     - "簡潔・スマート" — "短くまとめたシャープなスタイル"

6. キーワード (Keywords)
   - Label: "仕事に関するキーワード（任意）"
   - Tag input: user can add tags
   - Placeholder: "例: DX推進、製造ライン、新規開拓"
   - Helper: "あなたの業務に関わるキーワードを入れると、スピーチの自分ごと化精度が上がります"
   - Example tags shown: [DX推進 ×] [顧客管理 ×]

**Save button (bottom):**
- Full-width navy button: "プロフィールを保存する"
- After save: success toast: "プロフィールを保存しました ✅"

**Design:**
- Form-focused clean layout
- Each section with clear labels and helper text
- The speech style selector uses card-style radio buttons (visually engaging)
- Tag input for keywords
- Mobile-first
- shadcn/ui Input, Select, RadioGroup, Card, Badge (for tags), Button
- Japanese text throughout
```

---

## 💡 v0 活用のコツ

1. **STEP 1〜2 をまず生成** → デザインシステムを固める
2. 気に入らない部分は「もっとシンプルに」「余白を増やして」「カードを角丸にして」など追加指示を出す
3. 各画面は **別チャット** で生成すると安定する（コンテキストをリセット）
4. 生成されたコードは **「Open in v0」→「Export to Cursor」** でそのまま Cursor に渡せる
5. カラーパレットが崩れたら「Use navy #1E3A5F as primary color throughout」と補足指示する
6. モバイル表示の確認: v0 プレビューの横幅を 390px に変更して確認する
