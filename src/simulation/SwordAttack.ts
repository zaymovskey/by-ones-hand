import {
  ATTACK_LUNGE_DISTANCE,
  ATTACK_RECOVERY_SECONDS,
  ATTACK_STRIKE_SECONDS,
  ATTACK_WINDUP_SECONDS,
  SWORD_DAMAGE_LENGTH,
  SWORD_LENGTH,
  SWORD_WINDUP_LENGTH,
} from './heroLayout';
import type { Sword } from './Sword';

type AttackPhase = 'idle' | 'windup' | 'strike' | 'recovery';

export interface AttackStepResult {
  /** true в шаг конца удара — клинок вытянут, выпад дожат, пора считать попадание. */
  readonly struck: boolean;
  /** Смещение корпуса вперёд вдоль facing за этот шаг (только фаза strike). */
  readonly lungeDistance: number;
}

/**
 * Фазы: замах → удар (выпад) → возврат.
 * Один и тот же контроллер у героя и врага.
 */
export class SwordAttack {
  private phase: AttackPhase = 'idle';
  private elapsed = 0;
  /** Уже вошли в удар — парировать поздно. */
  private strikeDelivered = false;
  /** Сколько из ATTACK_LUNGE_DISTANCE уже пройдено в текущем ударе. */
  private lungeTraveled = 0;

  constructor(private readonly sword: Sword) {}

  isIdle(): boolean {
    return this.phase === 'idle';
  }

  /** true от старта замаха до полного конца recovery. */
  isAttacking(): boolean {
    return this.phase !== 'idle';
  }

  /** Парирование успевают до удара, пока идёт замах. */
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
    this.lungeTraveled = 0;
  }

  update(deltaSeconds: number): AttackStepResult {
    if (this.phase === 'idle') {
      return { struck: false, lungeDistance: 0 };
    }

    this.elapsed += deltaSeconds;

    if (this.phase === 'windup') {
      const t = Math.min(1, this.elapsed / ATTACK_WINDUP_SECONDS);
      this.sword.setLength(
        lerp(SWORD_LENGTH, SWORD_WINDUP_LENGTH, easeInOutCubic(t)),
      );
      if (t >= 1) {
        this.sword.setLength(SWORD_DAMAGE_LENGTH);
        this.phase = 'strike';
        this.elapsed = 0;
        this.strikeDelivered = true;
        this.lungeTraveled = 0;
      }
      return { struck: false, lungeDistance: 0 };
    }

    if (this.phase === 'strike') {
      const t = Math.min(1, this.elapsed / ATTACK_STRIKE_SECONDS);
      this.sword.setLength(SWORD_DAMAGE_LENGTH);
      // Быстрый старт выпада, к концу фазы дожимаем дистанцию.
      const targetLunge = easeOutCubic(t) * ATTACK_LUNGE_DISTANCE;
      const lungeDistance = targetLunge - this.lungeTraveled;
      this.lungeTraveled = targetLunge;

      if (t >= 1) {
        this.phase = 'recovery';
        this.elapsed = 0;
        return { struck: true, lungeDistance };
      }
      return { struck: false, lungeDistance };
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
    return { struck: false, lungeDistance: 0 };
  }
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}
