# TokenSnitch

[English](../README.md) · [Deutsch](README.de.md) · **Português (Brasil)** · [한국어](README.ko.md) · [简体中文](README.zh-Hans.md) · [Русский](README.ru.md) · [Azərbaycanca](README.az.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [Lietuvių](README.lt.md)

Estime localmente a quantidade de tokens e o custo de API dos prompts para Codex e Claude Code. O editor de rascunhos mostra o custo em tempo real, permite comparar modelos e sugere como encurtar o prompt ou reduzir o orçamento de saída. Ao enviar um prompt, o plugin instalado leva em conta o contexto do projeto e exibe o uso da assinatura quando os dados estão disponíveis.

## Início rápido

É necessário ter o Node.js 22 ou posterior. Clone o repositório ou selecione **Code → Download ZIP** no GitHub e extraia os arquivos. Execute este comando na raiz do repositório.

```sh
node plugins/token-calculator/live.mjs
```

1. Abra no navegador o endereço `http://127.0.0.1:…` exibido no terminal.
2. Selecione o modelo que você pretende usar no Codex ou no Claude Code. O orçamento de saída padrão é de 1.024 tokens. Se souber a quantidade de tokens do contexto atual, informe esse valor também.
3. Digite ou cole o rascunho. A contagem de tokens, o custo em USD, o uso da janela de contexto e as sugestões são atualizados enquanto você digita.
4. Clique em **Taslağı kopyala** (Copiar rascunho) e cole o texto no cliente. Para encerrar o servidor local, pressione **Ctrl+C** no terminal.

O editor faz o cálculo no navegador e funciona sem instalar o plugin ou usar uma chave de API. Os hooks `UserPromptSubmit` do Codex e do Claude Code recebem o prompt no momento do envio. Para estimar enquanto digita, use o editor no navegador. [Hooks do Codex](https://learn.chatgpt.com/docs/hooks#userpromptsubmit) · [Hooks do Claude Code](https://code.claude.com/docs/en/hooks#userpromptsubmit)

## Instalação do plugin

### Codex

Execute estes comandos na raiz do repositório. No Windows, use `codex.cmd` se instalou pelo npm ou `codex.exe` se fez uma instalação nativa.

```sh
codex plugin marketplace add .
codex plugin add token-snitch@token-snitch-local
codex
```

Na CLI, abra `/hooks`, revise o hook `UserPromptSubmit` do TokenSnitch e marque-o como confiável. No aplicativo para desktop, revise-o em **Settings → Hooks** após instalar e ativar o plugin. Pode ser necessário revisar o hook novamente após uma atualização. [Comandos de plugins da CLI do Codex](https://learn.chatgpt.com/docs/developer-commands?surface=cli#codex-plugin) · [Revisão e aprovação de hooks no Codex](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks)

### Claude Code

Inicie uma sessão de teste na raiz do repositório. No Windows, use `claude.exe` ou `claude.cmd` conforme a instalação.

```sh
claude --plugin-dir ./plugins/token-calculator
```

Para instalar o plugin de forma permanente, abra o Claude Code na raiz do repositório e digite estes comandos na ordem indicada. [Instalação de plugins no Claude Code](https://code.claude.com/docs/en/discover-plugins)

```text
/plugin marketplace add ./.claude-plugin/marketplace.json
/plugin install token-snitch@token-snitch-local
```

Se `token-calculator@token-calculator-local` já estiver instalado, siga os passos acima para instalar o TokenSnitch e desinstale o plugin antigo para evitar que os dois hooks sejam executados. Nas próximas atualizações, execute novamente o comando de instalação no Codex ou use a aba **Installed** do menu `/plugin` no Claude Code.

### Verificar a instalação

Envie esta linha no Codex ou no Claude Code.

```text
?maliyet Corrija o teste que está falhando e liste apenas os arquivos alterados
```

O hook mostra a estimativa e as sugestões e bloqueia a chamada ao modelo. Remova o prefixo `?maliyet` para enviar o prompt ao modelo. Nos envios normais, o hook exibe a estimativa e o prompt segue para o modelo.

## Uso da assinatura e configurações

- **Codex.** O plugin consulta `account/rateLimits/read` na instância local do Codex em que você iniciou sessão. Se o Codex não estiver no `PATH`, defina `TOKEN_CALCULATOR_CODEX_EXE` com o caminho absoluto do executável ou do arquivo `codex.cmd` instalado pelo npm. [Codex App Server](https://learn.chatgpt.com/docs/app-server#6-rate-limits-chatgpt)
- **Claude Code.** Para exibir o uso da assinatura, acrescente o campo `statusLine` abaixo ao JSON existente em `~/.claude/settings.json`. No Windows, o caminho padrão é `%USERPROFILE%\.claude\settings.json`. Substitua o caminho do script pelo caminho absoluto da sua instalação. No Windows, você pode usar um caminho como `C:/projects/TokenSnitch/…`. Nas assinaturas compatíveis, o uso aparece após a primeira resposta da API. Se você já usa um comando para a linha de status, também pode repassar os mesmos dados JSON da entrada padrão (stdin) para o script `claude-status`. [Linha de status do Claude Code](https://code.claude.com/docs/en/statusline#rate-limit-usage)

```json
{
  "statusLine": {
    "type": "command",
    "command": "node '/absolute/path/TokenSnitch/plugins/token-calculator/preflight.mjs' claude-status"
  }
}
```

| Variável de ambiente | Efeito |
| --- | --- |
| `TOKEN_CALCULATOR_OUTPUT_TOKENS` | Orçamento de saída estimado para o hook. O padrão é 1.024. |
| `TOKEN_CALCULATOR_MODEL` | Modelo usado quando o hook não consegue obter o ID de outra fonte. |
| `TOKEN_CALCULATOR_CODEX_EXE` | Caminho absoluto do executável local do Codex usado para consultar o uso e a configuração. |

O hook emite um aviso quando o provedor informa uso de pelo menos 90% em uma janela vigente. A partir de 100%, o limite aparece como atingido. O uso da assinatura e o custo padrão da API são medidos separadamente.

## Como as estimativas são calculadas

- O editor estima a quantidade de tokens a partir do texto do rascunho e soma o contexto informado manualmente. O hook considera os dados disponíveis da sessão ou as instruções do projeto e os textos dos plugins locais. Também pode incluir o conteúdo das skills mencionadas pelo nome no rascunho.
- A estimativa de custo da API multiplica as quantidades estimadas de tokens de entrada e saída pelas tarifas padrão do modelo sem cache. Os limites de contexto longo do catálogo se aplicam. Se o catálogo não tiver preço para o modelo, o hook ainda exibe a estimativa de tokens. [Catálogo local de preços](../plugins/token-calculator/models.json) · [Preços da API da OpenAI](https://developers.openai.com/api/docs/pricing) · [Preços da API do Claude](https://platform.claude.com/docs/en/about-claude/pricing)
- O orçamento de saída faz parte do cálculo. A cobrança real pode variar conforme os tokens gerados, o uso de cache e as chamadas posteriores. Instruções ocultas, anexos e saídas de ferramentas podem afetar a estimativa de tokens.

## Solução de problemas

| Sintoma | O que verificar |
| --- | --- |
| A estimativa não aparece enquanto você digita | Execute o comando do editor acima e abra o endereço exibido no terminal. |
| `?maliyet` não mostra resultado | Confira `node --version` e verifique se o plugin está ativo. No Codex, conclua a revisão em `/hooks`. |
| O hook não encontra o preço do modelo | Procure o ID completo do modelo no catálogo. Se o cliente não enviar um ID, defina `TOKEN_CALCULATOR_MODEL` e reinicie o cliente. |
| O uso da assinatura não aparece | Verifique se você iniciou sessão no Codex e confira o caminho do executável. No Claude Code, confirme que a linha de status está ativa e que a sessão recebeu uma resposta da API. |

## Desenvolvimento

```sh
node --test
```
