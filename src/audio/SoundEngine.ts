import type { RealmId } from '../world/realmTypes';

export type FootstepSurface = 'stone' | 'wood' | 'grass';

const DEFAULT_BGM_PATHS: Record<RealmId, string> = {
  palace: './audio/palace.mp3',
  church: './audio/church.mp3',
  sakura: './audio/sakura.mp3',
  meadow: './audio/meadow.mp3',
};

const BGM_VOLUME = 0.42;

interface RealmBarPattern {
  readonly pad: readonly number[];
  readonly melody: readonly (number | null)[];
}

interface ProceduralTheme {
  readonly stepDuration: number;
  readonly filterHz: number;
  readonly delayTime: number;
  readonly delayWet: number;
  readonly masterGain: number;
  readonly voiceStyle: 'harp' | 'pianoBell' | 'musicBox' | 'lullaby';
  readonly bars: readonly RealmBarPattern[];
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 四个场景各自独立的程序化 JRPG 环境配乐（当缺失 MP3 时无缝接管，柔暖低通滤波无刺耳芯片音）
const PROCEDURAL_THEMES: Record<RealmId, ProceduralTheme> = {
  // 水晶星殿：Final Fantasy Prelude 风格升降竖琴琶音 + 柔暖天穹和弦垫音（Cmaj9 / Am9 / Fmaj7 / Gsus4）
  palace: {
    stepDuration: 0.178,
    filterHz: 1950,
    delayTime: 0.36,
    delayWet: 0.34,
    masterGain: 0.26,
    voiceStyle: 'harp',
    bars: [
      {
        pad: [48, 55, 62, 64],
        melody: [60, 62, 64, 67, 71, 72, 74, 76, 79, 76, 74, 72, 71, 67, 64, 62],
      },
      {
        pad: [45, 52, 59, 60],
        melody: [57, 59, 60, 64, 67, 69, 71, 72, 76, 72, 71, 69, 67, 64, 60, 59],
      },
      {
        pad: [41, 48, 57, 60],
        melody: [53, 55, 57, 60, 64, 65, 67, 69, 72, 69, 67, 65, 64, 60, 57, 55],
      },
      {
        pad: [43, 50, 55, 62],
        melody: [55, 57, 60, 62, 67, 69, 72, 74, 79, 74, 72, 69, 67, 62, 60, 57],
      },
    ],
  },
  // 贫民窟花之教堂：FF7 爱丽丝圣殿气质的 D 大调 / B 小调慢板独奏钢琴铃音
  church: {
    stepDuration: 0.56,
    filterHz: 1650,
    delayTime: 0.44,
    delayWet: 0.38,
    masterGain: 0.25,
    voiceStyle: 'pianoBell',
    bars: [
      { pad: [50, 57, 66], melody: [66, 69, 74, null, 73, 69] },
      { pad: [47, 54, 62], melody: [62, 66, 71, null, 69, 66] },
      { pad: [43, 50, 59], melody: [59, 62, 66, 71, 69, null] },
      { pad: [45, 52, 61], melody: [64, 69, 73, null, 71, 69] },
    ],
  },
  // 樱花祭春径：G 大调轻盈八音盒与原声拨弦进行
  sakura: {
    stepDuration: 0.29,
    filterHz: 2150,
    delayTime: 0.3,
    delayWet: 0.28,
    masterGain: 0.24,
    voiceStyle: 'musicBox',
    bars: [
      { pad: [43, 50, 59], melody: [67, 71, 74, 78, 79, 74, null, 71] },
      { pad: [40, 47, 55], melody: [64, 67, 71, 74, 78, 74, 71, null] },
      { pad: [48, 55, 62], melody: [60, 64, 67, 71, 74, 76, 74, 71] },
      { pad: [50, 57, 64], melody: [62, 66, 69, 74, 76, 74, 71, null] },
    ],
  },
  // 黄金时刻牧野：F 大调五声音阶风铃与温暖长音摇篮曲
  meadow: {
    stepDuration: 0.48,
    filterHz: 1550,
    delayTime: 0.38,
    delayWet: 0.32,
    masterGain: 0.25,
    voiceStyle: 'lullaby',
    bars: [
      { pad: [41, 48, 53], melody: [65, null, 69, 72, 74, null, 72, 69] },
      { pad: [38, 45, 53], melody: [62, 65, null, 69, 72, 74, null, 69] },
      { pad: [46, 53, 57], melody: [65, 67, 69, null, 72, 77, 74, null] },
      { pad: [48, 55, 60], melody: [67, null, 72, 74, 72, 69, 67, null] },
    ],
  },
};

/**
 * JRPG 音效与配乐引擎：优先播放自定义或默认 MP3，缺失时自动切换对应地图的 Web Audio 程序化环境原声。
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

  // 程序化配乐混音总线与调度状态
  private bgmBusInput: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private bgmMasterGain: GainNode | null = null;
  private bgmCompressor: DynamicsCompressorNode | null = null;
  private bgmDelay: DelayNode | null = null;
  private bgmDelayFilter: BiquadFilterNode | null = null;
  private bgmDelayFeedback: GainNode | null = null;
  private bgmDelayWet: GainNode | null = null;

  private procTimer: number | null = null;
  private procActiveRealm: RealmId | null = null;
  private procStepIndex = 0;
  private procNextTime = 0;
  private procBreathPhase = 0;
  private dialogueBlipCounter = 0;
  private readonly activeProcOscs = new Set<OscillatorNode>();

  // 复用一段短白噪声缓存用于脚步摩擦与石面轻击
  private noiseBuffer: AudioBuffer | null = null;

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
    this.bgmRequestToken += 1;
    this.stopProceduralBgm(false);
    this.startAudioElement(objectUrl, realmId, true);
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
      this.bgmRequestToken += 1;
      this.stopProceduralBgm(false);
      this.startAudioElement(customUrl, realmId, true);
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
      this.stopAudioElement();
      this.startProceduralBgm(realmId);
      return;
    }
    this.stopProceduralBgm(false);
    this.startAudioElement(defaultPath, realmId, false);
  }

  private startAudioElement(src: string, realmId: RealmId, isCustom: boolean): void {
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

      this.stopAudioElement();
      const audio = new Audio(src);
      audio.loop = true;
      audio.volume = BGM_VOLUME;
      audio.addEventListener('error', () => {
        console.info('[SoundEngine] BGM source unavailable:', src);
        // 默认 MP3 实际解码失败时回退到程序化环境原声，确保不静音
        if (!isCustom && this.enabled && this.activeRealm === realmId && !this.customTrackUrls[realmId]) {
          this.defaultTrackAvailable.set(realmId, false);
          this.stopAudioElement();
          this.startProceduralBgm(realmId);
        }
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
    this.bgmRequestToken += 1;
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
    this.stopProceduralBgm(false);
  }

  private stopAudioElement(): void {
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio.currentTime = 0;
      this.bgmAudio = null;
      this.activeBgmSrc = '';
    }
  }

  private ensureProceduralBus(ctx: AudioContext): boolean {
    if (this.bgmBusInput && this.bgmMasterGain && this.bgmFilter) {
      return true;
    }
    try {
      const input = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, ctx.currentTime);
      filter.Q.setValueAtTime(0.65, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);

      // 柔和的殿堂延迟混响发送，让三角波与正弦波拥有柔和空间尾音
      const delay = ctx.createDelay(1.0);
      delay.delayTime.setValueAtTime(0.35, ctx.currentTime);

      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.setValueAtTime(1450, ctx.currentTime);
      delayFilter.Q.setValueAtTime(0.5, ctx.currentTime);

      const delayFeedback = ctx.createGain();
      delayFeedback.gain.setValueAtTime(0.28, ctx.currentTime);

      const delayWet = ctx.createGain();
      delayWet.gain.setValueAtTime(0.32, ctx.currentTime);

      // 柔和动态压缩限制器，防止和弦与混响叠加时爆音炸麦
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(20, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.015, ctx.currentTime);
      compressor.release.setValueAtTime(0.25, ctx.currentTime);

      input.connect(filter);
      filter.connect(master);

      filter.connect(delay);
      delay.connect(delayFilter);
      delayFilter.connect(delayWet);
      delayWet.connect(master);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delay);

      master.connect(compressor);
      compressor.connect(ctx.destination);

      this.bgmBusInput = input;
      this.bgmFilter = filter;
      this.bgmMasterGain = master;
      this.bgmCompressor = compressor;
      this.bgmDelay = delay;
      this.bgmDelayFilter = delayFilter;
      this.bgmDelayFeedback = delayFeedback;
      this.bgmDelayWet = delayWet;
      return true;
    } catch (err) {
      console.warn('[SoundEngine] Procedural BGM bus init failed:', err);
      return false;
    }
  }

  private startProceduralBgm(realmId: RealmId): void {
    if (typeof window === 'undefined' || !this.enabled) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.ensureProceduralBus(ctx)) {
      return;
    }

    const theme = PROCEDURAL_THEMES[realmId];
    const now = ctx.currentTime;

    if (this.procActiveRealm === realmId && this.procTimer !== null) {
      if (this.bgmMasterGain) {
        this.bgmMasterGain.gain.cancelScheduledValues(now);
        this.bgmMasterGain.gain.setValueAtTime(
          Math.max(0.0001, this.bgmMasterGain.gain.value),
          now,
        );
        this.bgmMasterGain.gain.linearRampToValueAtTime(theme.masterGain, now + 0.5);
      }
      return;
    }

    this.stopProceduralBgm(true);

    if (this.bgmFilter && this.bgmDelay && this.bgmDelayWet && this.bgmMasterGain) {
      this.bgmFilter.frequency.setTargetAtTime(theme.filterHz, now, 0.15);
      this.bgmDelay.delayTime.setTargetAtTime(theme.delayTime, now, 0.15);
      this.bgmDelayWet.gain.setTargetAtTime(theme.delayWet, now, 0.15);

      const currentGain = Math.max(0.0001, this.bgmMasterGain.gain.value);
      this.bgmMasterGain.gain.cancelScheduledValues(now);
      this.bgmMasterGain.gain.setValueAtTime(currentGain, now);
      this.bgmMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.05);
      this.bgmMasterGain.gain.linearRampToValueAtTime(theme.masterGain, now + 0.8);
    }

    this.procActiveRealm = realmId;
    this.procStepIndex = 0;
    this.procBreathPhase = 0;
    this.procNextTime = now + 0.09;
    this.procTimer = window.setInterval(() => {
      this.tickProceduralScheduler();
    }, 100);
    this.tickProceduralScheduler();
  }

  private stopProceduralBgm(immediate: boolean): void {
    if (this.procTimer !== null) {
      window.clearInterval(this.procTimer);
      this.procTimer = null;
    }
    this.procActiveRealm = null;

    if (this.ctx && this.bgmMasterGain) {
      const now = this.ctx.currentTime;
      const fadeSec = immediate ? 0.06 : 0.22;
      this.bgmMasterGain.gain.cancelScheduledValues(now);
      this.bgmMasterGain.gain.setValueAtTime(
        Math.max(0.0001, this.bgmMasterGain.gain.value),
        now,
      );
      this.bgmMasterGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
    }

    const stopAt = this.ctx ? this.ctx.currentTime + (immediate ? 0.07 : 0.24) : 0;
    for (const osc of this.activeProcOscs) {
      try {
        osc.stop(stopAt);
      } catch {
        // 已停止的振荡器无需重复处理
      }
    }
    this.activeProcOscs.clear();
  }

  private tickProceduralScheduler(): void {
    if (!this.enabled || !this.procActiveRealm || !this.ctx || !this.bgmBusInput) {
      return;
    }
    // 浏览器未解锁自动播放前不堆积待播节点
    if (this.ctx.state !== 'running') {
      this.procNextTime = this.ctx.currentTime + 0.06;
      return;
    }

    const theme = PROCEDURAL_THEMES[this.procActiveRealm];
    const now = this.ctx.currentTime;

    // 缓慢自然的低通滤波呼吸起伏（周期 ~12s），避免听感僵硬或高频毛刺
    this.procBreathPhase += 0.052;
    if (this.bgmFilter) {
      const breathRatio = 1 + Math.sin(this.procBreathPhase) * 0.17;
      this.bgmFilter.frequency.setTargetAtTime(theme.filterHz * breathRatio, now, 0.45);
    }

    // 标签页切后台恢复时重置调度起点，防止积压音符同时炸响
    if (this.procNextTime < now - 0.12) {
      this.procNextTime = now + 0.05;
    }

    const lookaheadEnd = now + 0.26;
    while (this.procNextTime < lookaheadEnd) {
      this.scheduleThemeStep(this.ctx, this.bgmBusInput, theme, this.procStepIndex, this.procNextTime);
      this.procStepIndex += 1;
      this.procNextTime += theme.stepDuration;
    }
  }

  private scheduleThemeStep(
    ctx: AudioContext,
    dest: AudioNode,
    theme: ProceduralTheme,
    stepIndex: number,
    time: number,
  ): void {
    const firstBar = theme.bars[0];
    if (!firstBar) {
      return;
    }
    const stepsPerBar = firstBar.melody.length;
    const barIdx = Math.floor(stepIndex / stepsPerBar) % theme.bars.length;
    const stepInBar = stepIndex % stepsPerBar;
    const bar = theme.bars[barIdx] ?? firstBar;
    const barDuration = stepsPerBar * theme.stepDuration;

    // 每小节首拍触发柔暖垫音和弦
    if (stepInBar === 0) {
      const padVol = theme.voiceStyle === 'lullaby' ? 0.06 : 0.048;
      const padAttack = theme.voiceStyle === 'lullaby' ? 1.1 : 0.85;
      for (const midi of bar.pad) {
        this.schedulePadVoice(ctx, dest, midiToFreq(midi), time, barDuration + 0.55, padVol, padAttack);
      }
    }

    const noteMidi = bar.melody[stepInBar];
    if (noteMidi === null || noteMidi === undefined) {
      return;
    }

    const freq = midiToFreq(noteMidi);
    // 乐句呼吸动态：让每个小节像现场轻弹一样自然起伏
    const phraseBreath = 0.86 + Math.sin(stepIndex * 0.24) * 0.14;
    if (theme.voiceStyle === 'harp') {
      const accent = (stepInBar % 4 === 0 ? 1.12 : 0.9) * phraseBreath;
      this.schedulePluckVoice(ctx, dest, freq, time, 1.08, 'triangle', 0.135 * accent, 0.015);
      if (stepInBar % 2 === 0) {
        this.schedulePluckVoice(ctx, dest, freq * 2, time, 0.72, 'sine', 0.032 * accent, 0.02);
      }
    } else if (theme.voiceStyle === 'pianoBell') {
      this.schedulePluckVoice(ctx, dest, freq, time, 2.3, 'sine', 0.165 * phraseBreath, 0.018);
      this.schedulePluckVoice(ctx, dest, freq * 2, time, 0.85, 'triangle', 0.04 * phraseBreath, 0.014);
      this.schedulePluckVoice(ctx, dest, freq * 3, time, 0.34, 'sine', 0.012 * phraseBreath, 0.01);
      if (stepInBar === 0 && bar.pad[0] !== undefined) {
        this.schedulePluckVoice(ctx, dest, midiToFreq(bar.pad[0]), time, 2.55, 'sine', 0.1 * phraseBreath, 0.028);
      }
    } else if (theme.voiceStyle === 'musicBox') {
      this.schedulePluckVoice(ctx, dest, freq, time, 1.32, 'sine', 0.132 * phraseBreath, 0.012);
      this.schedulePluckVoice(ctx, dest, freq * 2, time, 0.65, 'sine', 0.032 * phraseBreath, 0.01);
      if ((stepInBar === 0 || stepInBar === 4) && bar.pad[1] !== undefined) {
        this.schedulePluckVoice(ctx, dest, midiToFreq(bar.pad[1]), time, 0.72, 'triangle', 0.078 * phraseBreath, 0.018);
      }
    } else {
      // pastoral lullaby：柔和五声音阶风铃与轻暖高音泛音
      this.schedulePluckVoice(ctx, dest, freq, time, 2.05, 'sine', 0.138 * phraseBreath, 0.042);
      this.schedulePluckVoice(ctx, dest, freq * 1.5, time + 0.02, 1.15, 'sine', 0.02 * phraseBreath, 0.048);
    }
  }

  private schedulePluckVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    time: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    attack: number,
  ): void {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(volume, time + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(gain);
      gain.connect(dest);

      this.activeProcOscs.add(osc);
      osc.onended = () => {
        this.activeProcOscs.delete(osc);
        osc.disconnect();
        gain.disconnect();
      };

      osc.start(time);
      osc.stop(time + duration + 0.03);
    } catch {
      // 忽略 AudioContext 处于关闭过渡时的瞬时调度异常
    }
  }

  private schedulePadVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    time: number,
    duration: number,
    volume: number,
    attack: number,
  ): void {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      // 轻微音分微偏营造柔和弦乐空气感
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 6, time);

      const releaseStart = Math.max(time + attack + 0.1, time + duration - 0.85);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(volume, time + attack);
      gain.gain.setValueAtTime(volume, releaseStart);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(gain);
      gain.connect(dest);

      this.activeProcOscs.add(osc);
      osc.onended = () => {
        this.activeProcOscs.delete(osc);
        osc.disconnect();
        gain.disconnect();
      };

      osc.start(time);
      osc.stop(time + duration + 0.05);
    } catch {
      // 忽略 AudioContext 处于关闭过渡时的瞬时调度异常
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

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playFilteredNoise(
    duration: number,
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    q: number,
    volume: number,
    attack = 0.006,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(startFreq, now);
      if (endFreq !== startFreq) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      filter.Q.setValueAtTime(q, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      src.onended = () => {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
      };

      src.start(now);
      src.stop(now + duration + 0.02);
    } catch (err) {
      console.warn('[SoundEngine] Noise playback failed:', err);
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
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (err) {
      console.warn('[SoundEngine] Tone playback failed:', err);
    }
  }

  /**
   * 按地表材质播放脚步声：石殿清脆轻踏、教堂温润木板回响、樱径与牧野柔和草叶沙沙声。
   */
  public playFootstep(surface: FootstepSurface = 'stone'): void {
    this.stepParity = !this.stepParity;
    const pitchJitter = 0.96 + Math.random() * 0.08;

    if (surface === 'wood') {
      const body = (this.stepParity ? 112 : 128) * pitchJitter;
      const knock = (this.stepParity ? 295 : 330) * pitchJitter;
      this.playTone(body, 0.075, 'triangle', 0.036, 0, 58);
      this.playTone(knock, 0.038, 'sine', 0.016, 0.004, 175);
      this.playFilteredNoise(0.042, 'lowpass', 720, 420, 0.8, 0.012, 0.005);
      return;
    }

    if (surface === 'grass') {
      const rustleStart = (this.stepParity ? 1050 : 1220) * pitchJitter;
      this.playFilteredNoise(0.088, 'bandpass', rustleStart, 560, 1.3, 0.026, 0.016);
      this.playTone((this.stepParity ? 90 : 102) * pitchJitter, 0.048, 'sine', 0.016, 0, 52);
      return;
    }

    // stone（默认）：柔和清脆石阶轻叩
    const base = (this.stepParity ? 156 : 180) * pitchJitter;
    this.playTone(base, 0.05, 'triangle', 0.028, 0, 78);
    this.playFilteredNoise(0.024, 'bandpass', 1850 * pitchJitter, 1100, 2.2, 0.018, 0.003);
  }

