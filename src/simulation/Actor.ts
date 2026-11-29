import type { Focusable } from './Focusable';

/**
 * Общее для героя и врага: позиция, корпус, фокус взгляда.
 * Меч — отдельный класс Sword у наследника; атака/AI — тоже не здесь.
 */
export abstract class Actor implements Focusable {
  protected x: number;
  protected y: number;
  /** Куда смотрит корпус. При активном фокусе обновляется на цель. */
  protected bodyFacing: number;
  /** null = свободный корпус, иначе смотрим в центр цели. */
  private focusTarget: Focusable | null = null;

  protected constructor(x: number, y: number, bodyFacing: number) {
    this.x = x;
    this.y = y;
    this.bodyFacing = bodyFacing;
  }

  getFocusPoint(): { readonly x: number; readonly y: number } {
    return { x: this.x, y: this.y };
  }

  setFocus(target: Focusable | null): void {
    this.focusTarget = target;
  }

  clearFocus(): void {
    this.focusTarget = null;
  }

  hasFocus(): boolean {
    return this.focusTarget !== null;
  }

  /** Если есть фокус — повернуть корпус к точке цели. */
  updateBodyFacingFromFocus(): void {
    if (!this.focusTarget) {
      return;
    }

    const point = this.focusTarget.getFocusPoint();
    const dx = point.x - this.x;
    const dy = point.y - this.y;
    if (dx === 0 && dy === 0) {
      return;
    }

    this.bodyFacing = Math.atan2(dy, dx);
  }

  getPosition(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  setPosition(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }
}
