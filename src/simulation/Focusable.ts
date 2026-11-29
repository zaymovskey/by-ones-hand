/** То, на что герой может держать фокус корпуса: враг, точка, другой объект. */
export interface Focusable {
  getFocusPoint(): { readonly x: number; readonly y: number };
}
