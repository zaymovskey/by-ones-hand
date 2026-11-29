import { obbIntersects } from './collision';
import { Enemy } from './Enemy';
import { Hero, type CursorCommand, type MoveCommand } from './Hero';

export type { CursorCommand, MoveCommand } from './Hero';

/** Публичная readonly-граница, которую потребляет слой представления. */
export interface SimulationSnapshot {
  readonly enemy: {
    readonly x: number;
    readonly y: number;
    readonly bodyFacing: number;
  };
  readonly hero: {
    readonly x: number;
    readonly y: number;
    readonly bodyFacing: number;
    readonly swordAngle: number;
  };
}

/** Чистый TypeScript: без Phaser, DOM, таймеров и зависимостей от рендера. */
export class Simulation {
  private readonly hero = new Hero();
  private readonly enemy = new Enemy();
  private move: MoveCommand = { x: 0, y: 0 };
  private cursor: CursorCommand = { x: 0, y: 0 };
  private attack: boolean = false;

  setAttackCommand(attack: boolean): void {
    this.attack = attack;
  }

  setMoveCommand(command: MoveCommand): void {
    this.move = command;
  }

  setCursorCommand(command: CursorCommand): void {
    this.cursor = command;
  }

  /** Обновить угол меча по курсору (с ограничением сектора). */
  applyCursor(): void {
    this.hero.aimSwordToward(this.cursor);
  }

  resolveAttack(): void {
    if (!this.attack) {
      return;
    }

    const hit = obbIntersects(
      this.hero.getDamageBox(),
      this.enemy.getHitBox(),
    );
    console.log(hit ? 'hit' : 'miss');
  }

  step(deltaSeconds: number): void {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
      throw new RangeError(
        "Simulation step must be a positive finite duration.",
      );
    }

    this.hero.applyMovement(this.move, deltaSeconds);
  }

  getSnapshot(): SimulationSnapshot {
    return {
      hero: this.hero.getSnapshot(),
      enemy: this.enemy.getSnapshot(),
    };
  }
}
