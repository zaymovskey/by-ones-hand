import type { Obb } from './collision';
import type { Focusable } from './Focusable';
import {
  BODY_DEPTH,
  BODY_FRONT,
  BODY_SHOULDER_WIDTH,
  SWORD_DAMAGE_LENGTH,
  SWORD_GAP,
  SWORD_SECTOR_HALF_ANGLE,
  SWORD_THICKNESS,
} from './heroLayout';

/** Намерение движения: оси примерно от -1 до 1. */
export interface MoveCommand {
  readonly x: number;
  readonly y: number;
}

/** Положение курсора в мире. */
export interface CursorCommand {
  readonly x: number;
  readonly y: number;
}

/** Главный герой в симуляции: позиция, движение, направление меча. Без Phaser. */
export class Hero {
  private x = -200;
  private y = 0;
  /** Куда смотрит корпус. При активном фокусе обновляется на цель. */
  private bodyFacing = 0;
  /** Абсолютный угол меча в мире (радианы). */
  private swordAngle = 0;
  /** Под новый масштаб тела (~2–3 диаметра корпуса в секунду). */
  private readonly speed = 200;
  /** Режим фокуса: null = свободный корпус, иначе смотрим в центр цели. */
  private focusTarget: Focusable | null = null;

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

  applyMovement(move: MoveCommand, deltaSeconds: number): void {
    const length = Math.hypot(move.x, move.y);
    if (length === 0) {
      return;
    }

    const nx = move.x / length;
    const ny = move.y / length;
    this.x += nx * this.speed * deltaSeconds;
    this.y += ny * this.speed * deltaSeconds;
  }

  getBodyBox(): Obb {
    return {
      x: this.x,
      y: this.y,
      halfWidth: BODY_DEPTH / 2,
      halfHeight: BODY_SHOULDER_WIDTH / 2,
      angle: this.bodyFacing,
    };
  }

  /** Направить меч к курсору, но только внутри переднего сектора корпуса. */
  aimSwordToward(cursor: CursorCommand): void {
    const dx = cursor.x - this.x;
    const dy = cursor.y - this.y;
    if (dx === 0 && dy === 0) {
      return;
    }

    const desired = Math.atan2(dy, dx);
    const relative = clampAngle(
      wrapAngle(desired - this.bodyFacing),
      -SWORD_SECTOR_HALF_ANGLE,
      SWORD_SECTOR_HALF_ANGLE,
    );
    this.swordAngle = this.bodyFacing + relative;
  }

  getSnapshot(): {
    readonly x: number;
    readonly y: number;
    readonly bodyFacing: number;
    readonly swordAngle: number;
  } {
    return {
      x: this.x,
      y: this.y,
      bodyFacing: this.bodyFacing,
      swordAngle: this.swordAngle,
    };
  }

  getPosition(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  setPosition(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }

  /** Красная зона урона — тот же повёрнутый прямоугольник, что на экране. */
  getDamageBox(): Obb {
    const dirX = Math.cos(this.swordAngle);
    const dirY = Math.sin(this.swordAngle);
    const centerDist = BODY_FRONT + SWORD_GAP + SWORD_DAMAGE_LENGTH / 2;
    return {
      x: this.x + dirX * centerDist,
      y: this.y + dirY * centerDist,
      halfWidth: SWORD_DAMAGE_LENGTH / 2,
      halfHeight: SWORD_THICKNESS / 2,
      angle: this.swordAngle,
    };
  }
}

/** Свести угол к (-π, π]. */
function wrapAngle(angle: number): number {
  const wrapped = ((angle + Math.PI) % (Math.PI * 2)) - Math.PI;
  return wrapped <= -Math.PI ? wrapped + Math.PI * 2 : wrapped;
}

function clampAngle(angle: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, angle));
}
