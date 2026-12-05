import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { delimiter, dirname, extname, isAbsolute, join } from 'node:path';
import { createInterface } from 'node:readline';

function npmLauncher(dir) {
  const script = join(dir, 'node_modules', '@openai', 'codex', 'bin', 'codex.js');
  // Node can open the npm entry point directly on Windows without a shell.
  return existsSync(script) ? [process.execPath, script] : [];
}

function executable() {
  const windows = process.platform === 'win32';
  const override = process.env.TOKEN_CALCULATOR_CODEX_EXE;
  if (override && isAbsolute(override)) {
    return windows && extname(override).toLowerCase() === '.cmd'
      ? npmLauncher(dirname(override)) : [override];
  }

  for (const raw of (process.env.PATH ?? '').split(delimiter)) {
    const dir = raw.replace(/^"|"$/g, '');
    if (!isAbsolute(dir)) continue;
    const cli = join(dir, windows ? 'codex.exe' : 'codex');
    if (existsSync(cli)) return [cli];
    if (!windows || !existsSync(join(dir, 'codex.cmd'))) continue;
    const launcher = npmLauncher(dir);
    if (launcher.length) return launcher;
  }
  return [];
}

export async function codexState(cwd) {
  const [command, ...prefix] = executable();
  if (!command) return {};

  return new Promise(resolve => {
    const result = {};
    const child = spawn(command, [...prefix, 'app-server', '--stdio'], {
      cwd: dirname(process.execPath),
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    const lines = createInterface({ input: child.stdout });
    const timeout = setTimeout(finish, 3500);
    const received = new Set();

    function finish() {
      clearTimeout(timeout);
      lines.close();
      child.stdin.destroy();
      child.stdout.destroy();
      child.kill();
      resolve(result);
    }

    function send(method, id, params) {
      child.stdin.write(JSON.stringify({ method, id, params }) + '\n');
    }

    child.once('error', finish);
    child.once('close', finish);
    child.stdin.once('error', finish);
    lines.on('line', line => {
      let message;
      try { message = JSON.parse(line); } catch { return; }
      if (message.id === 0) {
        if (!message.result) return finish();
        send('initialized');
        send('config/read', 1, { cwd, includeLayers: false });
        send('account/rateLimits/read', 2);
      }
      if (message.id === 1) {
        result.config = message.result?.config;
        received.add(1);
      }
      if (message.id === 2) {
        result.limits = message.result;
        received.add(2);
      }
      if (received.size === 2) finish();
    });
    send('initialize', 0, {
      clientInfo: { name: 'token-calculator', title: 'TokenSnitch', version: '0.2.0' },
    });
  });
}

export function codexWindows(response) {
  const snapshots = Object.values(response?.rateLimitsByLimitId ?? {});
  if (snapshots.length === 0 && response?.rateLimits) snapshots.push(response.rateLimits);
  return snapshots.flatMap(snapshot => [snapshot?.primary, snapshot?.secondary]
    .filter(Boolean)
    .map(window => {
      const minutes = window.windowDurationMins;
      const duration = minutes === 300 ? '5 saat' : minutes === 10080 ? '7 gün' : minutes ? minutes + ' dk' : 'kota';
      const label = snapshot.limitName || snapshot.limitId || 'Codex';
      return [label + ' ' + duration, window.usedPercent, window.resetsAt];
    }));
}
