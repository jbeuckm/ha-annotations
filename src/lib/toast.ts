/** Home Assistant's own toast at the bottom of the screen (as its
 * `showToast`): an event that bubbles to `<home-assistant>`. Outside Home
 * Assistant (tests) nothing listens and nothing happens. */
export interface ToastAction {
  text: string;
  action: () => void;
}

export const TOAST_EVENT = "hass-notification";

export function toast(
  from: EventTarget,
  message: string,
  action?: ToastAction
): void {
  from.dispatchEvent(
    new CustomEvent(TOAST_EVENT, {
      detail: { message, ...(action ? { action, duration: 8000 } : {}) },
      bubbles: true,
      composed: true,
    })
  );
}
