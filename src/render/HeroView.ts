import type Phaser from 'phaser';
import { FighterView } from './FighterView';

/** Картинка героя — тот же боец, светлый корпус. */
export class HeroView extends FighterView {
  constructor(scene: Phaser.Scene) {
    super(scene, 0xc4c8cc, { showSector: false, showReach: false });
  }
}
