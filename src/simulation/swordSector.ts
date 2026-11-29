import { clampAngle } from './angles';
import { SWORD_SECTOR_HALF_ANGLE } from './heroLayout';

/** Три читаемых стойки меча внутри полного сектора. */
export const SWORD_SECTOR_SLOT_COUNT = 3;

export function sectorSlotWidth(): number {
  return (SWORD_SECTOR_HALF_ANGLE * 2) / SWORD_SECTOR_SLOT_COUNT;
}

/** Относительный угол курсора → индекс слота 0 (лево) / 1 (центр) / 2 (право). */
export function relativeAngleToSectorSlot(relativeAngle: number): number {
  const start = -SWORD_SECTOR_HALF_ANGLE;
  const width = sectorSlotWidth();
  const clamped = clampAngle(relativeAngle, start, SWORD_SECTOR_HALF_ANGLE);
  const index = Math.floor((clamped - start) / width);
  return Math.min(SWORD_SECTOR_SLOT_COUNT - 1, Math.max(0, index));
}

/** Фиксированная точка упора меча в центре слота (относительно корпуса). */
export function sectorSlotRestRelative(slotIndex: number): number {
  const start = -SWORD_SECTOR_HALF_ANGLE;
  const width = sectorSlotWidth();
  const index = Math.min(
    SWORD_SECTOR_SLOT_COUNT - 1,
    Math.max(0, slotIndex),
  );
  return start + width * (index + 0.5);
}
