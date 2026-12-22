"use client";

import { ArrowDownToLine, ArrowUpRight, Check, ChevronDown, ClipboardList, FileSearch, FileText, Files, ListFilter, Search, Send, UploadCloud } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import type { Claim, Source } from "@/lib/evidence";
import { criteria, points, rankReviews, type Criterion, type Review } from "@/lib/scoring";
import { askBatch, batchExample, candidateExample, type AnswerGroup } from "@/lib/questions";

type Upload = {
  id: string;
  file: File;
  status: "queued" | "reviewing" | "reviewed" | "failed";
  review?: Review;
  error?: string;
  retryable?: boolean;
  sample?: boolean;
};

const samples = ["Casey Morgan.pdf", "Ari Patel.pdf", "Jordan Rivera.pdf", "Unreadable sample.pdf"];
const keys = Object.keys(criteria) as Criterion[];

function Tone({ value }: { value: string }) {
  const tone = ["Yes", "Met", "Documented"].includes(value) ? "positive"
    : ["Maybe", "Unverified", "Uncertain"].includes(value) ? "caution"
    : value === "Documented mismatch" ? "negative" : "neutral";
  return <span className={"tone " + tone}>{value}</span>;
}

function Citation({ filename, source }: { filename: string; source: Source }) {
  return (
    <figure className="citation">
      <figcaption><FileText size={13} aria-hidden="true" /> <span>{filename} · {source.section ?? "Section not labeled"} · p. {source.page}</span></figcaption>
      <blockquote>{source.quote}</blockquote>
    </figure>
  );
}

function Detail({ title, value, children }: { title: string; value?: string; children: React.ReactNode }) {
  return <details><summary><span>{title}</span>{value && <Tone value={value} />}<ChevronDown size={14} aria-hidden="true" /></summary><div className="detail-content">{children}</div></details>;
}

function Evidence({ review }: { review: Review }) {
  return (
    <section className="panel evidence" aria-labelledby="evidence-title" id="candidate-evidence">
      <div className="panel-heading"><FileSearch size={17} aria-hidden="true" /><h2 id="evidence-title">Candidate evidence</h2></div>
      <div className="evidence-header"><h3>{review.name ?? review.filename}</h3>{review.name && <p>{review.filename}</p>}</div>
      <div className="detail-list">
        {keys.map((key) => {
          const value = review.score.ratings[key];
          return (
            <Detail key={key} title={criteria[key].label} value={value.rating}>
              {value.job && <strong>{value.job}</strong>}<p>{value.reason}</p>
              {value.source && <Citation filename={review.filename} source={value.source} />}
              {review.score.excluded.filter((item) => item.criterion === key && item.source !== value.source
                && (!value.source || item.source.quote !== value.source.quote || item.source.page !== value.source.page)).map((item, index) => (
                <div key={index}><p>{item.job}. {item.reason}</p><Citation filename={review.filename} source={item.source} /></div>
              ))}
            </Detail>
          );
        })}
        {([["Accounting degree", review.score.degree], ["Advanced Excel", review.score.excel]] as const).map(([title, gate]) => (
          <Detail key={title} title={title} value={gate.status}>
            <p>{gate.reason}</p>{gate.sources.map((source, index) => <Citation key={index} filename={review.filename} source={source} />)}
          </Detail>
        ))}
        {review.score.jobs.length > 0 && <Detail title="Experience and dates">
          {review.score.jobs.map((job, index) => (
            <article className="job" key={index}>
              <strong>{[job.title, job.employer].filter(Boolean).join(" at ") || "Job entry"}</strong>
              <p>{job.start ?? "Start unclear"} to {job.end ?? "End unclear"}</p>
              <p>{job.tenure.months != null ? job.tenure.months + " elapsed months supported. " : ""}{job.tenure.status}.</p>
              <Citation filename={review.filename} source={job.header} />
            </article>
          ))}
        </Detail>}
      </div>
    </section>
  );
}

