# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The assessment evaluator uses the demo to upload résumés and see whether each score and answer is supported by the source. The workflow models a hiring reviewer evaluating applicants for an Excel & Cost Accountant role.

## Product Purpose

Review a batch, rank candidates according to the supplied rubric, and answer questions with verifiable résumé evidence. Hiring decisions remain with the reviewer.

## Capabilities and Constraints

One demo screen on Vercel. OpenRouter extracts and retrieves evidence, and TypeScript applies the job rules. Show unreadable files and gaps in evidence explicitly. Keep the active batch in the browser session.

## Evidence on Hand

The assessment supplies 162 sample résumés, a developer brief, a job description, and scoring rules. The implementation checklist is in ARCHITECTURE.md.

## Product Principles

- Put a candidate's source within reach of their score.
- Make missing evidence and batch coverage visible.
- Keep the review workflow usable without configuration inside the app.
