import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { codexWindows } from '../plugins/token-calculator/codex.mjs';
import { codexContext, localContext } from '../plugins/token-calculator/context.mjs';
import { models, money, suggestions } from '../plugins/token-calculator/estimate.mjs';
import { createLiveServer } from '../plugins/token-calculator/live.mjs';
import { estimate, tokens, usageLines } from '../plugins/token-calculator/preflight.mjs';

function fixture(t) {
  const parent = realpathSync(tmpdir());
  const root = mkdtempSync(join(parent, 'token-calculator-'));
  t.after(() => {
    assert.equal(dirname(realpathSync(root)), parent);
    rmSync(root, { recursive: true, force: true });
  });
  return root;
}

test('uses measured history once and applies the model price above the long-context threshold', () => {
  const options = {
    prompt: 'Merhaba dünya', model: 'gpt-6.2-sol', docs: ['yerel talimatlar'],
    metadata: ['eklenti tanımı'], selected: ['skill gövdesi'], output: 1024, contextWindow: 300000,
  };
  const contextTokens = 280000;
  const report = estimate({ ...options, contextTokens });
  assert.equal(report.input, contextTokens + tokens(options.prompt) + tokens(options.selected[0]));
  assert.equal(report.cost, (report.input * 4 + 1024 * 15) / 1e6);
  assert.ok(report.context > 90);
  assert.equal(estimate({ ...options, model: 'bilinmeyen' }).cost, undefined);
  assert.equal(estimate({ ...options, contextTokens, model: 'gpt-6.2-sol-2026-12-01' }).cost, report.cost);
  const tips = suggestions(report, options.output, contextTokens);
  assert.match(tips[0], /Bağlam kullanımı %90/);
  assert.ok(tips[1].includes(money.format(512 * 15 / 1e6)));
});

test('serves the local draft and shared estimator without accepting prompt submissions', async t => {
  const server = createLiveServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = 'http://127.0.0.1:' + server.address().port;
  const page = await fetch(url);
  assert.match(await page.text(), /İstem taslağı/);
  assert.match(page.headers.get('content-security-policy'), /default-src 'none'; script-src 'self'; connect-src 'self'/);
  assert.deepEqual(await (await fetch(url + '/models.json')).json(), models);
  const submission = await fetch(url, { method: 'POST', body: 'taslak' });
  assert.equal(submission.status, 404);
});

test('warns on provider quota windows and ignores expired or missing percentages', () => {
  const current = 1_800_000_000;
  const windows = codexWindows({
    rateLimits: {
      limitId: 'codex',
      primary: { usedPercent: 96, windowDurationMins: 300, resetsAt: current + 300 },
      secondary: { usedPercent: 100, windowDurationMins: 10080, resetsAt: current - 1 },
    },
  });
  const lines = usageLines([...windows, ['dolu', 100], ['yüzde yok', null]], current * 1000);
  assert.equal(lines.length, 2);
  assert.match(lines[0], /%96.*limite yakın/);
  assert.match(lines[1], /%100.*limit dolu/);
});

test('reads the nearest override and only includes a skill body when mentioned', t => {
  const root = fixture(t);
  mkdirSync(join(root, '.git'));
  mkdirSync(join(root, 'skills', 'check'), { recursive: true });
  writeFileSync(join(root, 'AGENTS.md'), 'overridden instruction');
  writeFileSync(join(root, 'AGENTS.override.md'), 'active instruction');
  writeFileSync(join(root, 'skills', 'check', 'SKILL.md'), '---\nname: check\n---\nBody of the skill.');
  const args = { provider: 'codex', cwd: root, pluginRoot: root };
  const preview = localContext({ ...args, prompt: 'test $check' });
  assert.ok(preview.docs.includes('active instruction'));
  assert.ok(!preview.docs.includes('overridden instruction'));
  assert.match(preview.metadata.join(' '), /name: check/);
  assert.match(preview.selected.join(' '), /Body of the skill/);
  assert.deepEqual(localContext({ ...args, prompt: 'test' }).selected, []);

  const rollout = join(root, 'session.jsonl');
  writeFileSync(rollout, JSON.stringify({ payload: { type: 'token_count', info: {
    model_context_window: 3000, last_token_usage: { input_tokens: 2500, output_tokens: 300 },
  } } }) + '\n');
  assert.deepEqual(codexContext(rollout), { contextWindow: 3000, contextTokens: 2800 });
});

