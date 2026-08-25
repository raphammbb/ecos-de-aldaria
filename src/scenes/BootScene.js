// Gera todas as texturas do jogo via Graphics (nenhum arquivo de imagem externo)
class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    this._buildTileTexture('tile-grass', COLORS.GRASS, COLORS.GRASS_DARK);
    this._buildTileTexture('tile-dirt', COLORS.DIRT, COLORS.DIRT_DARK);
    this._buildTileTexture('tile-platform', COLORS.GRASS_DARK, COLORS.DIRT_DARK, true);
    this._buildFragmentTexture();
    Player.buildTexture(this);
    this.scene.start('Game');
  }

  _buildTileTexture(key, top, bottom, thin = false) {
    const g = this.add.graphics();
    const h = thin ? TILE / 2 : TILE;
    g.fillStyle(bottom, 1);
    g.fillRect(0, 0, TILE, h);
    g.fillStyle(top, 1);
    g.fillRect(0, 0, TILE, thin ? h : 6);
    g.lineStyle(1, COLORS.OUTLINE, 0.25);
    g.strokeRect(0, 0, TILE, h);
    g.generateTexture(key, TILE, h);
    g.destroy();
  }

  _buildFragmentTexture() {
    const g = this.add.graphics();
    const size = 20;
    g.fillStyle(COLORS.FRAGMENT, 1);
    g.fillRoundedRect(0, 0, size, size, 5);
    g.lineStyle(2, COLORS.OUTLINE, 0.5);
    g.strokeRoundedRect(0, 0, size, size, 5);
    g.generateTexture('fragment', size, size);
    g.destroy();
  }
}
