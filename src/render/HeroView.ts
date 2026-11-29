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
  /** Лёгкая подсветка активного из трёх секторов. */
  private readonly sectorHighlight: Phaser.GameObjects.Graphics;
  /** Серый клинок — его длина анимируется при атаке. */
  private readonly blade: Phaser.GameObjects.Rectangle;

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
    // Делим сектор на 3 равные части (левый/центр/правый) двумя радиальными границами.
    const thirdBoundaryA = -SWORD_SECTOR_HALF_ANGLE / 3;
    const thirdBoundaryB = SWORD_SECTOR_HALF_ANGLE / 3;
    sector.lineStyle(1, 0x8a9098, 0.9);
    sector.beginPath();
    sector.moveTo(0, 0);
    sector.lineTo(
      Math.cos(thirdBoundaryA) * SWORD_REACH_RADIUS,
      Math.sin(thirdBoundaryA) * SWORD_REACH_RADIUS,
    );
    sector.moveTo(0, 0);
    sector.lineTo(
      Math.cos(thirdBoundaryB) * SWORD_REACH_RADIUS,
      Math.sin(thirdBoundaryB) * SWORD_REACH_RADIUS,
    );
    sector.strokePath();

    this.sectorHighlight = scene.add.graphics();

    // Красная зона всегда полной длины — маркер «до куда дотянется удар».
    const damageReach = scene.add.rectangle(
      BODY_FRONT + SWORD_GAP + SWORD_DAMAGE_LENGTH / 2,
      0,
      SWORD_DAMAGE_LENGTH,
      SWORD_THICKNESS,
      0xff0000,
    );
    this.blade = scene.add.rectangle(0, 0, SWORD_LENGTH, SWORD_THICKNESS, 0x9a9ea3);

    this.swordRoot = scene.add.container(0, 0, [damageReach, this.blade]);
    this.root = scene.add.container(0, 0, [
      sector,
      this.sectorHighlight,
      body,
      this.swordRoot,
    ]);

    this.layoutBlade(SWORD_LENGTH);
  }

  sync(hero: {
    readonly x: number;
    readonly y: number;
    readonly bodyFacing: number;
    readonly swordAngle: number;
    readonly swordLength: number;
  }): void {
    this.root.setPosition(hero.x, hero.y);
    this.root.setRotation(hero.bodyFacing);
    const relativeSwordAngle = wrapAngle(hero.swordAngle - hero.bodyFacing);
    this.swordRoot.setRotation(relativeSwordAngle);
    this.layoutBlade(hero.swordLength);
    this.drawSectorHighlight(relativeSwordAngle);
  }

  /** Только серый клинок следует за анимацией; красная зона не трогаем. */
  private layoutBlade(swordLength: number): void {
    this.blade.setSize(swordLength, SWORD_THICKNESS);
    this.blade.setPosition(BODY_FRONT + SWORD_GAP + swordLength / 2, 0);
  }

  private drawSectorHighlight(relativeSwordAngle: number): void {
    const sectorStart = -SWORD_SECTOR_HALF_ANGLE;
    const sectorEnd = SWORD_SECTOR_HALF_ANGLE;
    const sectorWidth = (sectorEnd - sectorStart) / 3;

    let activeStart = sectorStart;
    if (relativeSwordAngle >= sectorStart + sectorWidth * 2) {
      activeStart = sectorStart + sectorWidth * 2;
    } else if (relativeSwordAngle >= sectorStart + sectorWidth) {
      activeStart = sectorStart + sectorWidth;
    }
    const activeEnd = activeStart + sectorWidth;

    this.sectorHighlight.clear();
    this.sectorHighlight.fillStyle(0xb8bec7, 0.22);
    this.sectorHighlight.beginPath();
    this.sectorHighlight.moveTo(0, 0);
    this.sectorHighlight.arc(0, 0, SWORD_REACH_RADIUS, activeStart, activeEnd, false);
    this.sectorHighlight.closePath();
    this.sectorHighlight.fillPath();
  }
}

function wrapAngle(angle: number): number {
  const wrapped = ((angle + Math.PI) % (Math.PI * 2)) - Math.PI;
  return wrapped <= -Math.PI ? wrapped + Math.PI * 2 : wrapped;
}
