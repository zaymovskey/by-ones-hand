import { Actor } from './Actor';
import type { Obb } from './collision';
import { BODY_DEPTH, BODY_SHOULDER_WIDTH } from './heroLayout';
import { Sword } from './Sword';
import { SwordAttack } from './SwordAttack';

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

/** Главный герой: движение и управление мечом. Позиция/фокус — Actor. */
export class Hero extends Actor {
  private readonly sword = new Sword(0);
  private readonly attack = new SwordAttack(this.sword);
  /** Под новый масштаб тела (~2–3 диаметра корпуса в секунду). */
  private readonly speed = 200;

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

  tryStartAttack(): void {
    this.attack.tryStart();
  }

  /** @returns true в шаг выпада — пора считать попадание. */
  updateAttack(deltaSeconds: number): boolean {
    return this.attack.update(deltaSeconds);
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
    readonly attacking: boolean;
    readonly attackParried: boolean;
    readonly health: number;
    readonly maxHealth: number;
  } {
    return {
      x: this.x,
      y: this.y,
      bodyFacing: this.bodyFacing,
      swordAngle: this.sword.getAngle(),
      swordLength: this.sword.getLength(),
      swordSectorSlot: this.sword.getActiveSectorSlot(),
      attacking: this.attack.isAttacking(),
      attackParried: false,
      health: this.getHealth(),
      maxHealth: this.getMaxHealth(),
    };
  }

  getDamageBox(): Obb {
    return this.sword.getDamageBox(this.x, this.y);
  }
}
