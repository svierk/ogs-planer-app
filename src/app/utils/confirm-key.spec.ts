import { isConfirmKeyPress } from './confirm-key';

describe('isConfirmKeyPress', () => {
  const press = (target: EventTarget, init: KeyboardEventInit = {}) => {
    let result: boolean | undefined;
    const listener = (event: Event) => (result = isConfirmKeyPress(event));
    globalThis.addEventListener('keydown', listener);
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, ...init }));
    globalThis.removeEventListener('keydown', listener);
    return result;
  };

  it('should accept a key press outside of a button', () => {
    expect(press(globalThis)).toBeTrue();
    expect(press(document.body)).toBeTrue();
  });

  it('should leave a key press on a button to the button', () => {
    // given
    const button = document.createElement('button');
    const label = button.appendChild(document.createElement('span'));
    document.body.appendChild(button);

    // then
    expect(press(button)).toBeFalse();
    expect(press(label)).toBeFalse();
    button.remove();
  });

  it('should ignore a key that is held down', () => {
    expect(press(document.body, { repeat: true })).toBeFalse();
  });
});
