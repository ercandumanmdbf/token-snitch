import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { codexState, codexWindows } from './codex.mjs';
import { claudeHome, codexContext, fileText, json, localContext } from './context.mjs';
import { defaultOutput, estimate, money, number, suggestions, warningPercent } from './estimate.mjs';

export { estimate, tokens } from './estimate.mjs';

const date = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'short', timeStyle: 'short' });
const previewPattern = /^\?maliyet(?:\s+|$)/u;

function outputBudget() {
  const value = Number(process.env.TOKEN_CALCULATOR_OUTPUT_TOKENS || defaultOutput);
  return Number.isSafeInteger(value) && value >= 0 ? value : defaultOutput;
}

export function usageLines(windows, now = Date.now()) {
  return windows.filter(([, used, reset]) => Number.isFinite(used) && used >= 0 &&
    (!Number.isFinite(reset) || reset <= 0 || reset * 1000 > now))
    .map(([label, used, reset]) => {
      const renewal = Number.isFinite(reset) && reset > 0 && reset < 8.64e12
        ? ' · yenilenme ' + date.format(reset * 1000) : '';
      const warning = used >= 100 ? ' · limit dolu' :
        used >= warningPercent ? ' · limite yakın, istek kotaya takılabilir' : '';
      return label + ' %' + number.format(used) + renewal + warning;
    });
}

function claudeWindows(limits) {
  return [
    ['Claude 5 saat', limits?.five_hour],
    ['Claude 7 gün', limits?.seven_day],
    ['Harcama limiti', limits?.spend_limit],
  ].map(([label, window]) => [label, window?.used_percentage, window?.resets_at]);
}

function statePath(session, kind) {
  if (typeof session !== 'string' || !session) return undefined;
  const id = createHash('sha256').update(session).digest('hex');
  return join(claudeHome, 'token-calculator', id + '-' + kind + '.json');
}

function getState(session, kind) {
  const path = statePath(session, kind);
  return path ? json(fileText(path)) ?? {} : {};
}

function saveState(session, kind, state) {
  const path = statePath(session, kind);
  if (!path) return;
  const temp = path + '-' + randomUUID() + '.tmp';
  try {
    mkdirSync(join(claudeHome, 'token-calculator'), { recursive: true, mode: 0o700 });
    writeFileSync(temp, JSON.stringify({ ...state, time: Date.now() }), { flag: 'wx', mode: 0o600 });
    renameSync(temp, path);
  } catch {
    rmSync(temp, { force: true });
  }
}

function claudeStatus(input) {
  const context = input.context_window;
  const contextTokens = Number.isFinite(context?.total_input_tokens)
    ? context.total_input_tokens + (context.total_output_tokens ?? 0) : undefined;
  const limits = claudeWindows(input.rate_limits);
  saveState(input.session_id, 'status', {
    model: input.model?.id, contextTokens, contextWindow: context?.context_window_size, limits,
  });
  return ['TokenSnitch', ...usageLines(limits)].join(' | ');
}

function claudeState(session) {
  const status = getState(session, 'status');
  const model = getState(session, 'model');
  const latest = model.time >= (status.time ?? 0) ? model : status;
  // shortcut: Claude quota is a recent status-line snapshot, use a subscriber API if exposed to plugins.
  const limits = Date.now() - (status.time ?? 0) <= 15 * 60 * 1000 ? status.limits : undefined;
  return {
    limits, model: latest.model ?? model.model,
    contextTokens: latest.contextTokens ?? (latest === status ? model.contextTokens : undefined),
    contextWindow: status.contextWindow,
  };
}

export async function preflight(provider, input) {
  if (typeof input.prompt !== 'string') return {};
  const preview = previewPattern.test(input.prompt);
  const prompt = input.prompt.replace(previewPattern, '');
  if (!prompt.trim()) return preview ? { decision: 'block', reason: 'Kullanım: ?maliyet ardından taslak metin.' } : {};
  const cwd = resolve(input.cwd || process.cwd());
  const codex = provider === 'codex';
  const state = codex ? await codexState(cwd) : claudeState(input.session_id);
  const local = localContext({
    provider, cwd, prompt, config: state.config,
    pluginRoot: codex ? process.env.PLUGIN_ROOT : process.env.CLAUDE_PLUGIN_ROOT,
  });
  const model = input.model || state.model || state.config?.model || process.env.TOKEN_CALCULATOR_MODEL || local.model;
  const context = codex ? codexContext(input.transcript_path) : state;
  const output = outputBudget();
  const report = estimate({
    ...local, prompt, model, output, contextTokens: context.contextTokens,
    contextWindow: context.contextWindow ?? state.config?.model_context_window,
  });
  const lines = [
    'TokenSnitch · ' + (model || 'model bilinmiyor'),
    '≈' + number.format(report.input) + ' giriş tokenı ve ' + number.format(output) + ' çıkış tokenı varsayımı',
    'Taslak ≈' + number.format(report.promptTokens) + ' · yönergeler ≈' + number.format(report.instructions) +
      ' · eklenti metni ≈' + number.format(report.plugins),
    report.cost === undefined ? 'Bu model için API fiyatı bulunamadı.' :
      'İlk çağrı, önbelleksiz standart API karşılığı ≈ ' + money.format(report.cost),
  ];
  if (report.context !== undefined) {
    const label = report.hasLiveWindow ? 'Bağlam penceresi' : 'Katalogdaki bağlam penceresi';
    const warning = report.context >= 100 ? ' · tahmini istek pencereyi dolduruyor veya aşıyor' :
      report.context >= warningPercent ? ' · bağlam limitine yakın' : '';
    lines.push(label + ' ≈%' + number.format(report.context) + warning);
  }
  const usage = usageLines((codex ? codexWindows(state.limits) : state.limits) ?? []);
  lines.push(...(usage.length ? usage : ['Güncel abonelik kullanım verisi yok.']));
  lines.push(...suggestions(report, output, context.contextTokens).map(tip => 'Öneri · ' + tip));
  if (preview) return { decision: 'block', reason: lines.join('\n') };
  return { systemMessage: lines.join('\n') };
}

export async function run(mode) {
  let raw = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) raw += chunk;
  const input = json(raw);
  if (!input) return;
  if (mode === 'claude-status') {
    console.log(claudeStatus(input));
  } else if (mode === 'claude-model') {
    const model = input.to_model || input.model;
    if (model || input.source === 'compact' || input.source === 'clear') {
      saveState(input.session_id, 'model', {
        model: model || getState(input.session_id, 'model').model,
        contextTokens: Number.isFinite(input.context_tokens) ? input.context_tokens : undefined,
      });
    }
  } else if (mode === 'claude' || mode === 'codex') {
    try {
      console.log(JSON.stringify(await preflight(mode, input)));
    } catch {
      const message = 'TokenSnitch · tahmin hazırlanamadı.';
      console.log(JSON.stringify(previewPattern.test(input.prompt)
        ? { decision: 'block', reason: message } : { systemMessage: message }));
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run(process.argv[2]);
