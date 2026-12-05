# TokenSnitch

[English](../README.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [한국어](README.ko.md) · [简体中文](README.zh-Hans.md) · [Русский](README.ru.md) · [Azərbaycanca](README.az.md) · [Türkçe](README.tr.md) · **Polski** · [Lietuvių](README.lt.md)

Szacuj lokalnie liczbę tokenów i koszty API dla promptów do Codex i Claude Code. W edytorze podglądasz koszt w trakcie pisania, porównujesz modele i otrzymujesz wskazówki, jak skrócić prompt lub zmniejszyć budżet tokenów wyjściowych. Po wysłaniu promptu zainstalowana wtyczka uwzględnia kontekst projektu i pokazuje wykorzystanie limitu subskrypcji, jeśli te dane są dostępne.

## Szybki start

Wymagany jest Node.js w wersji 22 lub nowszej. Sklonuj repozytorium albo wybierz w serwisie GitHub **Code → Download ZIP** i rozpakuj archiwum. Uruchom polecenie z katalogu głównego repozytorium.

```sh
node plugins/token-calculator/live.mjs
```

1. Otwórz w przeglądarce adres `http://127.0.0.1:…` wyświetlony w terminalu.
2. Wybierz model, którego użyjesz w Codex lub Claude Code. Domyślny budżet to 1 024 tokeny wyjściowe. Jeśli znasz liczbę tokenów w bieżącym kontekście, wpisz ją także.
3. Wpisz lub wklej wersję roboczą. Liczba tokenów, koszt w USD, wykorzystanie okna kontekstu i wskazówki aktualizują się w trakcie pisania.
4. Kliknij **Taslağı kopyala** (Kopiuj wersję roboczą) i wklej tekst w aplikacji. Aby zatrzymać lokalny serwer, naciśnij **Ctrl+C** w terminalu.

Edytor wykonuje obliczenia w przeglądarce. Do jego użycia nie trzeba instalować wtyczki ani mieć klucza API. Hooki `UserPromptSubmit` w Codex i Claude Code otrzymują prompt w momencie wysyłania. Podgląd w trakcie pisania jest dostępny w edytorze w przeglądarce. [Hooki Codex](https://learn.chatgpt.com/docs/hooks#userpromptsubmit) · [Hooki Claude Code](https://code.claude.com/docs/en/hooks#userpromptsubmit)

## Instalacja wtyczki

### Codex

Uruchom poniższe polecenia z katalogu głównego repozytorium. W systemie Windows użyj `codex.cmd` po instalacji przez npm albo `codex.exe` po instalacji natywnej.

```sh
codex plugin marketplace add .
codex plugin add token-snitch@token-snitch-local
codex
```

W CLI otwórz `/hooks`, sprawdź hook `UserPromptSubmit` wtyczki TokenSnitch i oznacz go jako zaufany. W aplikacji desktopowej możesz go sprawdzić w **Settings → Hooks** po zainstalowaniu i włączeniu wtyczki. Po aktualizacji może być potrzebne ponowne sprawdzenie. [Polecenia wtyczek w Codex CLI](https://learn.chatgpt.com/docs/developer-commands?surface=cli#codex-plugin) · [Sprawdzanie i zatwierdzanie hooków w Codex](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks)

### Claude Code

Uruchom sesję testową z katalogu głównego repozytorium. W systemie Windows użyj `claude.exe` lub `claude.cmd` zależnie od sposobu instalacji.

```sh
claude --plugin-dir ./plugins/token-calculator
```

Aby zainstalować wtyczkę na stałe, otwórz Claude Code z katalogu głównego repozytorium i wpisz po kolei poniższe polecenia. [Instalacja wtyczek w Claude Code](https://code.claude.com/docs/en/discover-plugins)

```text
/plugin marketplace add ./.claude-plugin/marketplace.json
/plugin install token-snitch@token-snitch-local
```

Jeśli masz już zainstalowaną wtyczkę `token-calculator@token-calculator-local`, zainstaluj TokenSnitch zgodnie z powyższą instrukcją, a potem odinstaluj starą wtyczkę, aby oba hooki nie działały jednocześnie. Przy kolejnych aktualizacjach ponów polecenie instalacji w Codex lub skorzystaj z karty **Installed** w menu `/plugin` w Claude Code.

### Sprawdzanie instalacji

Wyślij poniższy wiersz w Codex lub Claude Code.

```text
?maliyet Napraw niedziałający test i wypisz tylko zmienione pliki
```

Hook pokazuje szacunek i wskazówki oraz blokuje wywołanie modelu. Aby przesłać prompt do modelu, usuń prefiks `?maliyet`. Przy zwykłym wysyłaniu hook pokazuje szacunek, a prompt trafia do modelu.

## Wykorzystanie subskrypcji i ustawienia

- **Codex.** Wtyczka odczytuje dane przez `account/rateLimits/read` w lokalnej instancji Codex, w której jesteś zalogowany. Jeśli Codex nie jest dostępny przez `PATH`, ustaw w `TOKEN_CALCULATOR_CODEX_EXE` bezwzględną ścieżkę do pliku wykonywalnego lub do pliku `codex.cmd` z instalacji npm. [Codex App Server](https://learn.chatgpt.com/docs/app-server#6-rate-limits-chatgpt)
- **Claude Code.** Aby wyświetlić wykorzystanie subskrypcji, dodaj poniższe pole `statusLine` do istniejącego JSON-a w pliku `~/.claude/settings.json`. W systemie Windows domyślna ścieżka to `%USERPROFILE%\.claude\settings.json`. Podstaw bezwzględną ścieżkę do skryptu w swojej instalacji. W systemie Windows możesz użyć formatu `C:/projects/TokenSnitch/…`. W obsługiwanych subskrypcjach dane pojawiają się po pierwszej odpowiedzi API. Jeśli używasz już polecenia dla wiersza stanu, możesz przekazać ten sam JSON ze standardowego wejścia (stdin) także do skryptu `claude-status`. [Wiersz stanu Claude Code](https://code.claude.com/docs/en/statusline#rate-limit-usage)

```json
{
  "statusLine": {
    "type": "command",
    "command": "node '/absolute/path/TokenSnitch/plugins/token-calculator/preflight.mjs' claude-status"
  }
}
```

| Zmienna środowiskowa | Działanie |
| --- | --- |
| `TOKEN_CALCULATOR_OUTPUT_TOKENS` | Szacowany budżet tokenów wyjściowych dla hooka. Domyślnie 1 024. |
| `TOKEN_CALCULATOR_MODEL` | Model używany, gdy hook nie może odczytać identyfikatora z innego źródła. |
| `TOKEN_CALCULATOR_CODEX_EXE` | Bezwzględna ścieżka do lokalnego pliku wykonywalnego Codex, używanego do odczytu wykorzystania limitu i konfiguracji. |

Hook ostrzega, gdy dostawca zgłosi wykorzystanie co najmniej 90% limitu w bieżącym okresie. Przy 100% lub więcej pokazuje, że limit został osiągnięty. Wykorzystanie subskrypcji i standardowy koszt API są mierzone osobno.

## Jak powstaje szacunek?

- Edytor szacuje liczbę tokenów na podstawie tekstu wersji roboczej i dodaje kontekst wpisany ręcznie. Hook uwzględnia dostępne dane z sesji albo lokalne instrukcje projektu i tekst wtyczek. Może też wliczyć treść umiejętności (skills) przywołanych z nazwy w wersji roboczej.
- Szacowany koszt API wynika z przemnożenia szacowanych liczb tokenów wejściowych i wyjściowych przez standardowe stawki modelu bez pamięci podręcznej. Obowiązują progi długiego kontekstu podane w katalogu. Gdy brakuje ceny modelu, hook nadal pokazuje szacowaną liczbę tokenów. [Lokalny katalog cen](../plugins/token-calculator/models.json) · [Cennik API OpenAI](https://developers.openai.com/api/docs/pricing) · [Cennik API Claude](https://platform.claude.com/docs/en/about-claude/pricing)
- Budżet wyjściowy jest jednym z parametrów szacunku. Faktyczny koszt zależy od tokenów wygenerowanych przez model, użycia pamięci podręcznej i kolejnych wywołań. Ukryte instrukcje, załączniki i wyniki działania narzędzi mogą wpłynąć na szacowaną liczbę tokenów.

## Rozwiązywanie problemów

| Objaw | Co sprawdzić |
| --- | --- |
| Brak szacunku podczas pisania | Uruchom edytor za pomocą powyższego polecenia i otwórz adres wyświetlony w terminalu. |
| Brak wyniku dla `?maliyet` | Sprawdź wynik `node --version` i upewnij się, że wtyczka jest włączona. W Codex dokończ weryfikację w `/hooks`. |
| Hook nie znajduje ceny modelu | Odszukaj pełny identyfikator modelu w katalogu. Jeśli aplikacja nie przesyła identyfikatora, ustaw `TOKEN_CALCULATOR_MODEL` i uruchom aplikację ponownie. |
| Brak danych o wykorzystaniu subskrypcji | Sprawdź logowanie w Codex i ścieżkę do pliku wykonywalnego. W Claude Code upewnij się, że wiersz stanu jest włączony i sesja otrzymała odpowiedź z API. |

## Prace nad projektem

```sh
node --test
```
