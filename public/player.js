const clock = seconds => {
  const parts = [seconds / 3600, seconds / 60 % 60, seconds % 60].map(Math.floor);
  if (!parts[0]) parts.shift();
  return parts.map((part, i) => i ? String(part).padStart(2, '0') : part).join(':');
};

document.querySelectorAll('.episode').forEach(episode => {
  const audio = episode.querySelector('audio');
  const player = episode.querySelector('.player');
  if (!audio) return;
  const [play, seek, mute, speed] = ['.play', '.seek input', '.mute', '.speed'].map(name => player.querySelector(name));
  const chapters = [...episode.querySelectorAll('.chapters button')].map(button => ({ button, seconds: Number(button.dataset.seconds), title: button.lastChild.textContent }));
  let dragging = false;

  const titleAt = seconds => (chapters.findLast(chapter => chapter.seconds <= seconds) ?? chapters[0]).title;

  // 聴き始めるまでは、再生ボタンとバーと長さだけを見せる
  const start = () => player.classList.add('started');

  const show = seconds => {
    const title = titleAt(seconds);
    seek.value = seconds;
    seek.ariaValueText = `${clock(seconds)} ${title}`;
    player.style.setProperty('--played', `${seconds / seek.max * 100}%`);
    player.querySelector('.now').textContent = title;
    player.querySelector('time').textContent = clock(seconds);
  };
  // 読み込む前でも動かせる。そのときは timeupdate が来ないので、自分で表示を直す
  const jump = seconds => {
    start();
    audio.currentTime = Math.min(Math.max(seconds, 0), seek.max);
    show(audio.currentTime);
  };

  play.addEventListener('click', () => audio.paused ? audio.play().catch(() => {}) : audio.pause());
  player.querySelectorAll('[data-skip]').forEach(button => button.addEventListener('click', () => jump(audio.currentTime + Number(button.dataset.skip))));
  seek.addEventListener('input', () => {
    dragging = true;
    show(Number(seek.value));
  });
  seek.addEventListener('change', () => {
    dragging = false;
    jump(Number(seek.value));
  });
  // マウスを乗せた所の時刻とチャプターを出す
  const bar = seek.parentElement;
  const hint = bar.querySelector('.hint');
  bar.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const { left, width } = bar.getBoundingClientRect();
    const at = Math.min(Math.max((event.clientX - left) / width, 0), 1);
    hint.textContent = `${clock(at * seek.max)} ${titleAt(at * seek.max)}`;
    hint.style.left = `${at * 100}%`;
    hint.style.translate = `${at * -100}%`;
    hint.hidden = false;
  });
  bar.addEventListener('pointerleave', () => hint.hidden = true);
  mute.addEventListener('click', () => audio.muted = !audio.muted);
  speed.addEventListener('change', () => audio.defaultPlaybackRate = audio.playbackRate = speed.value);
  chapters.forEach(({ button, seconds }) => button.addEventListener('click', () => {
    jump(seconds);
    audio.play().catch(() => {});
  }));

  audio.addEventListener('timeupdate', () => dragging || show(audio.currentTime));
  audio.addEventListener('volumechange', () => mute.ariaPressed = audio.muted);
  ['play', 'pause'].forEach(type => audio.addEventListener(type, () => {
    play.ariaLabel = audio.paused ? '再生' : '一時停止';
    player.classList.toggle('playing', !audio.paused);
    start();
  }));
  // 再生を始めたことと、実際に聴いた長さ（飛ばした所は入れない）が 25 / 50 / 75 / 100% を超えたことを、ページを開いている間に1回ずつ知らせる。送るのは analytics.js
  const report = progress => dispatchEvent(new CustomEvent('listen', { detail: { episode: episode.querySelector('.claps').dataset.episode, progress } }));
  const marks = [25, 50, 75, 100];
  audio.addEventListener('playing', () => report(0), { once: true });
  // audio.played は使わない。Chrome では、再生前に飛ばすとそこまでを聴いたことにする。鳴っている間に進んだ秒だけを印に付ける
  const heard = new Uint8Array(Number(seek.max) + 1);
  let count = 0;
  let last;
  audio.addEventListener('seeking', () => last = undefined);
  audio.addEventListener('timeupdate', () => {
    const now = Math.floor(audio.currentTime);
    if (!audio.paused && last !== undefined && now >= last) {
      for (let second = last; second <= now; second++) count += heard[second] ? 0 : (heard[second] = 1);
    }
    last = audio.paused ? undefined : now;
    // 終わりの数秒は鳴りきらないことがあるので、100% は 99% で数える
    while (marks.length && count / heard.length * 100 >= Math.min(marks[0], 99)) report(marks.shift());
  });
  // 同時に鳴るのは1つだけ
  audio.addEventListener('play', () => document.querySelectorAll('audio').forEach(other => other !== audio && other.pause()));

  audio.controls = false;
  player.hidden = false;
  show(0);
});
