// Progresso de habilidades desbloqueadas (pulo duplo, dash, wall jump),
// persistido no localStorage pra sobreviver a um recarregamento de página.
class Abilities {
  static KEY = 'aldaria-abilities-v1';
  static _cache = null;

  static _load() {
    if (Abilities._cache) return Abilities._cache;
    try {
      const raw = localStorage.getItem(Abilities.KEY);
      Abilities._cache = raw ? JSON.parse(raw) : {};
    } catch (e) {
      Abilities._cache = {};
    }
    return Abilities._cache;
  }

  static has(ability) {
    return !!Abilities._load()[ability];
  }

  static unlock(ability) {
    const data = Abilities._load();
    data[ability] = true;
    try { localStorage.setItem(Abilities.KEY, JSON.stringify(data)); } catch (e) {}
  }
}
