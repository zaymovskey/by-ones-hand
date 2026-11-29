import type Phaser from 'phaser';
import { solveTwoHandedSwordArms, type ArmPose } from '../simulation/armIk';
import {
  ARM_THICKNESS,
  BODY_DEPTH,
  BODY_FRONT,
  BODY_SHOULDER_WIDTH,
  HEAD_FORWARD,
  HEAD_RADIUS,
  SWORD_DAMAGE_LENGTH,
  SWORD_GAP,
  SWORD_GUARD_ALONG,
  SWORD_GUARD_SPAN,
  SWORD_HILT_LENGTH,
  SWORD_HILT_THICKNESS,
  SWORD_LATERAL_OFFSET,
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

/** Одна рука: плечо→локоть и локоть→кисть. */
class ArmView {
  private readonly upper: Phaser.GameObjects.Rectangle;
  private readonly forearm: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, color: number) {
    this.upper = scene.add.rectangle(0, 0, 10, ARM_THICKNESS, color);
    this.forearm = scene.add.rectangle(0, 0, 10, ARM_THICKNESS, color);
  }

  objects(): Phaser.GameObjects.GameObject[] {
    return [this.upper, this.forearm];
  }

  sync(pose: ArmPose): void {
    placeBone(this.upper, pose.shoulder, pose.elbow);
    placeBone(this.forearm, pose.elbow, pose.hand);
  }
}

/** Общая картинка бойца: корпус, руки (IK), клинок; сектор/reach — по флагам. */
export class FighterView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly swordRoot: Phaser.GameObjects.Container;
  private readonly sectorHighlight: Phaser.GameObjects.Graphics | null;
  private readonly blade: Phaser.GameObjects.Rectangle;
  private readonly hilt: Phaser.GameObjects.Rectangle;
  private readonly guard: Phaser.GameObjects.Rectangle;
  private readonly damageReach: Phaser.GameObjects.Rectangle;
  /** Рамка вокруг корпуса: видна от старта удара до полного конца анимации. */
  private readonly attackCue: Phaser.GameObjects.Rectangle;
  private readonly healthBg: Phaser.GameObjects.Rectangle;
  private readonly healthFill: Phaser.GameObjects.Rectangle;
  private readonly leftArm: ArmView;
  private readonly rightArm: ArmView;
  private readonly showSector: boolean;

  constructor(
    scene: Phaser.Scene,
    bodyColor: number,
    options: FighterViewOptions = {},
  ) {
    this.showSector = options.showSector ?? false;
    const showReach = options.showReach ?? false;
    const armColor = shadeColor(bodyColor, 0.72);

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
    // Круглая голова сверху — только декор, в симуляцию не входит.
    const head = scene.add.circle(
      HEAD_FORWARD,
      0,
      HEAD_RADIUS,
      shadeColor(bodyColor, 1.08),
    );
    head.setStrokeStyle(2, shadeColor(bodyColor, 0.55), 0.85);

    this.leftArm = new ArmView(scene, armColor);
    this.rightArm = new ArmView(scene, armColor);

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
    this.damageReach = scene.add.rectangle(
      BODY_FRONT + SWORD_GAP + SWORD_DAMAGE_LENGTH / 2,
      SWORD_LATERAL_OFFSET,
      SWORD_DAMAGE_LENGTH,
      SWORD_THICKNESS,
      0x5a3034,
    );
    this.damageReach.setVisible(showReach);

    this.blade = scene.add.rectangle(0, 0, SWORD_LENGTH, SWORD_THICKNESS, 0x9a9ea3);
    // Рукоять и гарда — декор; длина клинка на замахе их не сжимает.
    this.hilt = scene.add.rectangle(
      0,
      0,
      SWORD_HILT_LENGTH,
      SWORD_HILT_THICKNESS,
      0x5c4536,
    );
    this.guard = scene.add.rectangle(
      0,
      0,
      SWORD_GUARD_ALONG,
      SWORD_GUARD_SPAN,
      0x6e7278,
    );

    this.swordRoot = scene.add.container(0, 0, [
      this.damageReach,
      this.blade,
      this.hilt,
      this.guard,
    ]);
    rootChildren.push(
      this.attackCue,
      body,
      ...this.leftArm.objects(),
      ...this.rightArm.objects(),
      head,
      this.swordRoot,
    );
    this.root = scene.add.container(0, 0, rootChildren);

    this.layoutBlade(SWORD_LENGTH);
    this.layoutArms(0, SWORD_LENGTH);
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
    this.layoutArms(relativeSwordAngle, fighter.swordLength);
    if (this.showSector) {
      this.drawSectorHighlight(fighter.swordSectorSlot);
    }
    this.setAttackCueStyle(fighter.attackParried);
    this.attackCue.setVisible(fighter.attacking);
    this.layoutHealthBar(fighter.x, fighter.y, fighter.health, fighter.maxHealth);
  }

  private layoutArms(relativeSwordAngle: number, swordLength: number): void {
    const arms = solveTwoHandedSwordArms(relativeSwordAngle, swordLength);
    this.leftArm.sync(arms.left);
    this.rightArm.sync(arms.right);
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
    const bladeStart = BODY_FRONT + SWORD_GAP;
    this.blade.setSize(swordLength, SWORD_THICKNESS);
    this.blade.setPosition(
      bladeStart + swordLength / 2,
      SWORD_LATERAL_OFFSET,
    );
    // Рукоять в зазоре до клинка; гарда на стыке.
    this.hilt.setPosition(
      bladeStart - SWORD_HILT_LENGTH / 2,
      SWORD_LATERAL_OFFSET,
    );
    this.guard.setPosition(bladeStart, SWORD_LATERAL_OFFSET);
    this.damageReach.setPosition(
      bladeStart + SWORD_DAMAGE_LENGTH / 2,
      SWORD_LATERAL_OFFSET,
    );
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

function placeBone(
  bone: Phaser.GameObjects.Rectangle,
  from: { readonly x: number; readonly y: number },
  to: { readonly x: number; readonly y: number },
): void {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  bone.setSize(Math.max(length, 1), ARM_THICKNESS);
  bone.setPosition((from.x + to.x) / 2, (from.y + to.y) / 2);
  bone.setRotation(Math.atan2(dy, dx));
}

function shadeColor(color: number, factor: number): number {
  const r = Math.min(255, Math.floor(((color >> 16) & 0xff) * factor));
  const g = Math.min(255, Math.floor(((color >> 8) & 0xff) * factor));
  const b = Math.min(255, Math.floor((color & 0xff) * factor));
  return (r << 16) | (g << 8) | b;
}

function wrapAngle(angle: number): number {
  const wrapped = ((angle + Math.PI) % (Math.PI * 2)) - Math.PI;
  return wrapped <= -Math.PI ? wrapped + Math.PI * 2 : wrapped;
}
