import {
  Simulation,
  type CursorCommand,
  type MoveCommand,
  type SimulationSnapshot,
} from '../simulation/Simulation';
import { SimulationRunner } from './SimulationRunner';

/**
 * Связка слоёв для одного сеанса дуэли:
 * ввод → симуляция, тики через метроном, снимок для рендера, сброс после боя.
 */
export class GameSession {
  private simulation = new Simulation();
  private readonly clock = new SimulationRunner();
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
      this.clock.reset();
      this.pendingReset = false;
    }

    this.simulation.setMoveCommand(move);
    this.simulation.setCursorCommand(cursor);
    this.simulation.setAttackCommand(attack);
    this.simulation.setParryCommand(parry);

    this.clock.tick(this.simulation, frameSeconds);

    const snapshot = this.simulation.getSnapshot();
    if (snapshot.duelOver) {
      // location.reload в Electron режется will-navigate — сбрасываем симуляцию сами.
      this.pendingReset = true;
    }
    return snapshot;
  }
}
