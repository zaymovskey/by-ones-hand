import { Actor } from './Actor';
import type { Obb } from './collision';
import {
  ATTACK_RECOVERY_SECONDS,
  ATTACK_WINDUP_SECONDS,
  BODY_DEPTH,
  BODY_SHOULDER_WIDTH,
  SWORD_DAMAGE_LENGTH,
  SWORD_LENGTH,
  SWORD_WINDUP_LENGTH,
} from './heroLayout';
import { Sword } from './Sword';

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

type AttackPhase = 'idle' | 'windup' | 'recovery';

/** Главный герой: движение и управление мечом. Позиция/фокус — Actor. */
export class Hero extends Actor {
  private readonly sword = new Sword(0);
  /** Под новый масштаб тела (~2–3 диаметра корпуса в секунду). */
  private readonly speed = 200;

  private attackPhase: AttackPhase = 'idle';
  /** Сколько секунд уже длится текущая фаза атаки. */
  private attackPhaseElapsed = 0;

  constructor() {
    super(-200, 0, 0);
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

  /** Начать замах, если сейчас не в атаке. */
  tryStartAttack(): void {
    if (this.attackPhase !== 'idle') {
      return;
    }
    this.attackPhase = 'windup';
    this.attackPhaseElapsed = 0;
  }

  /**
   * Крутить фазы атаки на фиксированном шаге.
   * @returns true в тот шаг, когда длина впервые достигла ударной — пора считать попадание.
   */
  updateAttack(deltaSeconds: number): boolean {
    if (this.attackPhase === 'idle') {
      return false;
    }

    this.attackPhaseElapsed += deltaSeconds;

    if (this.attackPhase === 'windup') {
      const t = Math.min(1, this.attackPhaseElapsed / ATTACK_WINDUP_SECONDS);
      this.sword.setLength(
        lerp(SWORD_LENGTH, SWORD_WINDUP_LENGTH, easeInOutCubic(t)),
      );
      if (t >= 1) {
        this.sword.setLength(SWORD_DAMAGE_LENGTH);
        this.attackPhase = 'recovery';
        this.attackPhaseElapsed = 0;
        return true;
      }
      return false;
    }

    const t = Math.min(1, this.attackPhaseElapsed / ATTACK_RECOVERY_SECONDS);
    this.sword.setLength(
      lerp(SWORD_DAMAGE_LENGTH, SWORD_LENGTH, easeInOutCubic(t)),
    );
    if (t >= 1) {
      this.attackPhase = 'idle';
      this.attackPhaseElapsed = 0;
      this.sword.setLength(SWORD_LENGTH);
    }
    return false;
  }

  aimSwordToward(cursor: CursorCommand): void {
    this.sword.aimToward(cursor.x, cursor.y, this.x, this.y, this.bodyFacing);
  }

  updateSwordFollow(deltaSeconds: number): void {
    this.sword.follow(deltaSeconds, this.bodyFacing);
  }

  clampSwordToSector(): void {
    this.sword.clampToSector(this.bodyFacing);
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

  getDamageBox(): Obb {
    return this.sword.getDamageBox(this.x, this.y);
  }
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
