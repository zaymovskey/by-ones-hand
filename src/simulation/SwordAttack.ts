import {
  ATTACK_RECOVERY_SECONDS,
  ATTACK_WINDUP_SECONDS,
  SWORD_DAMAGE_LENGTH,
  SWORD_LENGTH,
  SWORD_WINDUP_LENGTH,
} from './heroLayout';
import type { Sword } from './Sword';

type AttackPhase = 'idle' | 'windup' | 'recovery';

/**
 * Фазы замаха/выпада/возврата длины клинка.
 * Один и тот же контроллер у героя и врага.
 */
export class SwordAttack {
  private phase: AttackPhase = 'idle';
  private elapsed = 0;
  /** Выпад этой атаки уже случился — парировать поздно. */
  private strikeDelivered = false;

  constructor(private readonly sword: Sword) {}

  isIdle(): boolean {
    return this.phase === 'idle';
  }

  /** true от старта замаха до полного конца recovery. */
  isAttacking(): boolean {
    return this.phase !== 'idle';
  }

  /** Парирование успевают до выпада, пока горит индикация замаха. */
  canBeParried(): boolean {
    return this.phase === 'windup' && !this.strikeDelivered;
  }

  tryStart(): void {
    if (this.phase !== 'idle') {
      return;
    }
    this.phase = 'windup';
    this.elapsed = 0;
    this.strikeDelivered = false;
  }

  /**
   * @returns true в шаг, когда длина впервые стала ударной — пора считать попадание.
   */
  update(deltaSeconds: number): boolean {
    if (this.phase === 'idle') {
      return false;
    }

    this.elapsed += deltaSeconds;

    if (this.phase === 'windup') {
      const t = Math.min(1, this.elapsed / ATTACK_WINDUP_SECONDS);
      this.sword.setLength(
        lerp(SWORD_LENGTH, SWORD_WINDUP_LENGTH, easeInOutCubic(t)),
      );
      if (t >= 1) {
        this.sword.setLength(SWORD_DAMAGE_LENGTH);
        this.phase = 'recovery';
        this.elapsed = 0;
        this.strikeDelivered = true;
        return true;
      }
      return false;
    }

    const t = Math.min(1, this.elapsed / ATTACK_RECOVERY_SECONDS);
    this.sword.setLength(
      lerp(SWORD_DAMAGE_LENGTH, SWORD_LENGTH, easeInOutCubic(t)),
    );
    if (t >= 1) {
      this.phase = 'idle';
      this.elapsed = 0;
      this.sword.setLength(SWORD_LENGTH);
    }
    return false;
  }
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
