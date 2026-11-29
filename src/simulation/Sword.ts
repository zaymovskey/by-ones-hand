import { clampAngle, wrapAngle } from './angles';
import type { Obb } from './collision';
import {
  BODY_FRONT,
  SWORD_DAMAGE_LENGTH,
  SWORD_GAP,
  SWORD_LENGTH,
  SWORD_SECTOR_HALF_ANGLE,
  SWORD_THICKNESS,
  SWORD_TURN_SPEED,
} from './heroLayout';

/**
 * Двуручный меч в симуляции: угол, длина, сектор относительно корпуса.
 * Кто крутит меч (игрок / AI / «заморожен вперёд») — решает владелец.
 */
export class Sword {
  /** Абсолютный угол в мире (радианы). */
  private angle: number;
  /** Куда хотим смотреть; angle догоняет с тяжестью. */
  private desiredAngle: number;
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

  setLength(length: number): void {
    this.length = length;
  }

  /** Жёстко выставить клинок прямо вперёд корпуса (пока так у врага). */
  alignForward(bodyFacing: number): void {
    this.angle = bodyFacing;
    this.desiredAngle = bodyFacing;
  }

  /** Запомнить желаемый угол по мировой точке (в пределах сектора корпуса). */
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

    const desired = Math.atan2(dy, dx);
    const relative = clampAngle(
      wrapAngle(desired - bodyFacing),
      -SWORD_SECTOR_HALF_ANGLE,
      SWORD_SECTOR_HALF_ANGLE,
    );
    this.desiredAngle = bodyFacing + relative;
  }

  /** Догонять desired с ограниченной угловой скоростью, затем зажать в сектор. */
  follow(deltaSeconds: number, bodyFacing: number): void {
    const delta = wrapAngle(this.desiredAngle - this.angle);
    const maxStep = SWORD_TURN_SPEED * deltaSeconds;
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

  /** Зона урона всегда полной досягаемости — совпадает с красным маркером. */
  getDamageBox(ownerX: number, ownerY: number): Obb {
    const dirX = Math.cos(this.angle);
    const dirY = Math.sin(this.angle);
    const centerDist = BODY_FRONT + SWORD_GAP + SWORD_DAMAGE_LENGTH / 2;
    return {
      x: ownerX + dirX * centerDist,
      y: ownerY + dirY * centerDist,
      halfWidth: SWORD_DAMAGE_LENGTH / 2,
      halfHeight: SWORD_THICKNESS / 2,
      angle: this.angle,
    };
  }
}
