import Phaser from "phaser";
import type {
  CursorCommand,
  MoveCommand,
  SimulationSnapshot,
} from "../simulation/Simulation";
import { HeroView } from "./HeroView";
import { EnemyView } from "./EnemyView";

/** Обновить мир за кадр: время + движение + курсор → снимок. */
export type UpdateWorld = (
  frameSeconds: number,
  move: MoveCommand,
  cursor: CursorCommand,
  attack: boolean,
  parry: boolean,
) => SimulationSnapshot;

/** Только представление. Сцена не владеет и не меняет состояние симуляции. */
export class StarterScene extends Phaser.Scene {
  private readonly updateWorld: UpdateWorld;
  private heroView!: HeroView;
  private enemyView!: EnemyView;
  private wasd!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };

  private wasLeftDown = false;
  private wasRightDown = false;

  constructor(updateWorld: UpdateWorld) {
    super({ key: "StarterScene" });
    this.updateWorld = updateWorld;
  }

  // Phaser вызывает этот метод один раз при создании сцены.
  create(): void {
    this.cameras.main.setBackgroundColor("#151719");
    this.input.mouse?.disableContextMenu();

    this.wasd = this.input.keyboard!.addKeys("W,A,S,D") as typeof this.wasd;

    this.heroView = new HeroView(this);
    this.enemyView = new EnemyView(this);
    this.cameras.main.centerOn(0, 0);
  }

  // Phaser вызывает этот метод каждый кадр.
  update(_time: number, deltaMilliseconds: number): void {
    let heroX = 0;
    let heroY = 0;
    if (this.wasd.D.isDown) heroX += 1;
    if (this.wasd.A.isDown) heroX -= 1;
    if (this.wasd.S.isDown) heroY += 1;
    if (this.wasd.W.isDown) heroY -= 1;
    const heroMove: MoveCommand = { x: heroX, y: heroY };

    // Перевод координат курсора из экранных в мировые.
    const pointer = this.input.activePointer;
    pointer.updateWorldPoint(this.cameras.main);
    const cursor: CursorCommand = {
      x: pointer.worldX,
      y: pointer.worldY,
    };

    const leftDown = pointer.leftButtonDown();
    const attack = leftDown && !this.wasLeftDown;
    this.wasLeftDown = leftDown;

    const rightDown = pointer.rightButtonDown();
    const parry = rightDown && !this.wasRightDown;
    this.wasRightDown = rightDown;

    const deltaSeconds = deltaMilliseconds / 1000;

    const snapshot = this.updateWorld(
      deltaSeconds,
      heroMove,
      cursor,
      attack,
      parry,
    );
    this.renderSnapshot(snapshot);
  }

  private renderSnapshot(snapshot: SimulationSnapshot): void {
    this.heroView.sync(snapshot.hero);
    this.enemyView.sync(snapshot.enemy);
  }
}
