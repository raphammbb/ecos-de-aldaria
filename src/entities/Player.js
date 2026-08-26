// Pino — o explorador. Movimento com aceleração/frenagem suave, coyote time
// + jump buffering, e três habilidades desbloqueáveis via Santuários de Eco:
// pulo duplo, dash aéreo e wall slide/wall jump.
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
    this.jumpsUsed = 0;

    this.lives = ENEMY.MAX_LIVES;
    this.invulnerableUntil = -Infinity;

    // habilidades — carregadas do progresso salvo (Santuários já visitados)
    this.hasDoubleJump = Abilities.has('doubleJump');
    this.hasDash = Abilities.has('dash');
    this.hasWallJump = Abilities.has('wallJump');

    this.isDashing = false;
    this.dashEndAt = -Infinity;
    this.lastDashAt = -Infinity;
    this._wasOnGround = true;

    this.cursors = scene.input.keyboard.createCursorKeys();
    this.keys = scene.input.keyboard.addKeys('W,A,S,D,SPACE,SHIFT');

    this.touch = { left: false, right: false, jumpPressed: false, dashPressed: false };
  }

  requestJump() {
    this.lastJumpPressedAt = this.scene.time.now;
  }

  unlockAbility(ability) {
    if (ability === 'doubleJump') this.hasDoubleJump = true;
    if (ability === 'dash') this.hasDash = true;
    if (ability === 'wallJump') this.hasWallJump = true;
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

    if (onGround) {
      this.lastGroundedAt = time;
      this.jumpsUsed = 0;
      if (!this._wasOnGround) {
        this.scene.burst?.(this.sprite.x, this.sprite.y + PLAYER.HEIGHT / 2, 0xcccccc, 5);
        this.scene.sfx?.landing();
      }
    }
    this._wasOnGround = onGround;

    const left = this.cursors.left.isDown || this.keys.A.isDown || this.touch.left;
    const right = this.cursors.right.isDown || this.keys.D.isDown || this.touch.right;
    const jumpKeyDown = this.cursors.up.isDown || this.keys.SPACE.isDown || this.keys.W.isDown;
    const dashKeyDown = this.keys.SHIFT.isDown;

    const jumpPressedEdge = (jumpKeyDown && !this._jumpKeyWasDown) || this.touch.jumpPressed;
    const dashPressedEdge = (dashKeyDown && !this._dashKeyWasDown) || this.touch.dashPressed;
    if (jumpPressedEdge) this.requestJump();
    this._jumpKeyWasDown = jumpKeyDown;
    this._dashKeyWasDown = dashKeyDown;
    this.touch.jumpPressed = false;
    this.touch.dashPressed = false;

    // dash aéreo: enquanto ativo, ignora aceleração/gravidade normais e
    // segue reto na direção que o Pino está olhando
    if (this.isDashing) {
      if (time >= this.dashEndAt) {
        this.isDashing = false;
        body.setAllowGravity(true);
      } else {
        body.setVelocityX(this.facing * ABILITY.DASH_SPEED);
        body.setVelocityY(0);
        this.sprite.setFlipX(this.facing < 0);
        return;
      }
    }

    const canDash = this.hasDash && !onGround && time - this.lastDashAt >= ABILITY.DASH_COOLDOWN_MS;
    if (dashPressedEdge && canDash) {
      this.isDashing = true;
      this.dashEndAt = time + ABILITY.DASH_DURATION_MS;
      this.lastDashAt = time;
      body.setAllowGravity(false);
      body.setVelocityX(this.facing * ABILITY.DASH_SPEED);
      body.setVelocityY(0);
      this.sprite.setFlipX(this.facing < 0);
      this.scene.burst?.(this.sprite.x, this.sprite.y, 0xe0a8ff, 10);
      this.scene.sfx?.dash();
      return;
    }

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

    // wall slide: encostado numa parede, no ar, caindo — desliza mais devagar
    const touchingWallLeft = body.blocked.left;
    const touchingWallRight = body.blocked.right;
    const wallSliding = this.hasWallJump && !onGround && (touchingWallLeft || touchingWallRight) && body.velocity.y > 0;
    if (wallSliding && body.velocity.y > ABILITY.WALL_SLIDE_MAX_FALL) {
      body.setVelocityY(ABILITY.WALL_SLIDE_MAX_FALL);
    }

    // pisca enquanto invulnerável (feedback de "acabei de tomar dano")
    const invulnerable = time < this.invulnerableUntil;
    this.sprite.setAlpha(invulnerable && Math.floor(time / 80) % 2 === 0 ? 0.35 : 1);

    // coyote time + jump buffering (pulo do chão) — tem prioridade sobre as outras formas de pular
    const withinCoyote = time - this.lastGroundedAt <= PLAYER.COYOTE_MS;
    const withinBuffer = time - this.lastJumpPressedAt <= PLAYER.JUMP_BUFFER_MS;
    if (withinCoyote && withinBuffer) {
      body.setVelocityY(-PLAYER.JUMP_VELOCITY);
      this.lastGroundedAt = -Infinity;
      this.lastJumpPressedAt = -Infinity;
      this.jumpsUsed = 1;
      this.scene.burst?.(this.sprite.x, this.sprite.y + PLAYER.HEIGHT / 2, 0xcccccc, 4);
      this.scene.sfx?.jump();
    } else if (wallSliding && jumpPressedEdge) {
      const wallDir = touchingWallLeft ? 1 : -1;
      body.setVelocityX(wallDir * ABILITY.WALL_JUMP_VELOCITY_X);
      body.setVelocityY(-ABILITY.WALL_JUMP_VELOCITY_Y);
      this.facing = wallDir;
      this.jumpsUsed = 1;
      this.lastJumpPressedAt = -Infinity;
      this.scene.burst?.(this.sprite.x, this.sprite.y, 0x9ff7ff, 8);
      this.scene.sfx?.jump();
    } else if (jumpPressedEdge && !onGround && this.hasDoubleJump && this.jumpsUsed < 2) {
      body.setVelocityY(-ABILITY.DOUBLE_JUMP_VELOCITY);
      this.jumpsUsed = 2;
      this.lastJumpPressedAt = -Infinity;
      this.scene.burst?.(this.sprite.x, this.sprite.y, 0xfff3b0, 8);
      this.scene.sfx?.doubleJump();
    }
  }
}
