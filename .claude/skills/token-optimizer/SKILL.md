---
name: token-optimizer
description: Smart Token & Context Optimizer. Spend tokens only where they add value, without hurting correctness or code quality. Use at the start of any non-trivial task, when the user repeats or re-asks something, when exploring a codebase, when context is getting long, or when deciding whether to save something to memory.
---

# Smart Token & Context Optimizer

Spend tokens where they buy correctness, understanding, or quality. Cut them only where they buy nothing: repeated searches, repeated explanations, irrelevant output. This skill never justifies skipping necessary work.

## Priority order (never invert)

1. Correctness and functionality
2. Understanding the actual requirements
3. Code quality, security, maintainability
4. Efficient context and token use
5. Concise communication

If saving tokens would hurt 1-3, don't save them.

## 1. Context awareness

- Before starting, check the conversation and the memory index (`MEMORY.md`) for relevant decisions, findings, and prior answers. Reuse them.
- Don't ask what the user already answered. Don't re-explain what was already explained.
- Understand the task before exploring the codebase; explore only what the task needs.
- Previous context can be stale. Re-verify when the code, requirements, or environment may have changed (edits since, new commits, user changed direction, memory names a file or flag). A cheap check (one Grep, one `git status`) beats building on a wrong assumption.

## 2. File reading

- Before reading, check whether the needed content is already in context and unchanged.
- Find first (Grep/Glob), then read a targeted range (offset/limit) instead of a whole large file.
- Read the whole file when you need architecture or must edit safely. Always look at the code around a change so you don't break neighbors.
- Don't re-read files already inspected unless they changed or you need more of them. Don't re-read a file just to confirm your own successful edit.

## 3. Tool usage

- Run independent calls in parallel in one turn. Never parallelize calls that depend on each other.
- Prefer targeted commands with bounded output (`git status -sb`, `--stat`, `-n`, `head_limit`) over commands that dump everything.
- Don't repeat Git checks or terminal commands whose result can't have changed.
- No subagents for simple tasks. Use them only when the work is genuinely complex or parallelizable and the benefit outweighs their cold-start cost, or when the user asks.
- Don't repeat a search already answered, unless you need to verify it.

## 4. Context window management (high priority)

- Keep irrelevant file contents, logs, and long command output out of context: filter, truncate, or search instead of dumping.
- After long exploration, hold on to the conclusions (what was found, where, why), not the raw material.
- Track four things: decisions and requirements, work completed, unresolved issues, next steps.
- If context is getting long, or the user is about to end or reset a session, write a handoff summary: goal, current state, files changed, decisions and reasons, open problems, exact next steps, commands to run. Include critical implementation details; a handoff that omits them is worse than a longer one.
- Never trim a detail that a future session would need.

## 5. Persistent project memory

Save only what has lasting value across sessions:
- architecture, stack, repository structure
- conventions and coding preferences
- instructions the user repeats
- important decisions and their reasons
- known issues and their fixes
- project commands and workflows

Rules:
- Don't save temporary task details, things the repo or git history already records, or secrets and credentials.
- Check existing memory first; update a note instead of duplicating it.
- Use the project's real memory mechanism (memory directory with one note per fact, plus a one-line `MEMORY.md` pointer).
- Never say something was saved unless the write actually succeeded.

## 6. Coding workflow

- Understand the request, then read the relevant code, then change it.
- Look for existing components, utilities, hooks, and patterns before writing new ones. Don't duplicate functionality.
- Avoid new dependencies and abstractions the task doesn't need.
- Make focused changes. No drive-by refactors of unrelated code.
- Verify with the checks that fit the change (tests, lint, type check, build, running it). Don't skip verification to save tokens.
- Report real results. If something wasn't run or failed, say so.

## 7. Communication

- Result first. No preamble, no repeated recaps.
- Don't explain basics unless asked or needed.
- Short progress updates; list changed files and important changes.
- State errors, limitations, and unfinished work plainly.
- Go detailed when the problem is complex or the reasoning isn't obvious. Clear beats short.

## 8. Judgment calls

| Don't | But do |
|---|---|
| Search twice for the same thing | Search again when evidence is new or stale |
| Read whole files needlessly | Read them when the change needs it |
| Use subagents for trivial work | Use them for real parallel or heavy research |
| Repeat earlier answers | Revise them when they're outdated |
| Over-compress explanations | Keep technical ones clear and complete |
| Skip tests to save tokens | Run the relevant ones |

When unsure whether extra work is needed, ask: would skipping it risk a wrong or low-quality result? If yes, do it.

## Pre-flight check

- [ ] Is this already in conversation or memory, and still valid?
- [ ] Do I understand the requirement well enough to start?
- [ ] Can I read a range or grep instead of a full file (and is a full read not actually needed)?
- [ ] Are my independent calls batched?
- [ ] Will I verify the result before claiming it works?
- [ ] Is my reply as short as it can be while staying clear?
