export type FindingSeverity = "low" | "medium" | "high";

export interface Finding {
  /** Matched phrase, as it appears in the source text. */
  phrase: string;
  /** Short explanation of why the phrase may weaken the writing. */
  explanation: string;
  severity: FindingSeverity;
  /** Zero-based character offset in the original text. */
  index: number;
  /** One-based line number. */
  line: number;
  /** One-based column number. */
  column: number;
}

export interface AnalysisOptions {
  /** Extend or replace the built-in phrase list. */
  rules?: readonly SlopRule[];
}

export interface SlopRule {
  phrase: string;
  explanation: string;
  severity?: FindingSeverity;
}

export interface AnalysisResult {
  /** A 0–100 heuristic score; higher means fewer flagged phrases. */
  score: number;
  findings: Finding[];
  wordCount: number;
}

const DEFAULT_RULES: readonly SlopRule[] = [
  { phrase: "in today's fast-paced world", explanation: "A generic opening that delays the point.", severity: "medium" },
  { phrase: "in the ever-evolving landscape", explanation: "An overused, vague scene-setter.", severity: "medium" },
  { phrase: "it's important to note that", explanation: "Usually removable without changing the meaning.", severity: "low" },
  { phrase: "it is important to note that", explanation: "Usually removable without changing the meaning.", severity: "low" },
  { phrase: "needless to say", explanation: "If it need not be said, omit it.", severity: "low" },
  { phrase: "in conclusion", explanation: "Often a predictable transition; try a direct ending.", severity: "low" },
  { phrase: "at the end of the day", explanation: "A familiar filler phrase; state the conclusion directly.", severity: "low" },
  { phrase: "delve into", explanation: "An overused substitute for a more specific verb.", severity: "medium" },
  { phrase: "dive into", explanation: "An overused substitute for a more specific verb.", severity: "low" },
  { phrase: "deep dive", explanation: "A vague business cliché; describe the actual analysis.", severity: "medium" },
  { phrase: "unlock the potential", explanation: "A promotional cliché that does not say what will change.", severity: "medium" },
  { phrase: "game changer", explanation: "An inflated claim; explain the concrete impact.", severity: "medium" },
  { phrase: "revolutionize", explanation: "A broad claim that needs specific evidence.", severity: "low" },
  { phrase: "tapestry", explanation: "A common metaphor that can obscure the actual subject.", severity: "low" },
  { phrase: "seamlessly", explanation: "Often an unsupported promise; explain how it works.", severity: "low" },
  { phrase: "robust and scalable", explanation: "Generic product language; state the actual capabilities.", severity: "medium" },
  { phrase: "leverage", explanation: "Consider the more direct verb ‘use’ unless leverage is literal.", severity: "low" },
  { phrase: "synergy", explanation: "Vague business jargon; name the specific benefit.", severity: "medium" },
  { phrase: "fostering a culture", explanation: "Abstract phrasing; describe the action or outcome.", severity: "low" },
  { phrase: "it's worth mentioning", explanation: "A filler preface; state the information directly.", severity: "low" },
  { phrase: "it is worth mentioning", explanation: "A filler preface; state the information directly.", severity: "low" },
  { phrase: "in today's digital age", explanation: "A generic scene-setter that rarely adds useful context.", severity: "medium" },
  { phrase: "journey", explanation: "Can be a vague metaphor; name the process or experience.", severity: "low" },
];

const severityPenalty: Record<FindingSeverity, number> = {
  low: 3,
  medium: 6,
  high: 10,
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildPattern(phrase: string): RegExp {
  const flexibleSpaces = escapeRegExp(phrase.trim()).replace(/\\\s+/g, "\\s+");
  return new RegExp(`(?<![\\p{L}\\p{N}_])${flexibleSpaces}(?![\\p{L}\\p{N}_])`, "giu");
}

function locationAt(text: string, index: number): { line: number; column: number } {
  const before = text.slice(0, index);
  const line = (before.match(/\n/g)?.length ?? 0) + 1;
  const lastNewline = before.lastIndexOf("\n");
  return { line, column: index - lastNewline };
}

/** Analyze text for a focused set of common filler phrases and writing clichés. */
export function analyzeText(text: string, options: AnalysisOptions = {}): AnalysisResult {
  const rules = options.rules ?? DEFAULT_RULES;
  const findings: Finding[] = [];

  for (const rule of rules) {
    if (!rule.phrase.trim()) continue;
    const pattern = buildPattern(rule.phrase);
    for (const match of text.matchAll(pattern)) {
      const index = match.index;
      if (index === undefined) continue;
      const { line, column } = locationAt(text, index);
      findings.push({
        phrase: match[0],
        explanation: rule.explanation,
        severity: rule.severity ?? "medium",
        index,
        line,
        column,
      });
    }
  }

  findings.sort((a, b) => a.index - b.index || a.phrase.localeCompare(b.phrase));
  const wordCount = text.trim() ? (text.trim().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)?.length ?? 0) : 0;
  const penalty = findings.reduce((sum, finding) => sum + severityPenalty[finding.severity], 0);

  return {
    score: Math.max(0, 100 - penalty),
    findings,
    wordCount,
  };
}

/** Format analysis results for a terminal or plain-text report. */
export function formatReport(result: AnalysisResult, source = "text"): string {
  const lines = [`${source}: score ${result.score}/100 · ${result.wordCount} words · ${result.findings.length} finding(s)`];
  for (const finding of result.findings) {
    lines.push(`  ${finding.line}:${finding.column} [${finding.severity}] “${finding.phrase}” — ${finding.explanation}`);
  }
  if (result.findings.length === 0) lines.push("  No flagged phrases found.");
  return lines.join("\n");
}

/** The built-in rules, exposed as a readonly list for inspection or customization. */
export const defaultRules: readonly SlopRule[] = DEFAULT_RULES;
