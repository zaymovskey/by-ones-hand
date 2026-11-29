import { obbIntersects } from "./collision";
import { Enemy } from "./Enemy";
import { Hero, type CursorCommand, type MoveCommand } from "./Hero";

export type { CursorCommand, MoveCommand } from "./Hero";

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

    const hit = obbIntersects(this.hero.getDamageBox(), this.enemy.getHitBox());
    console.log(hit ? "hit" : "miss");
  }

  step(deltaSeconds: number): void {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
      throw new RangeError(
        "Simulation step must be a positive finite duration.",
      );
    }
    const prevPosition = this.hero.getPosition();
    this.hero.applyMovement(this.move, deltaSeconds);
    const movedPosition = this.hero.getPosition();

    const dx = movedPosition.x - prevPosition.x;
    const dy = movedPosition.y - prevPosition.y;

    // Скользим вдоль препятствия: проверяем оси отдельно, а не откатываем весь шаг.
    if (dx !== 0) {
      this.hero.setPosition(prevPosition.x + dx, prevPosition.y);
      if (obbIntersects(this.hero.getBodyBox(), this.enemy.getHitBox())) {
        this.hero.setPosition(prevPosition.x, prevPosition.y);
      }
    } else {
      this.hero.setPosition(prevPosition.x, prevPosition.y);
    }

    const afterX = this.hero.getPosition();
    if (dy !== 0) {
      this.hero.setPosition(afterX.x, prevPosition.y + dy);
      if (obbIntersects(this.hero.getBodyBox(), this.enemy.getHitBox())) {
        this.hero.setPosition(afterX.x, prevPosition.y);
      }
    }
  }

  getSnapshot(): SimulationSnapshot {
    return {
      hero: this.hero.getSnapshot(),
      enemy: this.enemy.getSnapshot(),
    };
  }
}
