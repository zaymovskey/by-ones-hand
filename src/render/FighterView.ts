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

/** Общая картинка бойца: корпус, сектор, клинок. Только чтение снимка. */
export class FighterView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly swordRoot: Phaser.GameObjects.Container;
  private readonly sectorHighlight: Phaser.GameObjects.Graphics;
  private readonly blade: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, bodyColor: number) {
    const body = scene.add.rectangle(
      0,
      0,
      BODY_DEPTH,
      BODY_SHOULDER_WIDTH,
      bodyColor,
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

  sync(fighter: {
    readonly x: number;
    readonly y: number;
    readonly bodyFacing: number;
    readonly swordAngle: number;
    readonly swordLength: number;
  }): void {
    this.root.setPosition(fighter.x, fighter.y);
    this.root.setRotation(fighter.bodyFacing);
    const relativeSwordAngle = wrapAngle(fighter.swordAngle - fighter.bodyFacing);
    this.swordRoot.setRotation(relativeSwordAngle);
    this.layoutBlade(fighter.swordLength);
    this.drawSectorHighlight(relativeSwordAngle);
  }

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
