#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { detectProject } = require('../src/detect');
const { generateFiles } = require('../src/generate');

// ── Minimal arg parser (no deps) ────────────────────────────────────────────
const argv = process.argv.slice(2);
const command = argv.find(a => !a.startsWith('-')) || 'init';
const flags = {
  yes: argv.includes('--yes') || argv.includes('-y'),
  dir: (() => {
    const i = argv.indexOf('--dir');
    return i !== -1 ? argv[i + 1] : null;
  })(),
  team: (() => {
    const i = argv.indexOf('--team');
    return i !== -1 ? argv[i + 1] : null;
  })(),
  safety: (() => {
    const i = argv.indexOf('--safety');
    return i !== -1 ? argv[i + 1] : null;
  })(),
  files: (() => {
    const i = argv.indexOf('--files');
    if (i === -1) return null;
    return argv[i + 1]?.split(',').map(s => s.trim());
  })(),
  force: argv.includes('--force'),
  help: argv.includes('--help') || argv.includes('-h'),
};

if (flags.help || command === 'help') {
  printHelp();
  process.exit(0);
}

if (command === 'init') {
  runInit().catch(err => {
    console.error('\n❌ Error:', err.message);
    process.exit(1);
  });
} else {
  console.error(`Unknown command: ${command}`);
  printHelp();
  process.exit(1);
}

// ────────────────────────────────────────────────────────────────────────────

async function runInit() {
  const targetDir = flags.dir ? path.resolve(flags.dir) : process.cwd();

  if (!fs.existsSync(targetDir)) {
    throw new Error(`Directory not found: ${targetDir}`);
  }

  // ── Detect ────────────────────────────────────────────────────────────────
  const info = detectProject(targetDir);

  console.log('\n🔍 Detected project:');
  console.log(`   Name:      ${info.name}`);
  console.log(`   Language:  ${info.langs.join(', ') || 'unknown'}`);
  if (info.frameworks.length) console.log(`   Framework: ${info.frameworks.join(', ')}`);
  console.log(`   Type:      ${info.type}`);
  if (info.isMonorepo) console.log(`   Monorepo:  yes`);
  if (info.hasCi) console.log(`   CI:        detected`);
  if (info.hasTests) console.log(`   Tests:     detected`);
  console.log('');

  // ── Options ───────────────────────────────────────────────────────────────
  let options;

  if (flags.yes) {
    options = {
      projectType: info.type,
      teamSize: flags.team || 'solo',
      safetyLevel: flags.safety || 'moderate',
      agentName: null,
      files: flags.files || ['AGENTS.md', 'MEMORY.md', 'SOUL.md', 'HEARTBEAT.md'],
    };
    console.log('⚡ Using defaults (--yes mode)\n');
  } else {
    options = await promptOptions(info, flags);
  }

  // ── Generate ──────────────────────────────────────────────────────────────
  const generated = generateFiles(info, options);

  // ── Write ─────────────────────────────────────────────────────────────────
  const written = [];
  const skipped = [];

  for (const file of generated) {
    const dest = path.join(targetDir, file.name);
    if (fs.existsSync(dest) && !flags.force) {
      const { confirm } = await promptOverwrite(file.name);
      if (!confirm) { skipped.push(file.name); continue; }
    }
    fs.writeFileSync(dest, file.content, 'utf8');
    written.push(file.name);
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n✅ Done!');
  if (written.length) console.log(`   Written: ${written.join(', ')}`);
  if (skipped.length) console.log(`   Skipped: ${skipped.join(', ')} (use --force to overwrite)`);
  console.log('\n💡 Next steps:');
  console.log('   1. Open AGENTS.md and fill in the TODO sections');
  console.log('   2. Update MEMORY.md with your project\'s key decisions');
  console.log('   3. Point your AI agent at AGENTS.md as the first file to read');
  console.log('   4. Commit these files to your repository\n');
}

// ── Interactive prompts ──────────────────────────────────────────────────────

async function promptOptions(info, flags) {
  // Try to load enquirer; fall back to defaults if unavailable
  let enquirer;
  try {
    enquirer = require('enquirer');
  } catch {
    console.warn('⚠️  enquirer not available — using defaults. Run with --yes to suppress this.\n');
    return {
      projectType: info.type,
      teamSize: 'solo',
      safetyLevel: 'moderate',
      agentName: null,
      files: ['AGENTS.md', 'MEMORY.md', 'SOUL.md', 'HEARTBEAT.md'],
    };
  }

  const { Select, MultiSelect, Input } = enquirer;

  const teamSize = flags.team || await new Select({
    name: 'teamSize',
    message: 'Who is working on this project?',
    choices: [
      { name: 'solo', message: 'Solo (just me)' },
      { name: 'team', message: 'Small team (2–10 people)' },
      { name: 'enterprise', message: 'Enterprise / large org' },
    ],
  }).run();

  const safetyLevel = flags.safety || await new Select({
    name: 'safetyLevel',
    message: 'How strict should safety rules be?',
    choices: [
      { name: 'light', message: 'Light — basic guardrails only' },
      { name: 'moderate', message: 'Moderate — recommended for most projects' },
      { name: 'strict', message: 'Strict — production systems, high stakes' },
    ],
    initial: 1,
  }).run();

  const selectedFiles = flags.files || await new MultiSelect({
    name: 'files',
    message: 'Which files to generate?',
    choices: [
      { name: 'AGENTS.md', message: 'AGENTS.md — workspace rules (required by most agents)', enabled: true },
      { name: 'MEMORY.md', message: 'MEMORY.md — agent long-term memory', enabled: true },
      { name: 'SOUL.md', message: 'SOUL.md — agent persona & tone', enabled: true },
      { name: 'HEARTBEAT.md', message: 'HEARTBEAT.md — periodic maintenance checklist', enabled: true },
    ],
    hint: '(Space to toggle, Enter to confirm)',
  }).run();

  return {
    projectType: info.type,
    teamSize,
    safetyLevel,
    agentName: null,
    files: selectedFiles,
  };
}

async function promptOverwrite(filename) {
  try {
    const { Confirm } = require('enquirer');
    const confirm = await new Confirm({
      name: 'confirm',
      message: `${filename} already exists. Overwrite?`,
      initial: false,
    }).run();
    return { confirm };
  } catch {
    console.log(`⚠️  ${filename} already exists — skipping (use --force to overwrite)`);
    return { confirm: false };
  }
}

// ── Help ─────────────────────────────────────────────────────────────────────

function printHelp() {
  console.log(`
scaffold-agent — Bootstrap AI agent workspace files

Usage:
  scaffold-agent [init] [options]

Options:
  --dir <path>    Target directory (default: current directory)
  --yes, -y       Non-interactive mode, use defaults
  --force         Overwrite existing files without asking
  --team <size>   Team size: solo | team | enterprise
  --safety <lvl>  Safety level: light | moderate | strict
  --files <list>  Comma-separated: AGENTS.md,MEMORY.md,SOUL.md,HEARTBEAT.md
  --help, -h      Show this help

Examples:
  npx scaffold-agent                          # interactive init in current dir
  npx scaffold-agent --yes                    # non-interactive, all defaults
  npx scaffold-agent --team team --safety strict
  npx scaffold-agent --dir ./my-project --force
  npx scaffold-agent --files AGENTS.md,MEMORY.md

Generated files:
  AGENTS.md      Workspace rules & conventions for AI agents
  MEMORY.md      Agent long-term memory (project context, decisions)
  SOUL.md        Agent persona & tone guidance
  HEARTBEAT.md   Periodic maintenance checklist
`);
}
