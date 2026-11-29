import type { Obb } from './collision';
import type { Focusable } from './Focusable';
import { BODY_DEPTH, BODY_SHOULDER_WIDTH } from './heroLayout';

/** Статичный враг. Хитбокс = нарисованный прямоугольник-плечи. */
export class Enemy implements Focusable {
  private x = 200;
  private y = 0;
  /** Смотрит влево, навстречу герою справа. */
  private bodyFacing = Math.PI;

  getFocusPoint(): { readonly x: number; readonly y: number } {
    return { x: this.x, y: this.y };
  }

  getSnapshot(): {
    readonly x: number;
    readonly y: number;
    readonly bodyFacing: number;
  } {
    return {
      x: this.x,
      y: this.y,
      bodyFacing: this.bodyFacing,
    };
  }

  getHitBox(): Obb {
    return {
      x: this.x,
      y: this.y,
      halfWidth: BODY_DEPTH / 2,
      halfHeight: BODY_SHOULDER_WIDTH / 2,
      angle: this.bodyFacing,
    };
  }
}
