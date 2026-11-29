import type Phaser from 'phaser';
import { BODY_DEPTH, BODY_SHOULDER_WIDTH } from '../simulation/heroLayout';

/** Картинка врага. Пока только корпус-плечи из снимка. */
export class EnemyView {
  private readonly root: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene) {
    const body = scene.add.rectangle(
      0,
      0,
      BODY_DEPTH,
      BODY_SHOULDER_WIDTH,
      0x8b3a3a,
    );
    this.root = scene.add.container(0, 0, [body]);
    // Пока смотрит влево (−X), навстречу герою справа от него.
    this.root.setRotation(Math.PI);
  }

  sync(enemy: { readonly x: number; readonly y: number }): void {
    this.root.setPosition(enemy.x, enemy.y);
  }
}
