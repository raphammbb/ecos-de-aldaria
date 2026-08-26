// Gerencia quais chunks existem "de verdade" (com sprites/física) no momento.
// Só o que está perto do jogador é instanciado — o resto é só matemática.
class World {
  constructor(scene) {
    this.scene = scene;
    this.loadedChunks = new Map(); // chunkIndex -> { data, objects }
    this.TERRAIN_BOTTOM_Y = (BASE_GROUND_ROW + GROUND_DEPTH_TILES + 3) * TILE;
    this.GRASS_THICKNESS = 14;
    this.groundGroup = scene.physics.add.staticGroup();
    this.platformGroup = scene.physics.add.staticGroup();
    this.fragmentGroup = scene.physics.add.staticGroup();
    this.enemyGroup = scene.physics.add.group(); // todos os inimigos — usado no overlap com o jogador
    this.enemyPatrolGroup = scene.physics.add.group(); // só os terrestres — colidem com o chão
    this.enemies = []; // lista plana de instâncias Enemy vivas, pra chamar update() nelas
  }

  chunkIndexAt(worldX) {
    return Math.floor(worldX / CHUNK_WIDTH);
  }

  update(playerWorldX) {
    const currentChunk = this.chunkIndexAt(playerWorldX);
    const minChunk = currentChunk - WORLD.UNLOAD_BEHIND_CHUNKS;
    const maxChunk = currentChunk + WORLD.LOAD_AHEAD_CHUNKS;

    for (let c = minChunk; c <= maxChunk; c++) {
      if (c < 0) continue;
      if (!this.loadedChunks.has(c)) this.loadChunk(c);
    }

    for (const c of [...this.loadedChunks.keys()]) {
      if (c < minChunk || c > maxChunk) this.unloadChunk(c);
    }
  }

  loadChunk(chunkIndex) {
    const data = ChunkGenerator.generate(chunkIndex);
    const objects = { ground: [], platforms: [], fragments: [], enemies: [], terrainGraphics: [] };

    const grassColor = BiomeManager.colorAt(chunkIndex, 'grass');
    const dirtColor = BiomeManager.colorAt(chunkIndex, 'dirt');
    const platformColor = BiomeManager.colorAt(chunkIndex, 'grassDark');
    const fragmentColor = BiomeManager.colorAt(chunkIndex, 'fragment');
    const enemyColor = BiomeManager.colorAt(chunkIndex, 'enemyColor');

    // colisão continua em blocos AABB (Arcade Physics), mas ficam invisíveis —
    // quem aparece na tela é a silhueta orgânica desenhada em _drawTerrainRun
    for (let t = 0; t < CHUNK_TILES; t++) {
      if (data.gaps.has(t)) continue;
      const tileX = data.startTile + t;
      const groundRow = data.heights[t];
      for (let d = 0; d < GROUND_DEPTH_TILES; d++) {
        const row = groundRow + d;
        const block = this.groundGroup.create(
          tileX * TILE + TILE / 2,
          row * TILE + TILE / 2,
          'tile-grass'
        );
        block.setVisible(false);
        block.refreshBody();
        objects.ground.push(block);
      }
    }

    for (const run of data.runs) {
      objects.terrainGraphics.push(this._drawTerrainRun(data, run, grassColor, dirtColor));
    }

    for (const p of data.platforms) {
      const plat = this.platformGroup.create(
        p.tileX * TILE + TILE / 2,
        p.tileY * TILE + TILE / 2,
        'tile-platform'
      );
      plat.setTint(platformColor);
      plat.refreshBody();
      objects.platforms.push(plat);
    }

    for (const f of data.fragments) {
      const frag = this.fragmentGroup.create(
        f.tileX * TILE + TILE / 2,
        f.tileY * TILE + TILE / 2,
        'fragment'
      );
      frag.setTint(fragmentColor);
      frag.refreshBody();
      this.scene.tweens.add({
        targets: frag,
        y: frag.y - 8,
        duration: 900 + Math.random() * 300,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      objects.fragments.push(frag);
    }

    for (const e of data.enemies) {
      const isPatrol = e.type === 'patrol';
      const enemy = new Enemy(this.scene, {
        type: e.type,
        x: e.tileX * TILE + TILE / 2,
        y: e.tileY * TILE + TILE / 2,
        tintColor: enemyColor,
        minX: isPatrol ? e.minTileX * TILE : undefined,
        maxX: isPatrol ? e.maxTileX * TILE + TILE : undefined,
      });
      this.enemyGroup.add(enemy.sprite);
      if (isPatrol) this.enemyPatrolGroup.add(enemy.sprite);
      this.enemies.push(enemy);
      objects.enemies.push(enemy);
    }

    this.loadedChunks.set(chunkIndex, { data, objects });
  }

  // desenha o terreno de um segmento contínuo de chão como uma silhueta
  // orgânica (curva Catmull-Rom pelos pontos de altura), em vez da escada de
  // blocos quadrados — a colisão real continua sendo os blocos invisíveis
  _drawTerrainRun(data, run, grassColor, dirtColor) {
    const topPoints = [];
    for (let t = run.start; t < run.start + run.len; t++) {
      const x = (data.startTile + t) * TILE + TILE / 2;
      const y = data.heights[t] * TILE;
      topPoints.push(new Phaser.Math.Vector2(x, y));
    }
    if (topPoints.length < 2) topPoints.push(topPoints[0].clone());

    const spline = new Phaser.Curves.Spline(topPoints);
    const curve = spline.getPoints(topPoints.length * 8);
    const bottomY = this.TERRAIN_BOTTOM_Y;

    const g = this.scene.add.graphics().setDepth(-1);

    // corpo de terra: da curva de topo até uma base reta e profunda
    g.fillStyle(dirtColor, 1);
    g.beginPath();
    g.moveTo(curve[0].x, curve[0].y);
    for (const p of curve) g.lineTo(p.x, p.y);
    g.lineTo(curve[curve.length - 1].x, bottomY);
    g.lineTo(curve[0].x, bottomY);
    g.closePath();
    g.fillPath();

    // faixa de grama por cima, acompanhando a mesma curva (espessura constante)
    g.fillStyle(grassColor, 1);
    g.beginPath();
    g.moveTo(curve[0].x, curve[0].y);
    for (const p of curve) g.lineTo(p.x, p.y);
    for (let i = curve.length - 1; i >= 0; i--) g.lineTo(curve[i].x, curve[i].y + this.GRASS_THICKNESS);
    g.closePath();
    g.fillPath();

    g.lineStyle(2, COLORS.OUTLINE, 0.35);
    g.strokePoints(curve, false);

    return g;
  }

  unloadChunk(chunkIndex) {
    const entry = this.loadedChunks.get(chunkIndex);
    if (!entry) return;
    for (const obj of [...entry.objects.ground, ...entry.objects.platforms, ...entry.objects.fragments, ...entry.objects.terrainGraphics]) {
      obj.destroy();
    }
    for (const enemy of entry.objects.enemies) {
      enemy.destroy();
      this.enemies.splice(this.enemies.indexOf(enemy), 1);
    }
    this.loadedChunks.delete(chunkIndex);
  }

  updateEnemies(time) {
    for (const enemy of this.enemies) enemy.update(time);
  }
}
