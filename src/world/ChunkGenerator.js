// Gera o "desenho" de um chunk: altura do terreno por coluna, plataformas
// soltas e posições de Fragmentos de Eco. Puramente determinístico a partir
// do índice do chunk — não guarda estado, então pode ser chamado a qualquer momento.
class ChunkGenerator {
  // altura "crua" do ruído pra um tile absoluto, sem suavização de degrau —
  // usada tanto pra gerar o chunk quanto pra conhecer a borda do chunk anterior
  static _rawHeight(tileX, amplitude, seed) {
    if (tileX >= -3 && tileX <= 3) return BASE_GROUND_ROW;
    const n = fractalNoise1D(tileX * 0.12, seed, 3);
    return BASE_GROUND_ROW + Math.round((n - 0.5) * 2 * amplitude);
  }

  static generate(chunkIndex) {
    const seed = WORLD.SEED;
    const startTile = chunkIndex * CHUNK_TILES;

    // dificuldade cresce suavemente com a distância, até um teto
    const difficulty = Math.min(1, Math.max(0, (chunkIndex - 1) / 90));
    const roughness = BiomeManager.roughnessAt(chunkIndex);
    const amplitude = (2 + difficulty * 4.5) * roughness; // variação de altura do terreno

    // suaviza degrau a degrau (nunca mais que MAX_STEP_TILES entre colunas
    // adjacentes) pra nunca gerar uma "parede" que o pulo simples não alcança —
    // começa a partir do tile anterior ao chunk, pra também suavizar a fronteira
    const heights = [];
    let prevHeight = ChunkGenerator._rawHeight(startTile - 1, amplitude, seed);
    for (let t = 0; t < CHUNK_TILES; t++) {
      const tileX = startTile + t;
      const raw = ChunkGenerator._rawHeight(tileX, amplitude, seed);
      const clamped = Phaser.Math.Clamp(raw, prevHeight - MAX_STEP_TILES, prevHeight + MAX_STEP_TILES);
      heights.push(clamped);
      prevHeight = clamped;
    }

    // buracos ocasionais (gap) quando a dificuldade já existe — nunca no início
    const gaps = new Set();
    if (chunkIndex >= 2) {
      const gapChance = hash1D(chunkIndex * 7 + 3, seed);
      // biomas mais "roughness" (Vulcão, Arquipélago) têm mais chance de gap,
      // mas o piso de 0.4 evita virar gap a cada chunk (cansativo de jogar)
      const gapThreshold = Phaser.Math.Clamp(0.6 - (roughness - 1) * 0.05, 0.4, 0.6);
      if (gapChance > gapThreshold) {
        const gapStart = 6 + Math.floor(hash1D(chunkIndex * 13, seed) * 8);
        // nunca mais que MAX_GAP_TILES — acima disso o pulo simples não cobre com segurança
        const gapLen = Math.min(MAX_GAP_TILES, 2 + Math.floor(difficulty));
        for (let i = 0; i < gapLen && gapStart + i < CHUNK_TILES - 2; i++) {
          gaps.add(gapStart + i);
        }
      }
    }

    // fragmentos de eco flutuando acima do terreno
    const fragments = [];
    const fragCount = 2 + Math.floor(hash1D(chunkIndex * 31, seed) * 3);
    for (let i = 0; i < fragCount; i++) {
      const t = Math.floor(hash1D(chunkIndex * 100 + i, seed) * CHUNK_TILES);
      if (gaps.has(t)) continue;
      const groundH = heights[t];
      const floatUp = 2 + Math.floor(hash1D(chunkIndex * 200 + i, seed) * 3);
      fragments.push({ tileX: startTile + t, tileY: groundH - floatUp });
    }

    // plataforma flutuante ocasional sobre um gap, pra dar rota alternativa
    const platforms = [];
    if (gaps.size > 0) {
      const gapArr = [...gaps].sort((a, b) => a - b);
      const midT = gapArr[Math.floor(gapArr.length / 2)];
      const groundH = heights[Math.max(0, midT - 1)];
      platforms.push({ tileX: startTile + midT, tileY: groundH - 3 });
    }

    // segmentos contínuos de chão sólido (sem gap) — usados pra dar espaço
    // de patrulha aos inimigos terrestres
    const runs = [];
    let runStart = null;
    for (let t = 0; t <= CHUNK_TILES; t++) {
      const isSolid = t < CHUNK_TILES && !gaps.has(t);
      if (isSolid) {
        if (runStart === null) runStart = t;
      } else if (runStart !== null) {
        runs.push({ start: runStart, len: t - runStart });
        runStart = null;
      }
    }

    // inimigos: nunca nos primeiros chunks (respiro inicial), chance cresce com a dificuldade
    const enemies = [];
    if (chunkIndex >= 3) {
      const spawnChance = Phaser.Math.Clamp(0.3 + difficulty * 0.4, 0.3, 0.7);
      const roll = hash1D(chunkIndex * 41 + 5, seed);
      if (roll < spawnChance) {
        const names = BiomeManager.enemyNamesAt(chunkIndex);
        const wantsFlyer = hash1D(chunkIndex * 43 + 7, seed) > 0.5;
        if (wantsFlyer) {
          const t = Phaser.Math.Clamp(4 + Math.floor(hash1D(chunkIndex * 47, seed) * (CHUNK_TILES - 8)), 0, CHUNK_TILES - 1);
          const groundH = heights[t];
          enemies.push({
            type: 'flyer', name: names.flyer,
            tileX: startTile + t,
            tileY: groundH - (3 + Math.floor(hash1D(chunkIndex * 53, seed) * 2)),
          });
        } else {
          // um patrulheiro só anda de um lado pro outro — precisa de um
          // platô de altura CONSTANTE (não só "sem buraco"), senão fica
          // preso batendo no primeiro degrau do próprio segmento
          const flatSegments = [];
          for (const run of runs) {
            let segStart = run.start;
            for (let t = run.start + 1; t <= run.start + run.len; t++) {
              if (t === run.start + run.len || heights[t] !== heights[t - 1]) {
                flatSegments.push({ start: segStart, len: t - segStart });
                segStart = t;
              }
            }
          }
          const candidate = flatSegments.filter(s => s.len >= 5).sort((a, b) => b.len - a.len)[0];
          if (candidate) {
            const spawnT = candidate.start + Math.floor(candidate.len / 2);
            enemies.push({
              type: 'patrol', name: names.patrol,
              tileX: startTile + spawnT,
              tileY: heights[spawnT],
              minTileX: startTile + candidate.start + 1,
              maxTileX: startTile + candidate.start + candidate.len - 2,
            });
          }
        }
      }
    }

    return { chunkIndex, startTile, heights, gaps, fragments, platforms, enemies, runs };
  }
}
