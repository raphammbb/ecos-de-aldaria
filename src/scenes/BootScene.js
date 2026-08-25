// Gera todas as texturas do jogo via Graphics (nenhum arquivo de imagem externo).
// Texturas de mundo (tiles, colinas, fragmento) são neutras/brancas de propósito —
// a cor real de cada bioma é aplicada depois via setTint(), o que permite
// misturar/transicionar cores sem precisar gerar uma textura por bioma.
class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    this._buildTileTexture('tile-grass');
    this._buildTileTexture('tile-dirt');
    this._buildTileTexture('tile-platform', true);
    this._buildFragmentTexture();
    this._buildHillTexture('hills-far', 220, 0.02, 30, 20);
    this._buildHillTexture('hills-near', 260, 0.035, 40, 10, 2);
    Player.buildTexture(this);
    this.scene.start('Game');
  }

  _buildTileTexture(key, thin = false) {
    const g = this.add.graphics();
    const h = thin ? TILE / 2 : TILE;
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, TILE, h);
    g.lineStyle(1, COLORS.OUTLINE, 0.3);
    g.strokeRect(0, 0, TILE, h);
    g.generateTexture(key, TILE, h);
    g.destroy();
  }

  _buildFragmentTexture() {
    const g = this.add.graphics();
    const size = 20;
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(0, 0, size, size, 5);
    g.lineStyle(2, COLORS.OUTLINE, 0.5);
    g.strokeRoundedRect(0, 0, size, size, 5);
    g.generateTexture('fragment', size, size);
    g.destroy();
  }

  _buildHillTexture(key, baseline, freq, amp, phase, phaseOffset = 0) {
    const w = 800;
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.beginPath();
    g.moveTo(0, baseline);
    for (let x = 0; x <= w; x += 30) {
      g.lineTo(x, baseline - Math.sin(x * freq + phaseOffset) * amp - phase);
    }
    g.lineTo(w, 400);
    g.lineTo(0, 400);
    g.closePath();
    g.fillPath();
    g.generateTexture(key, w, 400);
    g.destroy();
  }
}
