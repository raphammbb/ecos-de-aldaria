// Botões virtuais pra jogar no celular/tablet (essencial pro PWA)
class TouchControls {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;

    const cam = scene.cameras.main;
    const btnSize = 64;
    const margin = 24;
    const y = cam.height - margin - btnSize / 2;

    this.leftBtn = this._makeButton(scene, margin + btnSize / 2, y, btnSize, '◀');
    this.rightBtn = this._makeButton(scene, margin * 2 + btnSize * 1.5, y, btnSize, '▶');
    this.dashBtn = this._makeButton(scene, cam.width - margin * 2 - btnSize * 1.5, y, btnSize, '⚡');
    this.jumpBtn = this._makeButton(scene, cam.width - margin - btnSize / 2, y, btnSize, '⤒');

    this.leftBtn.on('pointerdown', () => (player.touch.left = true));
    this.leftBtn.on('pointerup', () => (player.touch.left = false));
    this.leftBtn.on('pointerout', () => (player.touch.left = false));

    this.rightBtn.on('pointerdown', () => (player.touch.right = true));
    this.rightBtn.on('pointerup', () => (player.touch.right = false));
    this.rightBtn.on('pointerout', () => (player.touch.right = false));

    this.jumpBtn.on('pointerdown', () => (player.touch.jumpPressed = true));
    this.dashBtn.on('pointerdown', () => (player.touch.dashPressed = true));
  }

  _makeButton(scene, x, y, size, label) {
    const container = scene.add.container(x, y).setScrollFactor(0).setDepth(1000);
    const circle = scene.add.circle(0, 0, size / 2, 0x000000, 0.35).setStrokeStyle(2, 0xfff3b0, 0.6);
    const text = scene.add.text(0, 0, label, { fontSize: '26px', color: '#fff3b0' }).setOrigin(0.5);
    container.add([circle, text]);
    container.setSize(size, size);
    container.setInteractive(new Phaser.Geom.Circle(0, 0, size / 2), Phaser.Geom.Circle.Contains);
    return container;
  }
}
