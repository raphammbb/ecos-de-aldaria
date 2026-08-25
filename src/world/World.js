// Gerencia quais chunks existem "de verdade" (com sprites/física) no momento.
// Só o que está perto do jogador é instanciado — o resto é só matemática.
class World {
  constructor(scene) {
    this.scene = scene;
    this.loadedChunks = new Map(); // chunkIndex -> { data, groundGroup, fragmentGroup, platformGroup }
    this.groundGroup = scene.physics.add.staticGroup();
    this.platformGroup = scene.physics.add.staticGroup();
    this.fragmentGroup = scene.physics.add.staticGroup();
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
    const objects = { ground: [], platforms: [], fragments: [] };

    const grassColor = BiomeManager.colorAt(chunkIndex, 'grass');
    const dirtColor = BiomeManager.colorAt(chunkIndex, 'dirt');
    const platformColor = BiomeManager.colorAt(chunkIndex, 'grassDark');
    const fragmentColor = BiomeManager.colorAt(chunkIndex, 'fragment');

    for (let t = 0; t < CHUNK_TILES; t++) {
      if (data.gaps.has(t)) continue;
      const tileX = data.startTile + t;
      const groundRow = data.heights[t];
      for (let d = 0; d < GROUND_DEPTH_TILES; d++) {
        const row = groundRow + d;
        const texture = d === 0 ? 'tile-grass' : 'tile-dirt';
        const block = this.groundGroup.create(
          tileX * TILE + TILE / 2,
          row * TILE + TILE / 2,
          texture
        );
        block.setTint(d === 0 ? grassColor : dirtColor);
        block.refreshBody();
        objects.ground.push(block);
      }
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

    this.loadedChunks.set(chunkIndex, { data, objects });
  }

  unloadChunk(chunkIndex) {
    const entry = this.loadedChunks.get(chunkIndex);
    if (!entry) return;
    for (const obj of [...entry.objects.ground, ...entry.objects.platforms, ...entry.objects.fragments]) {
      obj.destroy();
    }
    this.loadedChunks.delete(chunkIndex);
  }
}
