const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: COLORS.SKY_TOP,
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: PLAYER.GRAVITY },
      debug: false,
    },
  },
  scene: [BootScene, GameScene],
};

window.game = new Phaser.Game(config);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
