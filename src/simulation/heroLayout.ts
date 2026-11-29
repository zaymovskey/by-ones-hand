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
/** Декоративная голова (вид сверху): чуть впереди центра корпуса. */
export const HEAD_RADIUS = 16;
export const HEAD_FORWARD = BODY_FRONT * 0.15;

/** Зазор от груди до начала клинка — больше = меч явно впереди корпуса. */
export const SWORD_GAP = 34;
export const SWORD_LENGTH = 112;
/** На сколько ударная зона длиннее видимого клинка (носик за остриём). */
export const SWORD_DAMAGE_EXTRA = 58;
export const SWORD_DAMAGE_LENGTH = SWORD_LENGTH + SWORD_DAMAGE_EXTRA;
export const SWORD_THICKNESS = 10;
/** Рукоять в зазоре до клинка (только рендер). */
export const SWORD_HILT_LENGTH = SWORD_GAP - 6;
export const SWORD_HILT_THICKNESS = 9;
/** Гарда у начала клинка: коротко вдоль лезвия, шире поперёк. */
export const SWORD_GUARD_ALONG = 7;
export const SWORD_GUARD_SPAN = 26;
/**
 * Сдвиг клинка вбок (локальный +Y меча).
 * У бойцов лицом к лицу мечи расходятся по разные стороны и не сливаются в одну линию.
 */
export const SWORD_LATERAL_OFFSET = 7;

/** Минимальная длина клинка на замахе (вид сверху: меч «собран»). */
export const SWORD_WINDUP_LENGTH = SWORD_LENGTH * 0.28;
/** Длительности фаз атаки (секунды симуляции). Общие для героя и врага. */
export const ATTACK_WINDUP_SECONDS = 0.45;
/** Короткая активная фаза: клинок вытянут, корпус подаётся вперёд. */
export const ATTACK_STRIKE_SECONDS = 0.14;
export const ATTACK_RECOVERY_SECONDS = 0.55;
/**
 * На сколько корпус подаётся вперёд за фазу удара (вдоль bodyFacing).
 * В замахе и recovery смещения нет.
 */
export const ATTACK_LUNGE_DISTANCE = 52;

/** Пауза AI врага между ударом и сменой слота / между сменой и ударом. */
export const ENEMY_AI_PAUSE_SECONDS = 2;
/**
 * Задержка реакции на замах героя перед «нажатием» парирования.
 * Меньше windup (0.45), иначе AI всегда опаздывает.
 */
export const ENEMY_PARRY_REACTION_SECONDS = 0.22;
/** Скорость врага (чуть медленнее героя ~200). */
export const ENEMY_MOVE_SPEED = 155;
/**
 * Дистанция центр–центр. Дальше стойки — выпад на ударе сам добирает.
 * Запас под боковой слот остаётся за счёт ATTACK_LUNGE_DISTANCE.
 */
export const ENEMY_IDEAL_RANGE = 235;
/** Мёртвая зона вокруг ideal — чтобы не дёргаться на границе. */
export const ENEMY_RANGE_SLACK = 22;

/** От центра тела до кончика красной зоны — радиус сектора досягаемости. */
export const SWORD_REACH_RADIUS = BODY_FRONT + SWORD_GAP + SWORD_DAMAGE_LENGTH;

/** Полсектора: меч в пределах ±22.5° от направления корпуса. */
export const SWORD_SECTOR_HALF_ANGLE = Math.PI / 8;

/**
 * Макс. скорость поворота меча (рад/с).
 * Меньше — тяжелее / дольше догоняет курсор; больше — резче.
 */
export const SWORD_TURN_SPEED = 2.5;
/** Парирование: как долго держим «линию отбива» и как быстро меч туда доезжает. */
export const PARRY_GUARD_SECONDS = 0.4;
export const PARRY_TURN_SPEED = 14;

/** Очки здоровья бойца и урон одного попадания. */
export const FIGHTER_MAX_HEALTH = 3;
export const ATTACK_DAMAGE = 1;

/** Двуручный хват: длины звеньев руки (вид сверху). */
export const ARM_UPPER_LENGTH = 44;
export const ARM_FOREARM_LENGTH = 42;
export const ARM_THICKNESS = 12;
/** Плечи относительно центра корпуса (локально +X вперёд). */
export const SHOULDER_FORWARD = BODY_FRONT * 0.35;
export const SHOULDER_SIDE = BODY_SHOULDER_WIDTH * 0.34;
/**
 * Два хвата на клинке (локальный +X меча).
 * Левая — ближе к телу, правая — дальше по лезвию.
 * Chamber / rest / extended — руки едут вместе с длиной клинка в атаке.
 */
export const SWORD_GRIP_REAR = BODY_FRONT + SWORD_GAP + 6;
export const SWORD_GRIP_FRONT = BODY_FRONT + SWORD_GAP + 22;
/** Замах: кисти у груди, меч «собран». */
export const SWORD_GRIP_REAR_CHAMBER = BODY_FRONT + 4;
export const SWORD_GRIP_FRONT_CHAMBER = BODY_FRONT + 18;
/** Выпад: кисти вынесены вперёд по клинку. */
export const SWORD_GRIP_REAR_EXTENDED = BODY_FRONT + SWORD_GAP + 20;
export const SWORD_GRIP_FRONT_EXTENDED = BODY_FRONT + SWORD_GAP + 48;
