# Quiz Sticker

[日本語版 README](./README_JA.md)

Answer 5 AWS quiz questions and get a pixel-art sticker of yourself. Built for the
*Amplify your Ideas* hackathon. Unofficial: not affiliated with AWS, and not an AWS certification exam.

The quiz questions in `data/questions.yaml` (463 questions in Japanese, English and Chinese)
were written by the author with Kiro.

## How it works

1. Pick a language (Japanese / English / Chinese), enter a nickname (half-width letters, numbers and symbols, up to 8 characters, shown in upper case).
2. Answer 5 questions, 10 seconds each. The result is judged on the server.
3. Take a selfie and pick a character class. A sticker is generated in about 15 to 30 seconds.
   While you wait, the questions you missed are explained (or, with a perfect score, you get a few extra tips).
4. Save the sticker. It also appears on the ranking page (`/ranking.html`).

Limits: 1 sticker per device per day and 30 stickers per day in total (Japan time). The quiz itself is unlimited.

## Privacy

- The selfie is only held in memory while the sticker is made. It is never stored or logged, and the browser drops it right after use.
- The finished sticker image and the nickname are stored and shown on the ranking page. The app says so before the photo is taken.
- Nicknames are checked against a word list and Amazon Bedrock Guardrails. An operator can hide a result (see below).

## Architecture

- **Frontend**: Vite + TypeScript + Tailwind CSS, hosted on AWS Amplify (Gen 3). No Amplify backend (no database service of Amplify) is used.
- **Quiz API**: AWS Lambda (Node.js 24, arm64) with a Function URL, deployed with AWS SAM (`template.yaml`).
  The quiz is stateless: questions, the shuffled choice order and the result are carried in HMAC-signed tokens.
  The client never receives the correct answer before it answers, and the rank comes from the server.
- **Sticker API**: a second Lambda. It checks the name, counts the daily limit (DynamoDB, atomic), asks Google Vertex AI
  (Workload Identity Federation, no stored key) for the character on a flat magenta background, removes the background,
  puts the character on a panel and draws the text with a pixel font (Press Start 2P).
  Finished stickers go to S3, results to DynamoDB.
- **Ranking**: after every new result the Lambda writes `ranking/ranking.json` to S3. The page reads it through CloudFront
  (S3 stays private, 15 seconds cache), so viewing the ranking does not call any Lambda.
- **Admin Lambda**: no URL, invoked with IAM credentials only. It lists, hides and unhides results and rewrites the ranking.

## Develop

```bash
npm install
npm test                           # name rules and language detection
cp .env.local.example .env.local   # set VITE_API_URL, VITE_STICKER_URL, VITE_RANKING_URL
npm run dev

cd functions/api && npm install && npm test   # quiz logic, name check, background removal
```

## Deploy

One SAM stack per environment (`preview`, `production`).

```bash
aws ssm put-parameter --name /quiz-sticker/preview/token_secret --type SecureString --value "$(openssl rand -base64 48)"
# /quiz-sticker/google_credentials: a Workload Identity Federation credential configuration (no secret inside).
# The Google side must trust the role quiz-sticker-<env>-sticker-role (roles/iam.workloadIdentityUser on the service account).
./scripts/build.sh                                      # questions, shared files, sam build, native canvas module
sam deploy --stack-name quiz-sticker-preview --resolve-s3 --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides Env=preview "AllowedOrigins=https://<your-preview-url>,http://localhost:5173" \
  GcpProject=<google-project> LimitEnabled=false
aws amplifygen3 var set VITE_API_URL <ApiUrl from the stack outputs> -e preview
aws amplifygen3 var set VITE_STICKER_URL <StickerUrl from the stack outputs> -e preview
aws amplifygen3 var set VITE_RANKING_URL <PublicUrl from the stack outputs> -e preview
aws amplifygen3 deploy
```

`LimitEnabled=false` turns the daily limits off for development. Keep it `true` in production.

## Operating the ranking

Hide a result with an inappropriate name:

```bash
F=$(aws cloudformation describe-stacks --stack-name quiz-sticker-production --query "Stacks[0].Outputs[?OutputKey=='AdminFunctionName'].OutputValue" --output text)
aws lambda invoke --function-name $F --payload '{"action":"list"}' --cli-binary-format raw-in-base64-out out.json && cat out.json
aws lambda invoke --function-name $F --payload '{"action":"hide","sk":"<sk from list>"}' --cli-binary-format raw-in-base64-out out.json
```

`unhide` reverses it, and `rebuild` rewrites `ranking.json`.

## QR codes

`node scripts/make-qr.mjs [https://base.url]` writes `public/qr.html`, a printable page with one QR code per screen
(the app and the ranking), served at `/qr.html`.

## License

MIT. See `LICENSE` and `NOTICE`.
