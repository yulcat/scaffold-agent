'use strict';

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (e) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${e.message}`);
    failed++;
  }
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg || 'assertion failed');
}

// ── detect tests ────────────────────────────────────────────────────────────
console.log('\ndetect:');

const { detectProject } = require('../src/detect');

test('detects react + typescript project', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-test-'));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
    name: 'test-react',
    dependencies: { react: '^18.0.0', typescript: '^5.0.0' },
    devDependencies: { vitest: '^1.0.0' },
  }));
  const info = detectProject(dir);
  assert(info.name === 'test-react', 'name');
  assert(info.langs.includes('javascript'), 'js lang');
  assert(info.langs.includes('typescript'), 'ts lang');
  assert(info.frameworks.includes('react'), 'react framework');
  assert(info.hasTests, 'vitest detected');
});

test('detects python project', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-test-'));
  fs.writeFileSync(path.join(dir, 'requirements.txt'), 'flask\npytest\n');
  const info = detectProject(dir);
  assert(info.langs.includes('python'), 'python lang');
});

test('detects unity project', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-test-'));
  fs.mkdirSync(path.join(dir, 'ProjectSettings'));
  fs.writeFileSync(path.join(dir, 'ProjectSettings', 'ProjectSettings.asset'), '');
  const info = detectProject(dir);
  assert(info.langs.includes('csharp'), 'csharp lang');
  assert(info.frameworks.includes('unity'), 'unity framework');
  assert(info.type === 'game', 'game type');
});

// ── generate tests ─────────────────────────────────────────────────────────
console.log('\ngenerate:');

const { generateFiles } = require('../src/generate');

test('generates all 4 files', () => {
  const info = { name: 'myapp', langs: ['javascript'], frameworks: ['react'],
    type: 'frontend', packageManager: 'npm', hasCi: false, hasTests: false,
    isMonorepo: false, description: '' };
  const files = generateFiles(info, {
    teamSize: 'solo', safetyLevel: 'moderate', agentName: null,
    files: ['AGENTS.md', 'MEMORY.md', 'SOUL.md', 'HEARTBEAT.md'],
  });
  assert(files.length === 4, `expected 4, got ${files.length}`);
  const names = files.map(f => f.name);
  assert(names.includes('AGENTS.md'), 'AGENTS.md');
  assert(names.includes('MEMORY.md'), 'MEMORY.md');
  assert(names.includes('SOUL.md'), 'SOUL.md');
  assert(names.includes('HEARTBEAT.md'), 'HEARTBEAT.md');
});

test('AGENTS.md contains project name', () => {
  const info = { name: 'cool-project', langs: ['python'], frameworks: [],
    type: 'script', packageManager: null, hasCi: false, hasTests: false,
    isMonorepo: false, description: '' };
  const files = generateFiles(info, {
    teamSize: 'solo', safetyLevel: 'light', agentName: null,
    files: ['AGENTS.md'],
  });
  assert(files[0].content.includes('cool-project'), 'project name in AGENTS.md');
});

test('Unity AGENTS.md contains unity-specific rules', () => {
  const info = { name: 'game', langs: ['csharp'], frameworks: ['unity'],
    type: 'game', packageManager: null, hasCi: false, hasTests: false,
    isMonorepo: false, description: '' };
  const files = generateFiles(info, {
    teamSize: 'solo', safetyLevel: 'moderate', agentName: null,
    files: ['AGENTS.md'],
  });
  assert(files[0].content.includes('.meta'), 'meta files mentioned');
  assert(files[0].content.includes('Unity'), 'Unity mentioned');
});

test('strict safety includes branch rules', () => {
  const info = { name: 'prod', langs: ['typescript'], frameworks: [],
    type: 'backend', packageManager: 'npm', hasCi: true, hasTests: true,
    isMonorepo: false, description: '' };
  const files = generateFiles(info, {
    teamSize: 'enterprise', safetyLevel: 'strict', agentName: null,
    files: ['AGENTS.md'],
  });
  assert(files[0].content.includes('production'), 'production mentioned in strict');
  assert(files[0].content.includes('feature branch'), 'feature branch mentioned');
});

// ── CLI integration test ────────────────────────────────────────────────────
console.log('\nCLI:');

test('CLI --yes generates 4 files', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-cli-'));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'cli-test' }));
  const bin = path.join(__dirname, '..', 'bin', 'scaffold-agent.js');
  execSync(`node ${bin} init --yes --dir ${dir}`, { stdio: 'pipe' });
  for (const f of ['AGENTS.md', 'MEMORY.md', 'SOUL.md', 'HEARTBEAT.md']) {
    assert(fs.existsSync(path.join(dir, f)), `${f} not generated`);
  }
});

// ── Summary ─────────────────────────────────────────────────────────────────
console.log(`\n${passed + failed} tests: ${passed} passed, ${failed} failed\n`);
if (failed) process.exit(1);
