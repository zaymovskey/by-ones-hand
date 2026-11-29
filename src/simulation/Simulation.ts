import { obbIntersects } from './collision';
import { Enemy } from './Enemy';
import type { Focusable } from './Focusable';
import { ATTACK_DAMAGE } from './heroLayout';
import { Hero, type CursorCommand, type MoveCommand } from './Hero';

export type { CursorCommand, MoveCommand } from './Hero';
export type { Focusable } from './Focusable';

/** Публичная readonly-граница, которую потребляет слой представления. */
export interface SimulationSnapshot {
  readonly duelOver: boolean;
  readonly enemy: {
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
  };
  readonly hero: {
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
  /** ПКМ: защёлжка до step, как у атаки. */
  private parryQueued = false;
  private duelOver = false;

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

  setParryCommand(parry: boolean): void {
    if (parry) {
      this.parryQueued = true;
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
    if (this.duelOver) {
      return;
    }
    this.hero.updateBodyFacingFromFocus();
    this.enemy.updateBodyFacingFromFocus();
    this.hero.aimSwordToward(this.cursor);
    this.hero.clampSwordToSector();
  }

  step(deltaSeconds: number): void {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
      throw new RangeError(
        'Simulation step must be a positive finite duration.',
      );
    }
    if (this.duelOver) {
      return;
    }

    // Во время своей атаки шаги WASD выключены — только выпад вперёд.
    const heroMove = this.hero.isAttacking() ? { x: 0, y: 0 } : this.move;
    this.moveActorWithSlide(
      this.hero,
      () => this.hero.getBodyBox(),
      () => this.enemy.getHitBox(),
      heroMove,
      deltaSeconds,
    );

    this.moveActorWithSlide(
      this.enemy,
      () => this.enemy.getBodyBox(),
      () => this.hero.getBodyBox(),
      this.enemy.decideMove(this.hero.getPosition()),
      deltaSeconds,
    );

    this.hero.updateBodyFacingFromFocus();
    this.enemy.updateBodyFacingFromFocus();

    // Клик — только старт замаха; попадание считается в момент выпада.
    if (this.attackQueued) {
      this.hero.tryStartAttack();
      this.attackQueued = false;
    }

    // AI видит замах до updateAttack — иначе в кадр перехода в удар уже поздно.
    if (
      this.enemy.updateParryAi(deltaSeconds, this.hero.canBeParried()) &&
      this.hero.tryParry()
    ) {
      this.enemy.beginParryGuardTowardWorldAngle(this.hero.getSwordAngle());
      console.log('враг парировал удар героя');
    }

    const heroAttack = this.hero.updateAttack(deltaSeconds);
    this.applyLungeWithSlide(
      this.hero,
      () => this.hero.getBodyBox(),
      () => this.enemy.getHitBox(),
      heroAttack.lungeDistance,
    );
    if (heroAttack.struck) {
      if (this.hero.isParried()) {
        console.log('удар героя отбит');
      } else {
        const hit = obbIntersects(
          this.hero.getDamageBox(),
          this.enemy.getHitBox(),
        );
        if (hit) {
          this.enemy.takeDamage(ATTACK_DAMAGE);
          console.log('враг получил урон');
          this.checkDuelOver();
        } else {
          console.log('герой промахнулся');
        }
      }
    }

    // Атака врага, затем парирование игрока — до follow, чтобы отбив в том же шаге.
    const enemyAttack = this.enemy.update(deltaSeconds);
    this.applyLungeWithSlide(
      this.enemy,
      () => this.enemy.getBodyBox(),
      () => this.hero.getBodyBox(),
      enemyAttack.lungeDistance,
    );
    if (this.parryQueued) {
      if (this.enemy.tryParry()) {
        this.hero.beginParryGuardTowardWorldAngle(this.enemy.getSwordAngle());
      }
      this.parryQueued = false;
    }
    if (enemyAttack.struck) {
      if (this.enemy.isParried()) {
        console.log('удар парирован');
      } else {
        const hit = obbIntersects(
          this.enemy.getDamageBox(),
          this.hero.getBodyBox(),
        );
        if (hit) {
          this.hero.takeDamage(ATTACK_DAMAGE);
          console.log('враг попал по герою');
          this.checkDuelOver();
        } else {
          console.log('враг промахнулся');
        }
      }
    }

    // Курсор или линия парирования — после возможного beginParryGuard.
    this.hero.aimSwordToward(this.cursor);
    this.hero.updateSwordFollow(deltaSeconds);
  }

  getSnapshot(): SimulationSnapshot {
    return {
      duelOver: this.duelOver,
      hero: this.hero.getSnapshot(),
      enemy: this.enemy.getSnapshot(),
    };
  }

  private checkDuelOver(): void {
    if (this.hero.isDefeated() || this.enemy.isDefeated()) {
      this.duelOver = true;
    }
  }

  /**
   * Движение + скольжение по осям, если упёрлись в чужой хитбокс.
   * Одинаково для героя и врага.
   */
  private moveActorWithSlide(
    actor: {
      getPosition(): { x: number; y: number };
      setPosition(x: number, y: number): void;
      applyMovement(move: MoveCommand, deltaSeconds: number): void;
    },
    getMoverBox: () => ReturnType<Hero['getBodyBox']>,
    getObstacleBox: () => ReturnType<Hero['getBodyBox']>,
    move: MoveCommand,
    deltaSeconds: number,
  ): void {
    const prev = actor.getPosition();
    actor.applyMovement(move, deltaSeconds);
    const moved = actor.getPosition();
    actor.setPosition(prev.x, prev.y);
    this.slideByOffset(
      actor,
      getMoverBox,
      getObstacleBox,
      moved.x - prev.x,
      moved.y - prev.y,
    );
  }

  /** Выпад атаки вдоль корпуса, с тем же скольжением по препятствию. */
  private applyLungeWithSlide(
    actor: {
      getPosition(): { x: number; y: number };
      setPosition(x: number, y: number): void;
      applyForwardOffset(distance: number): void;
    },
    getMoverBox: () => ReturnType<Hero['getBodyBox']>,
    getObstacleBox: () => ReturnType<Hero['getBodyBox']>,
    lungeDistance: number,
  ): void {
    if (lungeDistance === 0) {
      return;
    }
    const prev = actor.getPosition();
    actor.applyForwardOffset(lungeDistance);
    const moved = actor.getPosition();
    actor.setPosition(prev.x, prev.y);
    this.slideByOffset(
      actor,
      getMoverBox,
      getObstacleBox,
      moved.x - prev.x,
      moved.y - prev.y,
    );
  }

  private slideByOffset(
    actor: {
      getPosition(): { x: number; y: number };
      setPosition(x: number, y: number): void;
    },
    getMoverBox: () => ReturnType<Hero['getBodyBox']>,
    getObstacleBox: () => ReturnType<Hero['getBodyBox']>,
    dx: number,
    dy: number,
  ): void {
    const prev = actor.getPosition();

    if (dx !== 0) {
      actor.setPosition(prev.x + dx, prev.y);
      if (obbIntersects(getMoverBox(), getObstacleBox())) {
        actor.setPosition(prev.x, prev.y);
      }
    }

    const afterX = actor.getPosition();
    if (dy !== 0) {
      actor.setPosition(afterX.x, prev.y + dy);
      if (obbIntersects(getMoverBox(), getObstacleBox())) {
        actor.setPosition(afterX.x, prev.y);
      }
    }
  }
}
