import { z } from "zod";

export const sourceSchema = z.object({
  page: z.number().int(),
  section: z.string().nullable(),
  quote: z.string(),
});

const dutySchema = z.object({
  kind: z.enum([
    "customer_invoice", "customer_reconciliation", "cash_application", "collections",
    "ar_support", "payroll_processing", "payroll_support", "vendor_invoice",
    "vendor_ap_support", "other",
  ]),
  involvement: z.enum(["direct", "unclear"]),
  invoiceContents: z.enum(["physical", "mixed", "service_only", "unspecified", "not_applicable"]),
  source: sourceSchema,
});

export const extractionSchema = z.object({
  name: z.object({ value: z.string(), source: sourceSchema }).nullable(),
  jobs: z.array(z.object({
    employer: z.string().nullable(),
    title: z.string().nullable(),
    start: z.string().nullable(),
    end: z.string().nullable(),
    header: sourceSchema,
    duties: z.array(dutySchema),
  })),
  degrees: z.array(z.object({
    credential: z.string(),
    level: z.enum(["bachelor", "other", "unclear"]),
    field: z.enum(["accounting", "other", "unclear"]),
    source: sourceSchema,
  })),
  excel: z.array(z.object({
    technique: z.enum(["pivot", "lookup", "power_query", "advanced_workflow", "generic", "explicit_nonuse"]),
    source: sourceSchema,
  })),
});

export type Extraction = z.infer<typeof extractionSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type Duty = z.infer<typeof dutySchema>;
export type Job = Extraction["jobs"][number];

export const resumeSchema = z.object({
  id: z.string().min(1).max(100),
  filename: z.string().min(1).max(255),
  pages: z.array(z.string().max(50_000)).min(1).max(60),
});

export type Resume = z.infer<typeof resumeSchema>;
export type ClaimLabel = "Documented" | "Uncertain" | "Not found in reviewed documents";
export type Claim = {
  label: ClaimLabel;
  text: string;
  sources: Source[];
};

export function normalizeText(text: string) {
  return text.replace(/\s+/gu, " ").trim();
}

function contains(text: string, excerpt: string) {
  return Boolean(excerpt.trim()) && normalizeText(text).includes(normalizeText(excerpt));
}

const heading = /^(?:(?:professional|work|employment|relevant|career|accounting)\s+experience|experience|employment(?: history)?|work history|professional background|education(?: and certifications)?|academic background|skills(?: and qualifications)?|technical skills|core competencies|qualifications|summary|professional summary|certifications|credentials)$/i;

export function verifySource(pages: string[], source: Source): Source | null {
  const page = pages[source.page - 1];
  if (!page || normalizeText(source.quote).length < 2 || !contains(page, source.quote)) return null;

  // A section name is accepted only if it appears as its own line before the quote.
  const quote = normalizeText(source.quote);
  const location = normalizeText(page).indexOf(quote);
  const precedingLines = page.split(/\r?\n/).filter((line, _, lines) => {
    // Line positions are measured below in the same whitespace-normalized text as the quote.
    return Boolean(line.trim()) && lines.length > 0;
  });
  let position = 0;
  let section: string | null = null;
  for (const line of precedingLines) {
    const label = normalizeText(line).replace(/:$/, "");
    if (position >= location) break;
    if (heading.test(label) || (source.section && label === normalizeText(source.section).replace(/:$/, "") && label.length <= 80)) {
      section = label;
    }
    position += normalizeText(line).length + 1;
  }

  if (!section && source.page > 1) {
    const previous = pages.slice(0, source.page - 1).flatMap((text) => text.split(/\r?\n/)).reverse();
    const inherited = previous.map((line) => line.trim().replace(/:$/, "")).find((line) => heading.test(line));
    section = inherited ?? null;
  }

  return { page: source.page, section, quote };
}

export function validateExtraction(raw: Extraction, pages: string[]) {
  const warnings = new Set<string>();
  function sourceOf(source: Source) {
    const verified = verifySource(pages, source);
    if (!verified) warnings.add("Some extracted evidence could not be verified against the PDF.");
    return verified;
  }

  const nameSource = raw.name && verifySource(pages, raw.name.source);
  const name = raw.name && nameSource && contains(nameSource.quote, raw.name.value)
    ? { value: normalizeText(raw.name.value), source: nameSource }
    : null;

  const jobs = raw.jobs.flatMap((job) => {
    const header = sourceOf(job.header);
    if (!header) return [];
    const fields = { employer: job.employer, title: job.title, start: job.start, end: job.end };
    for (const key of ["employer", "title", "start", "end"] as const) {
      const value = fields[key];
      if (!value) continue;
      if (!contains(header.quote, value)) {
        fields[key] = null;
        warnings.add("Some job details could not be verified in their job heading.");
      } else {
        fields[key] = normalizeText(value);
      }
    }

    const duties = job.duties.flatMap((duty) => {
      const source = sourceOf(duty.source);
      return source ? [{ ...duty, source }] : [];
    });
    return [{ ...fields, header, duties }];
  });

  const degrees = raw.degrees.flatMap((degree) => {
    const source = sourceOf(degree.source);
    if (!source) return [];
    if (!contains(source.quote, degree.credential)) {
      warnings.add("An extracted credential could not be verified against the PDF.");
      return [];
    }
    return [{ ...degree, credential: normalizeText(degree.credential), source }];
  });
  const excel = raw.excel.flatMap((skill) => {
    const source = sourceOf(skill.source);
    return source ? [{ ...skill, source }] : [];
  });

  return { extraction: { name, jobs, degrees, excel }, warnings: [...warnings] };
}
