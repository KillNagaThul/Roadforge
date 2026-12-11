'use strict';
// Roadforge 7.3: modo sin límites (compartido entre el editor y «Mis modificaciones»).
// Desactivado de fábrica. El editor registra aquí de dónde leer el ajuste guardado.
let getter = () => false;
module.exports = {
  set(fn) { if (typeof fn === 'function') getter = fn; },
  get() { try { return getter() === true; } catch { return false; } },
};
