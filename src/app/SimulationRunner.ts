import type { Simulation } from '../simulation/Simulation';

/** Длина одного шага правил мира. Всегда одинаковая, не зависит от FPS. */
const STEP_SECONDS = 1 / 60;

/** Потолок на один кадр: после паузы вкладки не гоняем десятки step подряд. */
const MAX_FRAME_SECONDS = 0.1;

/**
 * Только метроном: кадр экрана → порции step по STEP_SECONDS.
 * Ввод и смена дуэли сюда не входят.
 */
export class SimulationRunner {
  /** Копилка непрокрученного времени (в секундах). */
  private accumulator = 0;

  reset(): void {
    this.accumulator = 0;
  }

  tick(simulation: Simulation, frameSeconds: number): void {
    this.accumulator += Math.min(Math.max(frameSeconds, 0), MAX_FRAME_SECONDS);

    while (this.accumulator >= STEP_SECONDS) {
      simulation.step(STEP_SECONDS);
      this.accumulator -= STEP_SECONDS;
    }

    simulation.applyCursor();
  }
}
