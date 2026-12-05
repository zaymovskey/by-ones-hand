import Phaser from "phaser";
import { GameSession } from "./app/GameSession";
import { StarterScene } from "./render/StarterScene";
import "./style.css";

// Корень композиции: сессия (ввод + мир) ↔ адаптер Phaser.
const session = new GameSession();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#151719",
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
  },

  scene: [
    new StarterScene((seconds, move, cursor, attack, parry) =>
      session.updateWorld(seconds, move, cursor, attack, parry),
    ),
  ],
});

if (import.meta.hot) {
  import.meta.hot.dispose(() => game.destroy(true));
}
