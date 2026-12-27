/* global document, navigator, window */
const get = (id) => document.getElementById(id);
const ga = get('ga'),
  usd = get('usd');

const currency = get('currency-line').textContent;
function update() {
  const name = ga.checked ? (usd.checked ? 'both' : 'loader') : usd.checked ? 'currency' : 'before';
  const state = get(name);
  const { score, report, announcement } = state.dataset;
  const content = state.content.cloneNode(true);
  get('currency-line').textContent = usd.checked ? currency : 'priceCurrency missing';
  get('metrics').replaceChildren(content.querySelector('.counts'));
  get('results').replaceChildren(content.querySelector('.findings'));
  get('score').textContent = score;
  get('arc').setAttribute('stroke-dasharray', score + ' 100');
  get('view').href = get('download').href = report;
  get('download').download = 'shipcheck-' + name + '.html';
  get('star').hidden = name !== 'both';
  get('status').textContent = announcement;
}
for (const input of [ga, usd]) input.addEventListener('change', update);
get('reset').addEventListener('click', () => {
  ga.checked = usd.checked = false;
  update();
});
get('copy').addEventListener('click', async () => {
  const command = get('command');
  try {
    await navigator.clipboard.writeText(command.textContent);
    get('feedback').textContent = 'Command copied.';
  } catch {
    window.getSelection().selectAllChildren(command);
    get('feedback').textContent = 'Copy the selected command with Ctrl+C or ⌘C.';
  }
});
update();
