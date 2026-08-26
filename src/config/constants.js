// Constantes globais do jogo — ajustar aqui muda o "feel" inteiro
const TILE = 32;
const CHUNK_TILES = 20;
const CHUNK_WIDTH = TILE * CHUNK_TILES;
const GROUND_DEPTH_TILES = 6; // quantos blocos de profundidade o chão tem
const BASE_GROUND_ROW = 9; // linha (em tiles, a partir do topo do chunk) do chão base
const MAX_STEP_TILES = 2; // degrau máximo entre colunas adjacentes — acima disso vira parede intransponível (altura máx. de pulo ≈ 3.3 tiles)
const MAX_GAP_TILES = 3; // buraco máximo — acima disso o pulo (sem dash/pulo duplo) não alcança com segurança

const PLAYER = {
  WIDTH: 22,
  HEIGHT: 30,
  MAX_SPEED: 220,
  ACCEL: 1400,
  FRICTION: 1600,
  AIR_ACCEL: 900,
  GRAVITY: 1500,
  JUMP_VELOCITY: 560,
  COYOTE_MS: 120,
  JUMP_BUFFER_MS: 130,
};

const WORLD = {
  LOAD_AHEAD_CHUNKS: 2,
  UNLOAD_BEHIND_CHUNKS: 3,
  SEED: 1337,
};

const ENEMY = {
  PATROL_SPEED: 60,
  FLYER_RANGE: 40,
  DAMAGE_INVULN_MS: 1000,
  STOMP_BOUNCE_VELOCITY: 380,
  MAX_LIVES: 3,
  KNOCKBACK_X: 180,
  KNOCKBACK_Y: 260,
};

const ABILITY = {
  DOUBLE_JUMP_VELOCITY: 480,
  DASH_SPEED: 620,
  DASH_DURATION_MS: 160,
  DASH_COOLDOWN_MS: 500,
  WALL_SLIDE_MAX_FALL: 90,
  WALL_JUMP_VELOCITY_X: 320,
  WALL_JUMP_VELOCITY_Y: 480,
};

// Santuários de Eco: marcos fixos (não procedurais) que guardam as
// habilidades de movimento — sempre no mesmo chunk/posição pra todo mundo
const LANDMARKS = [
  { chunkIndex: 5, tileOffset: 10, ability: 'doubleJump', name: 'Pena de Salto Duplo' },
  { chunkIndex: 20, tileOffset: 10, ability: 'wallJump', name: 'Garra Gélida' },
  { chunkIndex: 40, tileOffset: 10, ability: 'dash', name: 'Pena de Dash' },
];

const COLORS = {
  SKY_TOP: 0x1b1033,
  SKY_BOTTOM: 0x3a2a5c,
  HILL_FAR: 0x2a1f4d,
  HILL_NEAR: 0x3d2a63,
  GRASS: 0x6bcb77,
  GRASS_DARK: 0x4fae5c,
  DIRT: 0x4a3728,
  DIRT_DARK: 0x35271c,
  FRAGMENT: 0xffe066,
  PLAYER_BODY: 0x6bcb77,
  PLAYER_GLOW: 0xfff3b0,
  OUTLINE: 0x14100f,
};
