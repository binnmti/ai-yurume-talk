// 開けるのは1つだけ。開いているものをもう一度押すと閉じる
document.querySelectorAll('.tabs').forEach(tabs => {
  const buttons = [...tabs.querySelectorAll('button')];
  buttons.forEach(button => button.addEventListener('click', () => {
    const opening = button.ariaExpanded === 'false';
    buttons.forEach(each => {
      const open = each === button && opening;
      each.ariaExpanded = open;
      document.getElementById(each.getAttribute('aria-controls')).hidden = !open;
    });
  }));
});
