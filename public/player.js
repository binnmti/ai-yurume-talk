document.querySelectorAll('.episode').forEach(episode => {
  const audio = episode.querySelector('audio');
  episode.querySelector('.chapters').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    audio.currentTime = Number(button.dataset.seconds);
    audio.play();
  });
  // 同時に鳴るのは1つだけ
  audio.addEventListener('play', () => document.querySelectorAll('audio').forEach(other => other !== audio && other.pause()));
});
