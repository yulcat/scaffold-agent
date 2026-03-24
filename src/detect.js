'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Detect project info from the target directory.
 * Returns: { name, type, langs, frameworks, packageManager, hasCi, hasTests, isMonorepo, description }
 */
function detectProject(dir) {
  const files = fs.readdirSync(dir).map(f => f.toLowerCase());
  const result = {
    name: path.basename(dir),
    type: 'unknown',
    langs: [],
    frameworks: [],
    packageManager: null,
    hasCi: false,
    hasTests: false,
    isMonorepo: false,
    description: '',
  };

  // --- Package manager ---
  if (files.includes('package.json')) {
    result.langs.push('javascript');
    const pkg = safeReadJson(path.join(dir, 'package.json'));
    if (pkg) {
      result.description = pkg.description || '';
      result.name = pkg.name || result.name;
      // frameworks
      const deps = { ...pkg.dependencies, ...pkg.devDependencies };
      if (deps.react || deps['@types/react']) result.frameworks.push('react');
      if (deps.vue) result.frameworks.push('vue');
      if (deps.svelte) result.frameworks.push('svelte');
      if (deps.next) result.frameworks.push('next.js');
      if (deps.nuxt) result.frameworks.push('nuxt');
      if (deps.express || deps.fastify || deps.koa || deps.hono) result.frameworks.push('node-server');
      if (deps.typescript || deps['ts-node'] || pkg.devDependencies?.typescript) result.langs.push('typescript');
      if (deps.jest || deps.vitest || deps.mocha || deps.ava) result.hasTests = true;
      // monorepo
      if (pkg.workspaces || files.includes('pnpm-workspace.yaml') || files.includes('lerna.json')) {
        result.isMonorepo = true;
      }
    }
    result.packageManager = files.includes('pnpm-lock.yaml') ? 'pnpm'
      : files.includes('yarn.lock') ? 'yarn'
      : files.includes('bun.lockb') ? 'bun'
      : 'npm';
  }

  if (files.includes('pyproject.toml') || files.includes('setup.py') || files.includes('requirements.txt')) {
    result.langs.push('python');
    if (files.includes('manage.py')) result.frameworks.push('django');
    if (files.includes('pyproject.toml')) {
      const raw = safeReadText(path.join(dir, 'pyproject.toml'));
      if (raw) {
        if (raw.includes('fastapi')) result.frameworks.push('fastapi');
        if (raw.includes('flask')) result.frameworks.push('flask');
        if (raw.includes('pytest')) result.hasTests = true;
      }
    }
  }

  if (files.includes('cargo.toml')) {
    result.langs.push('rust');
  }

  if (files.includes('go.mod')) {
    result.langs.push('go');
  }

  if (files.includes('pubspec.yaml')) {
    result.langs.push('dart');
    result.frameworks.push('flutter');
  }

  // Unity / Godot
  if (files.includes('projectsettings') || fileExists(dir, 'ProjectSettings/ProjectSettings.asset')) {
    result.langs.push('csharp');
    result.frameworks.push('unity');
    result.type = 'game';
  }
  if (files.includes('project.godot')) {
    result.frameworks.push('godot');
    result.type = 'game';
  }

  // C# (non-Unity)
  const csprojFiles = readdirDeep(dir, 0).filter(f => f.endsWith('.csproj'));
  if (csprojFiles.length && !result.langs.includes('csharp')) {
    result.langs.push('csharp');
  }

  // --- Project type inference ---
  if (result.type === 'unknown') {
    if (result.frameworks.includes('react') || result.frameworks.includes('vue') || result.frameworks.includes('svelte')) {
      result.type = 'frontend';
    } else if (result.frameworks.includes('node-server') || result.frameworks.includes('fastapi') || result.frameworks.includes('django')) {
      result.type = 'backend';
    } else if (result.langs.includes('python') && !result.frameworks.length) {
      result.type = 'script';
    } else if (result.isMonorepo) {
      result.type = 'monorepo';
    } else {
      result.type = 'library';
    }
  }

  // --- CI ---
  if (fileExists(dir, '.github/workflows') || files.includes('.travis.yml') || files.includes('circle.yml') || files.includes('.circleci')) {
    result.hasCi = true;
  }

  // --- Tests ---
  if (!result.hasTests) {
    if (fileExists(dir, '__tests__') || fileExists(dir, 'tests') || fileExists(dir, 'test') || fileExists(dir, 'spec')) {
      result.hasTests = true;
    }
  }

  // Deduplicate
  result.langs = [...new Set(result.langs)];
  result.frameworks = [...new Set(result.frameworks)];

  return result;
}

// --- Helpers ---
function safeReadJson(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
}
function safeReadText(p) {
  try { return fs.readFileSync(p, 'utf8'); } catch { return null; }
}
function fileExists(dir, rel) {
  try { fs.accessSync(path.join(dir, rel)); return true; } catch { return false; }
}
function readdirDeep(dir, depth) {
  if (depth > 2) return [];
  try {
    return fs.readdirSync(dir).flatMap(f => {
      const full = path.join(dir, f);
      try {
        if (fs.statSync(full).isDirectory() && f !== 'node_modules' && f !== '.git') {
          return readdirDeep(full, depth + 1);
        }
        return [full];
      } catch { return []; }
    });
  } catch { return []; }
}

module.exports = { detectProject };
