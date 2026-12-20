const limit = 10;
const visitor = localStorage.visitor ??= crypto.randomUUID();

const updates = [...document.querySelectorAll('.claps')].map(button => {
  const { episode } = button.dataset;
  const key = `claps:${episode}`;
  // 別のタブで押した分も数えるため、毎回読み直す
  const mine = () => Number(localStorage[key] ?? 0);
  let total = 0;
  let timer;

  const render = () => {
    const left = limit - mine();
    button.querySelector('b').textContent = total || '';
    button.disabled = left <= 0;
    button.nextElementSibling.textContent = left <= 0 ? 'たくさんの拍手、ありがとうございます！' : left < limit ? `あと${left}回押せます` : '';
  };
  // 連打はまとめて、最後の数だけを送る
  const send = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = undefined;
    fetch(`/api/claps/${episode}/${visitor}`, { method: 'PUT', body: mine(), keepalive: true }).catch(() => {});
  };

  button.addEventListener('click', () => {
    if (mine() >= limit) return render();
    localStorage[key] = mine() + 1;
    total++;
    render();
    button.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], 160);
    clearTimeout(timer);
    timer = setTimeout(send, 500);
  });
  addEventListener('pagehide', () => {
    send();
    total = 0;
  });
  render();
  return totals => {
    total += totals[episode] ?? 0;
    render();
  };
});

// 「戻る」で復元されたときにも来るので、数はいつも新しい
addEventListener('pageshow', async () => {
  const totals = await fetch('/api/claps').then(response => response.ok ? response.json() : {}).catch(() => ({}));
  updates.forEach(update => update(totals));
});
