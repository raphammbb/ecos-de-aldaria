// HUD simples fixo na câmera: fragmentos coletados + distância percorrida
class HUD {
  constructor(scene) {
    this.scene = scene;
    const style = {
      fontFamily: 'Arial, sans-serif',
      fontSize: '20px',
      color: '#fff3b0',
      stroke: '#14100f',
      strokeThickness: 4,
    };
    this.fragText = scene.add.text(16, 14, 'Fragmentos: 0', style).setScrollFactor(0).setDepth(1000);
    this.distText = scene.add.text(16, 40, 'Distância: 0m', style).setScrollFactor(0).setDepth(1000);
    this.biomeText = scene.add.text(16, 66, '', { ...style, fontSize: '15px', color: '#c9b8ff' }).setScrollFactor(0).setDepth(1000);
    this.livesText = scene.add.text(16, 88, '', { ...style, fontSize: '18px', color: '#ff6b6b' }).setScrollFactor(0).setDepth(1000);
    this.fragments = 0;
    this._lastBiomeLabel = null;
    this._lastLives = null;
  }

  updateLives(lives) {
    if (lives === this._lastLives) return;
    this._lastLives = lives;
    this.livesText.setText('❤'.repeat(Math.max(0, lives)));
  }

  addFragment() {
    this.fragments += 1;
    this.fragText.setText(`Fragmentos: ${this.fragments}`);
  }

  updateDistance(worldX) {
    const meters = Math.max(0, Math.floor(worldX / TILE));
    this.distText.setText(`Distância: ${meters}m`);

    const label = BiomeManager.nameAt(worldX / CHUNK_WIDTH);
    if (label !== this._lastBiomeLabel) {
      this._lastBiomeLabel = label;
      this.biomeText.setText(label);
    }
  }
}
