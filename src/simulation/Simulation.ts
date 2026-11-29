import { obbIntersects } from "./collision";
import { Enemy } from "./Enemy";
import type { Focusable } from "./Focusable";
import { Hero, type CursorCommand, type MoveCommand } from "./Hero";

export type { CursorCommand, MoveCommand } from "./Hero";
export type { Focusable } from "./Focusable";

/** Публичная readonly-граница, которую потребляет слой представления. */
export interface SimulationSnapshot {
  readonly enemy: {
    readonly x: number;
    readonly y: number;
    readonly bodyFacing: number;
    readonly swordAngle: number;
    readonly swordLength: number;
    readonly swordSectorSlot: number;
    readonly attacking: boolean;
  };
  readonly hero: {
    readonly x: number;
    readonly y: number;
    readonly bodyFacing: number;
    readonly swordAngle: number;
    readonly swordLength: number;
    readonly swordSectorSlot: number;
    readonly attacking: boolean;
  };
}

/** Чистый TypeScript: без Phaser, DOM, таймеров и зависимостей от рендера. */
export class Simulation {
  private readonly hero = new Hero();
  private readonly enemy = new Enemy();
  private move: MoveCommand = { x: 0, y: 0 };
  private cursor: CursorCommand = { x: 0, y: 0 };
  /**
   * Клик «защёлкнут», пока его не заберёт step.
   * Иначе кадр без fixed-step теряет атаку: следующий кадр пишет false поверх.
   */
  private attackQueued = false;

  constructor() {
    // Пока смотрят друг на друга.
    this.hero.setFocus(this.enemy);
    this.enemy.setFocus(this.hero);
  }

  /** Включить фокус героя на любую цель (враг, точка, другой объект). */
  setHeroFocus(target: Focusable | null): void {
    this.hero.setFocus(target);
  }

  clearHeroFocus(): void {
    this.hero.clearFocus();
  }

  setEnemyFocus(target: Focusable | null): void {
    this.enemy.setFocus(target);
  }

  clearEnemyFocus(): void {
    this.enemy.clearFocus();
  }

  setAttackCommand(attack: boolean): void {
    if (attack) {
      this.attackQueued = true;
    }
  }

  setMoveCommand(command: MoveCommand): void {
    this.move = command;
  }

  setCursorCommand(command: CursorCommand): void {
    this.cursor = command;
  }

  /** Актуальный курсор/корпус между шагами: цель для меча, без мгновенного поворота. */
  applyCursor(): void {
    this.hero.updateBodyFacingFromFocus();
    this.enemy.updateBodyFacingFromFocus();
    this.hero.aimSwordToward(this.cursor);
    this.hero.clampSwordToSector();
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

    this.hero.updateBodyFacingFromFocus();
    this.enemy.updateBodyFacingFromFocus();
    // Сначала меч догоняет курсор (тяжесть), потом фазы атаки / хит по уже актуальному углу.
    this.hero.aimSwordToward(this.cursor);
    this.hero.updateSwordFollow(deltaSeconds);

    // Клик — только старт замаха; попадание считается в момент выпада.
    if (this.attackQueued) {
      this.hero.tryStartAttack();
      this.attackQueued = false;
    }

    const heroStruck = this.hero.updateAttack(deltaSeconds);
    if (heroStruck) {
      const hit = obbIntersects(
        this.hero.getDamageBox(),
        this.enemy.getHitBox(),
      );
      console.log(hit ? 'враг получил урон' : 'герой промахнулся');
    }

    const enemyStruck = this.enemy.update(deltaSeconds);
    if (enemyStruck) {
      const hit = obbIntersects(
        this.enemy.getDamageBox(),
        this.hero.getBodyBox(),
      );
      console.log(hit ? 'враг попал по герою' : 'враг промахнулся');
    }
  }

  getSnapshot(): SimulationSnapshot {
    return {
      hero: this.hero.getSnapshot(),
      enemy: this.enemy.getSnapshot(),
    };
  }
}
