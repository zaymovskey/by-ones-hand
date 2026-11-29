import {
  Simulation,
  type CursorCommand,
  type MoveCommand,
  type SimulationSnapshot,
} from "../simulation/Simulation";

/** Длина одного шага правил мира. Всегда одинаковая, не зависит от FPS. */
const STEP_SECONDS = 1 / 60;

/** Потолок на один кадр: после паузы вкладки не гоняем десятки step подряд. */
const MAX_FRAME_SECONDS = 0.1;

/**
 * Метроном между Phaser и симуляцией.
 * Кадр экрана бывает разной длины; мир крутим только порциями по STEP_SECONDS.
 */
export class SimulationRunner {
  private simulation = new Simulation();

  /** Копилка непрокрученного времени (в секундах). */
  private accumulator = 0;
  /** После кадра с duelOver на следующем апдейте поднимаем новую дуэль. */
  private pendingReset = false;

  updateWorld(
    frameSeconds: number,
    move: MoveCommand = { x: 0, y: 0 },
    cursor: CursorCommand = { x: 0, y: 0 },
    attack: boolean = false,
    parry: boolean = false,
  ): SimulationSnapshot {
    if (this.pendingReset) {
      this.simulation = new Simulation();
      this.accumulator = 0;
      this.pendingReset = false;
    }

    this.simulation.setMoveCommand(move);
    this.simulation.setCursorCommand(cursor);
    this.simulation.setAttackCommand(attack);
    this.simulation.setParryCommand(parry);

    this.accumulator += Math.min(Math.max(frameSeconds, 0), MAX_FRAME_SECONDS);

    while (this.accumulator >= STEP_SECONDS) {
      this.simulation.step(STEP_SECONDS);
      this.accumulator -= STEP_SECONDS;
    }

    this.simulation.applyCursor();

    const snapshot = this.simulation.getSnapshot();
    if (snapshot.duelOver) {
      // location.reload в Electron режется will-navigate — сбрасываем симуляцию сами.
      this.pendingReset = true;
    }
    return snapshot;
  }
}