function Finding({ name, filename, claim }: { name: string | null; filename: string; claim: Claim }) {
  return <div className="finding"><strong>{name ?? filename}</strong><Tone value={claim.label} /><p>{claim.text}</p>
    {claim.sources.map((source, index) => <Citation key={index} filename={filename} source={source} />)}
  </div>;
}

function Answer({ group }: { group: AnswerGroup }) {
  const present = group.findings.filter(({ claim }) => claim.label !== "Not found in reviewed documents");
  const absent = group.findings.filter(({ claim }) => claim.label === "Not found in reviewed documents");
  const visible = group.scope === "batch" ? present : group.findings;
  return <article className="answer">
    <h3>{group.question}</h3>
    {group.scope === "batch" && <p className="coverage">{group.reviewed} reviewed <span>·</span> {group.unassessable} could not be assessed</p>}
    {group.errors.map((error) => <p className="answer-error" key={error}>{error}</p>)}
    {group.scope === "candidate" && !group.findings.length && <p className="answer-error">This résumé could not be assessed for the question.</p>}
    {group.scope === "batch" && !present.length && group.reviewed > 0 && <p><Tone value="Not found in reviewed documents" /></p>}
    {visible.map((item) => <Finding key={item.id} {...item} />)}
    {group.scope === "batch" && absent.length > 0 && <details className="answer-absent">
      <summary>{absent.length} with no matching evidence</summary>
      <ul>{absent.map(({ id, filename, name }) => <li key={id}>{name ?? filename}</li>)}</ul>
    </details>}
  </article>;
}

function RankRow({ review, rank, sample, active, choose }: { review: Review; rank: number; sample: boolean; active: boolean; choose: () => void }) {
  const { score } = review;
  return <tr className={active ? "selected-row" : undefined}>
    <td>{rank}</td>
    <th scope="row"><button className="candidate" onClick={choose} aria-pressed={active} title={review.filename}>
      {review.name ?? review.filename}<span>{sample ? "Fictional sample · " : ""}View evidence <ArrowUpRight size={11} aria-hidden="true" /></span>
    </button></th>
    <td className="total">{points(score.total)}</td>
    <td><strong>{points(score.ratings.invoicing.points)}</strong><small>{score.ratings.invoicing.rating}</small></td>
    <td><strong>{points(score.ratings.receivables.points)}</strong><small>{score.ratings.receivables.rating}</small></td>
    <td>{points(score.ar)}</td>
    <td><strong>{points(score.ratings.payroll.points)}</strong><small>{score.ratings.payroll.rating}</small></td>
    <td><Tone value={score.ratings.payables.rating} /></td>
    <td><Tone value={score.degree.status} /></td>
    <td><Tone value={score.excel.status} /></td>
  </tr>;
}

