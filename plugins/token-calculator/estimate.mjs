import models from './models.json' with { type: 'json' };

export { models };
export const defaultOutput = 1024;
export const warningPercent = 90;
export const number = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
export const money = new Intl.NumberFormat('tr-TR', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 6,
});

const encoder = new TextEncoder();
const ascii = /^[\x00-\x7f]*$/;

function byteLength(text) {
  return ascii.test(text) ? text.length : encoder.encode(text).length;
}

// shortcut: local text heuristic, replace with a model tokenizer when available offline.
export function tokens(text) {
  const chunks = text.match(/[\p{L}\p{M}]+|\p{N}{1,3}|[^\s]/gu);
  if (!chunks) return 0;
  const estimate = chunks.reduce((total, chunk) => total + Math.ceil(byteLength(chunk) / 5), 0);
  return Math.max(estimate, Math.ceil(byteLength(text) / 4));
}

export function estimate({ prompt, model, docs = [], metadata = [], selected = [], contextTokens, contextWindow, output }) {
  const promptTokens = tokens(prompt);
  const instructions = tokens(docs.join('\n'));
  const plugins = tokens([...metadata, ...selected].join('\n'));
  const invokedSkillTokens = tokens(selected.join('\n'));
  const input = Math.max(promptTokens + instructions + plugins,
    (contextTokens ?? 0) + promptTokens + invokedSkillTokens);
  const modelId = typeof model === 'string' ? model.toLowerCase().trim().replace(/\[1m\]$/, '')
    .replace(/-(?:\d{8}|\d{4}-\d{2}-\d{2})$/, '') : '';
  const rates = Object.hasOwn(models, modelId) ? models[modelId] : undefined;
  const long = rates?.longAt !== undefined && input > rates.longAt;
  const inputRate = long ? rates.longInput ?? rates.input * 2 : rates?.input;
  const outputRate = long ? rates.longOutput ?? rates.output * 1.5 : rates?.output;
  const cost = rates && (input * inputRate + output * outputRate) / 1e6;
  const hasLiveWindow = Number.isFinite(contextWindow) && contextWindow > 0;
  const size = hasLiveWindow ? contextWindow : rates?.codexWindow ?? rates?.window;
  return {
    promptTokens, instructions, plugins, input, cost, outputRate,
    context: size ? (input + output) * 100 / size : undefined,
    hasLiveWindow,
  };
}

export function suggestions(report, output, contextTokens = 0) {
  if (!report.promptTokens) return [];

  const tips = [];
  if (report.context >= warningPercent) {
    tips.push('Bağlam kullanımı %90 veya üzerinde. İlgili bölümleri bırakıp uzun günlükleri ve dosya dökümlerini kısaltın.');
  } else if (contextTokens > Math.max(8000, 4 * report.promptTokens)) {
    tips.push('Girişin çoğu sohbet geçmişinden geliyor. Konu değiştiyse kısa bir özetle yeni oturum açın.');
  } else if (report.promptTokens >= 600) {
    tips.push('Taslağı dosya yolu, ilgili satırlar ve hata mesajıyla sınırlayın.');
  }

  if (output >= 512 && report.outputRate !== undefined) {
    const target = Math.floor(output / 2);
    const saved = (output - target) * report.outputRate / 1e6;
    tips.push(`Yanıtı ${number.format(target)} çıkış tokenına sığdırabilirseniz tahmini API maliyeti ${money.format(saved)} azalır.`);
  }

  if (!tips.length) tips.push('İstediğiniz sonucu ve yanıt biçimini açık yazın. Örneğin, değişen dosyaları ve test sonucunu isteyin.');
  return tips;
}
