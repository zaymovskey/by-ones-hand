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
import {
  sectorSlotWidth,
  SWORD_SECTOR_SLOT_COUNT,
} from '../simulation/swordSector';

/** Какие debug/assist-оверлеи рисовать у бойца. */
export interface FighterViewOptions {
  /** Сектор и подсветка слота. */
  readonly showSector?: boolean;
  /** Полоска досягаемости удара. */
  readonly showReach?: boolean;
}

const HEALTH_BAR_WIDTH = 88;
const HEALTH_BAR_HEIGHT = 8;
/** Над плечами, без поворота корпуса — полоска всегда горизонтальна. */
const HEALTH_BAR_OFFSET_Y = -(BODY_SHOULDER_WIDTH / 2 + 18);

/** Общая картинка бойца: корпус, клинок; сектор/reach — по флагам. */
export class FighterView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly swordRoot: Phaser.GameObjects.Container;
  private readonly sectorHighlight: Phaser.GameObjects.Graphics | null;
  private readonly blade: Phaser.GameObjects.Rectangle;
  /** Рамка вокруг корпуса: видна от старта удара до полного конца анимации. */
  private readonly attackCue: Phaser.GameObjects.Rectangle;
  private readonly healthBg: Phaser.GameObjects.Rectangle;
  private readonly healthFill: Phaser.GameObjects.Rectangle;
  private readonly showSector: boolean;

  constructor(
    scene: Phaser.Scene,
    bodyColor: number,
    options: FighterViewOptions = {},
  ) {
    this.showSector = options.showSector ?? false;
    const showReach = options.showReach ?? false;

    this.attackCue = scene.add.rectangle(
      0,
      0,
      BODY_DEPTH + 14,
      BODY_SHOULDER_WIDTH + 14,
    );
    this.setAttackCueStyle(false);
    this.attackCue.setVisible(false);

    this.healthBg = scene.add.rectangle(
      0,
      0,
      HEALTH_BAR_WIDTH,
      HEALTH_BAR_HEIGHT,
      0x1c1f22,
    );
    this.healthBg.setStrokeStyle(1, 0x4a5056, 0.9);
    this.healthFill = scene.add.rectangle(
      0,
      0,
      HEALTH_BAR_WIDTH,
      HEALTH_BAR_HEIGHT,
      0x7a4548,
    );
    this.healthFill.setOrigin(0, 0.5);

    const body = scene.add.rectangle(
      0,
      0,
      BODY_DEPTH,
      BODY_SHOULDER_WIDTH,
      bodyColor,
    );

    const rootChildren: Phaser.GameObjects.GameObject[] = [];

    if (this.showSector) {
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

      const slotWidth = sectorSlotWidth();
      sector.lineStyle(1, 0x8a9098, 0.9);
      sector.beginPath();
      for (let i = 1; i < SWORD_SECTOR_SLOT_COUNT; i += 1) {
        const boundary = -SWORD_SECTOR_HALF_ANGLE + slotWidth * i;
        sector.moveTo(0, 0);
        sector.lineTo(
          Math.cos(boundary) * SWORD_REACH_RADIUS,
          Math.sin(boundary) * SWORD_REACH_RADIUS,
        );
      }
      sector.strokePath();

      this.sectorHighlight = scene.add.graphics();
      rootChildren.push(sector, this.sectorHighlight);
    } else {
      this.sectorHighlight = null;
    }

    // Приглушённый тёмно-бордовый маркер досягаемости — не кислотный UI-красный.
    const damageReach = scene.add.rectangle(
      BODY_FRONT + SWORD_GAP + SWORD_DAMAGE_LENGTH / 2,
      0,
      SWORD_DAMAGE_LENGTH,
      SWORD_THICKNESS,
      0x5a3034,
    );
    damageReach.setVisible(showReach);

    this.blade = scene.add.rectangle(0, 0, SWORD_LENGTH, SWORD_THICKNESS, 0x9a9ea3);

    this.swordRoot = scene.add.container(0, 0, [damageReach, this.blade]);
    rootChildren.push(this.attackCue, body, this.swordRoot);
    this.root = scene.add.container(0, 0, rootChildren);

    this.layoutBlade(SWORD_LENGTH);
  }

  sync(fighter: {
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
  }): void {
    this.root.setPosition(fighter.x, fighter.y);
    this.root.setRotation(fighter.bodyFacing);
    const relativeSwordAngle = wrapAngle(fighter.swordAngle - fighter.bodyFacing);
    this.swordRoot.setRotation(relativeSwordAngle);
    this.layoutBlade(fighter.swordLength);
    if (this.showSector) {
      this.drawSectorHighlight(fighter.swordSectorSlot);
    }
    this.setAttackCueStyle(fighter.attackParried);
    this.attackCue.setVisible(fighter.attacking);
    this.layoutHealthBar(fighter.x, fighter.y, fighter.health, fighter.maxHealth);
  }

  private layoutHealthBar(
    x: number,
    y: number,
    health: number,
    maxHealth: number,
  ): void {
    const barY = y + HEALTH_BAR_OFFSET_Y;
    this.healthBg.setPosition(x, barY);
    const ratio =
      maxHealth <= 0 ? 0 : Math.min(1, Math.max(0, health / maxHealth));
    this.healthFill.setPosition(x - HEALTH_BAR_WIDTH / 2, barY);
    this.healthFill.setDisplaySize(
      Math.max(0, HEALTH_BAR_WIDTH * ratio),
      HEALTH_BAR_HEIGHT,
    );
  }

  private setAttackCueStyle(parried: boolean): void {
    if (parried) {
      this.attackCue.setFillStyle(0x3d6b4f, 0.18);
      this.attackCue.setStrokeStyle(3, 0x6fbf88, 0.9);
    } else {
      this.attackCue.setFillStyle(0xc4a574, 0.12);
      this.attackCue.setStrokeStyle(3, 0xc4a574, 0.85);
    }
  }

  private layoutBlade(swordLength: number): void {
    this.blade.setSize(swordLength, SWORD_THICKNESS);
    this.blade.setPosition(BODY_FRONT + SWORD_GAP + swordLength / 2, 0);
  }

  /** Подсветка слота по выбору курсора, а не по текущему углу в пути. */
  private drawSectorHighlight(slotIndex: number): void {
    if (!this.sectorHighlight) {
      return;
    }

    const slotWidth = sectorSlotWidth();
    const index = Math.min(
      SWORD_SECTOR_SLOT_COUNT - 1,
      Math.max(0, slotIndex),
    );
    const activeStart = -SWORD_SECTOR_HALF_ANGLE + slotWidth * index;
    const activeEnd = activeStart + slotWidth;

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
