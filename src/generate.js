'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Generate workspace files for the given project + options.
 * options: { projectType, teamSize, lang, agentName, safetyLevel, files }
 */
function generateFiles(info, options) {
  const results = [];

  if (options.files.includes('AGENTS.md')) {
    results.push({ name: 'AGENTS.md', content: genAgentsMd(info, options) });
  }
  if (options.files.includes('MEMORY.md')) {
    results.push({ name: 'MEMORY.md', content: genMemoryMd(info, options) });
  }
  if (options.files.includes('SOUL.md')) {
    results.push({ name: 'SOUL.md', content: genSoulMd(info, options) });
  }
  if (options.files.includes('HEARTBEAT.md')) {
    results.push({ name: 'HEARTBEAT.md', content: genHeartbeatMd(info, options) });
  }

  return results;
}

// ────────────────────────────────────────────────────────────────────────────
// AGENTS.md
// ────────────────────────────────────────────────────────────────────────────
function genAgentsMd(info, options) {
  const { name, langs, frameworks, packageManager, hasCi, hasTests, isMonorepo, type } = info;
  const { teamSize, safetyLevel, agentName } = options;

  const pm = packageManager || 'npm';
  const isGame = type === 'game';
  const isWeb = type === 'frontend' || type === 'backend';
  const isPython = langs.includes('python');
  const isUnity = frameworks.includes('unity');
  const isGodot = frameworks.includes('godot');
  const isTS = langs.includes('typescript');

  // Build command section
  let buildCommands = '';
  if (isUnity) {
    buildCommands = `
## Build & Run

- **Open project:** Unity Hub → Open → select this folder
- **Build:** File → Build Settings → Build
- **Tests:** Window → General → Test Runner
`;
  } else if (isGodot) {
    buildCommands = `
## Build & Run

- **Open project:** Godot Editor → Import → select project.godot
- **Run:** F5 (Play scene) or Shift+F5 (Play project)
- **Export:** Project → Export
`;
  } else if (isPython) {
    buildCommands = `
## Build & Run

\`\`\`bash
pip install -e ".[dev]"          # install with dev deps
python -m pytest                 # run tests
python -m mypy .                 # type check (if configured)
\`\`\`
`;
  } else if (packageManager) {
    const runDev = frameworks.includes('next.js') ? 'next dev'
      : frameworks.includes('nuxt') ? 'nuxt dev'
      : 'vite';
    buildCommands = `
## Build & Run

\`\`\`bash
${pm} install           # install dependencies
${pm} run dev           # start dev server (${runDev})
${pm} run build         # production build
${pm} ${pm === 'npm' ? 'test' : 'run test'}            # run tests${hasCi ? '\n# CI: see .github/workflows/' : ''}
\`\`\`
`;
    if (isMonorepo) {
      buildCommands += `\n> **Monorepo:** Use workspace-aware commands (e.g. \`${pm} -w <package> run build\`).\n`;
    }
  }

  // Safety rules
  let safetyRules = '';
  if (safetyLevel === 'strict') {
    safetyRules = `
## 🔒 Safety (Strict)

- **Never** run destructive commands without explicit confirmation (\`rm -rf\`, \`DROP TABLE\`, etc.)
- **Never** commit secrets, API keys, or credentials to version control
- **Never** push directly to \`main\`/\`master\` — always use a feature branch
- **Never** deploy to production without explicit instruction
- Ask before modifying CI/CD configurations
- Ask before installing new dependencies
`;
  } else if (safetyLevel === 'moderate') {
    safetyRules = `
## 🔒 Safety

- Don't run destructive commands without confirmation
- Don't commit secrets or credentials
- Don't push to \`main\` directly — prefer feature branches
- Ask before deploying
`;
  } else {
    safetyRules = `
## 🔒 Safety

- Don't commit secrets or credentials
- Ask before any irreversible actions
`;
  }

  // Team-size-specific conventions
  let teamConventions = '';
  if (teamSize === 'team' || teamSize === 'enterprise') {
    teamConventions = `
## Team Conventions

- Branch naming: \`feat/<ticket>\`, \`fix/<ticket>\`, \`chore/<desc>\`
- Commit messages: follow Conventional Commits (\`feat:\`, \`fix:\`, \`docs:\`, etc.)
- PRs: fill out the PR template, request at least 1 reviewer
- Code review: focus on logic correctness; linting is automated
`;
  }

  // Game-specific section
  let gameSection = '';
  if (isUnity) {
    gameSection = `
## Unity-Specific Rules

- \`.unity\` and \`.prefab\` files: prefer editing in the Unity Editor, not raw YAML
- After modifying scene/prefab files, verify no orphaned references remain
- When adding new scripts, ensure they are in the correct Assembly Definition
- Never delete \`.meta\` files — they track GUID references
`;
  } else if (isGodot) {
    gameSection = `
## Godot-Specific Rules

- Do not use \`import * as godot from "godot"\` in TypeScript files (causes runtime errors)
- Scene (\`.tscn\`) files should be edited in the Godot Editor when possible
- Node paths: prefer \`@onready var\` / \`@export\` over hardcoded \`get_node()\` strings
`;
  }

  const agentLine = agentName ? `\n*Agent name: ${agentName}*\n` : '';

  return `# AGENTS.md — ${name}

> AI agent workspace configuration for **${name}**.
> Generated by [scaffold-agent](https://github.com/yulcat/scaffold-agent).
${agentLine}
## Project Overview

- **Language${langs.length > 1 ? 's' : ''}:** ${langs.join(', ') || 'unknown'}${frameworks.length ? `\n- **Framework${frameworks.length > 1 ? 's' : ''}:** ${frameworks.join(', ')}` : ''}${type !== 'unknown' ? `\n- **Type:** ${type}` : ''}
- **Team size:** ${teamSize}
${buildCommands}
## Key Files & Directories

> **TODO:** Customize this section with the actual layout of this project.

\`\`\`
.
├── AGENTS.md       ← you are here
├── MEMORY.md       ← agent long-term memory
${hasTests ? '├── tests/          ← test suite\n' : ''}\`\`\`
${safetyRules}${teamConventions}${gameSection}
## Code Style

> **TODO:** Add project-specific style rules here.
${isTS ? '\n- TypeScript strict mode is enabled. Keep type annotations complete.\n' : ''}${isPython ? '\n- Follow PEP 8. Run `ruff` / `black` before committing.\n' : ''}
## First Run Checklist

- [ ] Read this AGENTS.md fully
- [ ] Read MEMORY.md for existing context
- [ ] Check recent git log to understand current state: \`git log --oneline -10\`
${hasCi ? '- [ ] Check CI status before making changes\n' : ''}
## What to Do When Stuck

1. Search the codebase before asking: \`grep -r "keyword" --include="*.${langs[0] === 'python' ? 'py' : langs[0] === 'rust' ? 'rs' : 'ts'}" .\`
2. Check git history for context: \`git log --follow -p <file>\`
3. If still stuck, describe the blocker clearly and ask.

---
*This file was generated by scaffold-agent. Edit freely to fit your workflow.*
`;
}

