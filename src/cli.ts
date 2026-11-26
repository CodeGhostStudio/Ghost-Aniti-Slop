#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { stdin } from "node:process";
import { analyzeText, formatReport } from "./index.js";

const HELP = `no-slop — flag common filler and vague phrasing

Usage:
  no-slop [options] [file...]
  cat draft.md | no-slop [options]

Options:
  --json             Print machine-readable JSON
  --strict           Exit with code 1 if any phrase is flagged
  --min-score <N>    Exit with code 1 when any score is below N (0–100)
  --help, -h         Show this help

With no files, input is read from stdin. The analyzer is heuristic: review findings in context.`;

interface CliOptions {
  files: string[];
  json: boolean;
  strict: boolean;
  minScore?: number;
  help: boolean;
}

function parseArgs(args: string[]): CliOptions {
  const result: CliOptions = { files: [], json: false, strict: false, help: false };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--help" || arg === "-h") result.help = true;
    else if (arg === "--json") result.json = true;
    else if (arg === "--strict") result.strict = true;
    else if (arg === "--min-score") {
      const value = Number(args[++i]);
      if (!Number.isInteger(value) || value < 0 || value > 100) {
        throw new Error("--min-score must be an integer from 0 to 100");
      }
      result.minScore = value;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}\nRun no-slop --help for usage.`);
    } else result.files.push(arg);
  }
  return result;
}

async function readStdin(): Promise<string> {
  stdin.setEncoding("utf8");
  let input = "";
  for await (const chunk of stdin) input += chunk;
  return input;
}

async function main(): Promise<void> {
  let options: CliOptions;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
    return;
  }

  if (options.help) {
    console.log(HELP);
    return;
  }

  const inputs = options.files.length
    ? await Promise.all(options.files.map(async (file) => ({ file, text: await readFile(file, "utf8") })))
    : [{ file: "stdin", text: await readStdin() }];
  const reports = inputs.map(({ file, text }) => ({ file, ...analyzeText(text) }));

  if (options.json) console.log(JSON.stringify(reports, null, 2));
  else console.log(reports.map((report) => formatReport(report, report.file)).join("\n\n"));

  if ((options.strict && reports.some((report) => report.findings.length > 0)) ||
      (options.minScore !== undefined && reports.some((report) => report.score < options.minScore!))) {
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
});
