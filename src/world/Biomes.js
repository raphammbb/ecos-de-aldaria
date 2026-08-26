// Define os 7 biomas de Aldaria e a lógica de transição suave entre eles.
// A progressão é linear pelos 6 biomas reais; depois disso entra a Zona
// Glitch, que mistura pares aleatórios de biomas pra sempre (loop infinito).
const BIOMES = [
  { key: 'floresta', name: 'Floresta Sussurrante', grass: 0x6bcb77, grassDark: 0x4fae5c, dirt: 0x4a3728, dirtDark: 0x35271c,
    skyTop: 0x1b1033, skyBottom: 0x3a2a5c, hillFar: 0x2a1f4d, hillNear: 0x3d2a63,
    fragment: 0xffe066, roughness: 1.0, enemyColor: 0x9b6bd6, patrolName: 'Cogumolengo', flyerName: 'Vaga-Espinho', baseFreq: 220 },

  { key: 'dunas', name: 'Dunas de Âmbar', grass: 0xe8c468, grassDark: 0xc99f45, dirt: 0x8a5a2b, dirtDark: 0x6b431f,
    skyTop: 0x7a3b1e, skyBottom: 0xc9702f, hillFar: 0x5c2c15, hillNear: 0x7a3b1e,
    fragment: 0xffcf5c, roughness: 1.1, enemyColor: 0x4a3320, patrolName: 'Escaravelho de Âmbar', flyerName: 'Múmia-Vento', baseFreq: 246 },

  { key: 'geleira', name: 'Geleira Ecoante', grass: 0xbdf0e6, grassDark: 0x7fd4c9, dirt: 0x3d6e7a, dirtDark: 0x254a54,
    skyTop: 0x0a1a33, skyBottom: 0x1e3a5c, hillFar: 0x1a3450, hillNear: 0x274766,
    fragment: 0x9ff7ff, roughness: 1.3, enemyColor: 0x6fb8d6, patrolName: 'Flocorrível', flyerName: 'Cristalobo', baseFreq: 330 },

  { key: 'caverna', name: 'Caverna de Quartzo', grass: 0x7a5ba6, grassDark: 0x5c4080, dirt: 0x2e1f45, dirtDark: 0x1c1330,
    skyTop: 0x120a1f, skyBottom: 0x241640, hillFar: 0x1c1330, hillNear: 0x2e1f45,
    fragment: 0xd9a8ff, roughness: 0.8, enemyColor: 0x3a2a5c, patrolName: 'Rocheco', flyerName: 'Morcego-Quartzo', baseFreq: 165 },

  { key: 'arquipelago', name: 'Arquipélago Flutuante', grass: 0xb9f2c0, grassDark: 0x7fd98f, dirt: 0x5c8a6b, dirtDark: 0x3d6650,
    skyTop: 0x4a7fc9, skyBottom: 0xa9d9f0, hillFar: 0x6ea3d9, hillNear: 0x8fc0e8,
    fragment: 0xfff3b0, roughness: 1.6, enemyColor: 0xe0f0ff, patrolName: 'Plumavento', flyerName: 'Nimboque', baseFreq: 392 },

  { key: 'vulcao', name: 'Vulcão Vivo', grass: 0x8a3a2b, grassDark: 0x6b2a1e, dirt: 0x3a1a12, dirtDark: 0x240f0a,
    skyTop: 0x3a0e08, skyBottom: 0x7a2411, hillFar: 0x4a1810, hillNear: 0x6b2213,
    fragment: 0xff8c42, roughness: 1.8, enemyColor: 0xff5a3c, patrolName: 'Brasine', flyerName: 'Magmaço', baseFreq: 110 },
];

const BIOME_LENGTH_CHUNKS = 10;
const TRANSITION_CHUNKS = 3;
const BIOME_CYCLE_CHUNKS = BIOMES.length * BIOME_LENGTH_CHUNKS;

class BiomeManager {
  // pos pode ser fracionário (posição contínua do jogador) ou inteiro (chunk)
  static getBlendAt(pos) {
    pos = Math.max(0, pos);
    let idxA, idxB, localChunk, isGlitch;

    if (pos < BIOME_CYCLE_CHUNKS) {
      const biomeSlot = Math.floor(pos / BIOME_LENGTH_CHUNKS);
      localChunk = pos - biomeSlot * BIOME_LENGTH_CHUNKS;
      idxA = biomeSlot % BIOMES.length;
      idxB = (biomeSlot + 1) % BIOMES.length;
      isGlitch = false;
    } else {
      const glitchPos = pos - BIOME_CYCLE_CHUNKS;
      const pairIndex = Math.floor(glitchPos / BIOME_LENGTH_CHUNKS);
      localChunk = glitchPos - pairIndex * BIOME_LENGTH_CHUNKS;
      idxA = Math.floor(hash1D(pairIndex, 909) * BIOMES.length) % BIOMES.length;
      idxB = Math.floor(hash1D(pairIndex + 1, 909) * BIOMES.length) % BIOMES.length;
      if (idxB === idxA) idxB = (idxA + 1) % BIOMES.length;
      isGlitch = true;
    }

    let t = 0;
    const transitionStart = BIOME_LENGTH_CHUNKS - TRANSITION_CHUNKS;
    if (localChunk >= transitionStart) {
      t = (localChunk - transitionStart) / TRANSITION_CHUNKS;
    }

    return { a: BIOMES[idxA], b: BIOMES[idxB], t: Phaser.Math.Clamp(t, 0, 1), isGlitch };
  }

  static lerpColor(hexA, hexB, t) {
    const a = Phaser.Display.Color.IntegerToColor(hexA);
    const b = Phaser.Display.Color.IntegerToColor(hexB);
    const r = Math.round(a.red + (b.red - a.red) * t);
    const g = Math.round(a.green + (b.green - a.green) * t);
    const bl = Math.round(a.blue + (b.blue - a.blue) * t);
    return Phaser.Display.Color.GetColor(r, g, bl);
  }

  static colorAt(pos, key) {
    const { a, b, t } = BiomeManager.getBlendAt(pos);
    return BiomeManager.lerpColor(a[key], b[key], t);
  }

  // interpolação numérica simples (não-cor) — usada pra frequência do áudio ambiente
  static numberAt(pos, key) {
    const { a, b, t } = BiomeManager.getBlendAt(pos);
    return a[key] + (b[key] - a[key]) * t;
  }

  static roughnessAt(pos) {
    const { a, b, t, isGlitch } = BiomeManager.getBlendAt(pos);
    const base = a.roughness + (b.roughness - a.roughness) * t;
    return isGlitch ? base * 1.25 : base;
  }

  // nome legível pro HUD — mostra o bioma dominante (o mais próximo, sem blend)
  static nameAt(pos) {
    const { a, b, t, isGlitch } = BiomeManager.getBlendAt(pos);
    const dominant = t < 0.5 ? a : b;
    return isGlitch ? `Zona Glitch: ${a.name} / ${b.name}` : dominant.name;
  }

  // nomes de inimigo do bioma dominante (sem blend, é só flavor text)
  static enemyNamesAt(pos) {
    const { a, b, t } = BiomeManager.getBlendAt(pos);
    const dominant = t < 0.5 ? a : b;
    return { patrol: dominant.patrolName, flyer: dominant.flyerName };
  }
}
