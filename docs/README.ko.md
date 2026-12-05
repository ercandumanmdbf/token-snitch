# TokenSnitch

[English](../README.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · **한국어** · [简体中文](README.zh-Hans.md) · [Русский](README.ru.md) · [Azərbaycanca](README.az.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [Lietuvių](README.lt.md)

Codex와 Claude Code에 보낼 프롬프트의 토큰 수와 API 비용을 로컬에서 추정합니다. 실시간 초안 편집기에서 글을 쓰면서 예상 비용을 확인하고, 모델을 비교하고, 프롬프트를 줄이거나 출력 토큰 예산을 낮추는 방법을 알아볼 수 있습니다. 플러그인을 설치하면 프롬프트를 전송할 때 프로젝트 컨텍스트를 반영하고, 조회 가능한 경우 구독 한도 사용량을 표시합니다.

## 빠른 시작

Node.js 22 이상이 필요합니다. 저장소를 복제하거나 GitHub에서 **Code → Download ZIP**을 선택해 다운로드한 뒤 압축을 풉니다. 저장소 루트에서 다음 명령을 실행합니다.

```sh
node plugins/token-calculator/live.mjs
```

1. 터미널에 표시된 `http://127.0.0.1:…` 주소를 브라우저에서 엽니다.
2. Codex 또는 Claude Code에서 사용할 모델을 선택합니다. 기본 출력 예산은 1,024토큰입니다. 현재 컨텍스트의 토큰 수를 알고 있다면 함께 입력합니다.
3. 초안을 작성하거나 붙여 넣습니다. 입력하는 동안 토큰 수, USD 기준 비용, 컨텍스트 사용량, 제안이 갱신됩니다.
4. **Taslağı kopyala**(초안 복사)를 클릭하고 클라이언트에 텍스트를 붙여 넣습니다. 로컬 서버를 종료하려면 터미널에서 **Ctrl+C**를 누릅니다.

실시간 편집기는 브라우저에서 계산하며 플러그인 설치나 API 키가 필요 없습니다. Codex와 Claude Code의 `UserPromptSubmit` 훅은 프롬프트를 전송할 때 해당 텍스트를 받습니다. 작성 중에 예상 비용을 보려면 브라우저 편집기를 사용하세요. [Codex 훅](https://learn.chatgpt.com/docs/hooks#userpromptsubmit) · [Claude Code 훅](https://code.claude.com/docs/en/hooks#userpromptsubmit)

## 플러그인 설치

### Codex

저장소 루트에서 다음 명령을 실행합니다. Windows에서는 npm으로 설치했다면 `codex.cmd`를, 네이티브 실행 파일을 설치했다면 `codex.exe`를 사용합니다.

```sh
codex plugin marketplace add .
codex plugin add token-snitch@token-snitch-local
codex
```

CLI에서 `/hooks`를 열고 TokenSnitch의 `UserPromptSubmit` 훅을 검토한 뒤 신뢰할 수 있는 훅으로 표시합니다. 데스크톱 앱에서는 플러그인을 설치하고 활성화한 뒤 **Settings → Hooks**에서 검토할 수 있습니다. 업데이트 후에 다시 검토해야 할 수 있습니다. [Codex CLI 플러그인 명령](https://learn.chatgpt.com/docs/developer-commands?surface=cli#codex-plugin) · [Codex 훅 검토 및 신뢰 설정](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks)

### Claude Code

저장소 루트에서 테스트 세션을 시작합니다. Windows에서는 설치 방식에 따라 `claude.exe` 또는 `claude.cmd`를 사용합니다.

```sh
claude --plugin-dir ./plugins/token-calculator
```

플러그인을 계속 사용하려면 저장소 루트에서 Claude Code를 시작하고 다음 명령을 순서대로 입력합니다. [Claude Code 플러그인 설치](https://code.claude.com/docs/en/discover-plugins)

```text
/plugin marketplace add ./.claude-plugin/marketplace.json
/plugin install token-snitch@token-snitch-local
```

`token-calculator@token-calculator-local`이 이미 설치되어 있다면 위의 단계에 따라 TokenSnitch를 설치한 뒤 이전 플러그인을 제거해 두 훅이 함께 실행되는 것을 방지합니다. 이후 업데이트는 Codex에서 설치 명령을 다시 실행하거나 Claude Code의 `/plugin` 메뉴에서 **Installed** 탭을 사용합니다.

### 설치 확인

Codex 또는 Claude Code에서 다음 줄을 전송합니다.

```text
?maliyet 실패한 테스트를 수정하고 변경된 파일만 나열해 줘
```

훅은 추정치와 제안을 표시하고 모델 호출을 차단합니다. 프롬프트를 모델에 보내려면 `?maliyet` 접두사를 제거합니다. 일반 전송에서는 훅이 추정치를 표시한 뒤 프롬프트를 모델로 전달합니다.

## 구독 사용량 및 설정

- **Codex.** 플러그인은 로그인된 로컬 Codex의 `account/rateLimits/read`를 통해 사용량을 조회합니다. `PATH`에서 Codex를 찾을 수 없으면 `TOKEN_CALCULATOR_CODEX_EXE`를 실행 파일 또는 npm의 `codex.cmd` 파일의 절대 경로로 설정합니다. [Codex App Server](https://learn.chatgpt.com/docs/app-server#6-rate-limits-chatgpt)
- **Claude Code.** 구독 사용량을 표시하려면 `~/.claude/settings.json`의 기존 JSON에 아래의 `statusLine` 필드를 추가합니다. Windows의 기본 경로는 `%USERPROFILE%\.claude\settings.json`입니다. 예제의 스크립트 경로를 설치 환경에 맞는 절대 경로로 바꿉니다. Windows에서는 `C:/projects/TokenSnitch/…` 형태를 사용할 수 있습니다. 지원되는 구독의 경우 첫 번째 API 응답 후 사용량이 표시됩니다. 이미 상태 표시줄 명령이 있다면 표준 입력(stdin)의 동일한 JSON을 `claude-status` 스크립트에도 전달할 수 있습니다. [Claude Code 상태 표시줄](https://code.claude.com/docs/en/statusline#rate-limit-usage)

```json
{
  "statusLine": {
    "type": "command",
    "command": "node '/absolute/path/TokenSnitch/plugins/token-calculator/preflight.mjs' claude-status"
  }
}
```

| 환경 변수 | 역할 |
| --- | --- |
| `TOKEN_CALCULATOR_OUTPUT_TOKENS` | 훅에서 사용할 예상 출력 토큰 예산입니다. 기본값은 1,024입니다. |
| `TOKEN_CALCULATOR_MODEL` | 훅이 다른 경로에서 모델 ID를 확인하지 못했을 때 사용할 모델입니다. |
| `TOKEN_CALCULATOR_CODEX_EXE` | 사용량과 설정을 조회할 때 호출하는 로컬 Codex 실행 파일의 절대 경로입니다. |

제공자가 현재 집계 기간의 사용량이 90% 이상이라고 보고하면 훅이 경고를 표시합니다. 100% 이상이면 한도에 도달한 것으로 표시합니다. 구독 사용량과 표준 API 비용은 별도로 집계됩니다.

## 추정 방식

- 편집기는 초안 텍스트의 토큰 수를 추정하고 직접 입력한 컨텍스트 토큰 수를 더합니다. 훅은 조회할 수 있는 세션 측정값이나 로컬 프로젝트 지침과 플러그인 텍스트를 반영합니다. 초안에서 이름으로 호출한 스킬의 본문도 포함할 수 있습니다.
- 예상 API 비용은 추정한 입력 및 출력 토큰 수에 해당 모델의 캐시 미적용 표준 단가를 곱해 계산합니다. 가격 목록에 있는 장문 컨텍스트 요금 기준이 적용됩니다. 모델의 가격 정보가 없으면 훅은 토큰 수 추정치를 표시합니다. [로컬 가격 목록](../plugins/token-calculator/models.json) · [OpenAI API 요금](https://developers.openai.com/api/docs/pricing) · [Claude API 요금](https://platform.claude.com/docs/en/about-claude/pricing)
- 출력 예산은 추정에 사용하는 값입니다. 실제 청구액은 모델이 생성한 토큰, 캐시 사용, 후속 호출에 따라 달라질 수 있습니다. 숨겨진 지침, 첨부 파일, 도구 출력은 토큰 수 추정에 영향을 줄 수 있습니다.

## 문제 해결

| 증상 | 확인할 항목 |
| --- | --- |
| 작성 중에 추정치가 보이지 않음 | 위의 편집기 실행 명령을 사용하고 터미널에 표시된 주소를 엽니다. |
| `?maliyet` 결과가 보이지 않음 | `node --version` 출력과 플러그인 활성화 여부를 확인합니다. Codex에서는 `/hooks`에서 훅 검토를 완료합니다. |
| 훅이 모델 가격을 찾지 못함 | 가격 목록에서 전체 모델 ID를 검색합니다. 클라이언트가 ID를 보내지 않으면 `TOKEN_CALCULATOR_MODEL`을 설정하고 클라이언트를 다시 시작합니다. |
| 구독 사용량이 보이지 않음 | Codex의 로그인 상태와 실행 파일 경로를 확인합니다. Claude Code에서는 상태 표시줄이 활성화되어 있고 세션에서 API 응답을 받은 상태인지 확인합니다. |

## 개발

```sh
node --test
```
