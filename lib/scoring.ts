import type { Duty, Extraction, Job, Resume, Source } from "./evidence";

export const criteria = {
  invoicing: { label: "Materials invoicing", maximum: 6500 },
  receivables: { label: "AR follow-through", maximum: 1000 },
  payroll: { label: "Payroll", maximum: 2500 },
  payables: { label: "Vendor AP", maximum: 0 },
} as const;

export type Criterion = keyof typeof criteria;
export type Rating = "Yes" | "Maybe" | "No";
export type GateStatus = "Met" | "Unverified" | "Documented mismatch";

type RatingResult = {
  rating: Rating;
  points: number;
  reason: string;
  source: Source | null;
  job: string | null;
};

type GateResult = { status: GateStatus; reason: string; sources: Source[] };

const evaluation = { year: 2026, month: 12, day: 16 };
const months = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
type DateParts = { year: number; month?: number; day?: number };

function dated(year: number, month?: number, day?: number): DateParts | null {
  if (year < 1900 || year > 2100 || (month !== undefined && (month < 1 || month > 12))) return null;
  if (day !== undefined && (day < 1 || day > new Date(Date.UTC(year, month!, 0)).getUTCDate())) return null;
  return { year, month, day };
}

function parseDate(raw: string | null, isEnd: boolean): DateParts | null {
  if (!raw) return null;
  const value = raw.toLowerCase().trim().replace(/[’']/g, "").replace(/[.,]/g, "").replace(/\s+/g, " ");
  if (isEnd && /^(present|current(?:ly)?|ongoing|now|to date)$/.test(value)) return evaluation;

  const iso = value.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/);
  if (iso) return dated(+iso[1], +iso[2], iso[3] ? +iso[3] : undefined);
  const numeric = value.match(/^(\d{1,2})[/-](?:(\d{1,2})[/-])?(\d{2}|\d{4})$/);
  if (numeric) {
    const year = +numeric[3] < 100 ? (+numeric[3] <= 26 ? 2000 : 1900) + +numeric[3] : +numeric[3];
    return dated(year, +numeric[1], numeric[2] ? +numeric[2] : undefined);
  }
  const named = value.match(/^(?:([a-z]+)[ -](?:(\d{1,2}) )?|(\d{1,2}) ([a-z]+) )(\d{2}|\d{4})$/);
  if (named) {
    const token = named[1] ?? named[4];
    const index = months.findIndex((month) => token.length >= 3 && month.startsWith(token));
    if (index === -1) return null;
    const year = +named[5] < 100 ? (+named[5] <= 26 ? 2000 : 1900) + +named[5] : +named[5];
    const day = named[2] ?? named[3];
    return dated(year, index + 1, day ? +day : undefined);
  }
  return /^\d{4}$/.test(value) ? dated(+value) : null;
}

export function tenureOf(startText: string | null, endText: string | null) {
  const start = parseDate(startText, false);
  const end = parseDate(endText, true);
  if (!start || !end) return { months: null, status: "Unverified" } as const;

  const minimum = (end.year - start.year) * 12 + (end.month ?? 1) - (start.month ?? 12)
    - Number(Boolean(start.day && end.day && end.day < start.day));
  const maximum = (end.year - start.year) * 12 + (end.month ?? 12) - (start.month ?? 1);
  if (maximum < 0) return { months: null, status: "Unverified" } as const;
  if (minimum >= 12) return { months: minimum, status: "Eligible" } as const;
  if (start.month && end.month) {
    if (minimum < 0) return { months: null, status: "Unverified" } as const;
    return { months: minimum, status: "Excluded by tenure" } as const;
  }
  return maximum < 12
    ? { months: Math.max(0, minimum), status: "Excluded by tenure" } as const
    : { months: null, status: "Unverified" } as const;
}

type RelevantDuty = { criterion: Criterion; rating: Rating; reason: string };

function classifyDuty(duty: Duty): RelevantDuty | null {
  const direct = duty.involvement === "direct";
  switch (duty.kind) {
    case "customer_invoice":
      if (duty.invoiceContents === "service_only") return { criterion: "invoicing", rating: "No", reason: "The documented billing covers services, labor, or rent only." };
      if (duty.invoiceContents === "unspecified" || duty.invoiceContents === "not_applicable") {
        return { criterion: "invoicing", rating: "Maybe", reason: direct ? "The résumé does not say whether the customer invoices included physical goods." : "The résumé does not establish what was invoiced or whether the candidate personally handled it." };
      }
      return direct
        ? { criterion: "invoicing", rating: "Yes", reason: "Personally handled customer invoices that included physical goods." }
        : { criterion: "invoicing", rating: "Maybe", reason: "The résumé does not establish that the candidate personally prepared, processed, or issued the invoices." };
    case "customer_reconciliation":
    case "cash_application":
    case "collections":
    case "ar_support":
      return direct && duty.kind !== "ar_support"
        ? { criterion: "receivables", rating: "Yes", reason: "Documented customer reconciliation, cash application, or collections." }
        : { criterion: "receivables", rating: "Maybe", reason: "The résumé does not establish hands-on customer reconciliation, cash application, or collections." };
    case "payroll_processing":
    case "payroll_support":
      return direct && duty.kind === "payroll_processing"
        ? { criterion: "payroll", rating: "Yes", reason: "Documented hands-on employee payroll work." }
        : { criterion: "payroll", rating: "Maybe", reason: "The résumé does not establish hands-on payroll processing." };
    case "vendor_invoice":
    case "vendor_ap_support":
      return direct && duty.kind === "vendor_invoice"
        ? { criterion: "payables", rating: "Yes", reason: "Documented vendor invoice handling." }
        : { criterion: "payables", rating: "Maybe", reason: "The résumé does not establish the candidate's vendor invoice duties." };
    default:
      return null;
  }
}

export function jobName(job: Job) {
  return [job.title, job.employer].filter(Boolean).join(" at ") || "Job listed in résumé";
}

const weights = { No: 0, Maybe: 1, Yes: 2 };
const criterionKeys = Object.keys(criteria) as Criterion[];

export function scoreResume(extraction: Extraction) {
  const jobs = extraction.jobs.map((job) => ({ ...job, tenure: tenureOf(job.start, job.end) }));
  const ratings = Object.fromEntries(criterionKeys.map((criterion) => [criterion, {
    rating: "No",
    points: 0,
    reason: "No eligible evidence found in the reviewed résumé.",
    source: null,
    job: null,
  }])) as Record<Criterion, RatingResult>;
  const excluded: { criterion: Criterion; reason: string; source: Source; job: string }[] = [];

  for (const job of jobs) {
    for (const duty of job.duties) {
      const result = classifyDuty(duty);
      if (!result) continue;
      const { criterion, rating, reason } = result;
      if (job.tenure.status !== "Eligible") {
        excluded.push({
          criterion,
          reason: job.tenure.status === "Excluded by tenure" ? "Excluded by tenure." : "Tenure unverified. Dates do not establish 12 months.",
          source: duty.source,
          job: jobName(job),
        });
        continue;
      }
      const current = ratings[criterion];
      if (weights[rating] > weights[current.rating] || (rating === "No" && !current.source)) {
        ratings[criterion] = {
          rating,
          points: criteria[criterion].maximum * weights[rating] / 2,
          reason,
          source: duty.source,
          job: jobName(job),
        };
      }
    }
  }

  for (const criterion of criterionKeys) {
    const firstExclusion = excluded.find((entry) => entry.criterion === criterion);
    const rating = ratings[criterion];
    if (!rating.source && firstExclusion) {
      ratings[criterion] = { ...rating, ...firstExclusion };
    }
  }

  const degreeMet = extraction.degrees.find((degree) =>
    degree.level === "bachelor" && degree.field === "accounting" && /\baccounting\b/i.test(degree.credential),
  );
  const mismatch = extraction.degrees.find((degree) => degree.field === "other");
  const degree: GateResult = degreeMet
    ? { status: "Met", reason: degreeMet.credential, sources: [degreeMet.source] }
    : mismatch
      ? { status: "Documented mismatch", reason: mismatch.credential, sources: [mismatch.source] }
      : { status: "Unverified", reason: "A bachelor's degree with an Accounting major or concentration was not verified.", sources: extraction.degrees.map((item) => item.source) };

  const family = (technique: Extraction["excel"][number]["technique"], pattern: RegExp) =>
    extraction.excel.find((skill) => skill.technique === technique && pattern.test(skill.source.quote));
  const pivot = family("pivot", /\bpivot[\s-]*tables?\b/i);
  const lookup = family("lookup", /\b(?:[vxh]lookup|index\s*[-/( ]\s*match|index\b.{0,15}\bmatch)\b/i);
  const query = family("power_query", /\bpower\s*query\b/i);
  const workflow = family("advanced_workflow", /\b(?:excel|vba|power\s*pivot|macro[s]?)\b/i);
  const nonuse = family("explicit_nonuse", /\b(?:excel)\b/i);
  const advanced = query ? [query.source] : pivot && lookup ? [pivot.source, lookup.source] : workflow ? [workflow.source] : [];
  const excel: GateResult = advanced.length
    ? { status: "Met", reason: "Concrete advanced Excel techniques or workflow are documented.", sources: advanced }
    : nonuse
      ? { status: "Documented mismatch", reason: "The résumé explicitly states the candidate does not use Excel.", sources: [nonuse.source] }
      : { status: "Unverified", reason: "Advanced Excel techniques or a substantiated workflow were not verified.", sources: extraction.excel.map((item) => item.source) };

  const ar = ratings.invoicing.points + ratings.receivables.points;
  return { ratings, degree, excel, ar, total: ar + ratings.payroll.points, jobs, excluded };
}

export type Review = Resume & {
  name: string | null;
  warnings: string[];
  score: ReturnType<typeof scoreResume>;
};

const collator = new Intl.Collator("en", { sensitivity: "base" });

function lastName(name: string) {
  if (name.includes(",")) {
    const [before, after] = name.split(",");
    if (!/^\s*(?:jr\.?|sr\.?|ii|iii|iv|cpa|mba)\s*$/i.test(after)) return before.trim();
    name = before;
  }
  return name.replace(/\s+(?:jr\.?|sr\.?|ii|iii|iv|cpa|mba)$/i, "").trim().split(/\s+/).at(-1) ?? "";
}

function gateGroup(review: Review) {
  return review.score.degree.status === "Met" && review.score.excel.status === "Met" ? 0 : 1;
}

export function rankReviews(reviews: Review[]) {
  const label = (review: Review) => review.name ?? review.filename.replace(/\.pdf$/i, "");
  const ordered = [...reviews].sort((a, b) =>
    gateGroup(a) - gateGroup(b) || b.score.total - a.score.total
    || collator.compare(lastName(label(a)), lastName(label(b)))
    || collator.compare(label(a), label(b)),
  );

  let rank = 0;
  return ordered.map((review, index) => {
    const previous = ordered[index - 1];
    if (!previous || gateGroup(previous) !== gateGroup(review) || previous.score.total !== review.score.total) {
      rank = index + 1;
    }
    return { review, rank, meetsBoth: gateGroup(review) === 0 };
  });
}

export const points = (hundredths: number) => (hundredths / 100).toFixed(2);
