import {
  ARM_FOREARM_LENGTH,
  ARM_UPPER_LENGTH,
  SHOULDER_FORWARD,
  SHOULDER_SIDE,
  SWORD_DAMAGE_LENGTH,
  SWORD_GRIP_FRONT,
  SWORD_GRIP_FRONT_CHAMBER,
  SWORD_GRIP_FRONT_EXTENDED,
  SWORD_GRIP_REAR,
  SWORD_GRIP_REAR_CHAMBER,
  SWORD_GRIP_REAR_EXTENDED,
  SWORD_LATERAL_OFFSET,
  SWORD_LENGTH,
  SWORD_WINDUP_LENGTH,
} from './heroLayout';

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface ArmPose {
  readonly shoulder: Vec2;
  readonly elbow: Vec2;
  readonly hand: Vec2;
}

/**
 * Двузвенный IK: плечо → локоть → кисть на цели.
 * bendSign выбирает, в какую сторону выгнуть локоть (±1).
 */
export function solveTwoBoneIk(
  shoulder: Vec2,
  target: Vec2,
  upperLen: number,
  lowerLen: number,
  bendSign: number,
): ArmPose {
  let dx = target.x - shoulder.x;
  let dy = target.y - shoulder.y;
  let dist = Math.hypot(dx, dy);
  const minReach = Math.abs(upperLen - lowerLen) + 0.01;
  const maxReach = upperLen + lowerLen - 0.01;

  if (dist < 1e-6) {
    dx = 1;
    dy = 0;
    dist = 1e-6;
  }

  let handX = target.x;
  let handY = target.y;
  if (dist > maxReach) {
    const scale = maxReach / dist;
    handX = shoulder.x + dx * scale;
    handY = shoulder.y + dy * scale;
    dx = handX - shoulder.x;
    dy = handY - shoulder.y;
    dist = maxReach;
  } else if (dist < minReach) {
    const scale = minReach / dist;
    handX = shoulder.x + dx * scale;
    handY = shoulder.y + dy * scale;
    dx = handX - shoulder.x;
    dy = handY - shoulder.y;
    dist = minReach;
  }

  const cosAtShoulder =
    (upperLen * upperLen + dist * dist - lowerLen * lowerLen) /
    (2 * upperLen * dist);
  const clamped = Math.min(1, Math.max(-1, cosAtShoulder));
  const offset = Math.acos(clamped);
  const base = Math.atan2(dy, dx);
  const upperAngle = base + Math.sign(bendSign || 1) * offset;

  const elbow = {
    x: shoulder.x + Math.cos(upperAngle) * upperLen,
    y: shoulder.y + Math.sin(upperAngle) * upperLen,
  };

  return {
    shoulder,
    elbow,
    hand: { x: handX, y: handY },
  };
}

/** Точка на мече в локали корпуса: угол меча относительно bodyFacing. */
export function swordPointInBodyLocal(
  relativeSwordAngle: number,
  alongBlade: number,
  lateralOffset: number = SWORD_LATERAL_OFFSET,
): Vec2 {
  const c = Math.cos(relativeSwordAngle);
  const s = Math.sin(relativeSwordAngle);
  const lx = alongBlade;
  const ly = lateralOffset;
  return {
    x: c * lx - s * ly,
    y: s * lx + c * ly,
  };
}

/**
 * Где на клинке кисти: от «собрано у груди» до «выпад вперёд».
 * Тянем от текущей длины меча — та же кривая, что и анимация клинка.
 */
export function gripAlongFromSwordLength(swordLength: number): {
  readonly rear: number;
  readonly front: number;
} {
  if (swordLength <= SWORD_LENGTH) {
    const span = SWORD_LENGTH - SWORD_WINDUP_LENGTH;
    const t = span <= 1e-6 ? 1 : (swordLength - SWORD_WINDUP_LENGTH) / span;
    const u = clamp01(t);
    return {
      rear: lerp(SWORD_GRIP_REAR_CHAMBER, SWORD_GRIP_REAR, u),
      front: lerp(SWORD_GRIP_FRONT_CHAMBER, SWORD_GRIP_FRONT, u),
    };
  }

  const span = SWORD_DAMAGE_LENGTH - SWORD_LENGTH;
  const t = span <= 1e-6 ? 1 : (swordLength - SWORD_LENGTH) / span;
  const u = clamp01(t);
  return {
    rear: lerp(SWORD_GRIP_REAR, SWORD_GRIP_REAR_EXTENDED, u),
    front: lerp(SWORD_GRIP_FRONT, SWORD_GRIP_FRONT_EXTENDED, u),
  };
}

/**
 * Обе руки тянутся к мечу (двуручный хват на клинке).
 * swordLength двигает хваты: замах → к груди, удар → вперёд.
 */
export function solveTwoHandedSwordArms(
  relativeSwordAngle: number,
  swordLength: number = SWORD_LENGTH,
): {
  readonly left: ArmPose;
  readonly right: ArmPose;
} {
  const leftShoulder = { x: SHOULDER_FORWARD, y: -SHOULDER_SIDE };
  const rightShoulder = { x: SHOULDER_FORWARD, y: SHOULDER_SIDE };
  const grips = gripAlongFromSwordLength(swordLength);
  const rearGrip = swordPointInBodyLocal(relativeSwordAngle, grips.rear);
  const frontGrip = swordPointInBodyLocal(relativeSwordAngle, grips.front);

  return {
    left: solveTwoBoneIk(
      leftShoulder,
      rearGrip,
      ARM_UPPER_LENGTH,
      ARM_FOREARM_LENGTH,
      -1,
    ),
    right: solveTwoBoneIk(
      rightShoulder,
      frontGrip,
      ARM_UPPER_LENGTH,
      ARM_FOREARM_LENGTH,
      1,
    ),
  };
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function clamp01(t: number): number {
  return Math.min(1, Math.max(0, t));
}
