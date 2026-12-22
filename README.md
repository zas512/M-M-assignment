# Ledger Review

A single-page Next.js demo for the Excel & Cost Accountant assessment. Upload a PDF batch, examine the ranked results and their evidence, and ask questions about a candidate or the whole batch.

## Run locally

Use Node.js 24 and npm. From this directory, run:

```powershell
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm run dev
```

Set `OPENROUTER_API_KEY` in `.env.local` before starting the app. Open [localhost:3000](http://localhost:3000). Keep the key on the server.

| Environment variable | Purpose |
| --- | --- |
| `OPENROUTER_API_KEY` | Required OpenRouter API key |
| `OPENROUTER_MODEL` | Optional structured-output model. Defaults to `z-ai/glm-5.3:free` |

**Use sample PDFs** runs three fictional résumés and one intentionally unreadable PDF through the upload flow. The free model is suited to that small demo. The 162-file corpus needs at least 162 model requests under the current one-request-per-file flow. Use a sufficient quota or select a compatible paid model for a full run. Provider routing requires structured output and excludes providers that collect request data. Endpoint availability may vary by model and account. [Free model limits](https://openrouter.ai/collections/free-models) · [OpenRouter provider routing](https://openrouter.ai/docs/guides/routing/provider-selection)

## How it works

- The review route extracts page text, requests structured facts from OpenRouter, and checks evidence against the cited PDF pages.
- TypeScript computes tenure, ratings, points, gates, and ranks. Scoring uses documented duties and credentials. A failed or partially readable file is listed separately without a score.
- Candidate and general batch Q&A show verified source excerpts. The 12-month materials invoicing question uses the scored evidence in code. Batch results show complete and unassessable counts.
- The browser tab holds the batch. Refreshing clears it. Only the four fictional demo PDFs are packaged with the app.

## Verify and deploy

```powershell
npm run lint
npm test
npm run build
```

Import this app directory as a Next.js project in Vercel. Set the same environment variables in the project's settings and deploy. Keep the assessment's original PDFs outside the repository.

[Architecture and checklist](ARCHITECTURE.md) · [Recording walkthrough and bias notes](DEMO.md)