export default function Home() {
  const input = useRef<HTMLInputElement>(null);
  const active = useRef(false);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [selected, setSelected] = useState("");
  const [scope, setScope] = useState<"batch" | "candidate">("batch");
  const [inspector, setInspector] = useState<"evidence" | "questions">("questions");
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [answers, setAnswers] = useState<AnswerGroup[]>([]);
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState("");
  const [loadingSamples, setLoadingSamples] = useState(false);

  const reviewed = uploads.flatMap((upload) => upload.review ? [upload.review] : []);
  const ranked = rankReviews(reviewed);
  const current = reviewed.find(({ id }) => id === selected);
  const failures = uploads.filter((upload) => upload.status === "failed");
  const retryable = failures.filter((upload) => upload.retryable);
  const sampleIds = new Set(uploads.filter((upload) => upload.sample).map((upload) => upload.id));
  const pending = uploads.length - reviewed.length - failures.length;
  const busy = Boolean(pending || loadingSamples || asking);

  function updateUpload(id: string, patch: Partial<Upload>) {
    setUploads((old) => old.map((row) => row.id === id ? { ...row, ...patch } : row));
  }

  async function processUploads(queue: Upload[], retry = false) {
    if (!queue.length || active.current) return;
    active.current = true;
    if (retry) {
      const ids = new Set(queue.map(({ id }) => id));
      setUploads((old) => old.map((row) => ids.has(row.id) ? { ...row, status: "queued", error: undefined } : row));
    } else setUploads((old) => [...old, ...queue]);

    let next = 0;
    let pauseReason = "";
    async function worker() {
      while (next < queue.length && !pauseReason) {
        const row = queue[next++];
        updateUpload(row.id, { status: "reviewing" });
        try {
          if (row.file.size > 4_000_000) {
            updateUpload(row.id, { status: "failed", error: "The PDF is larger than 4 MB." });
            continue;
          }
          const body = new FormData();
          body.set("file", row.file);
          body.set("id", row.id);
          const response = await fetch("/api/review", { method: "POST", body });
          const payload = await response.json();
          if (!response.ok) {
            const reason = typeof payload.error === "string" ? payload.error : "The résumé could not be reviewed.";
            if (response.status === 429 || response.status === 503) pauseReason = reason;
            updateUpload(row.id, { status: "failed", error: reason, retryable: replyIsRetryable(response.status) });
            continue;
          }
          updateUpload(row.id, { status: "reviewed", review: payload.review });
          setSelected((old) => old || row.id);
        } catch (error) {
          updateUpload(row.id, { status: "failed", retryable: true, error: error instanceof Error ? error.message : "The review failed. Retry this file." });
        }
      }
    }
    try {
      await Promise.all(Array.from({ length: Math.min(3, queue.length) }, worker));
      for (const row of queue.slice(next)) updateUpload(row.id, { status: "failed", retryable: true, error: "Review paused. " + pauseReason });
    } finally {
      active.current = false;
    }
  }

  function addFiles(files: File[], sample = false) {
    if (!files.length) return;
    const pdfs = files.filter(({ name }) => /\.pdf$/i.test(name));
    setMessage(pdfs.length < files.length ? "Only PDF files were added to the batch." : "");
    void processUploads(pdfs.map((file) => ({ file, id: crypto.randomUUID(), status: "queued", sample })));
  }

  async function loadSample() {
    setLoadingSamples(true);
    setMessage("");
    try {
      const files = await Promise.all(samples.map(async (name) => {
        const response = await fetch("/demo/" + encodeURIComponent(name));
        if (!response.ok) throw new Error();
        return new File([await response.blob()], name, { type: "application/pdf" });
      }));
      addFiles(files, true);
    } catch {
      setMessage("The sample PDFs could not be loaded. Try again or upload your own PDFs.");
    } finally {
      setLoadingSamples(false);
    }
  }

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question.trim() || busy) return;
    const targets = scope === "batch" ? reviewed : current ? [current] : [];
    if (!targets.length) return;
    setAsking(true);
    const prompt = question.trim();
    setQuestion("");
    try {
      const answer = await askBatch(prompt, scope, targets, scope === "batch" ? failures.length : 0);
      setAnswers((old) => [answer, ...old]);
    } finally {
      setAsking(false);
    }
  }

  function choose(id: string) {
    setSelected(id);
    setInspector("evidence");
    if (window.matchMedia("(max-width: 1020px)").matches) {
      requestAnimationFrame(() => document.getElementById("candidate-evidence")?.scrollIntoView({ block: "start" }));
    }
  }

  return <>
    <header className="topbar"><div className="topbar-inner">
      <div className="wordmark"><span className="mark"><ClipboardList size={19} aria-hidden="true" /></span>Ledger Review</div>
      <span className="workspace-tag">Hiring assessment</span>
    </div></header>
    <main className="workspace">
      <div className="workspace-title">
        <div><h1>Candidate review</h1><p>Excel &amp; Cost Accountant</p></div>
        <div className="date-stamp"><span>Evaluation date</span><strong>16 Dec 2026</strong></div>
      </div>

      <section className={"upload-strip" + (dragging ? " is-dragging" : "")} aria-labelledby="upload-title"
        onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
        onDrop={(event) => { event.preventDefault(); setDragging(false); if (!busy) addFiles(Array.from(event.dataTransfer.files)); }}>
        <div className="upload-symbol"><UploadCloud size={25} strokeWidth={1.65} aria-hidden="true" /></div>
        <div className="upload-copy"><h2 id="upload-title">Add résumés</h2><p>Choose or drop multiple PDFs. Up to 4 MB per file.</p></div>
        <div className="upload-actions">
          <input ref={input} type="file" accept=".pdf,application/pdf" multiple hidden onChange={(event) => {
            addFiles(Array.from(event.target.files ?? [])); event.target.value = "";
          }} />
          <button className="button secondary" disabled={busy || sampleIds.size > 0} onClick={loadSample}><ArrowDownToLine size={16} aria-hidden="true" />{loadingSamples ? "Loading…" : "Use sample PDFs"}</button>
          <button className="button primary" disabled={busy} onClick={() => input.current?.click()}><UploadCloud size={17} aria-hidden="true" />Upload PDFs</button>
        </div>
      </section>

      {(uploads.length > 0 || message) && <div className="batch-status" role="status">
        <span><Files size={15} aria-hidden="true" />{uploads.length} {uploads.length === 1 ? "file" : "files"} in batch</span>
        <span><Check size={15} aria-hidden="true" />{reviewed.length} assessed</span>
        <span>{failures.length} unassessable</span>
        {sampleIds.size > 0 && <span>{sampleIds.size} fictional samples</span>}
        {pending > 0 && <span className="in-progress">{pending} processing</span>}
        {message && <strong>{message}</strong>}
      </div>}

      <div className="review-grid">
        <div className="ranking-column">
          <section className="panel" aria-labelledby="ranking-title">
            <div className="panel-heading"><ListFilter size={18} aria-hidden="true" /><h2 id="ranking-title">Candidate ranking</h2>
              {ranked.length > 0 && <span className="heading-note">{ranked.length} assessed</span>}
            </div>
            {ranked.length === 0 ? <div className="empty-ranking">
              <div className="empty-icon"><ClipboardList size={32} strokeWidth={1.4} aria-hidden="true" /></div>
              <h3>{pending ? "Reviewing résumés" : "No candidates assessed yet"}</h3>
              <p>{pending ? "Scores appear as each review finishes." : "Upload PDFs to see criterion scores, gates, and the evidence behind them."}</p>
              {pending > 0 && <progress value={uploads.length - pending} max={uploads.length} aria-label="Batch review progress" />}
            </div> : <div className="table-scroll" tabIndex={0} aria-label="Scrollable candidate ranking table">
              <table>
                <thead><tr>
                  <th scope="col">Rank</th><th scope="col">Candidate</th><th scope="col">Total</th><th scope="col">Materials<br />invoicing</th>
                  <th scope="col">AR follow-<br />through</th><th scope="col">AR total</th><th scope="col">Payroll</th>
                  <th scope="col">Vendor AP<br /><small>0 points</small></th><th scope="col">Accounting<br />degree</th><th scope="col">Advanced<br />Excel</th>
                </tr></thead>
                {[true, false].map((meetsBoth) => {
                  const members = ranked.filter((row) => row.meetsBoth === meetsBoth);
                  return members.length ? <tbody key={String(meetsBoth)}>
                    <tr className="group-row"><th colSpan={10} scope="rowgroup">{meetsBoth ? "Both gates met" : "Other gate outcomes"}</th></tr>
                    {members.map(({ review, rank }) => <RankRow key={review.id} review={review} rank={rank} sample={sampleIds.has(review.id)} active={selected === review.id && inspector === "evidence"} choose={() => choose(review.id)} />)}
                  </tbody> : null;
                })}
              </table>
            </div>}
            <div className="table-footer"><span>Both gates met first</span>{ranked.length > 0 && <span className="table-hint">Scroll for all criteria</span>}<span>Maximum score 100</span></div>
          </section>

          {failures.length > 0 && <section className="panel failures" aria-labelledby="failed-title">
            <div className="panel-heading"><FileText size={17} aria-hidden="true" /><h2 id="failed-title">Could not be assessed</h2><span className="heading-note">{failures.length} {failures.length === 1 ? "file" : "files"}</span></div>
            <ul>{failures.map((row) => <li key={row.id}>
              <div><strong>{row.file.name}</strong><p>{row.error}</p></div>
              {row.retryable && <button className="button secondary" disabled={busy} onClick={() => void processUploads([row], true)}>Retry</button>}
            </li>)}</ul>
            {retryable.length > 1 && <button className="button secondary retry-all" disabled={busy} onClick={() => void processUploads(retryable, true)}>Retry all</button>}
          </section>}
        </div>

        <aside className="inspect-column" aria-label="Résumé questions and evidence">
          {current && <div className="inspector-switch" role="group" aria-label="Review panel">
            <button type="button" aria-pressed={inspector === "evidence"} onClick={() => setInspector("evidence")}>Evidence</button>
            <button type="button" aria-pressed={inspector === "questions"} onClick={() => setInspector("questions")}>Questions</button>
          </div>}
          {current && inspector === "evidence" && <Evidence key={current.id} review={current} />}
          <section className="panel" aria-labelledby="ask-title" hidden={Boolean(current && inspector !== "questions")}>
            <div className="panel-heading"><Search size={17} aria-hidden="true" /><h2 id="ask-title">Ask about résumés</h2></div>
            <div className="question-inner">
              <div className="scope" role="group" aria-label="Question scope">
                <button type="button" aria-pressed={scope === "batch"} onClick={() => setScope("batch")}>Whole batch</button>
                <button type="button" aria-pressed={scope === "candidate"} onClick={() => setScope("candidate")}>Candidate</button>
              </div>
              <form onSubmit={ask}>
                {scope === "candidate" && <label className="select-candidate">Candidate
                  <select value={selected} onChange={(event) => setSelected(event.target.value)} disabled={!reviewed.length}>
                    {!reviewed.length && <option value="">No assessed candidates</option>}
                    {ranked.map(({ review }) => <option key={review.id} value={review.id}>{review.name ?? review.filename}</option>)}
                  </select>
                </label>}
                <label htmlFor="question" className="sr-only">Question</label>
                <textarea id="question" rows={3} maxLength={500} placeholder="Enter a question about the evidence…" value={question} onChange={(event) => setQuestion(event.target.value)} />
                <div className="question-actions">
                  <button type="button" className="example-button" onClick={() => setQuestion(scope === "batch" ? batchExample : candidateExample)}>Use example <ArrowUpRight size={13} aria-hidden="true" /></button>
                  <button className="button primary" disabled={!question.trim() || busy || !reviewed.length || (scope === "candidate" && !current)}>
                    <Send size={14} aria-hidden="true" />{asking ? "Reviewing…" : "Ask"}
                  </button>
                </div>
              </form>
              {!reviewed.length && <p className="field-note">Assess a résumé to start asking questions.</p>}
              {asking && <p className="field-note" role="status">Checking résumé evidence…</p>}
            </div>
            {answers.length > 0 && <div className="answers" aria-live="polite">{answers.map((answer, index) => <Answer key={answers.length - index} group={answer} />)}</div>}
          </section>
        </aside>
      </div>
    </main>
  </>;
}

function replyIsRetryable(status: number) {
  return status === 429 || status >= 500;
}
