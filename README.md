# scaffold-agent

> Bootstrap AI agent workspace files for any project — instantly.

One command to generate `AGENTS.md`, `MEMORY.md`, `SOUL.md`, and `HEARTBEAT.md` tailored to your project's language, framework, and team size.

```sh
npx scaffold-agent
```

---

## What It Does

AI coding agents (Claude Code, Codex, Cursor, etc.) work best when they have a structured workspace. `scaffold-agent` analyzes your project and generates the right files — no copy-pasting templates.

| File | Purpose |
|------|---------|
| `AGENTS.md` | Rules, conventions, and context for the agent |
| `MEMORY.md` | Long-term memory: decisions, gotchas, progress |
| `SOUL.md` | Agent persona and tone guidance |
| `HEARTBEAT.md` | Periodic maintenance checklist |

## Install & Use

**Interactive (recommended):**
```sh
npx scaffold-agent
```

**Non-interactive (CI/scripts):**
```sh
npx scaffold-agent --yes
npx scaffold-agent --yes --team team --safety strict
```

**Target a different directory:**
```sh
npx scaffold-agent --dir ./my-project
```

**Overwrite existing files:**
```sh
npx scaffold-agent --force
```

**Generate only specific files:**
```sh
npx scaffold-agent --files AGENTS.md,MEMORY.md
```

## Options

| Flag | Description |
|------|-------------|
| `--yes, -y` | Non-interactive, use defaults |
| `--dir <path>` | Target directory (default: `.`) |
| `--team <size>` | `solo` \| `team` \| `enterprise` |
| `--safety <level>` | `light` \| `moderate` \| `strict` |
| `--files <list>` | Comma-separated file names |
| `--force` | Overwrite existing files |
| `--help, -h` | Show help |

## Project Detection

scaffold-agent automatically detects:

- **Languages:** JavaScript, TypeScript, Python, Rust, Go, C#, Dart
- **Frameworks:** React, Vue, Svelte, Next.js, Nuxt, Express, FastAPI, Django, Flutter, **Unity, Godot**
- **Package managers:** npm, pnpm, yarn, bun
- **CI:** GitHub Actions, Travis, CircleCI
- **Tests:** jest, vitest, pytest, and more
- **Monorepos:** workspace configs

Detection results customize the generated content — Unity projects get Unity-specific rules, Python projects get PEP 8 reminders, etc.

## Example Output

For a React + TypeScript project:

```markdown
# AGENTS.md — my-app

## Project Overview
- Languages: javascript, typescript
- Framework: react
- Type: frontend

## Build & Run
\`\`\`bash
npm install
npm run dev    # vite
npm run build
npm test
\`\`\`

## Safety
- Don't commit secrets or credentials
- Don't push to `main` directly

## Code Style
- TypeScript strict mode is enabled. Keep type annotations complete.
...
```

## Philosophy

`AGENTS.md` files are becoming the standard way to communicate project rules to AI agents — the same way `.editorconfig` communicates formatting rules to editors. The problem: writing them from scratch for every project is tedious, and most developers don't know what to include.

`scaffold-agent` handles the boilerplate so you can focus on the project-specific parts.

## Related

- [agents.md](https://agents.md) — The AGENTS.md specification
- [Claude Code](https://docs.anthropic.com/claude-code) — Uses AGENTS.md natively
- [Codex CLI](https://github.com/openai/codex) — Uses AGENTS.md natively
- [OpenClaw](https://openclaw.dev) — Uses AGENTS.md + SOUL.md + MEMORY.md

## License

MIT
