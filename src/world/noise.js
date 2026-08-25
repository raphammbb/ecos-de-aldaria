// Ruído 1D determinístico (hash + interpolação suave) — sem dependências externas.
// Cada coordenada inteira sempre gera o mesmo valor pro mesmo seed, então
// qualquer chunk pode ser (re)gerado a qualquer momento sem guardar estado.
function hash1D(i, seed) {
  let h = Math.imul(i ^ seed, 2654435761);
  h = h ^ (h >>> 15);
  h = Math.imul(h, 2246822519);
  h = h ^ (h >>> 13);
  h = Math.imul(h, 3266489917);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function valueNoise1D(x, seed) {
  const i0 = Math.floor(x);
  const i1 = i0 + 1;
  const t = smoothstep(x - i0);
  const a = hash1D(i0, seed);
  const b = hash1D(i1, seed);
  return a + (b - a) * t;
}

// Soma de oitavas pra dar mais variação orgânica ao terreno
function fractalNoise1D(x, seed, octaves = 3) {
  let total = 0;
  let amplitude = 1;
  let frequency = 1;
  let maxValue = 0;
  for (let i = 0; i < octaves; i++) {
    total += valueNoise1D(x * frequency, seed + i * 101) * amplitude;
    maxValue += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }
  return total / maxValue;
}
