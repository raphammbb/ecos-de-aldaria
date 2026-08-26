// Item de habilidade — aparece uma única vez, num Santuário de Eco fixo do
// mundo (não procedural). Some pra sempre depois de coletado (localStorage).
const ABILITY_COLORS = {
  doubleJump: 0xfff3b0,
  wallJump: 0x9ff7ff,
  dash: 0xe0a8ff,
};

class PowerUp {
  static buildTexture(scene) {
    const size = 30;
    const g = scene.add.graphics();
    g.fillStyle(0xd0d0d0, 1);
    // losango — visualmente diferente do círculo de fragmento comum, pra
    // deixar claro que isso é algo especial/único
    g.fillPoints([
      { x: size / 2, y: 0 }, { x: size, y: size / 2 },
      { x: size / 2, y: size }, { x: 0, y: size / 2 },
    ], true);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(size / 2, size / 2, 6);
    g.lineStyle(2, COLORS.OUTLINE, 0.6);
    g.strokePoints([
      { x: size / 2, y: 0 }, { x: size, y: size / 2 },
      { x: size / 2, y: size }, { x: 0, y: size / 2 },
    ], true);
    g.generateTexture('powerup', size, size);
    g.destroy();
  }

  constructor(scene, landmark, x, y) {
    this.scene = scene;
    this.ability = landmark.ability;
    this.name = landmark.name;
    // sprite dinâmico (sem gravidade) em vez de estático, pra o corpo físico
    // acompanhar o tween de flutuação sem precisar de refreshBody() manual
    this.sprite = scene.physics.add.sprite(x, y, 'powerup');
    this.sprite.body.setAllowGravity(false);
    this.sprite.body.setImmovable(true);
    this.sprite.setTint(ABILITY_COLORS[this.ability]);
    this.sprite.powerUpRef = this;
    scene.tweens.add({
      targets: this.sprite,
      y: y - 10,
      angle: 180,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  collect() {
    Abilities.unlock(this.ability);
    this.sprite.destroy();
  }
}
