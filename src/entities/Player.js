// Pino — o explorador. Movimento com aceleração/frenagem suave e o combo
// coyote time + jump buffering que faz o pulo de plataforma parecer "justo".
class Player {
  static buildTexture(scene) {
    const w = PLAYER.WIDTH;
    const h = PLAYER.HEIGHT;
    const g = scene.add.graphics();

    g.fillStyle(COLORS.OUTLINE, 1);
    g.fillRoundedRect(0, 0, w, h, 8);

    g.fillStyle(COLORS.PLAYER_BODY, 1);
    g.fillRoundedRect(1, 1, w - 2, h - 2, 7);

    // brilho no topo (a "luz" que o Pino carrega)
    g.fillStyle(COLORS.PLAYER_GLOW, 1);
    g.fillCircle(w / 2, 8, 5);

    // olhinhos
    g.fillStyle(COLORS.OUTLINE, 1);
    g.fillCircle(w / 2 - 5, h / 2 + 2, 2);
    g.fillCircle(w / 2 + 5, h / 2 + 2, 2);

    g.generateTexture('player', w, h);
    g.destroy();
  }

  constructor(scene, x, y) {
    this.scene = scene;
    this.sprite = scene.physics.add.sprite(x, y, 'player');
    this.sprite.setCollideWorldBounds(false);
    this.sprite.setMaxVelocity(PLAYER.MAX_SPEED, 900);
    this.sprite.body.setSize(PLAYER.WIDTH, PLAYER.HEIGHT);

    this.lastGroundedAt = -Infinity;
    this.lastJumpPressedAt = -Infinity;
    this.facing = 1;

    this.lives = ENEMY.MAX_LIVES;
    this.invulnerableUntil = -Infinity;

    this.cursors = scene.input.keyboard.createCursorKeys();
    this.keys = scene.input.keyboard.addKeys('W,A,S,D,SPACE');

    this.touch = { left: false, right: false, jumpPressed: false };
  }

  requestJump() {
    this.lastJumpPressedAt = this.scene.time.now;
  }

  takeDamage(time) {
    if (time < this.invulnerableUntil) return;
    this.lives -= 1;
    this.invulnerableUntil = time + ENEMY.DAMAGE_INVULN_MS;
    this.sprite.setVelocity(-this.facing * ENEMY.KNOCKBACK_X, -ENEMY.KNOCKBACK_Y);
    if (this.lives <= 0 && this.scene.onPlayerDied) this.scene.onPlayerDied();
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }

  update(time, delta) {
    const dt = delta / 1000;
    const body = this.sprite.body;
    const onGround = body.blocked.down || body.touching.down;

    if (onGround) this.lastGroundedAt = time;

    const left = this.cursors.left.isDown || this.keys.A.isDown || this.touch.left;
    const right = this.cursors.right.isDown || this.keys.D.isDown || this.touch.right;
    const jumpKeyDown = this.cursors.up.isDown || this.keys.SPACE.isDown || this.keys.W.isDown;

    if (jumpKeyDown && !this._jumpKeyWasDown) this.requestJump();
    if (this.touch.jumpPressed) {
      this.requestJump();
      this.touch.jumpPressed = false;
    }
    this._jumpKeyWasDown = jumpKeyDown;

    // movimento horizontal com aceleração/frenagem
    const accel = onGround ? PLAYER.ACCEL : PLAYER.AIR_ACCEL;
    let vx = body.velocity.x;
    if (left && !right) {
      vx -= accel * dt;
      this.facing = -1;
    } else if (right && !left) {
      vx += accel * dt;
      this.facing = 1;
    } else if (onGround) {
      const friction = PLAYER.FRICTION * dt;
      if (Math.abs(vx) <= friction) vx = 0;
      else vx -= Math.sign(vx) * friction;
    }
    vx = Phaser.Math.Clamp(vx, -PLAYER.MAX_SPEED, PLAYER.MAX_SPEED);
    body.setVelocityX(vx);
    this.sprite.setFlipX(this.facing < 0);

    // pisca enquanto invulnerável (feedback de "acabei de tomar dano")
    const invulnerable = time < this.invulnerableUntil;
    this.sprite.setAlpha(invulnerable && Math.floor(time / 80) % 2 === 0 ? 0.35 : 1);

    // coyote time + jump buffering
    const withinCoyote = time - this.lastGroundedAt <= PLAYER.COYOTE_MS;
    const withinBuffer = time - this.lastJumpPressedAt <= PLAYER.JUMP_BUFFER_MS;
    if (withinCoyote && withinBuffer) {
      body.setVelocityY(-PLAYER.JUMP_VELOCITY);
      this.lastGroundedAt = -Infinity;
      this.lastJumpPressedAt = -Infinity;
    }
  }
}
