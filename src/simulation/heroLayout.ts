/**
 * Размеры top-down бойца (условные единицы мира).
 * Локально +X = вперёд корпуса: глубина вдоль X, плечи вдоль Y.
 * Красная зона чуть длиннее клинка — «до куда дотягивает удар».
 */
/** Ширина плеч (поперёк взгляда). */
export const BODY_SHOULDER_WIDTH = 68;
/** Толщина корпуса спереди назад. */
export const BODY_DEPTH = 40;
/** От центра до груди/переднего края. */
export const BODY_FRONT = BODY_DEPTH / 2;

export const SWORD_GAP = 6;
export const SWORD_LENGTH = 60;
/** На сколько ударная зона длиннее видимого клинка (носик за остриём). */
export const SWORD_DAMAGE_EXTRA = 32;
export const SWORD_DAMAGE_LENGTH = SWORD_LENGTH + SWORD_DAMAGE_EXTRA;
export const SWORD_THICKNESS = 7;

/** От центра тела до кончика красной зоны — радиус сектора досягаемости. */
export const SWORD_REACH_RADIUS =
  BODY_FRONT + SWORD_GAP + SWORD_DAMAGE_LENGTH;

/** Полсектора: меч в пределах ±90° от направления корпуса. */
export const SWORD_SECTOR_HALF_ANGLE = Math.PI / 2;
