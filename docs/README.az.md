# TokenSnitch

[English](../README.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [한국어](README.ko.md) · [简体中文](README.zh-Hans.md) · [Русский](README.ru.md) · **Azərbaycanca** · [Türkçe](README.tr.md) · [Polski](README.pl.md) · [Lietuvių](README.lt.md)

Codex və Claude Code sorğuları üçün token sayını və API xərclərini yerli olaraq təxmin edin. Canlı qaralama redaktorunda yazdıqca xərci izləyə, modelləri müqayisə edə, sorğunu qısaltmaq və ya çıxış büdcəsini azaltmaq üçün təkliflər ala bilərsiniz. Quraşdırılmış plagin sorğunu göndərdiyiniz zaman layihə kontekstini nəzərə alır və məlumat varsa, abunə limitindən nə qədər istifadə edildiyini göstərir.

## Sürətli başlanğıc

Node.js 22 və ya daha yeni versiya tələb olunur. Repozitoriyanı klonlayın və ya GitHub-da **Code → Download ZIP** seçib arxivi açın. Bu əmri repozitoriyanın kök qovluğunda icra edin.

```sh
node plugins/token-calculator/live.mjs
```

1. Terminalda göstərilən `http://127.0.0.1:…` ünvanını brauzerdə açın.
2. Codex və ya Claude Code-da istifadə edəcəyiniz modeli seçin. Standart çıxış büdcəsi 1 024 tokendir. Cari kontekstin token sayını bilirsinizsə, onu da daxil edin.
3. Qaralamanı yazın və ya yapışdırın. Yazdıqca token sayı, ABŞ dolları ilə xərc, kontekst pəncərəsinin istifadə faizi və təkliflər yenilənir.
4. **Taslağı kopyala** (Qaralamanı kopyala) düyməsini basıb mətni tətbiqə yapışdırın. Yerli serveri dayandırmaq üçün terminalda **Ctrl+C** düymələrini basın.

Canlı redaktor hesablamanı brauzerdə aparır. Redaktordan istifadə etmək üçün plagin quraşdırmağa və ya API açarına ehtiyac yoxdur. Codex və Claude Code-un `UserPromptSubmit` hook-ları sorğunu göndərdiyiniz anda alır. Yazarkən təxmini görmək üçün brauzerdəki redaktordan istifadə edin. [Codex hook-ları](https://learn.chatgpt.com/docs/hooks#userpromptsubmit) · [Claude Code hook-ları](https://code.claude.com/docs/en/hooks#userpromptsubmit)

## Plaginin quraşdırılması

### Codex

Bu əmrləri repozitoriyanın kök qovluğunda icra edin. Windows-da npm ilə quraşdırmısınızsa, `codex.cmd`, birbaşa quraşdırmısınızsa, `codex.exe` istifadə edin.

```sh
codex plugin marketplace add .
codex plugin add token-snitch@token-snitch-local
codex
```

CLI-də `/hooks` menyusunu açın, TokenSnitch-in `UserPromptSubmit` hook-unu yoxlayıb etibarlı kimi işarələyin. Masaüstü tətbiqində plagini quraşdırıb aktiv etdikdən sonra hook-u **Settings → Hooks** bölməsində yoxlaya bilərsiniz. Yeniləmədən sonra yenidən yoxlama tələb oluna bilər. [Codex CLI plagin əmrləri](https://learn.chatgpt.com/docs/developer-commands?surface=cli#codex-plugin) · [Codex-də hook-ların yoxlanması](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks)

### Claude Code

Repozitoriyanın kök qovluğunda sınaq sessiyası başladın. Windows-da quraşdırma üsulundan asılı olaraq `claude.exe` və ya `claude.cmd` istifadə edin.

```sh
claude --plugin-dir ./plugins/token-calculator
```

Daimi quraşdırma üçün Claude Code-u repozitoriyanın kök qovluğundan başladın və bu əmrləri ardıcıllıqla daxil edin. [Claude Code-da plagin quraşdırılması](https://code.claude.com/docs/en/discover-plugins)

```text
/plugin marketplace add ./.claude-plugin/marketplace.json
/plugin install token-snitch@token-snitch-local
```

`token-calculator@token-calculator-local` artıq quraşdırılıbsa, yuxarıdakı addımlarla TokenSnitch-i quraşdırın, sonra hər iki hook-un işləməməsi üçün köhnə plagini silin. Sonrakı yeniləmələr üçün Codex-də quraşdırma əmrini təkrar icra edin və ya Claude Code-da `/plugin` menyusunun **Installed** bölməsindən istifadə edin.

### Quraşdırmanı yoxlamaq

Codex və ya Claude Code-da bu sətri göndərin.

```text
?maliyet Uğursuz testi düzəlt və yalnız dəyişdirilən faylları siyahıla
```

Hook təxmini və təklifləri göstərir və modelə göndərilən sorğunu bloklayır. Sorğunu modelə göndərmək üçün `?maliyet` prefiksini silin. Adi göndərişdə hook təxmini göstərir və sorğu modelə ötürülür.

## Abunə istifadəsi və parametrlər

- **Codex.** Plagin giriş etdiyiniz yerli Codex nüsxəsindəki `account/rateLimits/read` interfeysi vasitəsilə istifadə məlumatlarını oxuyur. Codex `PATH` dəyişənində yoxdursa, `TOKEN_CALCULATOR_CODEX_EXE` dəyişəninə icra olunan faylın və ya npm ilə quraşdırılmış `codex.cmd` faylının mütləq yolunu yazın. [Codex App Server](https://learn.chatgpt.com/docs/app-server#6-rate-limits-chatgpt)
- **Claude Code.** Abunə istifadəsini göstərmək üçün aşağıdakı `statusLine` sahəsini `~/.claude/settings.json` faylındakı mövcud JSON-a əlavə edin. Windows-da standart yol `%USERPROFILE%\.claude\settings.json`-dur. Skriptin yolunu öz quraşdırmanızdakı mütləq yolla əvəz edin. Windows-da `C:/projects/TokenSnitch/…` kimi yoldan istifadə edə bilərsiniz. Dəstəklənən abunələrdə istifadə məlumatı ilk API cavabından sonra görünür. Status sətri üçün artıq bir əmr istifadə edirsinizsə, standart girişdəki (stdin) eyni JSON-u `claude-status` skriptinə də ötürə bilərsiniz. [Claude Code status sətri](https://code.claude.com/docs/en/statusline#rate-limit-usage)

```json
{
  "statusLine": {
    "type": "command",
    "command": "node '/absolute/path/TokenSnitch/plugins/token-calculator/preflight.mjs' claude-status"
  }
}
```

| Mühit dəyişəni | Təsiri |
| --- | --- |
| `TOKEN_CALCULATOR_OUTPUT_TOKENS` | Hook üçün təxmini çıxış büdcəsi. Standart dəyər 1 024-dür. |
| `TOKEN_CALCULATOR_MODEL` | Hook model identifikatorunu başqa mənbədən tapa bilmədikdə istifadə edilən model. |
| `TOKEN_CALCULATOR_CODEX_EXE` | İstifadə məlumatlarını və konfiqurasiyanı oxumaq üçün çağırılan yerli Codex faylının mütləq yolu. |

Provayder cari vaxt intervalında limitin ən azı 90%-nin istifadə edildiyini bildirdikdə hook xəbərdarlıq göstərir. İstifadə 100%-ə çatdıqda və ya onu keçdikdə limitin dolduğu göstərilir. Abunə istifadəsi və standart API xərci ayrı hesablanır.

## Təxmin necə hesablanır?

- Canlı redaktor qaralama mətninin token sayını təxmin edir və əl ilə daxil etdiyiniz konteksti əlavə edir. Hook əlçatan sessiya ölçülərini və ya yerli layihə təlimatları ilə plagin mətnlərini nəzərə alır. Qaralamada adı çəkilən skill-lərin məzmunu da təxminə daxil edilə bilər.
- API xərci təxmini giriş və çıxış tokenlərinin modelin keşsiz standart tariflərinə vurulması ilə hesablanır. Kataloqda göstərilən uzun kontekst hədləri tətbiq olunur. Modelin qiyməti tapılmadıqda hook yenə də təxmini token sayını göstərir. [Yerli qiymət kataloqu](../plugins/token-calculator/models.json) · [OpenAI API qiymətləri](https://developers.openai.com/api/docs/pricing) · [Claude API qiymətləri](https://platform.claude.com/docs/en/about-claude/pricing)
- Çıxış büdcəsi hesablama üçün istifadə olunan göstəricilərdən biridir. Faktiki ödəniş modelin yaratdığı tokenlərə, keşləməyə və sonrakı çağırışlara görə dəyişə bilər. Gizli təlimatlar, fayl əlavələri və alətlərin çıxışı token təxmininə təsir edə bilər.

## Problemlərin həlli

| Əlamət | Nəyi yoxlamalı |
| --- | --- |
| Yazarkən təxmin görünmür | Yuxarıdakı canlı redaktor əmrini icra edin və terminalda görünən ünvanı açın. |
| `?maliyet` nəticə göstərmir | `node --version` çıxışını və plaginin aktiv olduğunu yoxlayın. Codex-də `/hooks` menyusundan yoxlamanı tamamlayın. |
| Hook modelin qiymətini tapa bilmir | Kataloqda modelin tam identifikatorunu axtarın. Tətbiq identifikator göndərmirsə, `TOKEN_CALCULATOR_MODEL` dəyişənini təyin edib tətbiqi yenidən başladın. |
| Abunə istifadəsi görünmür | Codex-də giriş vəziyyətini və icra olunan faylın yolunu yoxlayın. Claude Code-da status sətrinin aktiv olduğuna və sessiyanın API cavabı aldığına əmin olun. |

## İnkişaf

```sh
node --test
```
