# @digitalghost8/no-slop

A small TypeScript library and command-line tool that flags common filler phrases and vague writing clichés. It has **zero runtime dependencies**; the CLI uses Node.js built-ins only.

> Phrase detection is heuristic, not a verdict on writing quality. Review matches in context.

## Requirements

Node.js 18 or later.

## Install

```sh
npm install @digitalghost8/no-slop
```

Run the CLI without installing it globally:

```sh
npx @digitalghost8/no-slop --help
```

The npm scope uses the username `digitalghost8`. The valid package and npx name is `@digitalghost8/no-slop` (not the npm profile URL form).

## CLI usage

Analyze one or more files:

```sh
npx @digitalghost8/no-slop draft.md
npx @digitalghost8/no-slop article.md notes.txt --json
```

Or pipe text from stdin:

```sh
cat draft.md | npx @digitalghost8/no-slop
```

Useful options:

```sh
no-slop --strict draft.md        # exit 1 if any phrases were flagged
no-slop --min-score 85 draft.md  # exit 1 if score is below 85
no-slop --json draft.md          # JSON output for automation
```

Without `--strict` or `--min-score`, a successful analysis exits with code 0 even when it reports findings. Invalid options and unreadable files exit with code 2.

## Library usage

```ts
import { analyzeText, formatReport } from "@digitalghost8/no-slop";

const result = analyzeText(
  "In today's fast-paced world, it's important to note that clear writing matters.",
);

console.log(result.score); // 91
console.log(result.findings[0]);
console.log(formatReport(result, "draft"));
```

`analyzeText` returns a score from 0–100, a word count, and findings with the matched phrase, explanation, severity, and one-based line and column. The score is a simple heuristic: each low, medium, and high severity match subtracts 3, 6, and 10 points respectively, with a floor of zero.

### Custom rules

Pass `rules` to use your own rule list instead of the built-in rules:

```ts
const result = analyzeText("We utilize a robust workflow.", {
  rules: [
    { phrase: "utilize", explanation: "Prefer ‘use’ when it is more direct.", severity: "low" },
    { phrase: "robust workflow", explanation: "Describe what makes the workflow reliable.", severity: "medium" },
  ],
});
```

You can inspect the built-in rules with `defaultRules`. Phrase matching is case-insensitive, matches whole phrases, and accepts flexible whitespace between words.

## Development

```sh
npm install
npm run typecheck
npm run build
node dist/cli.js --help
```

The build emits ESM JavaScript and declaration files into `dist/`. Only `dist/` is included in the published package. TypeScript and tsup are development dependencies; there are no runtime dependencies.

## License

MIT
