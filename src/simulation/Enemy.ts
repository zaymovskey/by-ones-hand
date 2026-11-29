import { Actor } from './Actor';
import type { Obb } from './collision';
import {
  BODY_DEPTH,
  BODY_SHOULDER_WIDTH,
  ENEMY_AI_PAUSE_SECONDS,
  ENEMY_IDEAL_RANGE,
  ENEMY_MOVE_SPEED,
  ENEMY_RANGE_SLACK,
} from './heroLayout';
import type { MoveCommand } from './Hero';
import { Sword } from './Sword';
import { SwordAttack, type AttackStepResult } from './SwordAttack';
import { SWORD_SECTOR_SLOT_COUNT } from './swordSector';

/**
 * Цикл атаки: пауза → удар → пауза → соседний слот → …
 * Плюс движение: держать кольцо дистанции до героя.
 */
type EnemyRoutine = 'pauseBeforeAttack' | 'attacking' | 'pauseBeforeShift';

/** Враг: фокус на герое, автоатаки по слотам, преследование с дистанцией. */
export class Enemy extends Actor {
  private readonly sword: Sword;
  private readonly attack: SwordAttack;
  private readonly speed = ENEMY_MOVE_SPEED;
  private routine: EnemyRoutine = 'pauseBeforeAttack';
  private pauseElapsed = 0;
  private sectorSlot = 0;
  /** Удар этой атаки успешно парирован — урон не проходит, индикация зелёная. */
  private parried = false;

  constructor() {
    // Старт справа, смотрит влево — навстречу герою.
    super(200, 0, Math.PI);
    this.sword = new Sword(Math.PI);
    this.attack = new SwordAttack(this.sword);
    this.sword.setSectorSlot(this.sectorSlot, this.bodyFacing, { snap: true });
  }

  /** Корпус на цель; упор меча того же слота пересчитываем под новый facing. */
  override updateBodyFacingFromFocus(): void {
    super.updateBodyFacingFromFocus();
    this.sword.retargetActiveSlot(this.bodyFacing);
  }

  /**
   * ПКМ героя: успех только пока замах (индикация горит, выпада ещё не было).
   * @returns true если парирование только что принято (для старта анимации героя).
   */
  tryParry(): boolean {
    if (!this.attack.canBeParried() || this.parried) {
      return false;
    }
    this.parried = true;
    return true;
  }

  isParried(): boolean {
    return this.parried;
  }

  getSwordSectorSlot(): number {
    return this.sword.getActiveSectorSlot();
  }

  getSwordAngle(): number {
    return this.sword.getAngle();
  }

  getBodyBox(): Obb {
    return this.getHitBox();
  }

  /**
   * Кольцо дистанции: ближе ideal−slack → назад, дальше ideal+slack → вперёд.
   * Во время атаки WASD/AI нет — только выпад из SwordAttack.
   */
  decideMove(heroPosition: { readonly x: number; readonly y: number }): MoveCommand {
    if (this.routine === 'attacking') {
      return { x: 0, y: 0 };
    }

    const dx = heroPosition.x - this.x;
    const dy = heroPosition.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-6) {
      return { x: 0, y: 0 };
    }

    const nx = dx / dist;
    const ny = dy / dist;

    if (dist > ENEMY_IDEAL_RANGE + ENEMY_RANGE_SLACK) {
      return { x: nx, y: ny };
    }
    if (dist < ENEMY_IDEAL_RANGE - ENEMY_RANGE_SLACK) {
      return { x: -nx, y: -ny };
    }
    return { x: 0, y: 0 };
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

  /**
   * Паузы, смена слота, удар.
   * @returns struck + выпад за шаг (выпад >0 только в attacking).
   */
  update(deltaSeconds: number): AttackStepResult {
    this.sword.follow(deltaSeconds, this.bodyFacing);

    if (this.routine === 'pauseBeforeAttack') {
      this.pauseElapsed += deltaSeconds;
      if (this.pauseElapsed >= ENEMY_AI_PAUSE_SECONDS) {
        this.parried = false;
        this.attack.tryStart();
        this.routine = 'attacking';
        this.pauseElapsed = 0;
      }
      return { struck: false, lungeDistance: 0 };
    }

    if (this.routine === 'attacking') {
      const step = this.attack.update(deltaSeconds);
      if (this.attack.isIdle()) {
        this.routine = 'pauseBeforeShift';
        this.pauseElapsed = 0;
        this.parried = false;
      }
      return step;
    }

    // pauseBeforeShift
    this.pauseElapsed += deltaSeconds;
    if (this.pauseElapsed >= ENEMY_AI_PAUSE_SECONDS) {
      this.sectorSlot = (this.sectorSlot + 1) % SWORD_SECTOR_SLOT_COUNT;
      this.sword.setSectorSlot(this.sectorSlot, this.bodyFacing);
      this.routine = 'pauseBeforeAttack';
      this.pauseElapsed = 0;
    }
    return { struck: false, lungeDistance: 0 };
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
      // Зелёная индикация до конца всей анимации удара.
      attackParried: this.parried && this.attack.isAttacking(),
      health: this.getHealth(),
      maxHealth: this.getMaxHealth(),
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

  getDamageBox(): Obb {
    return this.sword.getDamageBox(this.x, this.y);
  }
}
