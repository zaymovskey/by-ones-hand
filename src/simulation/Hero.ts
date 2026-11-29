import { Actor } from "./Actor";
import { wrapAngle } from "./angles";
import type { Obb } from "./collision";
import {
  BODY_DEPTH,
  BODY_SHOULDER_WIDTH,
  PARRY_GUARD_SECONDS,
  PARRY_TURN_SPEED,
} from "./heroLayout";
import { Sword } from "./Sword";
import { SwordAttack, type AttackStepResult } from "./SwordAttack";
import { relativeAngleToSectorSlot } from "./swordSector";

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
  /** >0: держим линию парирования, курсор меч не перебивает. */
  private parryGuardRemaining = 0;
  /** Текущий удар героя успешно отбит врагом — урон не проходит. */
  private parried = false;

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
    if (!this.attack.isIdle()) {
      return;
    }
    this.parried = false;
    this.attack.tryStart();
  }

  isAttacking(): boolean {
    return this.attack.isAttacking();
  }

  /** Парирование врага успевает только в замахе. */
  canBeParried(): boolean {
    return this.attack.canBeParried() && !this.parried;
  }

  /**
   * Враг «нажал парирование»: успех только в замахе.
   * @returns true если отбив только что принят (для анимации врага).
   */
  tryParry(): boolean {
    if (!this.canBeParried()) {
      return false;
    }
    this.parried = true;
    return true;
  }

  isParried(): boolean {
    return this.parried;
  }

  getSwordAngle(): number {
    return this.sword.getAngle();
  }

  /** Выпад и флаг удара за этот шаг. */
  updateAttack(deltaSeconds: number): AttackStepResult {
    return this.attack.update(deltaSeconds);
  }

  /**
   * Анимация отбива в слот, где визуально встречается клинок врага.
   * 1) +π — смотрим навстречу (иначе центр врага = π и уезжает в край).
   * 2) минус — отражение: у обоих клинок со сдвигом +Y, лицом к лицу
   *    «его левый» в мире = «наш правый», иначе бока снова не доезжают.
   */
  beginParryGuardTowardWorldAngle(enemySwordWorldAngle: number): void {
    this.parryGuardRemaining = PARRY_GUARD_SECONDS;
    const towardEnemyLine = wrapAngle(
      enemySwordWorldAngle + Math.PI - this.bodyFacing,
    );
    const guardRelative = wrapAngle(-towardEnemyLine);
    const slot = relativeAngleToSectorSlot(guardRelative);
    this.sword.setSectorSlot(slot, this.bodyFacing);
  }

  isParrying(): boolean {
    return this.parryGuardRemaining > 0;
  }

  aimSwordToward(cursor: CursorCommand): void {
    if (this.parryGuardRemaining > 0) {
      return;
    }
    this.sword.aimToward(cursor.x, cursor.y, this.x, this.y, this.bodyFacing);
  }

  updateSwordFollow(deltaSeconds: number): void {
    if (this.parryGuardRemaining > 0) {
      this.parryGuardRemaining = Math.max(
        0,
        this.parryGuardRemaining - deltaSeconds,
      );
      this.sword.retargetActiveSlot(this.bodyFacing);
      this.sword.follow(deltaSeconds, this.bodyFacing, PARRY_TURN_SPEED);
      return;
    }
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
      attacking: this.attack.isAttacking() || this.isParrying(),
      // Зелёный: сами отбиваем ИЛИ наш удар отбили.
      attackParried:
        this.isParrying() || (this.parried && this.attack.isAttacking()),
      health: this.getHealth(),
      maxHealth: this.getMaxHealth(),
    };
  }

  getDamageBox(): Obb {
    return this.sword.getDamageBox(this.x, this.y);
  }
}
