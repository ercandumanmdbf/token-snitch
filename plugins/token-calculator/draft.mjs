import { defaultOutput, estimate, models, money, number, suggestions } from './estimate.mjs';

const prompt = document.querySelector('#prompt');
const model = document.querySelector('#model');
const output = document.querySelector('#output');
const history = document.querySelector('#history');
const inputTotal = document.querySelector('#input-total');
const cost = document.querySelector('#cost');
const context = document.querySelector('#context');
const advice = document.querySelector('#advice');
const copy = document.querySelector('#copy');
const status = document.querySelector('#status');

for (const id of Object.keys(models)) {
  const group = document.querySelector(id.startsWith('claude-') ? '#claude' : '#codex');
  group.append(new Option(id, id));
}
model.value = 'gpt-6.2-sol';
output.value = defaultOutput;

function render() {
  const budget = output.valueAsNumber;
  const contextTokens = history.valueAsNumber || 0;
  const valid = output.validity.valid && history.validity.valid;
  const report = estimate({ prompt: prompt.value, model: model.value, output: budget, contextTokens });
  const show = valid && report.promptTokens > 0;
  inputTotal.textContent = show ? '≈ ' + number.format(report.input) : '—';
  cost.textContent = show ? '≈ ' + money.format(report.cost) : '—';
  context.textContent = show && report.context !== undefined ? '≈ %' + number.format(report.context) : '—';
  copy.disabled = !report.promptTokens;

  const tips = valid ? suggestions(report, budget, contextTokens) : ['Token alanlarına 0 veya pozitif bir tam sayı girin.'];
  advice.replaceChildren(...tips.map(tip => {
    const item = document.createElement('li');
    item.textContent = tip;
    return item;
  }));
  advice.parentElement.hidden = !tips.length;
}

let frame;
for (const field of [prompt, model, output, history]) {
  field.addEventListener('input', () => {
    status.textContent = '';
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(render);
  });
}

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(prompt.value);
    status.textContent = 'Taslak kopyalandı.';
  } catch {
    prompt.focus();
    prompt.select();
    status.textContent = 'Metin seçildi. Ctrl+C veya ⌘C ile kopyalayın.';
  }
});

render();
