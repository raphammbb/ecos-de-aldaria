// Inimigos: dois arquétipos genéricos reaproveitados por todos os biomas
// (cor e nome mudam conforme o bioma). Regra de ouro: pisar em cima derrota,
// tocar de lado causa dano — leitura instantânea, sem curva de aprendizado.
class Enemy {
  static buildTextures(scene) {
    const gPatrol = scene.add.graphics();
    gPatrol.fillStyle(0xffffff, 1);
    gPatrol.fillRoundedRect(0, 0, 26, 22, 8);
    gPatrol.lineStyle(2, COLORS.OUTLINE, 0.6);
    gPatrol.strokeRoundedRect(0, 0, 26, 22, 8);
    gPatrol.fillStyle(COLORS.OUTLINE, 1);
    gPatrol.fillCircle(8, 10, 2);
    gPatrol.fillCircle(18, 10, 2);
    gPatrol.generateTexture('enemy-patrol', 26, 22);
    gPatrol.destroy();

    const gFlyer = scene.add.graphics();
    gFlyer.fillStyle(0xffffff, 1);
    gFlyer.fillEllipse(13, 9, 26, 18);
    gFlyer.lineStyle(2, COLORS.OUTLINE, 0.6);
    gFlyer.strokeEllipse(13, 9, 26, 18);
    gFlyer.fillStyle(COLORS.OUTLINE, 1);
    gFlyer.fillCircle(9, 8, 2);
    gFlyer.fillCircle(17, 8, 2);
    gFlyer.generateTexture('enemy-flyer', 26, 18);
    gFlyer.destroy();
  }

  constructor(scene, data) {
    this.scene = scene;
    this.type = data.type;
    this.alive = true;

    const texture = data.type === 'patrol' ? 'enemy-patrol' : 'enemy-flyer';
    this.sprite = scene.physics.add.sprite(data.x, data.y, texture);
    this.sprite.setTint(data.tintColor);
    this.sprite.enemyRef = this;

    if (data.type === 'patrol') {
      this.sprite.body.setAllowGravity(true);
      this.minX = data.minX;
      this.maxX = data.maxX;
      this.sprite.setVelocityX(-ENEMY.PATROL_SPEED);
    } else {
      this.sprite.body.setAllowGravity(false);
      this.baseY = data.y;
      this.centerX = data.x;
      this.phase = (data.x * 0.37) % (Math.PI * 2); // determinístico, sem Math.random
    }
  }

  update(time) {
    if (!this.alive) return;
    if (this.type === 'patrol') {
      const body = this.sprite.body;
      if (body.velocity.x < 0 && (body.blocked.left || this.sprite.x <= this.minX)) {
        this.sprite.setVelocityX(ENEMY.PATROL_SPEED);
        this.sprite.setFlipX(true);
      } else if (body.velocity.x > 0 && (body.blocked.right || this.sprite.x >= this.maxX)) {
        this.sprite.setVelocityX(-ENEMY.PATROL_SPEED);
        this.sprite.setFlipX(false);
      }
    } else {
      const t = time / 1000;
      this.sprite.y = this.baseY + Math.sin(t * 2 + this.phase) * (ENEMY.FLYER_RANGE * 0.3);
      this.sprite.x = this.centerX + Math.sin(t * 0.7 + this.phase) * ENEMY.FLYER_RANGE;
    }
  }

  defeat() {
    if (!this.alive) return;
    this.alive = false;
    this.sprite.destroy();
  }

  destroy() {
    this.sprite.destroy();
  }
}
