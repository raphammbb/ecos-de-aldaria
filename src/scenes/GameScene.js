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
    this.sfx = new SoundManager(this);

    this.physics.add.collider(this.player.sprite, this.world.groundGroup);
    this.physics.add.collider(this.player.sprite, this.world.platformGroup);
    this.physics.add.collider(this.world.enemyPatrolGroup, this.world.groundGroup);
    this.physics.add.overlap(this.player.sprite, this.world.fragmentGroup, (_p, frag) => {
      const color = frag.tintTopLeft;
      this.burst(frag.x, frag.y, color, 10);
      frag.destroy();
      this.hud.addFragment();
      this.sfx.collect();
    });
    this.physics.add.overlap(this.player.sprite, this.world.enemyGroup, (playerSprite, enemySprite) => {
      this._onPlayerEnemyOverlap(playerSprite, enemySprite);
    });
    this.physics.add.overlap(this.player.sprite, this.world.powerUpGroup, (_p, puSprite) => {
      const powerUp = puSprite.powerUpRef;
      if (!powerUp) return;
      this.burst(puSprite.x, puSprite.y, puSprite.tintTopLeft, 20);
      this.player.unlockAbility(powerUp.ability);
      this.hud.announce(powerUp.name);
      this.sfx.unlockAbility();
      powerUp.collect();
    });

    this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12);
    this.cameras.main.setDeadzone(80, 100);

    this.hud = new HUD(this);
    this.touchControls = new TouchControls(this, this.player);

    this.physics.world.gravity.y = PLAYER.GRAVITY;
  }

  // rajada de partículas rápida e auto-destrutiva — usada em coleta,
  // pulo, aterrissagem, stomp e desbloqueio de habilidade
  burst(x, y, color, count = 8) {
    const emitter = this.add.particles(x, y, 'particle', {
      speed: { min: 60, max: 160 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.9, end: 0 },
      lifespan: { min: 250, max: 450 },
      tint: color,
      quantity: count,
      emitting: false,
    });
    emitter.explode(count);
    this.time.delayedCall(500, () => emitter.destroy());
  }

  _onPlayerEnemyOverlap(playerSprite, enemySprite) {
    const enemy = enemySprite.enemyRef;
    if (!enemy || !enemy.alive) return;
    const stomping = playerSprite.body.velocity.y > 0 && playerSprite.y < enemySprite.y - 6;
    if (stomping) {
      this.burst(enemySprite.x, enemySprite.y, enemySprite.tintTopLeft, 12);
      this.sfx.stomp();
      enemy.defeat();
      playerSprite.setVelocityY(-ENEMY.STOMP_BOUNCE_VELOCITY);
    } else {
      this.sfx.hurt();
      this.player.takeDamage(this.time.now);
    }
  }

  onPlayerDied() {
    this.player.lives = ENEMY.MAX_LIVES;
    this.player.invulnerableUntil = this.time.now + ENEMY.DAMAGE_INVULN_MS;
    this.player.sprite.setPosition(0, (BASE_GROUND_ROW - 3) * TILE);
    this.player.sprite.setVelocity(0, 0);
  }

  _buildParallax() {
    const cam = this.cameras.main;
    const w = 800;
    this.farLayer = this.add.tileSprite(0, cam.height - 400, cam.width + w, 400, 'hills-far')
      .setOrigin(0, 0).setScrollFactor(0.25, 0).setDepth(-20);
    this.nearLayer = this.add.tileSprite(0, cam.height - 340, cam.width + w, 400, 'hills-near')
      .setOrigin(0, 0).setScrollFactor(0.55, 0).setDepth(-10);
  }

  _updateAtmosphere() {
    const chunkFloat = this.player.x / CHUNK_WIDTH;
    const skyColor = BiomeManager.colorAt(chunkFloat, 'skyTop');
    const hillFarColor = BiomeManager.colorAt(chunkFloat, 'hillFar');
    const hillNearColor = BiomeManager.colorAt(chunkFloat, 'hillNear');
    this.cameras.main.setBackgroundColor(skyColor);
    this.farLayer.setTint(hillFarColor);
    this.nearLayer.setTint(hillNearColor);
    this.sfx.updateAmbient(BiomeManager.numberAt(chunkFloat, 'baseFreq'));
  }

  update(time, delta) {
    this.player.update(time, delta);
    this.world.update(this.player.x);
    this.world.updateEnemies(time);
    this.hud.updateDistance(this.player.x);
    this.hud.updateLives(this.player.lives);
    this._updateAtmosphere();

    // camada de parallax acompanha a câmera horizontalmente
    const cam = this.cameras.main;
    this.farLayer.tilePositionX = cam.scrollX * 0.25;
    this.nearLayer.tilePositionX = cam.scrollX * 0.55;
    this.farLayer.x = cam.scrollX;
    this.nearLayer.x = cam.scrollX;

    // cair num buraco custa uma vida (senão não haveria motivo pra evitá-los)
    if (this.player.y > (BASE_GROUND_ROW + GROUND_DEPTH_TILES + 6) * TILE) {
      this.player.takeDamage(time);
      if (this.player.lives > 0) {
        this.player.sprite.setPosition(this.player.x, (BASE_GROUND_ROW - 3) * TILE);
        this.player.sprite.setVelocity(0, 0);
      }
    }
  }
}
