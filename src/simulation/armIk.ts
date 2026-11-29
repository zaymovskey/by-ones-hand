import {
  ARM_FOREARM_LENGTH,
  ARM_UPPER_LENGTH,
  SHOULDER_FORWARD,
  SHOULDER_SIDE,
  SWORD_GRIP_FRONT,
  SWORD_GRIP_REAR,
  SWORD_LATERAL_OFFSET,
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

  const cosAtShoulder = (upperLen * upperLen + dist * dist - lowerLen * lowerLen) /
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
): Vec2 {
  const c = Math.cos(relativeSwordAngle);
  const s = Math.sin(relativeSwordAngle);
  const lx = alongBlade;
  const ly = SWORD_LATERAL_OFFSET;
  return {
    x: c * lx - s * ly,
    y: s * lx + c * ly,
  };
}

/**
 * Обе руки тянутся к мечу (двуручный хват на клинке).
 * Меч вправо → обе кисти вправо; локти наружу, без зеркала через корпус.
 */
export function solveTwoHandedSwordArms(relativeSwordAngle: number): {
  readonly left: ArmPose;
  readonly right: ArmPose;
} {
  const leftShoulder = { x: SHOULDER_FORWARD, y: -SHOULDER_SIDE };
  const rightShoulder = { x: SHOULDER_FORWARD, y: SHOULDER_SIDE };
  const rearGrip = swordPointInBodyLocal(relativeSwordAngle, SWORD_GRIP_REAR);
  const frontGrip = swordPointInBodyLocal(relativeSwordAngle, SWORD_GRIP_FRONT);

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
