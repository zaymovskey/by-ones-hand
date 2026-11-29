import { Actor } from './Actor';
import type { Obb } from './collision';
import {
  BODY_DEPTH,
  BODY_SHOULDER_WIDTH,
  ENEMY_AI_PAUSE_SECONDS,
} from './heroLayout';
import { Sword } from './Sword';
import { SwordAttack } from './SwordAttack';
import { SWORD_SECTOR_SLOT_COUNT } from './swordSector';

/**
 * Цикл AI: пауза → удар → пауза → соседний слот → пауза → удар → …
 * Меч доезжает в слот с той же тяжестью, что у героя.
 */
type EnemyRoutine = 'pauseBeforeAttack' | 'attacking' | 'pauseBeforeShift';

/** Статичный враг: фокус на герое, автоатаки по кругу слотов. */
export class Enemy extends Actor {
  private readonly sword: Sword;
  private readonly attack: SwordAttack;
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

  /**
   * Паузы, смена слота, удар.
   * @returns true в шаг выпада — пора проверить попадание по герою.
   */
  update(deltaSeconds: number): boolean {
    this.sword.follow(deltaSeconds, this.bodyFacing);

    if (this.routine === 'pauseBeforeAttack') {
      this.pauseElapsed += deltaSeconds;
      if (this.pauseElapsed >= ENEMY_AI_PAUSE_SECONDS) {
        this.parried = false;
        this.attack.tryStart();
        this.routine = 'attacking';
        this.pauseElapsed = 0;
      }
      return false;
    }

    if (this.routine === 'attacking') {
      const struck = this.attack.update(deltaSeconds);
      if (this.attack.isIdle()) {
        this.routine = 'pauseBeforeShift';
        this.pauseElapsed = 0;
        this.parried = false;
      }
      return struck;
    }

    // pauseBeforeShift
    this.pauseElapsed += deltaSeconds;
    if (this.pauseElapsed >= ENEMY_AI_PAUSE_SECONDS) {
      this.sectorSlot = (this.sectorSlot + 1) % SWORD_SECTOR_SLOT_COUNT;
      this.sword.setSectorSlot(this.sectorSlot, this.bodyFacing);
      this.routine = 'pauseBeforeAttack';
      this.pauseElapsed = 0;
    }
    return false;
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
