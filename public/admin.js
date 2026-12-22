const status = document.querySelector('.admin .status');
const number = value => value ? value.toLocaleString() : '–';
const cells = values => values.map(value => `<td>${number(value)}</td>`).join('');
const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = text => String(text).replace(/[&<>"]/g, c => escapes[c]);

fetch('/.auth/me').then(response => response.json()).then(({ clientPrincipal }) => {
  document.querySelector('.admin .who span').textContent = `${clientPrincipal.userDetails} でログイン中`;
}).catch(() => {});

async function load(days) {
  document.querySelectorAll('.periods button').forEach(button => button.ariaPressed = button.dataset.days === String(days));
  status.textContent = '読み込み中…';
  const response = await fetch(`/api/manage/stats?days=${days}`).catch(() => null);
  if (!response?.ok) {
    status.textContent = `読み込めませんでした（${response?.status ?? '通信できない'}）`;
    return;
  }
  const { episodes, daily, pages } = await response.json();
  status.textContent = '';

  document.querySelectorAll('.episodes tbody tr').forEach(row => {
    const stats = episodes.find(({ episode }) => String(episode) === row.dataset.episode);
    const { views, downloads, listens, claps, clappers } = stats ?? { listens: {} };
    row.querySelectorAll('td').forEach(td => td.remove());
    row.insertAdjacentHTML('beforeend', cells([views, downloads, ...[0, 25, 50, 75, 100].map(mark => listens[mark])])
      + `<td>${number(claps)}${clappers ? `<small>${clappers}人</small>` : ''}</td>`);
  });
  document.querySelector('.daily tbody').innerHTML = daily.map(({ day, views, downloads, plays }) =>
    `<tr><th>${day}</th>${cells([views, downloads, plays])}</tr>`).join('') || '<tr><td colspan="4">まだありません</td></tr>';
  document.querySelector('.pages tbody').innerHTML = pages.map(({ path, views }) =>
    `<tr><th>${esc(path)}</th>${cells([views])}</tr>`).join('') || '<tr><td colspan="2">まだありません</td></tr>';
}

document.querySelectorAll('.periods button').forEach(button => button.addEventListener('click', () => load(Number(button.dataset.days))));
load(30);
