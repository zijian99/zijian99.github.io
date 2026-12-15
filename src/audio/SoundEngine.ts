import type { RealmId } from '../world/realmTypes';

const DEFAULT_BGM_PATHS: Record<RealmId, string> = {
  palace: './audio/palace.mp3',
  church: './audio/church.mp3',
  sakura: './audio/sakura.mp3',
  meadow: './audio/meadow.mp3',
};

const BGM_VOLUME = 0.42;

/**
 * 轻量 JRPG UI 音效（Web Audio）+ 分地图真实音轨播放器（支持 public/audio/*.mp3 自动加载及本地选曲）。
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private stepParity = false;

  private activeRealm: RealmId = 'palace';
  private bgmAudio: HTMLAudioElement | null = null;
  private activeBgmSrc = '';
  private bgmRequestToken = 0;

  private readonly customTrackUrls: Partial<Record<RealmId, string>> = {};
  private readonly customTrackNames: Partial<Record<RealmId, string>> = {};
  private readonly defaultTrackAvailable = new Map<RealmId, boolean>();

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.ensureContext();
      this.playBgmForRealm(this.activeRealm);
    } else {
      this.pauseBgm();
    }
  }

  public toggle(): boolean {
    this.setEnabled(!this.enabled);
    if (this.enabled) {
      this.playCursor();
    }
    return this.enabled;
  }

  public setRealmBgm(realmId: RealmId): void {
    this.activeRealm = realmId;
    if (!this.enabled) {
      this.pauseBgm();
      return;
    }
    this.playBgmForRealm(realmId);
  }

  /**
   * 为指定地图加载用户本地音频（MP3/OGG/WAV/M4A），立即可播放且切图自动记忆。
   */
  public loadCustomTrackForRealm(realmId: RealmId, file: File): string {
    const prevUrl = this.customTrackUrls[realmId];
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    this.customTrackUrls[realmId] = objectUrl;
    this.customTrackNames[realmId] = file.name;

    this.enabled = true;
    this.activeRealm = realmId;
    this.startAudioElement(objectUrl);
    return file.name;
  }

  public getLoadedTrackName(realmId: RealmId): string | null {
    return this.customTrackNames[realmId] ?? null;
  }

  private playBgmForRealm(realmId: RealmId): void {
    if (typeof window === 'undefined' || !this.enabled) {
      return;
    }
    const customUrl = this.customTrackUrls[realmId];
    if (customUrl) {
      this.startAudioElement(customUrl);
      return;
    }

    const token = ++this.bgmRequestToken;
    void this.probeAndPlayDefault(realmId, token);
  }

  private async probeAndPlayDefault(realmId: RealmId, token: number): Promise<void> {
    const defaultPath = DEFAULT_BGM_PATHS[realmId];
    let available = this.defaultTrackAvailable.get(realmId);

    if (available === undefined) {
      try {
        const res = await fetch(defaultPath, { method: 'HEAD' });
        const contentType = res.headers.get('content-type') ?? '';
        // Vite 开发服务器对缺失路径可能回落返回 HTML，需校验为音频响应
        available = res.ok && !contentType.includes('text/html');
      } catch (err) {
        console.info('[SoundEngine] Default BGM probe skipped:', err);
        available = false;
      }
      this.defaultTrackAvailable.set(realmId, available);
    }

    if (token !== this.bgmRequestToken || !this.enabled || this.activeRealm !== realmId) {
      return;
    }
    if (!available) {
      this.stopBgm();
      return;
    }
    this.startAudioElement(defaultPath);
  }

  private startAudioElement(src: string): void {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      if (this.bgmAudio && this.activeBgmSrc === src) {
        this.bgmAudio.volume = BGM_VOLUME;
        if (this.bgmAudio.paused) {
          void this.bgmAudio.play().catch((err: unknown) => {
            console.info('[SoundEngine] BGM resume deferred:', err);
          });
        }
        return;
      }

      this.stopBgm();
      const audio = new Audio(src);
      audio.loop = true;
      audio.volume = BGM_VOLUME;
      audio.addEventListener('error', () => {
        console.info('[SoundEngine] BGM source unavailable:', src);
      });
      this.bgmAudio = audio;
      this.activeBgmSrc = src;

      void audio.play().catch((err: unknown) => {
        console.info('[SoundEngine] BGM autoplay awaiting interaction:', err);
      });
    } catch (err) {
      console.warn('[SoundEngine] Failed to start BGM:', err);
    }
  }

  private pauseBgm(): void {
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
  }

  private stopBgm(): void {
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio.currentTime = 0;
      this.bgmAudio = null;
      this.activeBgmSrc = '';
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') {
      return null;
    }
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext;
        if (!AudioCtx) {
          return null;
        }
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch((err: unknown) => {
          console.warn('[SoundEngine] Failed to resume AudioContext:', err);
        });
      }
      return this.ctx;
    } catch (err) {
      console.warn('[SoundEngine] AudioContext unavailable:', err);
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    endFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (err) {
      console.warn('[SoundEngine] Tone playback failed:', err);
    }
  }

  public playFootstep(): void {
    this.stepParity = !this.stepParity;
    const base = this.stepParity ? 145 : 168;
    this.playTone(base, 0.055, 'triangle', 0.032, 0, 72);
  }

  public playCursor(): void {
    this.playTone(784, 0.07, 'triangle', 0.055);
  }

  public playCrystalInspect(): void {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.28, 'sine', 0.048, i * 0.055);
    });
  }

  public playTeleport(): void {
    const notes = [440, 587.33, 880, 1174.66];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.22, 'triangle', 0.045, i * 0.04);
    });
  }

  public playClose(): void {
    this.playTone(520, 0.08, 'triangle', 0.04, 0, 340);
  }

  public playDialogueBlip(): void {
    this.playTone(620, 0.045, 'square', 0.018);
  }

  public dispose(): void {
    this.stopBgm();
    for (const url of Object.values(this.customTrackUrls)) {
      if (url) {
        URL.revokeObjectURL(url);
      }
    }
    if (this.ctx) {
      void this.ctx.close().catch((err: unknown) => {
        console.warn('[SoundEngine] Close failed:', err);
      });
      this.ctx = null;
    }
  }
}
