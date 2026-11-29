import { clampAngle, wrapAngle } from './angles';
import type { Obb } from './collision';
import {
  BODY_FRONT,
  SWORD_DAMAGE_LENGTH,
  SWORD_GAP,
  SWORD_LATERAL_OFFSET,
  SWORD_LENGTH,
  SWORD_SECTOR_HALF_ANGLE,
  SWORD_THICKNESS,
  SWORD_TURN_SPEED,
} from './heroLayout';
import {
  relativeAngleToSectorSlot,
  sectorSlotRestRelative,
  SWORD_SECTOR_SLOT_COUNT,
} from './swordSector';

/**
 * Двуручный меч в симуляции: угол, длина, слоты сектора относительно корпуса.
 * Кто выбирает слот (игрок / AI / «заморожен вперёд») — решает владелец.
 */
export class Sword {
  /** Абсолютный угол в мире (радианы). */
  private angle: number;
  /** Упор выбранного слота; angle догоняет с тяжестью и фиксируется. */
  private desiredAngle: number;
  /** Активный слот 0..2 — куда целимся курсором (для подсветки/чтения). */
  private activeSectorSlot = 1;
  private length = SWORD_LENGTH;

  constructor(initialAngle = 0) {
    this.angle = initialAngle;
    this.desiredAngle = initialAngle;
  }

  getAngle(): number {
    return this.angle;
  }

  getLength(): number {
    return this.length;
  }

  getActiveSectorSlot(): number {
    return this.activeSectorSlot;
  }

  setLength(length: number): void {
    this.length = length;
  }

  /** Выбрать слот; клинок догонит через follow (если snap — сразу в упор). */
  setSectorSlot(
    slotIndex: number,
    bodyFacing: number,
    options: { readonly snap?: boolean } = {},
  ): void {
    const index = Math.min(
      SWORD_SECTOR_SLOT_COUNT - 1,
      Math.max(0, Math.trunc(slotIndex)),
    );
    this.activeSectorSlot = index;
    this.desiredAngle = bodyFacing + sectorSlotRestRelative(index);
    if (options.snap) {
      this.angle = this.desiredAngle;
    }
  }

  /** Корпус повернулся — обновить упор того же слота, не сбрасывая текущий угол. */
  retargetActiveSlot(bodyFacing: number): void {
    this.desiredAngle =
      bodyFacing + sectorSlotRestRelative(this.activeSectorSlot);
  }

  /**
   * Курсор выбирает один из трёх слотов; desired — фиксированная точка слота.
   * Сам клинок доезжает туда через follow (тяжесть), не липнет к мыши внутри слота.
   */
  aimToward(
    targetX: number,
    targetY: number,
    ownerX: number,
    ownerY: number,
    bodyFacing: number,
  ): void {
    const dx = targetX - ownerX;
    const dy = targetY - ownerY;
    if (dx === 0 && dy === 0) {
      return;
    }

    const relative = wrapAngle(Math.atan2(dy, dx) - bodyFacing);
    this.activeSectorSlot = relativeAngleToSectorSlot(relative);
    this.desiredAngle =
      bodyFacing + sectorSlotRestRelative(this.activeSectorSlot);
  }

  /**
   * Догонять desired с ограниченной угловой скоростью, затем зажать в сектор.
   * turnSpeed — опционально быстрее обычной тяжести (парирование).
   */
  follow(
    deltaSeconds: number,
    bodyFacing: number,
    turnSpeed: number = SWORD_TURN_SPEED,
  ): void {
    const delta = wrapAngle(this.desiredAngle - this.angle);
    const maxStep = turnSpeed * deltaSeconds;
    if (Math.abs(delta) <= maxStep) {
      this.angle = this.desiredAngle;
    } else {
      this.angle += Math.sign(delta) * maxStep;
    }
    this.clampToSector(bodyFacing);
  }

  clampToSector(bodyFacing: number): void {
    const relative = clampAngle(
      wrapAngle(this.angle - bodyFacing),
      -SWORD_SECTOR_HALF_ANGLE,
      SWORD_SECTOR_HALF_ANGLE,
    );
    this.angle = bodyFacing + relative;
  }

  /** Зона урона всегда полной досягаемости — совпадает с маркером (с тем же боковым сдвигом). */
  getDamageBox(ownerX: number, ownerY: number): Obb {
    const dirX = Math.cos(this.angle);
    const dirY = Math.sin(this.angle);
    // Перпендикуляр к клинку = локальный +Y меча.
    const sideX = -dirY * SWORD_LATERAL_OFFSET;
    const sideY = dirX * SWORD_LATERAL_OFFSET;
    const centerDist = BODY_FRONT + SWORD_GAP + SWORD_DAMAGE_LENGTH / 2;
    return {
      x: ownerX + dirX * centerDist + sideX,
      y: ownerY + dirY * centerDist + sideY,
      halfWidth: SWORD_DAMAGE_LENGTH / 2,
      halfHeight: SWORD_THICKNESS / 2,
      angle: this.angle,
    };
  }
}
