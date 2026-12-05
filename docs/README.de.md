# TokenSnitch

[English](../README.md) · **Deutsch** · [Português (Brasil)](README.pt-BR.md) · [한국어](README.ko.md) · [简体中文](README.zh-Hans.md) · [Русский](README.ru.md) · [Azərbaycanca](README.az.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [Lietuvių](README.lt.md)

Ermitteln Sie die Tokenanzahl und die API-Kosten Ihrer Prompts für Codex und Claude Code lokal. Im Live-Editor sehen Sie die geschätzten Kosten schon beim Schreiben, können Modelle vergleichen und erhalten Tipps für kürzere Prompts oder ein kleineres Ausgabebudget. Beim Absenden berücksichtigt das installierte Plugin den Projektkontext und zeigt, sofern verfügbar, die Auslastung des Abonnements an.

## Schnellstart

Voraussetzung ist Node.js 22 oder neuer. Klonen Sie das Repository oder laden Sie es auf GitHub über **Code → Download ZIP** herunter und entpacken Sie es. Führen Sie im Stammverzeichnis des Repositorys diesen Befehl aus.

```sh
node plugins/token-calculator/live.mjs
```

1. Öffnen Sie die im Terminal angezeigte Adresse `http://127.0.0.1:…` im Browser.
2. Wählen Sie das Modell, das Sie in Codex oder Claude Code verwenden möchten. Das Ausgabebudget beträgt standardmäßig 1.024 Token. Falls Sie die Tokenanzahl Ihres aktuellen Kontexts kennen, tragen Sie sie ebenfalls ein.
3. Schreiben Sie Ihren Entwurf oder fügen Sie ihn ein. Tokenanzahl, Kosten in USD, Kontextauslastung und Vorschläge werden beim Schreiben aktualisiert.
4. Klicken Sie auf **Taslağı kopyala** (Entwurf kopieren) und fügen Sie den Text in Ihren Client ein. Beenden Sie den lokalen Server mit **Strg+C** im Terminal.

Der Live-Editor berechnet die Schätzung im Browser und benötigt weder ein installiertes Plugin noch einen API-Schlüssel. Die `UserPromptSubmit`-Hooks von Codex und Claude Code erhalten den Prompt beim Absenden. Nutzen Sie den Browser-Editor für Schätzungen während des Schreibens. [Codex-Hooks](https://learn.chatgpt.com/docs/hooks#userpromptsubmit) · [Claude-Code-Hooks](https://code.claude.com/docs/en/hooks#userpromptsubmit)

## Plugin installieren

### Codex

Führen Sie diese Befehle im Stammverzeichnis des Repositorys aus. Unter Windows verwenden Sie bei einer npm-Installation `codex.cmd` und bei einer nativen Installation `codex.exe`.

```sh
codex plugin marketplace add .
codex plugin add token-snitch@token-snitch-local
codex
```

Öffnen Sie in der CLI `/hooks`, prüfen Sie den `UserPromptSubmit`-Hook von TokenSnitch und stufen Sie ihn als vertrauenswürdig ein. In der Desktop-App können Sie ihn nach der Installation und Aktivierung des Plugins unter **Settings → Hooks** prüfen. Nach einem Update kann eine erneute Prüfung erforderlich sein. [Plugin-Befehle der Codex-CLI](https://learn.chatgpt.com/docs/developer-commands?surface=cli#codex-plugin) · [Hooks in Codex prüfen und freigeben](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks)

### Claude Code

Starten Sie im Stammverzeichnis des Repositorys eine Testsitzung. Verwenden Sie unter Windows je nach Installation `claude.exe` oder `claude.cmd`.

```sh
claude --plugin-dir ./plugins/token-calculator
```

Für eine dauerhafte Installation starten Sie Claude Code im Stammverzeichnis des Repositorys und geben diese Befehle nacheinander ein. [Plugins in Claude Code installieren](https://code.claude.com/docs/en/discover-plugins)

```text
/plugin marketplace add ./.claude-plugin/marketplace.json
/plugin install token-snitch@token-snitch-local
```

Falls `token-calculator@token-calculator-local` bereits installiert ist, installieren Sie TokenSnitch wie oben beschrieben und deinstallieren Sie anschließend das alte Plugin, damit der Hook nur einmal ausgeführt wird. Führen Sie für spätere Updates in Codex den Installationsbefehl erneut aus oder nutzen Sie in Claude Code den Tab **Installed** im Menü `/plugin`.

### Installation prüfen

Senden Sie diese Zeile in Codex oder Claude Code ab.

```text
?maliyet Behebe den fehlgeschlagenen Test und liste nur die geänderten Dateien auf
```

Der Hook zeigt die Schätzung samt Vorschlägen an und blockiert den Modellaufruf. Entfernen Sie das Präfix `?maliyet`, um den Prompt an das Modell zu senden. Bei regulären Anfragen zeigt der Hook die Schätzung an und lässt die Anfrage weiterlaufen.

## Abonnementnutzung und Einstellungen

- **Codex.** Das Plugin liest die Auslastung über `account/rateLimits/read` aus der lokalen, angemeldeten Codex-Instanz aus. Falls Codex über `PATH` nicht auffindbar ist, setzen Sie `TOKEN_CALCULATOR_CODEX_EXE` auf den absoluten Pfad zur ausführbaren Datei oder zur npm-Datei `codex.cmd`. [Codex App Server](https://learn.chatgpt.com/docs/app-server#6-rate-limits-chatgpt)
- **Claude Code.** Fügen Sie das unten gezeigte Feld `statusLine` in das vorhandene JSON in `~/.claude/settings.json` ein, um die Abonnementnutzung anzuzeigen. Unter Windows lautet der Standardpfad `%USERPROFILE%\.claude\settings.json`. Ersetzen Sie den Skriptpfad durch den absoluten Pfad Ihrer Installation. Unter Windows können Sie einen Pfad wie `C:/projects/TokenSnitch/…` verwenden. Bei unterstützten Abonnements erscheint die Auslastung nach der ersten API-Antwort. Falls Sie bereits einen Befehl für die Statuszeile verwenden, können Sie dieselben JSON-Daten von stdin auch an das Skript `claude-status` weitergeben. [Claude-Code-Statuszeile](https://code.claude.com/docs/en/statusline#rate-limit-usage)

```json
{
  "statusLine": {
    "type": "command",
    "command": "node '/absolute/path/TokenSnitch/plugins/token-calculator/preflight.mjs' claude-status"
  }
}
```

| Umgebungsvariable | Wirkung |
| --- | --- |
| `TOKEN_CALCULATOR_OUTPUT_TOKENS` | Geschätztes Ausgabebudget für den Hook. Standardwert ist 1.024. |
| `TOKEN_CALCULATOR_MODEL` | Ersatzmodell, falls der Hook die Modell-ID aus keiner anderen Quelle ermitteln kann. |
| `TOKEN_CALCULATOR_CODEX_EXE` | Absoluter Pfad zur lokalen ausführbaren Codex-Datei, über die Nutzung und Konfiguration ausgelesen werden. |

Der Hook warnt, wenn der Anbieter für ein laufendes Zeitfenster eine Auslastung von mindestens 90 % meldet. Ab 100 % wird das Limit als erreicht angezeigt. Abonnementnutzung und reguläre API-Kosten werden getrennt ermittelt.

## So entsteht die Schätzung

- Der Live-Editor schätzt die Tokenanzahl anhand des Entwurfstexts und addiert den manuell eingegebenen Kontext. Der Hook berücksichtigt verfügbare Sitzungsdaten oder lokale Projektanweisungen und Plugin-Texte. Er kann auch die Inhalte der im Entwurf namentlich aufgerufenen Skills einbeziehen.
- Für die geschätzten API-Kosten werden die geschätzten Eingabe- und Ausgabe-Token mit den regulären Preisen des Modells für Anfragen ohne Cache verrechnet. Die Grenzwerte des Katalogs für langen Kontext gelten auch hier. Fehlt ein Modellpreis, zeigt der Hook weiterhin die geschätzte Tokenanzahl an. [Lokaler Preiskatalog](../plugins/token-calculator/models.json) · [OpenAI-API-Preise](https://developers.openai.com/api/docs/pricing) · [Claude-API-Preise](https://platform.claude.com/docs/en/about-claude/pricing)
- Das Ausgabebudget fließt in die Schätzung ein. Die tatsächlichen Kosten hängen von den erzeugten Token, der Cache-Nutzung und weiteren Aufrufen ab. Verborgene Anweisungen, Anhänge und Tool-Ausgaben können die geschätzte Tokenanzahl beeinflussen.

## Fehlerbehebung

| Symptom | Prüfen Sie Folgendes |
| --- | --- |
| Beim Schreiben erscheint keine Schätzung | Starten Sie den Live-Editor mit dem obigen Befehl und öffnen Sie die im Terminal angezeigte Adresse. |
| Kein Ergebnis für `?maliyet` | Prüfen Sie `node --version` und ob das Plugin aktiviert ist. Schließen Sie in Codex die Prüfung über `/hooks` ab. |
| Der Hook findet keinen Modellpreis | Suchen Sie die vollständige Modell-ID im Katalog. Falls der Client keine ID übermittelt, setzen Sie `TOKEN_CALCULATOR_MODEL` und starten Sie den Client neu. |
| Die Abonnementnutzung fehlt | Prüfen Sie die Codex-Anmeldung und den Pfad zur ausführbaren Datei. Stellen Sie in Claude Code sicher, dass die Statuszeile aktiviert ist und die Sitzung eine API-Antwort erhalten hat. |

## Entwicklung

```sh
node --test
```
