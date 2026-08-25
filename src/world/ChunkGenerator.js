// Gera o "desenho" de um chunk: altura do terreno por coluna, plataformas
// soltas e posições de Fragmentos de Eco. Puramente determinístico a partir
// do índice do chunk — não guarda estado, então pode ser chamado a qualquer momento.
class ChunkGenerator {
  static generate(chunkIndex) {
    const seed = WORLD.SEED;
    const startTile = chunkIndex * CHUNK_TILES;

    // dificuldade cresce suavemente com a distância, até um teto
    const difficulty = Math.min(1, Math.max(0, (chunkIndex - 1) / 90));
    const roughness = BiomeManager.roughnessAt(chunkIndex);
    const amplitude = (2 + difficulty * 4.5) * roughness; // variação de altura do terreno

    const heights = [];
    for (let t = 0; t < CHUNK_TILES; t++) {
      const tileX = startTile + t;
      // achata a área de spawn (bem no início do mundo) pro jogador não nascer num buraco
      if (tileX >= -3 && tileX <= 3) {
        heights.push(BASE_GROUND_ROW);
        continue;
      }
      const n = fractalNoise1D(tileX * 0.12, seed, 3);
      const offset = Math.round((n - 0.5) * 2 * amplitude);
      heights.push(BASE_GROUND_ROW + offset);
    }

    // buracos ocasionais (gap) quando a dificuldade já existe — nunca no início
    const gaps = new Set();
    if (chunkIndex >= 2) {
      const gapChance = hash1D(chunkIndex * 7 + 3, seed);
      const gapThreshold = Phaser.Math.Clamp(0.6 - (roughness - 1) * 0.08, 0.3, 0.6);
      if (gapChance > gapThreshold) {
        const gapStart = 6 + Math.floor(hash1D(chunkIndex * 13, seed) * 8);
        const gapLen = 2 + Math.floor(difficulty * 2);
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

    return { chunkIndex, startTile, heights, gaps, fragments, platforms };
  }
}
