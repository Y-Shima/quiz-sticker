# Quiz Sticker

Answer 5 AWS quiz questions and get a pixel-art sticker of yourself. Built for the
*Amplify your Ideas* hackathon. Unofficial: not affiliated with AWS, and not an AWS certification exam.

The quiz questions in `data/questions.yaml` (464 questions in Japanese, English and Chinese)
were written by the author with Kiro.

## Architecture

- **Frontend**: Vite + TypeScript + Tailwind CSS, hosted on AWS Amplify (Gen 3).
- **API**: AWS Lambda (Node.js 24, arm64) with a Function URL, deployed with AWS SAM (`template.yaml`).
  The quiz is stateless: questions, the shuffled choice order and the result are carried in HMAC-signed tokens.
  The client never receives the correct answer before it answers.

Status: the quiz (language, name, 5 questions, result) works. Sticker generation and the ranking are in progress.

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
node scripts/convert-questions.mjs                      # data/questions.yaml -> functions/api/questions.json
aws ssm put-parameter --name /quiz-sticker/preview/token_secret --type SecureString --value "$(openssl rand -base64 48)"
sam build && sam deploy --stack-name quiz-sticker-preview --resolve-s3 --capabilities CAPABILITY_IAM \
  --parameter-overrides Env=preview "AllowedOrigins=https://<your-preview-url>,http://localhost:5173"
aws amplifygen3 var set VITE_API_URL <ApiUrl from the stack outputs> -e preview
aws amplifygen3 deploy
```

## License

MIT. See `LICENSE` and `NOTICE`.
