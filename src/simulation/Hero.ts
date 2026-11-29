import type { Obb } from './collision';
import type { Focusable } from './Focusable';
import {
  ATTACK_RECOVERY_SECONDS,
  ATTACK_WINDUP_SECONDS,
  BODY_DEPTH,
  BODY_FRONT,
  BODY_SHOULDER_WIDTH,
  SWORD_DAMAGE_LENGTH,
  SWORD_GAP,
  SWORD_LENGTH,
  SWORD_SECTOR_HALF_ANGLE,
  SWORD_THICKNESS,
  SWORD_TURN_SPEED,
  SWORD_WINDUP_LENGTH,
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

type AttackPhase = 'idle' | 'windup' | 'recovery';

/** Главный герой в симуляции: позиция, движение, направление меча. Без Phaser. */
export class Hero {
  private x = -200;
  private y = 0;
  /** Куда смотрит корпус. При активном фокусе обновляется на цель. */
  private bodyFacing = 0;
  /** Абсолютный угол меча в мире (радианы). */
  private swordAngle = 0;
  /** Куда меч хочет смотреть (курсор в секторе); сам угол догоняет это. */
  private desiredSwordAngle = 0;
  /** Текущая длина клинка (анимация атаки меняет её). */
  private swordLength = SWORD_LENGTH;
  /** Под новый масштаб тела (~2–3 диаметра корпуса в секунду). */
  private readonly speed = 200;
  /** Режим фокуса: null = свободный корпус, иначе смотрим в центр цели. */
  private focusTarget: Focusable | null = null;

  private attackPhase: AttackPhase = 'idle';
  /** Сколько секунд уже длится текущая фаза атаки. */
  private attackPhaseElapsed = 0;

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
      this.swordLength = lerp(
        SWORD_LENGTH,
        SWORD_WINDUP_LENGTH,
        easeInOutCubic(t),
      );
      if (t >= 1) {
        // Резкий выпад: длина сразу до зоны урона → в этом же шаге считаем попадание.
        this.swordLength = SWORD_DAMAGE_LENGTH;
        this.attackPhase = 'recovery';
        this.attackPhaseElapsed = 0;
        return true;
      }
      return false;
    }

    // recovery: от длины урона обратно к обычной стойке.
    const t = Math.min(1, this.attackPhaseElapsed / ATTACK_RECOVERY_SECONDS);
    this.swordLength = lerp(
      SWORD_DAMAGE_LENGTH,
      SWORD_LENGTH,
      easeInOutCubic(t),
    );
    if (t >= 1) {
      this.attackPhase = 'idle';
      this.attackPhaseElapsed = 0;
      this.swordLength = SWORD_LENGTH;
    }
    return false;
  }

  /** Запомнить желаемый угол по курсору (в пределах сектора). Меч сам не телепортируется. */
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
    this.desiredSwordAngle = this.bodyFacing + relative;
  }

  /**
   * Меч с «тяжестью»: догоняет desired с ограниченной угловой скоростью.
   * После поворота — зажать в сектор (корпус мог повернуться сильнее).
   */
  updateSwordFollow(deltaSeconds: number): void {
    const delta = wrapAngle(this.desiredSwordAngle - this.swordAngle);
    const maxStep = SWORD_TURN_SPEED * deltaSeconds;
    if (Math.abs(delta) <= maxStep) {
      this.swordAngle = this.desiredSwordAngle;
    } else {
      this.swordAngle += Math.sign(delta) * maxStep;
    }
    this.clampSwordToSector();
  }

  /** Не дать клинку выехать за сектор, если корпус повернулся. */
  clampSwordToSector(): void {
    const relative = clampAngle(
      wrapAngle(this.swordAngle - this.bodyFacing),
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
    readonly swordLength: number;
  } {
    return {
      x: this.x,
      y: this.y,
      bodyFacing: this.bodyFacing,
      swordAngle: this.swordAngle,
      swordLength: this.swordLength,
    };
  }

  getPosition(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  setPosition(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }

  /** Зона урона всегда полной досягаемости — совпадает с красным маркером. */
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

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/** Плавный разгон и торможение (0…1 → 0…1). */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
