# Hiring Review Chatbot Architecture

One Next.js App Router project in `hiring-review/`, deployed to Vercel. One screen contains multi-file upload, the ranking table, an evidence panel, and chat with Candidate and Whole batch scopes. The active batch lives in the browser tab and resets on refresh.

## Project setup

- [x] Scaffold Next.js with the official CLI using TypeScript, App Router, ESLint, and npm.
- [x] Install `unpdf` for page text, `ai` and `@ai-sdk/openai` for server-side model calls, and `zod` for data validation.
- [x] Verify `npm run lint` and `npm run build`.
- [x] Extract page text from one sample PDF locally and verify the AI and schema libraries load.

Run `npm run dev` from the `hiring-review` folder to open the starter on `http://localhost:3000`.

## App structure

| Location | Role |
| --- | --- |
| `app/page.tsx` | Upload, file status, ranking, evidence, and Q&A for the current batch |
| `app/api/review/route.ts` | Read one PDF, call the model for structured facts, validate citations, and return the scored review |
| `app/api/ask/route.ts` | Answer from one résumé at a time with cited, validated claims |
| `lib/scoring.ts` | Pure TypeScript for tenure, ratings, points, gates, and batch ranking |
| `lib/evidence.ts` | Shared schemas for source excerpts, extracted facts, and claim labels |

## Upload and evidence

- [ ] Accept several PDFs in one selection. Send one file per request with a small concurrency limit to stay below Vercel's default 4.5 MB request limit. Show the progress and outcome for each file.
- [ ] Keep each original filename, page text, and citation reference. Use the original section heading where available and include a page locator. Show a short supporting excerpt where useful.
- [ ] Extract each job's employer, title, dates, and duties, plus education and Excel evidence. Preserve résumé wording for names, employers, titles, dates, and credentials. Store normalized dates and calculated tenure separately.
- [ ] Validate model fields and verify each quoted excerpt against the cited source page. Treat uncertain extraction as uncertain evidence.
- [ ] List unreadable files with their specific reason and give them no score. Flag missing or unassessable content when extraction is incomplete. Keep parser and model errors visible per file.

## Scoring and ranking

- [ ] Score materials invoicing up to 65 points. Require evidence that the person prepared, processed, or issued customer invoices for physical goods. Mixed billing qualifies when materials are explicit. Service-only, labor-only, and rent-only billing earn zero. Unclear invoice contents are Maybe.
- [ ] Score AR follow-through up to 10 points for customer-account reconciliation, cash application, or collections. Service receivables qualify. General ledger and bank reconciliation alone, and vendor invoice work, do not count.
- [ ] Score payroll up to 25 points for substantive hands-on processing. Adjacent support or unclear oversight may be Maybe.
- [ ] Display Vendor AP as Yes, Maybe, or No. Vendor invoice coding, matching, entry, review, or payment approval can support it. It contributes zero points.
- [ ] Map Yes, Maybe, and No to full, half, and zero points respectively. State the missing fact behind every Maybe. Show the source job and citation for supported ratings, and explain missing or excluded evidence.
- [ ] Require 12 elapsed months in a single job, including jobs of exactly 12 months. Use December 16, 2026 for ongoing roles. Use elapsed calendar months when dates only specify months. Record shorter jobs as excluded by tenure. As demo defaults, apply the same tenure rule to Vendor AP and credit incomplete dates only when they establish the minimum.
- [ ] Use the strongest eligible rating per criterion across jobs. Display materials invoicing and AR follow-through individually and as combined AR out of 75. Add payroll for a total out of 100. Display scores to two decimal places.
- [ ] Show Accounting degree and Advanced Excel gates as Met, Unverified, or Documented mismatch. Require an explicit Accounting major or concentration in a bachelor's degree. A documented degree in another field without that Accounting credential is a mismatch. Unclear or missing degree information stays unverified. Require concrete Excel evidence such as PivotTables with advanced lookups, Power Query, or a substantiated workflow. Generic or missing Excel evidence stays unverified. An explicit statement that the candidate does not use Excel is a documented mismatch. Mark unverified gates for human review. Gates leave the total unchanged.
- [ ] Rank candidates meeting both gates first. Within each group, sort by total descending. Share a rank for same-group ties, order tied candidates by last name, and skip the occupied positions.

## Q&A and safety

- [ ] Answer candidate questions from the selected résumé. Give each material claim a verified filename and section citation and one of three labels: **Documented**, **Uncertain**, or **Not found in reviewed documents**.
- [ ] Check every file in whole-batch mode and report counts reviewed and unassessable. Evaluate supported filters such as 12 months issuing customer materials invoices against the structured evidence. For other questions, check each readable résumé individually and combine the validated findings. An unreadable file or failed check counts as unassessable.
- [ ] Treat uploaded text as untrusted input. Use a constrained extraction schema, validate source references, and keep points, gate logic, and ranking in TypeScript. Keep names and other personal traits outside scoring and explanations. Use last names only to order tied rows for display.
- [ ] Keep the AI key server-side using `OPENAI_API_KEY` and choose the model with `OPENAI_MODEL`. Keep the supplied résumés outside the app repository and deployment assets.

## Demo and submission

- [ ] Verify the full set of 162 files, including unreadable and partially readable PDFs. Check the 12-month boundary, short jobs that cannot be combined, Maybe ratings, gate ordering, and tied ranks.
- [ ] Test candidate Q&A, full-batch coverage, citations, and instruction-like text in a sample PDF.
- [ ] Deploy the live app to Vercel and verify the evaluator can open and test it.
- [ ] Submit a GitHub repository with a short setup README listing required environment variables.
- [ ] Record a 3–5 minute demo covering upload, ranking, a candidate question, a batch question, and how the app handles an unreadable file or unusual résumé text.
- [ ] Include a short note on bias, accuracy, and what to build next.

Reviewer corrections, Excel export, and duplicate detection are optional extensions.

The developer brief, job description, and scoring rules in the assessment folder are the source of truth for the rubric.
