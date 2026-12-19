const audio = document.querySelector('audio');
document.querySelector('.chapters').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  audio.currentTime = Number(button.dataset.seconds);
  audio.play();
});
