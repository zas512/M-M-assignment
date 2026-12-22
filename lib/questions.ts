import type { Claim } from "./evidence";
import type { Review } from "./scoring";

export const batchExample = "Who has at least 12 months issuing customer invoices for physical products?";
export const candidateExample = "What did this candidate do in their current or most recent job, and when?";

export type AnswerGroup = {
  question: string;
  scope: "candidate" | "batch";
  reviewed: number;
  unassessable: number;
  findings: { id: string; filename: string; name: string | null; claim: Claim }[];
  errors: string[];
};

function isMaterialsQuestion(question: string) {
  const plain = question.trim().replace(/[?.!]$/, "").toLowerCase();
  return plain === batchExample.slice(0, -1).toLowerCase()
    || /^(?:who|which candidates|which applicants) (?:has|have|had) (?:at least )?(?:12 months|(?:one|1) year) (?:of experience )?(?:issuing|preparing|processing|handling) customer invoices for (?:physical (?:products|goods)|materials)$/.test(plain);
}

function materialsClaim(review: Review): Claim {
  const rating = review.score.ratings.invoicing;
  if (rating.rating === "Yes" && rating.source) {
    const job = review.score.jobs.find((entry) => entry.tenure.status === "Eligible" &&
      entry.duties.some((duty) => duty.source.page === rating.source?.page && duty.source.quote === rating.source?.quote));
    return {
      label: "Documented",
      text: [rating.job, job?.tenure.months != null ? "at least " + job.tenure.months + " elapsed months" : "12-month minimum met"].filter(Boolean).join(", "),
      sources: job ? [rating.source, job.header] : [rating.source],
    };
  }

  const exclusions = review.score.excluded.filter((entry) =>
    entry.criterion === "invoicing" && entry.reason.startsWith("Tenure unverified"));
  if (rating.rating === "Maybe" || exclusions.length) {
    return {
      label: "Uncertain",
      text: rating.rating === "Maybe" ? rating.reason : exclusions[0].reason,
      sources: rating.rating === "Maybe" && rating.source ? [rating.source] : exclusions.map((item) => item.source),
    };
  }

  return { label: "Not found in reviewed documents", text: "No qualifying materials invoicing was found.", sources: [] };
}

async function askChunk(question: string, reviews: Review[]) {
  const response = await fetch("/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, resumes: reviews.map(({ id, filename, pages }) => ({ id, filename, pages })) }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "The evidence request failed.");
  return body.results as { id: string; claim: Claim | null }[];
}

export async function askBatch(question: string, scope: AnswerGroup["scope"], reviews: Review[], unavailable: number) {
  const group: AnswerGroup = { question, scope, reviewed: 0, unassessable: unavailable, findings: [], errors: [] };
  function record({ id, name, filename }: Review, claim: Claim | null) {
    if (!claim) {
      group.unassessable++;
      return;
    }
    group.reviewed++;
    group.findings.push({ id, name, filename, claim });
  }

  if (scope === "batch" && isMaterialsQuestion(question)) {
    for (const review of reviews) record(review, materialsClaim(review));
    return group;
  }

  for (let offset = 0; offset < reviews.length; offset += 6) {
    const chunk = reviews.slice(offset, offset + 6);
    try {
      const results = await askChunk(question, chunk);
      for (const review of chunk) record(review, results.find(({ id }) => id === review.id)?.claim ?? null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "A group of résumés could not be checked.";
      group.unassessable += chunk.length;
      if (!group.errors.includes(message)) group.errors.push(message);
    }
  }
  return group;
}