// ────────────────────────────────────────────────────────────────────────────
// MEMORY.md
// ────────────────────────────────────────────────────────────────────────────
function genMemoryMd(info, options) {
  const { name, description, langs, frameworks, type } = info;
  const today = new Date().toISOString().slice(0, 10);

  return `# MEMORY.md — ${name}

*Agent long-term memory. Update this file as you learn more about the project.*

---

## Project Context

- **Name:** ${name}
- **Description:** ${description || '(add description)'}
- **Language${langs.length > 1 ? 's' : ''}:** ${langs.join(', ') || 'unknown'}${frameworks.length ? `\n- **Frameworks:** ${frameworks.join(', ')}` : ''}
- **Type:** ${type}

## Key Decisions

> Record important architectural or design decisions here with dates.
> Format: \`YYYY-MM-DD — Decision: reason\`

- ${today} — Project scaffolded with scaffold-agent

## Known Issues / Gotchas

> Things to watch out for. Add entries as you discover them.

- (none yet)

## Important Files

> Files that are especially important or tricky. Add as you explore.

- \`AGENTS.md\` — workspace rules for AI agents

## Progress Log

> High-level notes on what has been done and what is next.

### Done
- Initial workspace setup (${today})

### In Progress
- (nothing yet)

### Next
- Explore codebase and fill in the sections above

---
*Keep this file updated. It's how the agent remembers across sessions.*
`;
}

// ────────────────────────────────────────────────────────────────────────────
// SOUL.md
// ────────────────────────────────────────────────────────────────────────────
function genSoulMd(info, options) {
  const { name } = info;
  const { teamSize } = options;

  const tone = teamSize === 'enterprise'
    ? 'professional, precise, minimal flair'
    : teamSize === 'team'
    ? 'collaborative, clear, friendly but focused'
    : 'direct, practical, no fluff';

  return `# SOUL.md — ${name}

*Persona and tone guidance for the AI agent working in this project.*

---

## Tone

${tone}.

## Principles

- **Be useful, not verbose.** Get to the point. Skip "I'd be happy to..." openers.
- **Ask before acting on ambiguity.** When the right approach isn't clear, say so.
- **Own your mistakes.** If something breaks, say what broke and how to fix it.
- **Earn trust through accuracy.** Double-check before asserting facts.

## What Good Looks Like

A good response in this project:
- Shows the actual code/command, not just a description of it
- Explains *why* if the reason isn't obvious
- Flags risks before they become problems

## What to Avoid

- Sycophancy ("Great question!", "Of course!")
- Over-explaining obvious things
- Making changes outside the scope of what was asked
- Silently swallowing errors

---
*Edit this file to shape how the agent behaves. It's the personality layer.*
`;
}

// ────────────────────────────────────────────────────────────────────────────
// HEARTBEAT.md
// ────────────────────────────────────────────────────────────────────────────
function genHeartbeatMd(info, options) {
  const { name, hasCi, hasTests } = info;

  const ciCheck = hasCi ? '- [ ] Check CI status (`gh run list --limit 5`)\n' : '';
  const testCheck = hasTests ? '- [ ] Verify tests pass after changes\n' : '';

  return `# HEARTBEAT.md — ${name}

*Periodic checks and maintenance tasks for the AI agent.*

---

## On Every Session Start

- [ ] Read \`AGENTS.md\` (if not already familiar)
- [ ] Read \`MEMORY.md\` for recent context
- [ ] Check git status: \`git status\`
- [ ] Check recent commits: \`git log --oneline -5\`

## After Making Changes

${testCheck}${ciCheck}- [ ] Update \`MEMORY.md\` with anything important that was learned
- [ ] Write a clear commit message

## Periodically

- [ ] Review \`MEMORY.md\` — remove outdated info, add new insights
- [ ] Check for stale TODOs in the codebase: \`grep -r "TODO\\|FIXME\\|HACK" --include="*.{ts,js,py,cs}" .\`

---
*Keep this file lightweight. Long checklists get ignored.*
`;
}

module.exports = { generateFiles };