test('passes Claude status to the prompt hook and blocks only the requested preview', t => {
  const root = fixture(t);
  const script = fileURLToPath(new URL('../plugins/token-calculator/preflight.mjs', import.meta.url));
  const env = { ...process.env, CLAUDE_CONFIG_DIR: root, CLAUDE_PLUGIN_ROOT: '', CLAUDE_PROJECT_DIR: root,
    TOKEN_CALCULATOR_OUTPUT_TOKENS: '1024' };
  const base = { session_id: 'test-session', cwd: root };
  const run = (mode, input) => {
    const result = spawnSync(process.execPath, [script, mode], {
      input: JSON.stringify({ ...base, ...input }), encoding: 'utf8', env,
    });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };

  writeFileSync(join(root, 'CLAUDE.md'), '@AGENTS.md');
  writeFileSync(join(root, 'AGENTS.md'), 'Sadece bu test için proje talimatı.');
  run('claude-model', { model: 'claude-opus-5-5' });
  const first = JSON.parse(run('claude', { prompt: '?maliyet Depoyu incele' }));
  assert.equal(first.decision, 'block');
  assert.match(first.reason, /claude-opus-5-5/);
  assert.match(first.reason, /yönergeler ≈[1-9]/);
  assert.match(first.reason, /Öneri · Yanıtı 512 çıkış tokenına/);

  assert.match(run('claude-status', {
    model: { id: 'claude-sonnet-5-5' },
    rate_limits: { five_hour: { used_percentage: 94.5, resets_at: Date.now() / 1000 + 3600 } },
    context_window: { total_input_tokens: 9500, total_output_tokens: 200, context_window_size: 10000 },
  }), /%94,5/);
  const normal = JSON.parse(run('claude', { prompt: 'Depoyu incele' }));
  assert.equal(normal.decision, undefined);
  assert.match(normal.systemMessage, /claude-sonnet-5-5/);
  assert.match(normal.systemMessage, /pencereyi dolduruyor veya aşıyor/);
  assert.match(normal.systemMessage, /istek kotaya takılabilir/);
});

test('Windows handles a quoted install path, the npm Codex shim and a BOM on stdin',
  { skip: process.platform !== 'win32' }, t => {
    const root = fixture(t);
    const plugin = join(root, 'Türkçe $test klasörü');
    const source = fileURLToPath(new URL('../plugins/token-calculator', import.meta.url));
    mkdirSync(plugin);
    for (const file of ['preflight.mjs', 'codex.mjs', 'context.mjs', 'estimate.mjs', 'models.json']) {
      writeFileSync(join(plugin, file), readFileSync(join(source, file)));
    }
    const npmDir = join(root, 'npm bin');
    const npmEntry = join(npmDir, 'node_modules', '@openai', 'codex', 'bin');
    mkdirSync(npmEntry, { recursive: true });
    const shim = join(npmDir, 'codex.cmd');
    writeFileSync(shim, '@exit /b 71\r\n');
    writeFileSync(join(npmEntry, 'codex.js'), [
      "const { createInterface } = require('node:readline');",
      "createInterface({ input: process.stdin }).on('line', line => {",
      "  const { id } = JSON.parse(line);",
      "  if (id === undefined) return;",
      "  const result = id === 2 ? { rateLimits: { primary: { usedPercent: 97, windowDurationMins: 300 } } } : {};",
      "  console.log(JSON.stringify({ id, result }));",
      "});",
    ].join('\n'));

    const codex = JSON.parse(readFileSync(join(source, 'hooks', 'codex.json'), 'utf8'));
    const command = codex.hooks.UserPromptSubmit[0].hooks[0].commandWindows;
    const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand',
      Buffer.from(command, 'utf16le').toString('base64')], {
      input: '\uFEFF' + JSON.stringify({ cwd: root, prompt: '?maliyet Depoyu incele', model: 'gpt-6.2-sol' }),
      encoding: 'utf8',
      env: { ...process.env, CODEX_HOME: root, PLUGIN_ROOT: plugin, TOKEN_CALCULATOR_CODEX_EXE: shim },
    });
    assert.equal(result.status, 0, result.stderr);
    const preview = JSON.parse(result.stdout);
    assert.equal(preview.decision, 'block');
    assert.match(preview.reason, /%97.*limite yakın/);
  });

test('Windows matches project-scoped Claude plugins across path casing and separators',
  { skip: process.platform !== 'win32' }, t => {
    const root = fixture(t);
    const cwd = join(root, 'Deneme Projesi');
    const configDir = join(root, 'claude settings');
    const plugin = join(root, 'eklenti');
    const pluginId = 'fixture@local';
    mkdirSync(cwd);
    mkdirSync(join(plugin, '.claude-plugin'), { recursive: true });
    mkdirSync(join(configDir, 'plugins'), { recursive: true });
    writeFileSync(join(plugin, '.claude-plugin', 'plugin.json'), '{"description":"Kapsamlı eklenti"}');
    writeFileSync(join(configDir, 'settings.json'), JSON.stringify({ enabledPlugins: { [pluginId]: true } }));
    writeFileSync(join(configDir, 'plugins', 'installed_plugins.json'), JSON.stringify({
      plugins: { [pluginId]: [{ scope: 'project', installPath: plugin,
        projectPath: cwd.toLowerCase().replaceAll('\\', '/') }] },
    }));
    const script = fileURLToPath(new URL('../plugins/token-calculator/preflight.mjs', import.meta.url));
    const result = spawnSync(process.execPath, [script, 'claude'], {
      input: JSON.stringify({ cwd, prompt: '?maliyet Depoyu incele' }),
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_CONFIG_DIR: configDir, CLAUDE_PROJECT_DIR: cwd, CLAUDE_PLUGIN_ROOT: '' },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.ok(JSON.parse(result.stdout).reason.includes('eklenti metni ≈' + tokens('Kapsamlı eklenti')));
  });
