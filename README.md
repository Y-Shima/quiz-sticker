# Quiz Sticker

Answer 5 AWS quiz questions and get a pixel-art sticker of yourself. Built for the
*Amplify your Ideas* hackathon. Unofficial: not affiliated with AWS, and not an AWS certification exam.

The quiz questions in `data/questions.yaml` (464 questions in Japanese, English and Chinese)
were written by the author with Kiro.

## Architecture

- **Frontend**: Vite + TypeScript + Tailwind CSS, hosted on AWS Amplify (Gen 3).
- **Quiz API**: AWS Lambda (Node.js 24, arm64) with a Function URL, deployed with AWS SAM (`template.yaml`).
  The quiz is stateless: questions, the shuffled choice order and the result are carried in HMAC-signed tokens.
  The client never receives the correct answer before it answers.
- **Sticker API**: a second Lambda. It checks the name (word list + Amazon Bedrock Guardrails), counts the daily limit
  (DynamoDB, atomic), asks Google Vertex AI (Workload Identity Federation, no stored key) for the character on a flat
  magenta background, removes the background, puts the character on a panel and draws the text with a pixel font.
  The selfie is only held in memory and is never stored or logged. Finished stickers go to S3, results to DynamoDB.

Status: the quiz and the sticker creation (character, photo, generation, saving) work. The ranking page is in progress.

## Develop

```bash
npm install
npm test                      # name rules and language detection
cp .env.local.example .env.local   # set VITE_API_URL
npm run dev

cd functions/api && npm install && npm test
```

## Deploy

```bash
aws ssm put-parameter --name /quiz-sticker/preview/token_secret --type SecureString --value "$(openssl rand -base64 48)"
# /quiz-sticker/google_credentials: a Workload Identity Federation credential configuration (no secret inside)
./scripts/build.sh                                      # questions, shared files, sam build, native canvas module
sam deploy --stack-name quiz-sticker-preview --resolve-s3 --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides Env=preview "AllowedOrigins=https://<your-preview-url>,http://localhost:5173" \
  GcpProject=<google-project> LimitEnabled=false
aws amplifygen3 var set VITE_API_URL <ApiUrl from the stack outputs> -e preview
aws amplifygen3 var set VITE_STICKER_URL <StickerUrl from the stack outputs> -e preview
aws amplifygen3 deploy
```

`LimitEnabled=false` turns the daily limits (1 sticker per device and 30 per day, Japan time) off for development.

## License

MIT. See `LICENSE` and `NOTICE`.

## Operating the ranking

Hide a result with an inappropriate name (the Lambda has no URL; it is invoked with your AWS credentials):

```bash
F=$(aws cloudformation describe-stacks --stack-name quiz-sticker-preview --query "Stacks[0].Outputs[?OutputKey=='AdminFunctionName'].OutputValue" --output text)
aws lambda invoke --function-name $F --payload '{"action":"list"}' --cli-binary-format raw-in-base64-out out.json && cat out.json
aws lambda invoke --function-name $F --payload '{"action":"hide","sk":"<sk from list>"}' --cli-binary-format raw-in-base64-out out.json
```

`unhide` reverses it, and `rebuild` rewrites `ranking.json`. The ranking page reads that file through CloudFront (cached for 15 seconds).

## QR codes

`node scripts/make-qr.mjs [https://base.url]` writes `public/qr.html`, a printable page with QR codes for the app and the ranking (served at `/qr.html`).
