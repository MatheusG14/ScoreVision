// ============================================
// ScoreVision - Gerenciador de Áudio e Efeitos Sonoros
// ============================================
// Implementa fila com prioridade, respeito a autoplay e idempotência por evento

export type SoundEventType =
  | 'goal'
  | 'red_card'
  | 'yellow_card'
  | 'penalty'
  | 'var'
  | 'whistle_start'
  | 'whistle_end'
  | 'substitution';

interface SoundQueueItem {
  type: SoundEventType;
  eventId?: number | string;
  priority: number; // Maior número = maior prioridade
}

// Configurações padrão salvas no localStorage
interface SoundSettings {
  enabled: boolean;
  volume: number; // 0 a 1
  eventSounds: Record<string, boolean>;
}

const DEFAULT_SETTINGS: SoundSettings = {
  enabled: false, // Política de autoplay: desligado até ativação explícita
  volume: 0.7,
  eventSounds: {
    goal: true,
    red_card: true,
    yellow_card: true,
    penalty: true,
    var: true,
    whistle_start: true,
    whistle_end: true,
    substitution: true,
  },
};

class SoundManager {
  private queue: SoundQueueItem[] = [];
  private isPlaying: boolean = false;
  private playedEvents: Set<string | number> = new Set();
  private settings: SoundSettings = DEFAULT_SETTINGS;
  private audioContext: AudioContext | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadSettings();
    }
  }

  // Carregar configurações do localStorage
  private loadSettings() {
    try {
      const saved = localStorage.getItem('scorevision_sound_settings');
      if (saved) {
        this.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {
      this.settings = DEFAULT_SETTINGS;
    }
  }

  public saveSettings(newSettings: Partial<SoundSettings>) {
    this.settings = { ...this.settings, ...newSettings };
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('scorevision_sound_settings', JSON.stringify(this.settings));
      } catch {}
    }
  }

  public isEnabled(): boolean {
    return this.settings.enabled;
  }

  // Usuário ativou explicitamente o áudio (desbloqueia AudioContext)
  public enableSound(): boolean {
    this.settings.enabled = true;
    this.saveSettings({ enabled: true });

    if (typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx && !this.audioContext) {
        this.audioContext = new AudioCtx();
      }
      if (this.audioContext && this.audioContext.state === 'suspended') {
        this.audioContext.resume();
      }
    }
    return true;
  }

  public disableSound(): void {
    this.settings.enabled = false;
    this.saveSettings({ enabled: false });
    this.queue = [];
  }

  public setVolume(volume: number): void {
    this.settings.volume = Math.max(0, Math.min(1, volume));
    this.saveSettings({ volume: this.settings.volume });
  }

  // Obter prioridade do evento (gol > cartão vermelho > demais)
  private getPriority(type: SoundEventType): number {
    switch (type) {
      case 'goal':
        return 100;
      case 'red_card':
        return 90;
      case 'penalty':
        return 80;
      case 'var':
        return 70;
      case 'yellow_card':
        return 50;
      case 'whistle_start':
      case 'whistle_end':
        return 40;
      case 'substitution':
        return 30;
      default:
        return 10;
    }
  }

  // Tocar som usando Web Audio API sintetizado como fallback confiável
  private playSynthesizedTone(type: SoundEventType): Promise<void> {
    return new Promise((resolve) => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) {
          resolve();
          return;
        }

        if (!this.audioContext) {
          this.audioContext = new AudioCtx();
        }

        const ctx = this.audioContext;
        if (ctx.state === 'suspended') {
          ctx.resume();
        }

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;
        gain.gain.setValueAtTime(this.settings.volume * 0.3, now);

        if (type === 'goal') {
          // Tom de celebração ascendente
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.exponentialRampToValueAtTime(880, now + 0.3);
          osc.frequency.exponentialRampToValueAtTime(1320, now + 0.6);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.9);
          osc.start(now);
          osc.stop(now + 0.9);
          setTimeout(resolve, 950);
        } else if (type === 'red_card') {
          // Tom de alerta duplo grave
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(300, now);
          osc.frequency.setValueAtTime(200, now + 0.2);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
          osc.start(now);
          osc.stop(now + 0.6);
          setTimeout(resolve, 650);
        } else {
          // Beep esportivo padrão
          osc.type = 'sine';
          osc.frequency.setValueAtTime(587.33, now); // Ré5
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
          osc.start(now);
          osc.stop(now + 0.25);
          setTimeout(resolve, 300);
        }
      } catch {
        resolve();
      }
    });
  }

  // Processar o próximo som da fila
  private async processQueue() {
    if (this.isPlaying || this.queue.length === 0 || !this.settings.enabled) {
      return;
    }

    this.isPlaying = true;

    // Ordenar fila por prioridade decrescente
    this.queue.sort((a, b) => b.priority - a.priority);
    const item = this.queue.shift();

    if (item && this.settings.eventSounds[item.type] !== false) {
      await this.playSynthesizedTone(item.type);
    }

    this.isPlaying = false;

    if (this.queue.length > 0) {
      setTimeout(() => this.processQueue(), 100);
    }
  }

  // Enfileirar som com verificação de idempotência por ID do evento
  public enqueue(type: SoundEventType, eventId?: number | string) {
    if (!this.settings.enabled) return;

    // Se o evento já foi tocado, não repete (protege contra re-render e reconexão)
    if (eventId !== undefined && eventId !== null) {
      const key = `${type}:${eventId}`;
      if (this.playedEvents.has(key)) {
        return;
      }
      this.playedEvents.add(key);
    }

    const priority = this.getPriority(type);
    this.queue.push({ type, eventId, priority });
    this.processQueue();
  }
}

export const soundManager = new SoundManager();
