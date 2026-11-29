export class Enemy {
  private x = 300;
  private y = -200;

  getSnapshot(): { readonly x: number; readonly y: number } {
    return { x: this.x, y: this.y };
  }
}
