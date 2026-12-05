import { closeSync, existsSync, fstatSync, globSync, openSync, readdirSync, readSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';

export const codexHome = process.env.CODEX_HOME || join(homedir(), '.codex');
export const claudeHome = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');

export function fileText(path, limit = 256 * 1024, tail = false) {
  try {
    if (!statSync(path).isFile()) return '';
    const fd = openSync(path, 'r');
    try {
      const { size } = fstatSync(fd);
      if (!tail && size > limit) return '';
      const buffer = Buffer.alloc(Math.min(limit, size));
      const count = readSync(fd, buffer, 0, buffer.length, tail ? Math.max(0, size - limit) : 0);
      return buffer.toString('utf8', 0, count).replace(/^\uFEFF/, '');
    } finally {
      closeSync(fd);
    }
  } catch {
    return '';
  }
}

export function json(text) {
  try { return JSON.parse(text.replace(/^\uFEFF/, '')); } catch { return undefined; }
}

export function directories(path) {
  try {
    return readdirSync(path, { withFileTypes: true }).filter(entry => entry.isDirectory())
      .map(entry => join(path, entry.name));
  } catch {
    return [];
  }
}

function ancestors(cwd, stopAtGit = false) {
  const dirs = [cwd];
  while (dirname(cwd) !== cwd && !(stopAtGit && existsSync(join(cwd, '.git')))) {
    cwd = dirname(cwd);
    dirs.push(cwd);
  }
  return dirs.reverse();
}

function codexInstructions(cwd, config) {
  const names = ['AGENTS.override.md', 'AGENTS.md', ...(config?.project_doc_fallback_filenames ?? [])];
  const latestGitRoot = ancestors(cwd, true);
  const projectDirs = existsSync(join(latestGitRoot[0], '.git')) ? latestGitRoot : [cwd];
  // shortcut: approximate discovery from disk, use runtime-provided instructions if Codex exposes them.
  function readFirst(dir, choices) {
    for (const name of choices) {
      if (typeof name !== 'string' || name !== basename(name)) continue;
      const content = fileText(join(dir, name)).trim();
      if (content) return content;
    }
    return '';
  }
  let budget = config?.project_doc_max_bytes ?? 32768;
  const project = projectDirs.map(dir => {
    const bytes = Buffer.from(readFirst(dir, names)).subarray(0, Math.max(0, budget));
    budget -= bytes.length;
    return bytes.toString('utf8');
  });
  return [readFirst(codexHome, names.slice(0, 2)), ...project];
}

function claudeInstructions(cwd) {
  const seen = new Set();
  function read(path) {
    if (seen.size >= 64) return '';
    let canonical;
    try { canonical = realpathSync(path); } catch { return ''; }
    if (seen.has(canonical)) return '';
    seen.add(canonical);
    const content = fileText(canonical);
    // shortcut: support Markdown @imports, switch to InstructionsLoaded if exact discovery is required.
    const imports = [...content.matchAll(/(?:^|\s)@([^\s\`]+\.md)(?=\s|$)/g)]
      .map(([, name]) => read(name.startsWith('~/') ? join(homedir(), name.slice(2)) : resolve(dirname(path), name)));
    return [content, ...imports].join('\n');
  }
  const docs = [read(join(claudeHome, 'CLAUDE.md')), ...ancestors(cwd).flatMap(dir =>
    ['CLAUDE.md', 'CLAUDE.local.md', '.claude/CLAUDE.md'].map(name => read(join(dir, name))))];
  const ruleDirs = [join(claudeHome, 'rules'), join(process.env.CLAUDE_PROJECT_DIR || cwd, '.claude', 'rules')];
  for (const dir of ruleDirs) {
    for (const name of globSync('**/*.md', { cwd: dir })) {
      const path = join(dir, name);
      const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fileText(path))?.[1];
      if (!frontmatter || !/^paths:/m.test(frontmatter)) docs.push(read(path));
    }
  }
  return docs;
}

function claudeSettings(cwd) {
  return [join(claudeHome, 'settings.json'), join(cwd, '.claude', 'settings.json'),
    join(cwd, '.claude', 'settings.local.json')].map(path => json(fileText(path)) ?? {});
}

function enabledPlugins(provider, cwd, config, pluginRoot) {
  const roots = new Set(pluginRoot ? [pluginRoot] : []);
  const settings = provider === 'claude' ? claudeSettings(process.env.CLAUDE_PROJECT_DIR || cwd) : [];
  const installed = provider === 'claude'
    ? json(fileText(join(claudeHome, 'plugins', 'installed_plugins.json')))?.plugins : undefined;
  const enabled = provider === 'claude'
    ? Object.assign({}, ...settings.map(setting => setting.enabledPlugins)) : config?.plugins;
  const projectDirs = provider === 'claude' ? ancestors(cwd) : [];

  for (const [id, value] of Object.entries(enabled ?? {})) {
    if (provider === 'claude') {
      if (value !== true || !Array.isArray(installed?.[id])) continue;
      const priority = ['local', 'project', 'user', 'managed'];
      const applicable = installed[id].filter(entry => typeof entry?.installPath === 'string' &&
        isAbsolute(entry.installPath) && existsSync(entry.installPath) &&
        (!entry.projectPath || (typeof entry.projectPath === 'string' &&
          projectDirs.some(dir => relative(dir, entry.projectPath) === ''))));
      const entry = priority.map(scope => applicable.find(candidate => candidate.scope === scope)).find(Boolean);
      if (entry) roots.add(entry.installPath);
    } else {
      if (value?.enabled !== true || !/^[\w.-]+@[\w.-]+$/.test(id)) continue;
      const [name, market] = id.split('@');
      if ([name, market].some(part => part === '.' || part === '..')) continue;
      // shortcut: infer the installed version from the cache, use resolved plugin paths if exposed.
      const versions = directories(join(codexHome, 'plugins', 'cache', market, name));
      const newest = versions.map(path => [path, statSync(path, { throwIfNoEntry: false })?.mtimeMs ?? 0])
        .sort((left, right) => right[1] - left[1])[0];
      if (newest) roots.add(newest[0]);
    }
  }
  return { roots, model: settings.findLast(setting => setting.model)?.model };
}

export function localContext({ provider, cwd, config, pluginRoot, prompt }) {
  const docs = provider === 'codex' ? codexInstructions(cwd, config) : claudeInstructions(cwd);
  const { roots, model } = enabledPlugins(provider, cwd, config, pluginRoot);
  const metadata = [];
  const selected = [];
  const mentions = new Set([...prompt.matchAll(/(?:^|\s)(?:[$/@])([\w:.-]+)/g)].map(match => match[1]));
  for (const root of roots) {
    const manifest = [join(root, '.' + provider + '-plugin', 'plugin.json'), join(root, 'plugin.json')]
      .map(path => json(fileText(path))).find(Boolean);
    if (manifest) metadata.push([manifest.name, manifest.description].filter(value => typeof value === 'string').join(' '));
    for (const dir of directories(join(root, 'skills'))) {
      const skill = fileText(join(dir, 'SKILL.md'));
      if (!skill) continue;
      const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/.exec(skill);
      if (mentions.has(basename(dir)) || mentions.has(manifest?.name + ':' + basename(dir))) {
        selected.push(frontmatter ? skill.slice(frontmatter[0].length) : skill);
      }
      // shortcut: frontmatter is an approximation of the skill listing exposed to the model.
      metadata.push(frontmatter?.[1] ?? basename(dir));
    }
  }
  return { docs, metadata, selected, model };
}

export function codexContext(path) {
  if (!path || !isAbsolute(path)) return {};
  // shortcut: read recent rollout usage only, use a stable session snapshot if the API adds one.
  for (const line of fileText(path, 512 * 1024, true).split('\n').reverse()) {
    if (!line.includes('"token_count"') && !line.includes('"compacted"')) continue;
    const event = json(line);
    if (event?.type === 'compacted') break;
    if (event?.payload?.type !== 'token_count' || !event.payload.info?.last_token_usage) continue;
    const { model_context_window: contextWindow, last_token_usage: usage } = event.payload.info;
    return { contextWindow, contextTokens: usage.input_tokens + usage.output_tokens };
  }
  return {};
}
