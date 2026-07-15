# AI Usage Log (folder `ai-log/`, mapping to the brief's "C")

This deliverable documents how AI was used to build the PDF Viewer SDK.

> **Note on tooling:** the brief specifies Cursor IDE (plan mode + exported Cursor
> transcript). This project was built with **Claude Code** instead, by agreement.
> The equivalent artifacts are provided here: the pre-build plan, an explanation
> of what was changed from the AI's output and why, and how correctness was
> validated. A Cursor-format transcript export is therefore not applicable.

## Contents

| File | Purpose |
|---|---|
| [PLAN.md](./PLAN.md) | The plan produced **before** building (plan-mode equivalent), saved to the workspace. |
| [changes-from-ai.md](./changes-from-ai.md) | "What I changed from the AI output and why." |
| [validation.md](./validation.md) | "How I validated correctness" — with real test evidence. |

## Process followed

1. **Research & plan first.** Read the brief + reference stills, inferred the
   requirements, and agreed the stack/scope before writing any code (see PLAN.md).
2. **Build in phases** (scaffold → viewer → editor → print/host → docs), keeping
   the four required categories ahead of bonus work.
3. **Validate empirically**, not by assumption — headless browser + export
   round-trip (see validation.md).
