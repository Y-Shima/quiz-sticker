# Quiz Sticker

[English README](./README.md)

AWS のクイズ5問に答えて、自分のドット絵ステッカーを作るアプリです。ハッカソン
*Amplify your Ideas* 向けに作りました。非公式で、AWS とは関係がなく、AWS 認定試験でもありません。

`data/questions.yaml` のクイズ問題(日本語・英語・中国語、463問)は、作者が Kiro を使って独自に作成しました。

## 使い方

1. 言語(日本語 / English / 中文)を選び、ニックネームを入力します(半角の英数字と記号で8文字まで。大文字で表示されます)。
2. 5問に答えます(1問10秒)。判定はサーバーで行います。
3. 自撮りを撮り、キャラクターを選びます。ステッカーは15〜30秒ほどで生成されます。
   待っている間に、間違えた問題の解説が表示されます(全問正解のときはワンポイントの解説です)。
4. ステッカーを保存します。ランキングページ(`/ranking.html`)にも載ります。

利用制限: ステッカーは、1端末1日1枚、全体で1日30枚までです(日本時間)。クイズは何回でも遊べます。

## プライバシー

- 自撮り写真は、ステッカーを作る間だけメモリ上に置きます。保存もログ出力もせず、ブラウザからも使用後すぐに消します。
- 完成したステッカー画像とニックネームは保存され、ランキングページに表示されます。撮影の前に、画面でその旨を知らせます。
- ニックネームは、NG ワードリストと Amazon Bedrock Guardrails で確認します。運営者は結果を非表示にできます(下記)。

## 構成

- **フロントエンド**: Vite + TypeScript + Tailwind CSS。AWS Amplify(Gen 3)でホスティングします。Amplify のバックエンド(データベース機能)は使いません。
- **クイズ API**: AWS Lambda(Node.js 24、arm64)の関数 URL。AWS SAM(`template.yaml`)でデプロイします。
  クイズは状態を持たず、問題、シャッフルした選択肢の順番、結果を、HMAC で署名したトークンに入れます。
  回答するまで、クライアントに正解は渡しません。ランクもサーバーが決めます。
- **ステッカー API**: 2つ目の Lambda。名前の確認、1日の上限の加算(DynamoDB、原子的)を行い、Google の Vertex AI
  (Workload Identity Federation、鍵を持たない方式)に、マゼンタ一色の背景でキャラクターを描かせます。
  背景を取り除いて、パネルの上にキャラクターを重ね、ドット文字(Press Start 2P)を描きます。
  完成した画像は S3、結果は DynamoDB に保存します。
- **ランキング**: 新しい結果ができるたびに、Lambda が `ranking/ranking.json` を S3 に書きます。ページは CloudFront
  経由でそれを読みます(S3 は非公開、キャッシュ15秒)。ランキングを見るだけでは Lambda を呼びません。
- **運営用 Lambda**: URL を持たず、IAM の認証でだけ呼べます。結果の一覧、非表示、再表示、ランキングの再作成ができます。

## 開発

```bash
npm install
npm test                           # 名前の規則と言語判定
cp .env.local.example .env.local   # VITE_API_URL、VITE_STICKER_URL、VITE_RANKING_URL を設定
npm run dev

cd functions/api && npm install && npm test   # クイズの判定、名前の確認、背景の除去
```

## デプロイ

環境(`preview`、`production`)ごとに、SAM のスタックを1つ作ります。

```bash
aws ssm put-parameter --name /quiz-sticker/preview/token_secret --type SecureString --value "$(openssl rand -base64 48)"
# /quiz-sticker/google_credentials: Workload Identity Federation の認証設定(秘密の値は含まない)
# Google 側で、ロール quiz-sticker-<env>-sticker-role を信頼させます(サービスアカウントに roles/iam.workloadIdentityUser)。
./scripts/build.sh                                      # 問題データ、共有ファイル、sam build、ネイティブの canvas
sam deploy --stack-name quiz-sticker-preview --resolve-s3 --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides Env=preview "AllowedOrigins=https://<preview の URL>,http://localhost:5173" \
  GcpProject=<Google のプロジェクト> LimitEnabled=false
aws amplifygen3 var set VITE_API_URL <スタックの出力の ApiUrl> -e preview
aws amplifygen3 var set VITE_STICKER_URL <スタックの出力の StickerUrl> -e preview
aws amplifygen3 var set VITE_RANKING_URL <スタックの出力の PublicUrl> -e preview
aws amplifygen3 deploy
```

`LimitEnabled=false` にすると、開発用に1日の上限が無効になります。本番は `true` にしてください。

## ランキングの運用

不適切な名前の結果を非表示にします。

```bash
F=$(aws cloudformation describe-stacks --stack-name quiz-sticker-production --query "Stacks[0].Outputs[?OutputKey=='AdminFunctionName'].OutputValue" --output text)
aws lambda invoke --function-name $F --payload '{"action":"list"}' --cli-binary-format raw-in-base64-out out.json && cat out.json
aws lambda invoke --function-name $F --payload '{"action":"hide","sk":"<list で出た sk>"}' --cli-binary-format raw-in-base64-out out.json
```

`unhide` で元に戻し、`rebuild` で `ranking.json` を作り直します。

## QR コード

`node scripts/make-qr.mjs [https://base.url]` で、`public/qr.html` を作ります。アプリとランキングの QR コードを、
1画面に1つずつ表示する印刷用のページです(`/qr.html` で配信されます)。

## ライセンス

MIT。`LICENSE` と `NOTICE` を参照してください。
