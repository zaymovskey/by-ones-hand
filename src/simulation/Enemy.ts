import { Actor } from './Actor';
import { wrapAngle } from './angles';
import type { Obb } from './collision';
import {
  BODY_DEPTH,
  BODY_SHOULDER_WIDTH,
  ENEMY_AI_PAUSE_SECONDS,
  ENEMY_IDEAL_RANGE,
  ENEMY_MOVE_SPEED,
  ENEMY_PARRY_REACTION_SECONDS,
  ENEMY_RANGE_SLACK,
  PARRY_GUARD_SECONDS,
  PARRY_TURN_SPEED,
} from './heroLayout';
import type { MoveCommand } from './Hero';
import { Sword } from './Sword';
import { SwordAttack, type AttackStepResult } from './SwordAttack';
import {
  relativeAngleToSectorSlot,
  SWORD_SECTOR_SLOT_COUNT,
} from './swordSector';

/**
 * Цикл атаки: пауза → удар → пауза → соседний слот → …
 * Плюс движение: держать кольцо дистанции до героя.
 * Парирование: реакция на замах героя с задержкой (те же правила, что ПКМ).
 */
type EnemyRoutine = 'pauseBeforeAttack' | 'attacking' | 'pauseBeforeShift';

/** Враг: фокус на герое, автоатаки по слотам, преследование, отбив. */
export class Enemy extends Actor {
  private readonly sword: Sword;
  private readonly attack: SwordAttack;
  private readonly speed = ENEMY_MOVE_SPEED;
  private routine: EnemyRoutine = 'pauseBeforeAttack';
  private pauseElapsed = 0;
  private sectorSlot = 0;
  /** Удар этой атаки успешно парирован — урон не проходит, индикация зелёная. */
  private parried = false;
  /** >0: держим линию отбива (как ПКМ у героя). */
  private parryGuardRemaining = 0;
  /** Видим замах героя — копим реакцию. */
  private parryAiTracking = false;
  private parryAiElapsed = 0;
  /** Уже «нажали» парирование на этот замах (одна попытка). */
  private parryAiFired = false;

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

  isParrying(): boolean {
    return this.parryGuardRemaining > 0;
  }

  /**
   * Анимация отбива — та же геометрия, что у героя.
   * +π навстречу, затем минус из‑за бокового сдвига клинка.
   */
  beginParryGuardTowardWorldAngle(heroSwordWorldAngle: number): void {
    this.parryGuardRemaining = PARRY_GUARD_SECONDS;
    const towardHeroLine = wrapAngle(
      heroSwordWorldAngle + Math.PI - this.bodyFacing,
    );
    const guardRelative = wrapAngle(-towardHeroLine);
    const slot = relativeAngleToSectorSlot(guardRelative);
    this.sword.setSectorSlot(slot, this.bodyFacing);
  }

  /**
   * Реакция на видимый замах героя.
   * @returns true в шаг, когда AI «нажимает» парирование (после задержки).
   */
  updateParryAi(deltaSeconds: number, heroWindupVisible: boolean): boolean {
    if (!heroWindupVisible) {
      this.parryAiTracking = false;
      this.parryAiElapsed = 0;
      this.parryAiFired = false;
      return false;
    }

    if (!this.parryAiTracking) {
      this.parryAiTracking = true;
      this.parryAiElapsed = 0;
      this.parryAiFired = false;
    }

    // Свой удар или уже в отбиве — не парим.
    if (
      this.parryAiFired ||
      this.routine === 'attacking' ||
      this.isParrying()
    ) {
      return false;
    }

    this.parryAiElapsed += deltaSeconds;
    if (this.parryAiElapsed >= ENEMY_PARRY_REACTION_SECONDS) {
      this.parryAiFired = true;
      return true;
    }
    return false;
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
   * Во время атаки/отбива шагов нет — только выпад из SwordAttack.
   */
  decideMove(heroPosition: { readonly x: number; readonly y: number }): MoveCommand {
    if (this.routine === 'attacking' || this.isParrying()) {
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
    this.updateSwordFollow(deltaSeconds);

    if (this.routine === 'pauseBeforeAttack') {
      if (!this.isParrying()) {
        this.pauseElapsed += deltaSeconds;
      }
      if (
        this.pauseElapsed >= ENEMY_AI_PAUSE_SECONDS &&
        !this.isParrying()
      ) {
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
    if (!this.isParrying()) {
      this.pauseElapsed += deltaSeconds;
    }
    if (
      this.pauseElapsed >= ENEMY_AI_PAUSE_SECONDS &&
      !this.isParrying()
    ) {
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
      attacking: this.attack.isAttacking() || this.isParrying(),
      attackParried:
        this.isParrying() || (this.parried && this.attack.isAttacking()),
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

  private updateSwordFollow(deltaSeconds: number): void {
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
}
