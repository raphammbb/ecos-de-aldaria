// Cena principal: monta o mundo, o Pino, a câmera, o HUD e o loop de jogo
class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    this.cameras.main.setBackgroundColor(COLORS.SKY_TOP);
    this._buildParallax();

    this.world = new World(this);
    this.world.update(0);

    this.player = new Player(this, 0, (BASE_GROUND_ROW - 3) * TILE);

    this.physics.add.collider(this.player.sprite, this.world.groundGroup);
    this.physics.add.collider(this.player.sprite, this.world.platformGroup);
    this.physics.add.overlap(this.player.sprite, this.world.fragmentGroup, (_p, frag) => {
      frag.destroy();
      this.hud.addFragment();
    });

    this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12);
    this.cameras.main.setDeadzone(80, 100);

    this.hud = new HUD(this);
    this.touchControls = new TouchControls(this, this.player);

    this.physics.world.gravity.y = PLAYER.GRAVITY;
  }

  _buildParallax() {
    const cam = this.cameras.main;
    const w = 800;
    const farG = this.add.graphics();
    farG.fillStyle(COLORS.HILL_FAR, 1);
    farG.beginPath();
    farG.moveTo(0, 220);
    for (let x = 0; x <= w; x += 40) {
      farG.lineTo(x, 220 - Math.sin(x * 0.02) * 30 - 20);
    }
    farG.lineTo(w, 400);
    farG.lineTo(0, 400);
    farG.closePath();
    farG.fillPath();
    farG.generateTexture('hills-far', w, 400);
    farG.destroy();

    const nearG = this.add.graphics();
    nearG.fillStyle(COLORS.HILL_NEAR, 1);
    nearG.beginPath();
    nearG.moveTo(0, 260);
    for (let x = 0; x <= w; x += 30) {
      nearG.lineTo(x, 260 - Math.sin(x * 0.035 + 2) * 40 - 10);
    }
    nearG.lineTo(w, 400);
    nearG.lineTo(0, 400);
    nearG.closePath();
    nearG.fillPath();
    nearG.generateTexture('hills-near', w, 400);
    nearG.destroy();

    this.farLayer = this.add.tileSprite(0, cam.height - 400, cam.width + w, 400, 'hills-far')
      .setOrigin(0, 0).setScrollFactor(0.25, 0).setDepth(-20);
    this.nearLayer = this.add.tileSprite(0, cam.height - 340, cam.width + w, 400, 'hills-near')
      .setOrigin(0, 0).setScrollFactor(0.55, 0).setDepth(-10);
  }

  update(time, delta) {
    this.player.update(time, delta);
    this.world.update(this.player.x);
    this.hud.updateDistance(this.player.x);

    // camada de parallax acompanha a câmera horizontalmente
    const cam = this.cameras.main;
    this.farLayer.tilePositionX = cam.scrollX * 0.25;
    this.nearLayer.tilePositionX = cam.scrollX * 0.55;
    this.farLayer.x = cam.scrollX;
    this.nearLayer.x = cam.scrollX;

    // reset simples se o jogador cair no vazio (buraco muito fundo)
    if (this.player.y > (BASE_GROUND_ROW + GROUND_DEPTH_TILES + 6) * TILE) {
      this.player.sprite.setPosition(this.player.x, (BASE_GROUND_ROW - 3) * TILE);
      this.player.sprite.setVelocity(0, 0);
    }
  }
}
