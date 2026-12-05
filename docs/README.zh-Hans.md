# TokenSnitch

[English](../README.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [한국어](README.ko.md) · **简体中文** · [Русский](README.ru.md) · [Azərbaycanca](README.az.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [Lietuvių](README.lt.md)

在本地估算 Codex 和 Claude Code 提示词的 token 数量和 API 费用。实时草稿编辑器可以边写边显示费用估算，方便比较模型，并提供缩短提示词或减少输出预算的建议。安装插件后，提交提示词时会把项目上下文纳入估算，并在有数据时显示订阅额度用量。

## 快速开始

需要 Node.js 22 或更高版本。克隆仓库，或在 GitHub 上选择 **Code → Download ZIP** 并解压。在仓库根目录运行以下命令。

```sh
node plugins/token-calculator/live.mjs
```

1. 在浏览器中打开终端显示的 `http://127.0.0.1:…` 地址。
2. 选择准备在 Codex 或 Claude Code 中使用的模型。默认输出预算为 1,024 个 token。如果知道当前上下文的 token 数量，也可以填入。
3. 输入或粘贴草稿。token 数量、以美元计的费用、上下文占用和建议都会随输入实时更新。
4. 点击 **Taslağı kopyala**（复制草稿），再将文本粘贴到客户端。若要停止本地服务，请在终端按 **Ctrl+C**。

实时编辑器在浏览器中完成计算，无需安装插件或提供 API 密钥。Codex 和 Claude Code 的 `UserPromptSubmit` 钩子在提交时收到提示词。如需边写边查看估算，请使用浏览器中的编辑器。 [Codex 钩子](https://learn.chatgpt.com/docs/hooks#userpromptsubmit) · [Claude Code 钩子](https://code.claude.com/docs/en/hooks#userpromptsubmit)

## 插件安装

### Codex

在仓库根目录执行以下命令。在 Windows 上，如果通过 npm 安装，请使用 `codex.cmd`；如果安装的是原生可执行文件，请使用 `codex.exe`。

```sh
codex plugin marketplace add .
codex plugin add token-snitch@token-snitch-local
codex
```

在 CLI 中打开 `/hooks`，检查 TokenSnitch 的 `UserPromptSubmit` 钩子并将其标记为受信任。在桌面应用中，安装并启用插件后，可以打开 **Settings → Hooks** 检查。更新后可能需要重新检查。 [Codex CLI 插件命令](https://learn.chatgpt.com/docs/developer-commands?surface=cli#codex-plugin) · [检查并信任 Codex 钩子](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks)

### Claude Code

从仓库根目录启动测试会话。在 Windows 上，请根据安装方式使用 `claude.exe` 或 `claude.cmd`。

```sh
claude --plugin-dir ./plugins/token-calculator
```

若要长期使用插件，请从仓库根目录启动 Claude Code，再按顺序输入以下命令。 [安装 Claude Code 插件](https://code.claude.com/docs/en/discover-plugins)

```text
/plugin marketplace add ./.claude-plugin/marketplace.json
/plugin install token-snitch@token-snitch-local
```

如果已经安装 `token-calculator@token-calculator-local`，请按上述步骤安装 TokenSnitch，再卸载旧插件，以免两个钩子同时运行。后续更新时，请在 Codex 中重新执行安装命令，或在 Claude Code 的 `/plugin` 菜单中打开 **Installed** 选项卡。

### 验证安装

在 Codex 或 Claude Code 中发送下面这行。

```text
?maliyet 修复失败的测试，并且只列出修改过的文件
```

钩子会显示估算和建议，并阻止模型调用。去掉 `?maliyet` 前缀即可将提示词发给模型。正常提交时，钩子会显示估算，提示词随后发给模型。

## 订阅用量与设置

- **Codex。** 插件通过已登录的本地 Codex 实例的 `account/rateLimits/read` 接口读取用量。如果通过 `PATH` 找不到 Codex，请将 `TOKEN_CALCULATOR_CODEX_EXE` 设置为可执行文件或 npm 安装的 `codex.cmd` 文件的绝对路径。 [Codex App Server](https://learn.chatgpt.com/docs/app-server#6-rate-limits-chatgpt)
- **Claude Code。** 要显示订阅用量，请将下面的 `statusLine` 字段添加到 `~/.claude/settings.json` 文件现有的 JSON 中。Windows 上的默认路径是 `%USERPROFILE%\.claude\settings.json`。请将脚本路径替换为实际安装位置的绝对路径。在 Windows 上可以使用 `C:/projects/TokenSnitch/…` 形式的路径。支持此功能的订阅会在收到首次 API 响应后显示用量。如果已有状态栏命令，也可以将标准输入（stdin）中的同一份 JSON 转发给 `claude-status` 脚本。 [Claude Code 状态栏](https://code.claude.com/docs/en/statusline#rate-limit-usage)

```json
{
  "statusLine": {
    "type": "command",
    "command": "node '/absolute/path/TokenSnitch/plugins/token-calculator/preflight.mjs' claude-status"
  }
}
```

| 环境变量 | 作用 |
| --- | --- |
| `TOKEN_CALCULATOR_OUTPUT_TOKENS` | 钩子使用的预计输出预算，默认为 1,024。 |
| `TOKEN_CALCULATOR_MODEL` | 钩子无法从其他来源获取模型 ID 时使用的模型。 |
| `TOKEN_CALCULATOR_CODEX_EXE` | 用于读取用量和配置的本地 Codex 可执行文件的绝对路径。 |

当服务提供商报告当前统计周期的用量达到或超过 90% 时，钩子会显示警告。用量达到或超过 100% 时，会显示额度已用尽。订阅用量与标准 API 费用分别衡量。

## 估算方式

- 实时编辑器根据草稿文本估算 token 数量，并加上手动输入的上下文 token 数。钩子会考虑可获取的会话统计数据，或本地项目指令与插件文本。草稿中点名调用的技能（skill）正文也可能计入。
- API 费用根据输入和输出 token 的估算数量及其对应的模型未缓存标准单价计算。使用价格目录中的长上下文计费阈值。若未收录该模型的价格，钩子仍会显示 token 数量估算。 [本地价格目录](../plugins/token-calculator/models.json) · [OpenAI API 价格](https://developers.openai.com/api/docs/pricing) · [Claude API 价格](https://platform.claude.com/docs/en/about-claude/pricing)
- 输出预算是估算参数之一。实际账单会因模型生成的 token 数、缓存使用情况和后续调用而变化。隐藏指令、附件和工具输出也可能影响 token 估算。

## 故障排查

| 现象 | 检查项 |
| --- | --- |
| 输入时不显示估算 | 运行上文的实时编辑器命令，并打开终端显示的地址。 |
| `?maliyet` 不显示结果 | 查看 `node --version` 的输出，并确认插件已启用。在 Codex 中，通过 `/hooks` 完成检查。 |
| 钩子找不到模型价格 | 在价格目录中查找完整的模型 ID。如果客户端未发送 ID，请设置 `TOKEN_CALCULATOR_MODEL` 并重启客户端。 |
| 不显示订阅用量 | 检查 Codex 的登录状态和可执行文件路径。对于 Claude Code，请确认已启用状态栏，并且当前会话已收到 API 响应。 |

## 开发

```sh
node --test
```
