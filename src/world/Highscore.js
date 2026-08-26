// Melhor distância já percorrida — persistida no localStorage. Não há "fim"
// fixo no jogo (Fase 7 do pitch: loop infinito), então o objetivo de longo
// prazo é bater o próprio recorde.
class Highscore {
  static KEY = 'aldaria-best-distance-v1';

  static get() {
    try {
      return Number(localStorage.getItem(Highscore.KEY)) || 0;
    } catch (e) {
      return 0;
    }
  }

  static set(meters) {
    try { localStorage.setItem(Highscore.KEY, String(meters)); } catch (e) {}
  }
}
