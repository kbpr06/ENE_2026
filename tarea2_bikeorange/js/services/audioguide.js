// Audioguía: cola de narraciones sin reproducción simultánea (RN-38) ni repeticiones automáticas (RN-39).
// El motor de voz es intercambiable: SpeechEngine (Web Speech API) puede sustituirse por un motor
// de archivos MP3 o un servicio de narración que implemente la misma interfaz.
import { SPEECH_LANG } from '../config.js';

export class SpeechEngine {
  constructor() { this.synth = globalThis.speechSynthesis || null; this.utterance = null; }
  get supported() { return !!this.synth && typeof globalThis.SpeechSynthesisUtterance === 'function'; }
  voices() { return this.supported ? this.synth.getVoices() : []; }
  hasVoice(lang) {
    const code = SPEECH_LANG[lang] || lang;
    const vs = this.voices();
    // Algunos navegadores cargan las voces de forma diferida: si la lista está vacía se intenta igualmente.
    return vs.length === 0 ? this.supported : vs.some((v) => v.lang?.toLowerCase().startsWith(code.slice(0, 2)));
  }
  unlock() {
    if (!this.supported) return;
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    this.synth.speak(u);
  }
  speak(text, lang, { onend, onboundary, onerror } = {}) {
    const code = SPEECH_LANG[lang] || lang;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = code;
    const voice = this.voices().find((v) => v.lang === code) || this.voices().find((v) => v.lang?.startsWith(code.slice(0, 2)));
    if (voice) u.voice = voice;
    u.rate = 1;
    u.onend = () => onend?.();
    u.onerror = (e) => (e.error === 'interrupted' || e.error === 'canceled' ? onend?.(true) : onerror?.(e));
    u.onboundary = (e) => onboundary?.(e.charIndex / Math.max(1, text.length));
    this.utterance = u;
    this.synth.cancel();
    this.synth.speak(u);
  }
  pause() { this.synth?.pause(); }
  resume() { this.synth?.resume(); }
  stop() { this.synth?.cancel(); }
}

/**
 * Controlador de reproducción. Emite cambios de estado mediante `onChange(state)`.
 * state: { status: 'idle'|'playing'|'paused', current, queue, progress, unlocked, supported }
 */
export class AudioGuide {
  constructor(engine = new SpeechEngine()) {
    this.engine = engine;
    this.queue = [];
    this.current = null;
    this.status = 'idle';
    this.progress = 0;
    this.unlocked = false;
    this.listeners = new Set();
  }
  get supported() { return this.engine.supported; }
  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit() {
    const s = { status: this.status, current: this.current, queue: [...this.queue], progress: this.progress, unlocked: this.unlocked, supported: this.supported };
    this.listeners.forEach((fn) => fn(s));
  }
  /** Debe llamarse desde una interacción explícita del usuario (restricciones de reproducción automática). */
  unlock() { if (!this.unlocked) { this.engine.unlock(); this.unlocked = true; this.emit(); } }

  /** Agrega una narración { id, text, lang, label }. Si ya está en cola o sonando, se ignora. */
  enqueue(item, { priority = false } = {}) {
    if (!this.supported || !this.unlocked) return false;
    if (this.current?.id === item.id || this.queue.some((q) => q.id === item.id)) return false;
    if (priority) this.queue.unshift(item); else this.queue.push(item);
    if (this.status === 'idle') this.next();
    else this.emit();
    return true;
  }
  /** Reproducción manual: detiene la actual y reproduce la solicitada (RN-40). */
  playNow(item) {
    if (!this.supported) return false;
    this.unlock();
    this.queue = this.queue.filter((q) => q.id !== item.id);
    this.current = null;
    this.engine.stop();
    this.queue.unshift(item);
    this.next();
    return true;
  }
  next() {
    const item = this.queue.shift();
    if (!item) { this.current = null; this.status = 'idle'; this.progress = 0; this.emit(); return; }
    this.current = item; this.status = 'playing'; this.progress = 0;
    item.onStart?.();
    this.emit();
    this.engine.speak(item.text, item.lang, {
      onboundary: (p) => { this.progress = p; this.emit(); },
      onend: (interrupted) => {
        if (this.current !== item) return; // Fue reemplazada por otra narración.
        if (!interrupted) this.progress = 1;
        this.next();
      },
      onerror: () => { if (this.current === item) this.next(); }
    });
  }
  pause() { if (this.status === 'playing') { this.engine.pause(); this.status = 'paused'; this.emit(); } }
  resume() { if (this.status === 'paused') { this.engine.resume(); this.status = 'playing'; this.emit(); } }
  stop() { this.queue = []; this.current = null; this.engine.stop(); this.status = 'idle'; this.progress = 0; this.emit(); }
}

/** Decide si un tipo de narración se activa automáticamente según la modalidad (RN-37). */
export function autoPlays(mode, type) {
  if (mode === 'full') return true;
  if (mode === 'points') return type === 'arrival';
  return false; // manual y desactivada
}
