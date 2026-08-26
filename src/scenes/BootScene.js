// Gera todas as texturas do jogo via Graphics (nenhum arquivo de imagem externo).
// Texturas de mundo (tiles, colinas, fragmento) são neutras/brancas de propósito —
// a cor real de cada bioma é aplicada depois via setTint(), o que permite
// misturar/transicionar cores sem precisar gerar uma textura por bioma.
class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    // 'tile-grass'/'tile-dirt' só servem de corpo de colisão invisível agora —
    // o visual do terreno é a silhueta orgânica desenhada em World._drawTerrainRun
    this._buildTileTexture('tile-grass');
    this._buildTileTexture('tile-dirt');
    this._buildPlatformTexture();
    this._buildFragmentTexture();
    this._buildHillTexture('hills-far', 220, 0.02, 30, 20);
    this._buildHillTexture('hills-near', 260, 0.035, 40, 10, 2);
    Player.buildTexture(this);
    Enemy.buildTextures(this);
    PowerUp.buildTexture(this);
    this._buildParticleTexture();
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

  _buildPlatformTexture() {
    // cápsula orgânica flutuante, em vez de um bloco reto — combina com o
    // terreno em curva e ainda deixa claro que é "diferente" do chão normal
    const w = TILE;
    const h = TILE * 0.55;
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(w / 2, h / 2, w, h);
    g.lineStyle(2, COLORS.OUTLINE, 0.4);
    g.strokeEllipse(w / 2, h / 2, w, h);
    g.generateTexture('tile-platform', w, h);
    g.destroy();
  }

  _buildFragmentTexture() {
    // círculo com um núcleo mais claro — como o tint multiplica a cor da
    // textura, a base um pouco mais escura garante que o "brilho" central
    // sobreviva depois de tingido, em vez de virar tudo uma cor plana
    const size = 20;
    const g = this.add.graphics();
    g.fillStyle(0xd0d0d0, 1);
    g.fillCircle(size / 2, size / 2, size / 2);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(size / 2 - 3, size / 2 - 3, 4);
    g.lineStyle(2, COLORS.OUTLINE, 0.5);
    g.strokeCircle(size / 2, size / 2, size / 2 - 1);
    g.generateTexture('fragment', size, size);
    g.destroy();
  }

  _buildParticleTexture() {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(4, 4, 4);
    g.generateTexture('particle', 8, 8);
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
