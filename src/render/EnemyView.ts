import type Phaser from 'phaser';
import { FighterView } from './FighterView';

/** Картинка врага — тот же боец, тёмный корпус. */
export class EnemyView extends FighterView {
  constructor(scene: Phaser.Scene) {
    super(scene, 0x8b3a3a, { showSector: false, showReach: false });
  }
}
