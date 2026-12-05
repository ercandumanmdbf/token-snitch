# TokenSnitch

[English](../README.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [한국어](README.ko.md) · [简体中文](README.zh-Hans.md) · [Русский](README.ru.md) · [Azərbaycanca](README.az.md) · **Türkçe** · [Polski](README.pl.md) · [Lietuvių](README.lt.md)

Codex ve Claude Code istemleri için yerel token ve API maliyeti tahmini. Canlı taslak ekranında yazarken maliyeti izleyin, modelleri karşılaştırın ve istemi ya da çıkış bütçesini nasıl kısaltabileceğinizi görün. Kurulu eklenti, Gönder’e bastığınızda proje bağlamını tahmine ekler ve erişilebilen abonelik kotasını gösterir.

## Hızlı başlangıç

Node.js 22 veya üstü gerekir. Depoyu klonlayın veya GitHub’da **Code → Download ZIP** ile indirip açın. Depo kökünde çalıştırın.

```sh
node plugins/token-calculator/live.mjs
```

1. Terminaldeki `http://127.0.0.1:…` adresini tarayıcıda açın.
2. Codex veya Claude Code’da kullanacağınız modeli seçin. Çıkış tokenı alanı 1.024 ile başlar. Varsa mevcut bağlamın token sayısını da girin.
3. Taslağı yazın veya yapıştırın. Token, USD maliyeti, bağlam kullanımı ve öneriler yazdıkça güncellenir.
4. **Taslağı kopyala** ile metni istemcinize taşıyın. Yerel ekranı kapatmak için terminalde **Ctrl+C** tuşlarına basın.

Canlı ekran için eklenti kurulumu veya API anahtarı gerekmez. Metin tarayıcıda hesaplanır. Codex ve Claude Code’un `UserPromptSubmit` hook’ları metni gönderim sırasında aldığından, yazarken tahmin tarayıcıdaki taslak ekranında görünür. [Codex hook’ları](https://learn.chatgpt.com/docs/hooks#userpromptsubmit) · [Claude Code hook’ları](https://code.claude.com/docs/en/hooks#userpromptsubmit)

## Eklenti kurulumu

### Codex

Depo kökünde şu komutları çalıştırın. Windows’ta npm kurulumu için `codex.cmd`, yerel çalıştırılabilir dosya için `codex.exe` kullanabilirsiniz.

```sh
codex plugin marketplace add .
codex plugin add token-snitch@token-snitch-local
codex
```

CLI’da `/hooks` menüsünden TokenSnitch’in `UserPromptSubmit` hook’unu inceleyip güvenilir olarak işaretleyin. Masaüstünde, eklenti kurulu ve etkinse **Settings → Hooks** üzerinden inceleyebilirsiniz. Bir güncellemeden sonra hook yeniden inceleme isteyebilir. [Codex CLI eklenti komutları](https://learn.chatgpt.com/docs/developer-commands?surface=cli#codex-plugin) · [Codex hook güveni](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks)

### Claude Code

Depo kökünde bir deneme oturumu açın. Windows’ta kurulumunuza göre `claude.exe` veya `claude.cmd` kullanabilirsiniz.

```sh
claude --plugin-dir ./plugins/token-calculator
```

Kalıcı kurulum için Claude Code içinde, depo kökünden çalışırken şu komutları sırayla girin. [Claude Code eklenti kurulumu](https://code.claude.com/docs/en/discover-plugins)

```text
/plugin marketplace add ./.claude-plugin/marketplace.json
/plugin install token-snitch@token-snitch-local
```

`token-calculator@token-calculator-local` kuruluysa yukarıdaki adımları izleyerek TokenSnitch’i kurun, ardından iki hook’un birden çalışmaması için eski eklentiyi kaldırın. Sonraki güncellemelerde Codex’te kurulum komutunu tekrar çalıştırın veya Claude Code’da `/plugin` menüsünün **Installed** sekmesini kullanın.

### Kurulumu doğrulama

Codex veya Claude Code içinde aşağıdaki satırı gönderin.

```text
?maliyet test hatasını düzelt ve yalnızca değişen dosyaları listele
```

Hook tahmini ve önerileri gösterip model çağrısını engeller. İstemi gerçekten göndermek için `?maliyet` önekini kaldırın. Normal gönderimlerde tahmin bilgi olarak gösterilir ve istem ilerler.

## Abonelik kotası ve ayarlar

- **Codex.** Kota, oturum açmış yerel Codex’in `account/rateLimits/read` arayüzünden okunur. Codex `PATH` üzerinde bulunamazsa `TOKEN_CALCULATOR_CODEX_EXE` değişkenine yürütülebilir dosyanın veya npm `codex.cmd` dosyasının mutlak yolunu verin. [Codex App Server](https://learn.chatgpt.com/docs/app-server#6-rate-limits-chatgpt)
- **Claude Code.** Kota bilgisi için aşağıdaki `statusLine` alanını `~/.claude/settings.json` dosyasındaki mevcut JSON’a ekleyin. Windows’ta varsayılan dosya `%USERPROFILE%\.claude\settings.json` konumundadır. Betiğin mutlak yolunu kendi kurulumunuza göre değiştirin. Windows’ta `C:/projeler/TokenSnitch/…` biçimini kullanabilirsiniz. Uygun aboneliklerde kota ilk API yanıtından sonra gelir. Mevcut durum satırı komutunuz varsa aynı stdin JSON’unu `claude-status` betiğine de iletebilirsiniz. [Claude Code durum satırı](https://code.claude.com/docs/en/statusline#rate-limit-usage)

```json
{
  "statusLine": {
    "type": "command",
    "command": "node '/mutlak/yol/TokenSnitch/plugins/token-calculator/preflight.mjs' claude-status"
  }
}
```

| Ortam değişkeni | Etkisi |
| --- | --- |
| `TOKEN_CALCULATOR_OUTPUT_TOKENS` | Hook için tahmini çıkış bütçesi. Varsayılan 1.024. |
| `TOKEN_CALCULATOR_MODEL` | Hook başka bir kaynaktan model kimliğini bulamadığında kullanılacak model. |
| `TOKEN_CALCULATOR_CODEX_EXE` | Kota ve yapılandırma için çağrılacak yerel Codex dosyasının mutlak yolu. |

Sağlayıcı geçerli bir pencere için %90 ve üzeri kullanım bildirirse hook uyarı verir. %100 ve üzeri dolu limit olarak görünür. Kota yüzdesi, standart API maliyetinden ayrı bir ölçümdür.

## Tahmin nasıl hesaplanır?

- Canlı ekran, taslağın token sayısını metinden yaklaşık olarak hesaplar ve elle girdiğiniz bağlamı ekler. Hook, erişebildiği oturum ölçümünü veya yerel proje yönergeleriyle eklenti metinlerini hesaba katar. Taslakta adıyla çağrılan skill’lerin gövdeleri de eklenebilir.
- API maliyeti, tahmini giriş ve çıkış tokenlarının modelin standart önbelleksiz birim fiyatlarıyla çarpılmasıyla hesaplanır. Katalogdaki uzun bağlam eşikleri uygulanır. Model fiyatı bulunamadığında hook token tahminini gösterir. [Yerel fiyat kataloğu](../plugins/token-calculator/models.json) · [OpenAI API fiyatları](https://developers.openai.com/api/docs/pricing) · [Claude API fiyatları](https://platform.claude.com/docs/en/about-claude/pricing)
- Çıkış bütçesi bir tahmin girdisidir. Gerçek fatura modelin ürettiği tokenlara, önbelleğe ve sonraki çağrılara göre değişebilir. Gizli yönergeler, dosya ekleri ve araç çıktıları token tahminini etkileyebilir.

## Sorun giderme

| Belirti | Kontrol |
| --- | --- |
| Yazarken tahmin görünmüyor | Yukarıdaki canlı taslak komutunu çalıştırıp terminaldeki adresi açın. |
| `?maliyet` sonucu görünmüyor | `node --version` çıktısını ve eklentinin etkinliğini kontrol edin. Codex’te `/hooks` üzerinden incelemeyi tamamlayın. |
| Hook model fiyatını bulamıyor | Tam model kimliğini katalogda arayın. İstemci kimlik göndermiyorsa `TOKEN_CALCULATOR_MODEL` değerini ayarlayıp istemciyi yeniden başlatın. |
| Abonelik yüzdesi görünmüyor | Codex oturumunu ve çalıştırılabilir dosya yolunu kontrol edin. Claude Code’da durum satırının etkin olduğundan ve oturumda bir API yanıtı alındığından emin olun. |

## Geliştirme

```sh
node --test
```
