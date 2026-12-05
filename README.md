# TokenSnitch

**English** · [Deutsch](docs/README.de.md) · [Português (Brasil)](docs/README.pt-BR.md) · [한국어](docs/README.ko.md) · [简体中文](docs/README.zh-Hans.md) · [Русский](docs/README.ru.md) · [Azərbaycanca](docs/README.az.md) · [Türkçe](docs/README.tr.md) · [Polski](docs/README.pl.md) · [Lietuvių](docs/README.lt.md)

Estimate token usage and API costs locally for Codex and Claude Code prompts. Use the live draft editor to see costs as you type, compare models, and get suggestions for shortening your prompt or reducing the output budget. The installed plugin accounts for project context when you submit and shows subscription usage when available.

## Quick start

Requires Node.js 22 or later. Clone the repository or select **Code → Download ZIP** on GitHub and extract it. Run this command from the repository root.

```sh
node plugins/token-calculator/live.mjs
```

1. Open the `http://127.0.0.1:…` address printed in your terminal.
2. Select the model you plan to use in Codex or Claude Code. The default output budget is 1,024 tokens. If you know your current context token count, enter it too.
3. Type or paste your draft. Token usage, cost in USD, context usage, and suggestions update as you type.
4. Click **Taslağı kopyala** (Copy draft) and paste the text into your client. Press **Ctrl+C** in the terminal to stop the local server.

The live editor runs the calculation in your browser and requires no plugin installation or API key. The `UserPromptSubmit` hooks in Codex and Claude Code receive the prompt when you submit it. Use the browser editor for estimates while typing. [Codex hooks](https://learn.chatgpt.com/docs/hooks#userpromptsubmit) · [Claude Code hooks](https://code.claude.com/docs/en/hooks#userpromptsubmit)

## Plugin installation

### Codex

Run these commands from the repository root. On Windows, use `codex.cmd` for an npm installation or `codex.exe` for a native installation.

```sh
codex plugin marketplace add .
codex plugin add token-snitch@token-snitch-local
codex
```

In the CLI, open `/hooks`, review the TokenSnitch `UserPromptSubmit` hook, and mark it as trusted. In the desktop app, review it under **Settings → Hooks** after installing and enabling the plugin. An update may require another review. [Codex CLI plugin commands](https://learn.chatgpt.com/docs/developer-commands?surface=cli#codex-plugin) · [Codex hook trust](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks)

### Claude Code

Start a test session from the repository root. On Windows, use `claude.exe` or `claude.cmd` depending on your installation.

```sh
claude --plugin-dir ./plugins/token-calculator
```

For a permanent installation, open Claude Code from the repository root and enter these commands in order. [Claude Code plugin installation](https://code.claude.com/docs/en/discover-plugins)

```text
/plugin marketplace add ./.claude-plugin/marketplace.json
/plugin install token-snitch@token-snitch-local
```

If you already have `token-calculator@token-calculator-local` installed, follow the installation steps above for TokenSnitch, then uninstall the old plugin to avoid running both hooks. For later updates, rerun the install command in Codex or use the **Installed** tab of the `/plugin` menu in Claude Code.

### Verify installation

Submit this line in Codex or Claude Code.

```text
?maliyet Fix the failing test and list only the changed files
```

The hook shows the estimate and suggestions and blocks the model call. Remove the `?maliyet` prefix to submit the prompt. On normal submissions, the hook displays the estimate and the prompt proceeds.

## Subscription usage and settings

- **Codex.** The plugin reads usage through `account/rateLimits/read` on the signed-in local Codex instance. If Codex is missing from `PATH`, set `TOKEN_CALCULATOR_CODEX_EXE` to the absolute path to the executable or the npm `codex.cmd` file. [Codex App Server](https://learn.chatgpt.com/docs/app-server#6-rate-limits-chatgpt)
- **Claude Code.** To display subscription usage, add the `statusLine` field below to the existing JSON in `~/.claude/settings.json`. On Windows, the default path is `%USERPROFILE%\.claude\settings.json`. Replace the script path with the absolute path for your installation. On Windows, you can use paths like `C:/projects/TokenSnitch/…`. For eligible subscriptions, usage appears after the first API response. If you already have a status line command, you can also pass the same JSON input from stdin to the `claude-status` script. [Claude Code status line](https://code.claude.com/docs/en/statusline#rate-limit-usage)

```json
{
  "statusLine": {
    "type": "command",
    "command": "node '/absolute/path/TokenSnitch/plugins/token-calculator/preflight.mjs' claude-status"
  }
}
```

| Environment variable | Effect |
| --- | --- |
| `TOKEN_CALCULATOR_OUTPUT_TOKENS` | Estimated output budget for the hook. Defaults to 1,024. |
| `TOKEN_CALCULATOR_MODEL` | Fallback model when the hook cannot determine the model ID from another source. |
| `TOKEN_CALCULATOR_CODEX_EXE` | Absolute path to the local Codex executable used to read usage and configuration. |

The hook warns when the provider reports at least 90% usage for a current window. Usage of 100% or more appears as a reached limit. Subscription usage and standard API cost are measured separately.

## How estimates are calculated

- The live editor approximates the draft’s token count from the text and adds any context you enter manually. The hook accounts for available session measurements or local project instructions and plugin text. It can also include the contents of skills named in the draft.
- The API cost estimate multiplies estimated input and output token counts by the model’s standard uncached rates. The catalog’s long-context thresholds apply. If pricing is missing for the model, the hook still shows the token estimate. [Local pricing catalog](plugins/token-calculator/models.json) · [OpenAI API pricing](https://developers.openai.com/api/docs/pricing) · [Claude API pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- The output budget is an input to the estimate. The actual bill can vary with the tokens the model generates, caching, and later calls. Hidden instructions, attachments, and tool output can affect the token estimate.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| No estimate while typing | Run the live editor command above and open the address printed in the terminal. |
| No result for `?maliyet` | Check `node --version` and make sure the plugin is enabled. In Codex, complete the review in `/hooks`. |
| The hook cannot find model pricing | Look up the full model ID in the catalog. If the client does not send an ID, set `TOKEN_CALCULATOR_MODEL` and restart the client. |
| Subscription usage is missing | Check the Codex sign-in and executable path. In Claude Code, make sure the status line is enabled and the session has received an API response. |

## Development

```sh
node --test
```
