// A destructive button that asks again on the first click (the label changes), then acts on the second.

/** A destructive button: the first click asks for confirmation, the second (within 4 s) acts. */
export function confirmTwice(button: HTMLButtonElement, prompt: string, action: () => void): void {
  const label = button.textContent ?? '';
  let timer: number | undefined;
  const disarm = () => {
    window.clearTimeout(timer);
    delete button.dataset.armed;
    button.textContent = label;
  };
  button.addEventListener('click', () => {
    if (button.dataset.armed) {
      disarm();
      action();
      return;
    }
    button.dataset.armed = 'true';
    button.textContent = prompt;
    timer = window.setTimeout(disarm, 4000);
  });
  button.addEventListener('blur', disarm);
}
