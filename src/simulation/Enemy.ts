import { Actor } from './Actor';
import type { Obb } from './collision';
import { BODY_DEPTH, BODY_SHOULDER_WIDTH } from './heroLayout';
import { Sword } from './Sword';

/** Статичный враг с тем же сектором/мечом; клинок пока всегда прямо вперёд. */
export class Enemy extends Actor {
  private readonly sword: Sword;

  constructor() {
    // Старт справа, смотрит влево — навстречу герою.
    super(200, 0, Math.PI);
    this.sword = new Sword(Math.PI);
  }

  /** Корпус на цель, меч пока без своего управления — держим по центру сектора. */
  override updateBodyFacingFromFocus(): void {
    super.updateBodyFacingFromFocus();
    this.sword.alignForward(this.bodyFacing);
  }

  getSnapshot(): {
    readonly x: number;
    readonly y: number;
    readonly bodyFacing: number;
    readonly swordAngle: number;
    readonly swordLength: number;
    readonly swordSectorSlot: number;
  } {
    return {
      x: this.x,
      y: this.y,
      bodyFacing: this.bodyFacing,
      swordAngle: this.sword.getAngle(),
      swordLength: this.sword.getLength(),
      swordSectorSlot: this.sword.getActiveSectorSlot(),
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
