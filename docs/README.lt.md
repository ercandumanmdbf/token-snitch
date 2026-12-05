# TokenSnitch

[English](../README.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [한국어](README.ko.md) · [简体中文](README.zh-Hans.md) · [Русский](README.ru.md) · [Azərbaycanca](README.az.md) · [Türkçe](README.tr.md) · [Polski](README.pl.md) · **Lietuvių**

Savo kompiuteryje įvertinkite „Codex“ ir „Claude Code“ užklausų žetonų skaičių ir API sąnaudas. Rengyklėje sąmatą matysite rašydami, galėsite palyginti modelius ir gausite pasiūlymų, kaip sutrumpinti užklausą ar sumažinti išvesties žetonų biudžetą. Pateikus užklausą, įdiegtas papildinys atsižvelgia į projekto kontekstą ir, jei yra duomenų, parodo, kokia prenumeratos limito dalis išnaudota.

## Greita pradžia

Reikia „Node.js 22“ arba naujesnės versijos. Klonuokite saugyklą arba „GitHub“ svetainėje pasirinkite **Code → Download ZIP** ir išskleiskite archyvą. Vykdykite šią komandą šakniniame saugyklos kataloge.

```sh
node plugins/token-calculator/live.mjs
```

1. Naršyklėje atverkite terminale parodytą adresą `http://127.0.0.1:…`.
2. Pasirinkite modelį, kurį naudosite „Codex“ arba „Claude Code“. Numatytasis išvesties biudžetas yra 1 024 žetonai. Jei žinote dabartinio konteksto žetonų skaičių, įveskite ir jį.
3. Parašykite arba įklijuokite juodraštį. Rašant atnaujinamas žetonų skaičius, sąmata JAV doleriais, konteksto lango užpildymas ir pasiūlymai.
4. Spustelėkite **Taslağı kopyala** (Kopijuoti juodraštį) ir įklijuokite tekstą savo programoje. Vietinį serverį sustabdysite terminale paspaudę **Ctrl+C**.

Rengyklė skaičiuoja naršyklėje. Jai nereikia diegti papildinio ar naudoti API rakto. „Codex“ ir „Claude Code“ `UserPromptSubmit` vykdyklės (angl. hooks) užklausą gauna ją pateikiant. Jei norite matyti sąmatą rašydami, naudokitės naršyklės rengykle. [„Codex“ vykdyklės](https://learn.chatgpt.com/docs/hooks#userpromptsubmit) · [„Claude Code“ vykdyklės](https://code.claude.com/docs/en/hooks#userpromptsubmit)

## Papildinio diegimas

### Codex

Vykdykite šias komandas šakniniame saugyklos kataloge. „Windows“ sistemoje po diegimo per npm naudokite `codex.cmd`, o įdiegę atskirą vykdomąjį failą – `codex.exe`.

```sh
codex plugin marketplace add .
codex plugin add token-snitch@token-snitch-local
codex
```

Komandinėje sąsajoje atverkite `/hooks`, peržiūrėkite „TokenSnitch“ vykdyklę `UserPromptSubmit` ir patvirtinkite, kad ja pasitikite. Stalinio kompiuterio programoje įdiegę ir įjungę papildinį rasite ją skiltyje **Settings → Hooks**. Po atnaujinimo gali reikėti peržiūrėti iš naujo. [„Codex“ CLI papildinių komandos](https://learn.chatgpt.com/docs/developer-commands?surface=cli#codex-plugin) · [„Codex“ vykdyklių peržiūra ir patvirtinimas](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks)

### Claude Code

Pradėkite bandomąjį seansą šakniniame saugyklos kataloge. „Windows“ sistemoje, atsižvelgdami į diegimo būdą, naudokite `claude.exe` arba `claude.cmd`.

```sh
claude --plugin-dir ./plugins/token-calculator
```

Norėdami įdiegti papildinį visam laikui, paleiskite „Claude Code“ iš šakninio saugyklos katalogo ir paeiliui įveskite šias komandas. [„Claude Code“ papildinių diegimas](https://code.claude.com/docs/en/discover-plugins)

```text
/plugin marketplace add ./.claude-plugin/marketplace.json
/plugin install token-snitch@token-snitch-local
```

Jei jau įdiegtas `token-calculator@token-calculator-local`, įdiekite „TokenSnitch“ pagal ankstesnes instrukcijas, tada pašalinkite seną papildinį, kad nebūtų paleidžiamos abi vykdyklės. Vėliau atnaujinkite pakartodami diegimo komandą „Codex“ arba „Claude Code“ meniu `/plugin` skirtuke **Installed**.

### Diegimo patikra

Pateikite šią eilutę „Codex“ arba „Claude Code“.

```text
?maliyet Pataisyk nepavykstantį testą ir išvardyk tik pakeistus failus
```

Vykdyklė parodo sąmatą ir pasiūlymus bei blokuoja modelio iškvietimą. Norėdami nusiųsti užklausą modeliui, pašalinkite priešdėlį `?maliyet`. Pateikiant įprastą užklausą, vykdyklė parodo sąmatą, o užklausa perduodama modeliui.

## Prenumeratos naudojimas ir nuostatos

- **Codex.** Papildinys nuskaito limito naudojimo duomenis per `account/rateLimits/read` iš vietinės „Codex“ programos, prie kurios esate prisijungę. Jei „Codex“ nerandama per `PATH`, į `TOKEN_CALCULATOR_CODEX_EXE` įrašykite absoliutų vykdomojo failo arba per npm įdiegto `codex.cmd` kelią. [„Codex App Server“](https://learn.chatgpt.com/docs/app-server#6-rate-limits-chatgpt)
- **Claude Code.** Norėdami matyti prenumeratos naudojimą, į esamą `~/.claude/settings.json` failo JSON įtraukite toliau pateiktą lauką `statusLine`. „Windows“ sistemoje numatytasis kelias yra `%USERPROFILE%\.claude\settings.json`. Skripto kelią pakeiskite absoliučiu keliu, atitinkančiu jūsų diegimą. „Windows“ sistemoje galite naudoti tokį kelią kaip `C:/projects/TokenSnitch/…`. Palaikomų prenumeratų duomenys pasirodo po pirmojo API atsakymo. Jei būsenos eilutei jau naudojate komandą, tą patį JSON iš standartinės įvesties (stdin) galite perduoti ir scenarijui `claude-status`. [„Claude Code“ būsenos eilutė](https://code.claude.com/docs/en/statusline#rate-limit-usage)

```json
{
  "statusLine": {
    "type": "command",
    "command": "node '/absolute/path/TokenSnitch/plugins/token-calculator/preflight.mjs' claude-status"
  }
}
```

| Aplinkos kintamasis | Paskirtis |
| --- | --- |
| `TOKEN_CALCULATOR_OUTPUT_TOKENS` | Numatomas vykdyklės išvesties žetonų biudžetas. Numatytoji vertė yra 1 024. |
| `TOKEN_CALCULATOR_MODEL` | Modelis, naudojamas, jei vykdyklė neranda modelio identifikatoriaus kitame šaltinyje. |
| `TOKEN_CALCULATOR_CODEX_EXE` | Absoliutus vietinio „Codex“ vykdomojo failo kelias. Failas naudojamas prenumeratos duomenims ir konfigūracijai nuskaityti. |

Vykdyklė įspėja, jei paslaugos teikėjas praneša, kad per einamąjį laikotarpį išnaudota bent 90 % limito. Pasiekus arba viršijus 100 %, rodoma, kad limitas išnaudotas. Prenumeratos naudojimas ir standartinės API sąnaudos vertinami atskirai.

## Kaip apskaičiuojama sąmata?

- Rengyklė apytiksliai įvertina juodraščio teksto žetonų skaičių ir prideda ranka įvestą kontekstą. Vykdyklė atsižvelgia į prieinamus seanso matavimus arba vietines projekto instrukcijas ir papildinių tekstus. Ji taip pat gali įtraukti juodraštyje vardu iškviestų įgūdžių (angl. skills) turinį.
- Apskaičiuojant API sąnaudas, apytiksliai įvesties ir išvesties žetonų skaičiai dauginami iš modelio standartinių įkainių, taikomų nenaudojant podėlio. Taikomos kataloge nurodytos ilgo konteksto ribos. Jei modelio kainos kataloge nėra, vykdyklė vis tiek parodo apytikslį žetonų skaičių. [Vietinis kainų katalogas](../plugins/token-calculator/models.json) · [„OpenAI“ API kainos](https://developers.openai.com/api/docs/pricing) · [„Claude“ API kainos](https://platform.claude.com/docs/en/about-claude/pricing)
- Išvesties biudžetas yra vienas iš sąmatos parametrų. Faktinė kaina gali kisti pagal modelio sugeneruotų žetonų skaičių, podėlio naudojimą ir vėlesnius iškvietimus. Paslėptos instrukcijos, priedai ir įrankių išvestis gali paveikti žetonų skaičiaus įvertį.

## Trikčių šalinimas

| Požymis | Ką patikrinti |
| --- | --- |
| Rašant nerodoma sąmata | Vykdykite anksčiau pateiktą rengyklės paleidimo komandą ir atverkite terminale parodytą adresą. |
| `?maliyet` nerodo rezultato | Patikrinkite `node --version` išvestį ir įsitikinkite, kad papildinys įjungtas. „Codex“ užbaikite peržiūrą skiltyje `/hooks`. |
| Vykdyklė neranda modelio kainos | Kataloge ieškokite viso modelio identifikatoriaus. Jei programa identifikatoriaus nesiunčia, nustatykite `TOKEN_CALCULATOR_MODEL` ir paleiskite programą iš naujo. |
| Nerodomas prenumeratos naudojimas | Patikrinkite, ar esate prisijungę prie „Codex“ ir ar teisingas vykdomojo failo kelias. „Claude Code“ patikrinkite, ar įjungta būsenos eilutė ir ar dabartinis seansas gavo API atsakymą. |

## Kūrimas

```sh
node --test
```