  public playCursor(): void {
    this.playTone(784, 0.07, 'triangle', 0.055);
  }

  /**
   * 轻盈探索跳跃音效：柔和上扬的双层气流滑音，清脆不刺耳。
   */
  public playJump(): void {
    this.playTone(290, 0.115, 'triangle', 0.038, 0, 590);
    this.playTone(560, 0.09, 'sine', 0.022, 0.015, 880);
  }

  /**
   * 水晶圣坛检视音效：晶莹通透的三音上行琶音（C5-E5-G5）+ 清亮高音水晶和声尾韵。
   */
  public playCrystalInspect(): void {
    // 温暖五度基音垫底
    this.playTone(261.63, 0.78, 'sine', 0.024, 0);
    this.playTone(392.0, 0.74, 'sine', 0.02, 0.02);

    // 核心三音上行晶莹琶音（C5 -> E5 -> G5）
    const triad = [523.25, 659.25, 783.99];
    triad.forEach((freq, i) => {
      const delay = i * 0.056;
      this.playTone(freq, 0.56, 'sine', 0.044, delay);
      this.playTone(freq * 2, 0.36, 'triangle', 0.012, delay + 0.008);
    });

    // 通透高音水晶和声余韵（B5 / D6 / G6 错落回响）
    const shimmer = [987.77, 1174.66, 1567.98];
    shimmer.forEach((freq, i) => {
      const delay = 0.175 + i * 0.055;
      this.playTone(freq, 0.68, 'sine', 0.028 - i * 0.004, delay);
      // 柔和延迟尾韵，营造殿堂水晶回响
      this.playTone(freq, 0.52, 'sine', 0.011, delay + 0.17);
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

  /**
   * 八方旅人风格温柔对话音：低通三角波叠加轻柔音高微随机，告别刺耳机械蜂鸣。
   */
  public playDialogueBlip(): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    try {
      this.dialogueBlipCounter += 1;
      const phraseNotes = [523.25, 554.37, 587.33, 554.37, 493.88, 523.25];
      const baseFreq = phraseNotes[this.dialogueBlipCounter % phraseNotes.length] ?? 523.25;
      const jitter = 0.955 + Math.random() * 0.09;
      const freq = baseFreq * jitter;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const harmonicGain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.048);

      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 2, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, now);
      filter.Q.setValueAtTime(0.6, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.022, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.056);

      harmonicGain.gain.setValueAtTime(0.22, now);

      osc.connect(filter);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.onended = () => {
        osc.disconnect();
        harmonic.disconnect();
        harmonicGain.disconnect();
        filter.disconnect();
        gain.disconnect();
      };

      osc.start(now);
      harmonic.start(now);
      osc.stop(now + 0.068);
      harmonic.stop(now + 0.068);
    } catch (err) {
      console.warn('[SoundEngine] Dialogue blip failed:', err);
    }
  }

  public dispose(): void {
    this.bgmRequestToken += 1;
    this.stopProceduralBgm(true);
    this.stopAudioElement();

    this.bgmBusInput?.disconnect();
    this.bgmFilter?.disconnect();
    this.bgmMasterGain?.disconnect();
    this.bgmCompressor?.disconnect();
    this.bgmDelay?.disconnect();
    this.bgmDelayFilter?.disconnect();
    this.bgmDelayFeedback?.disconnect();
    this.bgmDelayWet?.disconnect();

    this.bgmBusInput = null;
    this.bgmFilter = null;
    this.bgmMasterGain = null;
    this.bgmCompressor = null;
    this.bgmDelay = null;
    this.bgmDelayFilter = null;
    this.bgmDelayFeedback = null;
    this.bgmDelayWet = null;
    this.noiseBuffer = null;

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
