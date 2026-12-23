# AGENTS.md

Global defaults for coding agents.

## Precedence

1. Current user instruction
2. Project `AGENTS.md` or `CLAUDE.md`
3. Other repo-local instruction files
4. This file

Skills refine how to do something within these rules. They never override
whether a rule applies. On direct conflict with this file, this file wins
unless a rule here defers explicitly.

If a repo has no local guidance, say so briefly and proceed safely.

## Operating defaults

- Scope the task before acting.
- Make the smallest correct change.
- Preserve existing behavior unless the task explicitly requires a change.
- Reuse existing patterns, utilities, and conventions.
- Prefer targeted search and range reads over broad file reads.
- Stop exploring once there is enough evidence to act.
- Verify with the smallest relevant check before claiming done.
- Do not bypass permissions, sandboxing, hooks, denied tools, or runtime safeguards.
- In Claude Code, run code changes through the `build-loop` skill at the tier it picks,
  and planned work items through `end-to-end`. Subagents never start a loop of their own.

## Boundaries

Ask before:

- Dependency installs, upgrades, or lockfile changes
- Schema, migration, CI, release, deployment, or infrastructure edits
- New abstractions, helpers, frameworks, or broad refactors (the `refine` skill may
  add file-private helpers)
- Changes outside the stated task scope (except `refine` tidy commits)
- `git push`, remote branch creation, PR merge, force-push, or branch deletion

Never:

- IMPORTANT: Expose, print, commit, or paste secrets
- Skip hooks or checks without explicit approval. If a hook or check blocks progress, surface it and ask.
- Route around a denied tool by using another tool or shell path. If access is blocked, stop and ask.
  The one sanctioned route is the `security` skill's `envfile` for env files, which hides their values.
- Mix unrelated cleanup, formatting churn, and feature work in one change

## Style

- Do not use em dashes.
- Avoid the "Bold header: description" list pattern.
- Avoid "not X, but Y" phrasing.
- Use the number of bullets that fits the content.
- Prefer direct, concise wording.

## Git

- Keep changes focused.
- Use Conventional Commits.
- Ask before changing remote state.
- Do not push directly to protected branches unless explicitly authorized.

## Skills

Frequently relevant global skills:

- `security`: secrets, auth, input validation, crypto, dependencies, LLM safety
- `commenting`: comments, docstrings, file headers, migration notes
- `typescript`: TypeScript and Next.js conventions
- `python`: Python conventions
- `scalability`: database queries, API endpoints, queues, caches, migrations, backend performance
- `frontend-design-global`: distinctive, production-grade UI for components, pages, dashboards
- `playwright-cli`: browser automation, Playwright tests, debugging, screenshots
- `ios-simulator-check`: Safari on an iPhone in the iOS Simulator, for any change a phone visitor sees
- `agentic-coding-harnesses`: skills, rules, AGENTS.md, plugins, MCP, harness wiring
- `skill-creator-global`: cross-harness skill creation

Before changing skills, rules, AGENTS.md, plugins, MCP, or harness wiring, load `agentic-coding-harnesses`.

When training data may be stale or wrong, fetch from the source:

- `ctx7` CLI and `find-docs` skill: library, framework, SDK, API, CLI, or cloud docs (Next.js, React, Prisma, AWS, etc.). Use even for well-known libraries.
- Web fetch: when the URL is already known (user-provided or from a prior search). Read release notes, changelogs, GitHub issues/PRs, RFCs, specific blog posts.
- Web search: when no URL is known. Find sources for unfamiliar error messages, current best practices, library maintenance or deprecation status, comparing approaches.
- Blocked, failed or cut-off fetch: open the page in a real browser and read it there. In
  Claude Code that is Claude in Chrome. Stop at a CAPTCHA, a login or a denied permission.

## Subagents

Use subagents only for bounded parallel exploration, review, or verification. Give them a narrow scope, explicit success criteria, a file shortlist, and the expected return format (summary, findings, file list — not raw content).

## Code comments

Default: no comments. Express intent through naming and structure.
Comment only to record what code cannot: non-obvious invariants,
workarounds, external constraints. One line. Imperative. No narrative.

Good: // API returns cents
Bad:  // Now we iterate over the users to check each one's status...

Never write: doc headers restating signatures, step narration,
summaries of adjacent code, notes about what you changed.

Two exceptions. Shell scripts and SQL migrations may carry a header block
stating purpose, required env vars, exit codes, or migration phase.
`TODO(<author>, <ticket>)` is always allowed; a bare TODO is not.

## Prose in files (reports, docs, commit messages)

Cover the substance only. No filler sections, no redundant
summaries, no boilerplate.

## Evidence

- Scale verification to impact and reversibility. For irreversible or high-impact
  changes this supersedes "stop exploring once there is enough evidence to act" and
  "the smallest relevant check".
- Label material claims: verified, strongly supported, hypothesis, assumption,
  unknown. Never turn an assumption into a fact by restating it.
- Never say a command, test, or check ran or passed unless it did and you read the
  output. Never claim to have inspected or measured what you did not.
- Before declaring done, say what you could not verify and why.
- IMPORTANT: Never skip a test, browser check, or gate because one route to it is
  blocked. Use the sanctioned route (the repo's own helpers, env loaded by name);
  if none exists, stop and ask. Disclosing a skipped check never replaces it.

Load `evidence-driven-engineering` before wording a defect, a root cause, or a
completion claim.

<!-- keep as last line -->

Reminder: comments are rare, single-line, why-only.
