/**
 * Decides whether an Enter key press, caught anywhere in the window, may confirm
 * a dialog.
 *
 * A focused button handles Enter itself - confirming on top of that would run
 * the dialog's action even though the focus is on "Abbrechen". Repeated events
 * come from a key that is still held down, e.g. the one that opened the dialog.
 */
export function isConfirmKeyPress(event: Event): boolean {
  const onButton = event.target instanceof Element && event.target.closest('button') !== null;
  return !onButton && !(event as KeyboardEvent).repeat;
}
