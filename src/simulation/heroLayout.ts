/**
 * Размеры top-down бойца (условные единицы мира).
 * Локально +X = вперёд корпуса: глубина вдоль X, плечи вдоль Y.
 * Красная зона чуть длиннее клинка — «до куда дотягивает удар».
 */
/** Ширина плеч (поперёк взгляда). */
export const BODY_SHOULDER_WIDTH = 118;
/** Толщина корпуса спереди назад (тоньше относительно плеч). */
export const BODY_DEPTH = 38;
/** От центра до груди/переднего края. */
export const BODY_FRONT = BODY_DEPTH / 2;

export const SWORD_GAP = 11;
export const SWORD_LENGTH = 112;
/** На сколько ударная зона длиннее видимого клинка (носик за остриём). */
export const SWORD_DAMAGE_EXTRA = 58;
export const SWORD_DAMAGE_LENGTH = SWORD_LENGTH + SWORD_DAMAGE_EXTRA;
export const SWORD_THICKNESS = 10;

/** Минимальная длина клинка на замахе (вид сверху: меч «собран»). */
export const SWORD_WINDUP_LENGTH = SWORD_LENGTH * 0.28;
/** Длительности фаз атаки (секунды симуляции). Общие для героя и врага. */
export const ATTACK_WINDUP_SECONDS = 0.45;
export const ATTACK_RECOVERY_SECONDS = 0.55;

/** Пауза AI врага между ударом и сменой слота / между сменой и ударом. */
export const ENEMY_AI_PAUSE_SECONDS = 2;

/** От центра тела до кончика красной зоны — радиус сектора досягаемости. */
export const SWORD_REACH_RADIUS = BODY_FRONT + SWORD_GAP + SWORD_DAMAGE_LENGTH;

/** Полсектора: меч в пределах ±22.5° от направления корпуса. */
export const SWORD_SECTOR_HALF_ANGLE = Math.PI / 8;

/**
 * Макс. скорость поворота меча (рад/с).
 * Меньше — тяжелее / дольше догоняет курсор; больше — резче.
 */
export const SWORD_TURN_SPEED = 2.5;

/** Очки здоровья бойца и урон одного попадания. */
export const FIGHTER_MAX_HEALTH = 3;
export const ATTACK_DAMAGE = 1;
