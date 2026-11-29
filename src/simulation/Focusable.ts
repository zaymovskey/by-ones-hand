/** То, на что можно держать фокус корпуса: враг, герой, точка, другой объект. */
export interface Focusable {
  getFocusPoint(): { readonly x: number; readonly y: number };
}
