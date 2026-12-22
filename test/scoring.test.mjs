import assert from "node:assert/strict";
import test from "node:test";
import { rankReviews, scoreResume, tenureOf } from "../lib/scoring.ts";
import { validateExtraction, verifySource } from "../lib/evidence.ts";

const source = { page: 1, section: "Experience", quote: "Issued customer invoices for steel parts." };
const physical = { kind: "customer_invoice", involvement: "direct", invoiceContents: "physical", source };
const ar = { kind: "cash_application", involvement: "direct", invoiceContents: "not_applicable", source };
const payroll = { kind: "payroll_processing", involvement: "direct", invoiceContents: "not_applicable", source };
const ap = { kind: "vendor_invoice", involvement: "direct", invoiceContents: "not_applicable", source };

function job(duties, start = "January 2024", end = "January 2025") {
  return { title: "Accountant", employer: "Example Metal", start, end, header: source, duties };
}

function extraction(jobs, qualified = false) {
  return {
    name: null, jobs,
    degrees: qualified ? [{ source, level: "bachelor", field: "accounting", credential: "B.S. in Accounting" }] : [],
    excel: qualified ? [{ technique: "power_query", source: { ...source, quote: "Excel Power Query" } }] : [],
  };
}

test("uses the fixed evaluation date and elapsed calendar months", () => {
  assert.deepEqual(tenureOf("March 2021", "Present"), { months: 69, status: "Eligible" });
  assert.deepEqual(tenureOf("April 2026", "November 2026"), { months: 7, status: "Excluded by tenure" });
  assert.deepEqual(tenureOf("January 2024", "January 2025"), { months: 12, status: "Eligible" });
  assert.deepEqual(tenureOf("December 17, 2025", "Present"), { months: 11, status: "Excluded by tenure" });
  assert.deepEqual(tenureOf("2023", "2024"), { months: null, status: "Unverified" });
  assert.deepEqual(tenureOf("2022", "2024"), { months: 13, status: "Eligible" });
});

test("keeps jobs separate and uses the strongest eligible rating", () => {
  const ambiguous = { ...physical, invoiceContents: "unspecified" };
  const service = { ...physical, invoiceContents: "service_only" };
  const score = scoreResume(extraction([
    job([physical], "January 2024", "July 2024"),
    job([physical], "July 2024", "January 2025"),
    job([ambiguous, ar]),
    job([service, payroll, ap]),
  ]));
  assert.equal(score.ratings.invoicing.rating, "Maybe");
  assert.equal(score.excluded.filter(({ criterion }) => criterion === "invoicing").length, 2);
  assert.equal(score.ratings.payables.points, 0);
  assert.equal(score.ar, 4250);
  assert.equal(score.total, 6750);
});

test("orders gate groups before scores and applies competition ranking", () => {
  const rows = [
    ["Drew Able", [physical, payroll], false],
    ["Riley Shaw", [physical, ar], true],
    ["Casey Zane", [physical], true],
    ["Alex Ames", [physical], true],
    ["Ari Clark", [payroll], false],
  ].map(([name, duties, qualified], index) => ({
    id: String(index), name, filename: name + ".pdf", pages: [], warnings: [],
    score: scoreResume(extraction([job(duties)], qualified)),
  }));
  assert.deepEqual(rankReviews(rows).map(({ review, rank }) => [review.name, rank]), [
    ["Riley Shaw", 1], ["Alex Ames", 2], ["Casey Zane", 2], ["Drew Able", 4], ["Ari Clark", 5],
  ]);
});

test("checks the quote on the cited page and retains the actual heading", () => {
  const pages = ["Experience\nIssued customer invoices for steel parts."];
  assert.deepEqual(verifySource(pages, { ...source, section: "Other section" }), source);
  assert.equal(verifySource(pages, { ...source, page: 2 }), null);
  assert.equal(verifySource(pages, { ...source, quote: "Issued invoices for aircraft." }), null);
  const { extraction: facts, warnings } = validateExtraction(extraction([job([physical])]), pages);
  assert.equal(facts.jobs[0].start, null);
  assert.equal(warnings.length, 1);
});
