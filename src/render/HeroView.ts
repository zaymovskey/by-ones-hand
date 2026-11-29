import type Phaser from 'phaser';
import {
  BODY_DEPTH,
  BODY_FRONT,
  BODY_SHOULDER_WIDTH,
  SWORD_DAMAGE_LENGTH,
  SWORD_GAP,
  SWORD_LENGTH,
  SWORD_REACH_RADIUS,
  SWORD_SECTOR_HALF_ANGLE,
  SWORD_THICKNESS,
} from '../simulation/heroLayout';

/** Картинка главного героя. Читает данные снимка, правила не считает. */
export class HeroView {
  /** Корень в мире: позиция героя, поворот = направление корпуса. */
  private readonly root: Phaser.GameObjects.Container;
  /** Меч в локальных координатах корпуса (0 = прямо «вперёд»). */
  private readonly swordRoot: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene) {
    // Прямоугольник-плечи: ширина по Y, глубина по X (вперёд = +X).
    const body = scene.add.rectangle(
      0,
      0,
      BODY_DEPTH,
      BODY_SHOULDER_WIDTH,
      0xc4c8cc,
    );

    const sector = scene.add.graphics();
    sector.fillStyle(0x6a7077, 0.25);
    sector.lineStyle(2, 0x8a9098, 0.7);
    sector.beginPath();
    sector.moveTo(0, 0);
    sector.arc(
      0,
      0,
      SWORD_REACH_RADIUS,
      -SWORD_SECTOR_HALF_ANGLE,
      SWORD_SECTOR_HALF_ANGLE,
      false,
    );
    sector.closePath();
    sector.fillPath();
    sector.strokePath();

    const damage = scene.add.rectangle(
      BODY_FRONT + SWORD_GAP + SWORD_DAMAGE_LENGTH / 2,
      0,
      SWORD_DAMAGE_LENGTH,
      SWORD_THICKNESS,
      0xff0000,
    );
    const sword = scene.add.rectangle(
      BODY_FRONT + SWORD_GAP + SWORD_LENGTH / 2,
      0,
      SWORD_LENGTH,
      SWORD_THICKNESS,
      0x9a9ea3,
    );

    this.swordRoot = scene.add.container(0, 0, [damage, sword]);
    this.root = scene.add.container(0, 0, [sector, body, this.swordRoot]);
  }

  sync(hero: {
    readonly x: number;
    readonly y: number;
    readonly bodyFacing: number;
    readonly swordAngle: number;
  }): void {
    this.root.setPosition(hero.x, hero.y);
    this.root.setRotation(hero.bodyFacing);
    this.swordRoot.setRotation(hero.swordAngle - hero.bodyFacing);
  }
}
