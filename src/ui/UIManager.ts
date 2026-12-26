import { createFF7PortraitDataUrl } from '../art/churchTextures';
import { createRemakePortraitDataUrl } from '../art/sakuraTextures';
import { PORTFOLIO_DATA, type ProjectItem } from '../data/portfolio';
import { CHURCH_DIALOGUES } from '../world/churchLayout';
import { MEADOW_DIALOGUES } from '../world/meadowLayout';
import {
  PALACE_EXHIBITS,
  PALACE_REALM,
  type PalaceExhibit,
  type PalaceZone,
} from '../world/palaceLayout';
import { SAKURA_DIALOGUES } from '../world/sakuraLayout';
import type { GraphicsQuality } from '../world/HD2DRenderer';
import type { HeroSkin } from '../world/PlayerController';
import type { RealmDefinition, RealmId } from '../world/realmTypes';

export interface DialogueChoice {
  label: string;
  primary?: boolean;
  onSelect: () => void;
}

const NPC_PORTRAIT_FILES: Record<string, string> = {
  aerith: './art/npc-aerith-portrait.png?v=6',
  cloud: './art/npc-cloud-portrait.png?v=6',
  tifa: './art/npc-tifa-portrait.png?v=6',
  zack: './art/npc-zack-portrait.png?v=6',
  shinoaki: './art/npc-shinoaki-portrait.png?v=6',
  hinata: './art/npc-hinata-portrait.png?v=1',
  nanako: './art/npc-nanako-portrait.png?v=6',
  eiko: './art/npc-eiko-portrait.png?v=6',
};

const QUEST_HALL_LABELS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'arcane-library-skills', label: 'Skills Grimoire' },
  { id: 'royal-throne-about', label: 'Creator Chronicle' },
  { id: 'crystal-waystone-contact', label: 'Contact Waystone' },
];

export interface UIActions {
  onStartExplore: () => void;
  onSwitchRealm: (target: RealmId) => void;
  onTeleportToExhibit: (exhibit: PalaceExhibit) => void;
  onWalkToExhibit?: (exhibit: PalaceExhibit) => void;
  onInteractCurrent: () => void;
  onCycleQuality: () => GraphicsQuality;
  onCycleCharacter: () => HeroSkin;
  onToggleSound: () => boolean;
  onLoadBgmFile: (file: File) => string;
  onJoystickChange: (x: number, z: number) => void;
  onModalStateChange: (isOpen: boolean) => void;
  onPlayCursor: () => void;
  onPlayClose: () => void;
  onPlayDialogueBlip: () => void;
}

function formatQualityLabel(quality: GraphicsQuality): string {
  if (quality === 'medium') {
    return 'MED';
  }
  return quality.toUpperCase();
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

function sanitizeExternalUrl(raw: string | undefined): string | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function createSafeLink(label: string, rawUrl: string | undefined, primary = false): HTMLAnchorElement | null {
  const safeHref = sanitizeExternalUrl(rawUrl);
  if (!safeHref) {
    return null;
  }
  const anchor = el('a', primary ? 'ff-btn ff-btn--primary' : 'ff-btn', label);
  anchor.href = safeHref;
  if (!safeHref.startsWith('mailto:')) {
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
  }
  return anchor;
}

export class UIManager {
  private readonly root: HTMLElement;
  private readonly actions: UIActions;
  private readonly projectIds = new Set<string>(PORTFOLIO_DATA.projects.map((p) => p.id));

  private readonly titleScreen: HTMLElement;
  private readonly portraitImg: HTMLImageElement;
  private readonly heroBtn: HTMLButtonElement;
  private readonly progressText: HTMLElement;
  private readonly visionsText: HTMLElement;
  private readonly progressFill: HTMLElement;
  private readonly qualityBtn: HTMLButtonElement;
  private readonly bgmInput: HTMLInputElement;
  private readonly soundBtn: HTMLButtonElement;
  private readonly hideUiBtn: HTMLButtonElement;
  private readonly hudWhisperEl: HTMLButtonElement;
  private readonly questLogEl: HTMLElement;
  private readonly questCountEl: HTMLElement;
  private readonly questToggleBtn: HTMLButtonElement;
  private readonly questListEl: HTMLElement;
  private readonly zoneBanner: HTMLElement;
  private readonly zoneNameEl: HTMLElement;
  private readonly zoneSubEl: HTMLElement;
  private readonly worldPrompt: HTMLElement;
  private readonly worldPromptText: HTMLElement;
  private readonly minimapWrap: HTMLElement;
  private readonly mapTabPalace: HTMLButtonElement;
  private readonly mapTabChurch: HTMLButtonElement;
  private readonly mapTabSakura: HTMLButtonElement;
  private readonly mapTabMeadow: HTMLButtonElement;
  private readonly minimapCanvas: HTMLCanvasElement;
  private readonly minimapCtx: CanvasRenderingContext2D | null;
  private readonly dialogueBox: HTMLElement;
  private readonly dialoguePortraitEl: HTMLImageElement;
  private readonly dialogueNameEl: HTMLElement;
  private readonly dialogueRoleEl: HTMLElement;
  private readonly dialogueTextEl: HTMLElement;
  private readonly dialogueChoicesEl: HTMLElement;
  private readonly dialoguePageEl: HTMLElement;
  private readonly dialogueCaretEl: HTMLElement;
  private readonly dialogueNextBtn: HTMLButtonElement;
  private readonly modalBackdrop: HTMLElement;
  private readonly modalCard: HTMLElement;
  private readonly drawerBackdrop: HTMLElement;
  private readonly drawerBody: HTMLElement;
  private readonly codexProgressLabel: HTMLElement;
  private readonly codexPips: HTMLElement[] = [];
  private readonly masteryBannerEl: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly realmFadeEl: HTMLElement;
  private readonly mobileControls: HTMLElement;
  private readonly mobileInteractBtn: HTMLButtonElement;

  private activeRealm: RealmDefinition = PALACE_REALM;
  private activeDialogueLines: string[] = PORTFOLIO_DATA.archivistDialogue.lines;
  private readonly ff7PortraitCache = new Map<string, string>();
  private readonly remakePortraitCache = new Map<string, string>();

  private titleOpen = true;
  private hudHidden = false;
  private questCollapsed = false;
  private modalOpen = false;
  private drawerOpen = false;
  private dialogueOpen = false;
  private dialogueIndex = 0;
  private dialogueFullChars: string[] = [];
  private dialogueTypedLen = 0;
  private dialogueTypingTimer: number | null = null;
  private masteryShown = false;
  private masteryVisible = false;
  private lastPromptX = Number.NaN;
  private lastPromptY = Number.NaN;
  private lastPromptLabel = '';
  private currentZoneId = '';
  private zoneBannerTimer: number | null = null;
  private toastTimer: number | null = null;
  private activeMinimapExhibitHits: Array<{ x: number; y: number; exhibit: PalaceExhibit }> = [];
  private discoveredIds = new Set<string>();

  constructor(root: HTMLElement, actions: UIActions, initialQuality: GraphicsQuality) {
    this.root = root;
    this.root.classList.add('title-active');
    this.actions = actions;
    this.questCollapsed = typeof window !== 'undefined' && window.innerWidth <= 960;

    // --- 1. 电影感半透明 HD-2D 标题幕（背后透出实时 3D 星辉圣殿） ---
    this.titleScreen = el('div', 'title-screen');
    const heroWrap = el('div', 'title-hero-wrap');

    const emblemStage = el('div', 'title-emblem-stage');
    const keyArt = el('img', 'title-keyart-img');
    keyArt.src = './art/title-keyart.png?v=6';
    keyArt.alt = 'Azur Starfield Celestial Compass Emblem';
    emblemStage.append(keyArt);

    const wordmark = el('div', 'title-wordmark');
    wordmark.append(
      el('div', 'title-eyebrow', PORTFOLIO_DATA.palaceSubtitle),
      el(
        'h1',
        'title-ff-line',
        `${PORTFOLIO_DATA.palaceTitleTop}  ${PORTFOLIO_DATA.palaceTitleMain}`,
      ),
      el('div', 'title-ff-rule'),
    );
    emblemStage.append(wordmark);

    heroWrap.append(
      emblemStage,
      el('div', 'title-owner-badge', `${PORTFOLIO_DATA.owner.name} (@${PORTFOLIO_DATA.owner.handle}) · ${PORTFOLIO_DATA.owner.title}`),
    );

    const titleMenu = el('div', 'title-menu');
    const enterBtn = el('button', 'title-cmd title-cmd--primary');
    enterBtn.type = 'button';
    enterBtn.append(el('span', 'title-cmd-diamond', '✦'), el('span', undefined, 'BEGIN EXPLORATION'));
    enterBtn.addEventListener('click', () => {
      this.dismissTitle();
      this.actions.onStartExplore();
    });

    const quickBtn = el('button', 'title-cmd title-cmd--secondary');
    quickBtn.type = 'button';
    quickBtn.append(
      el('span', 'title-cmd-diamond', '✦'),
      el('span', undefined, `PORTFOLIO CODEX (${PORTFOLIO_DATA.projects.length})`),
    );
    quickBtn.addEventListener('click', () => {
      this.dismissTitle();
      this.actions.onStartExplore();
      this.openDrawer();
    });

    titleMenu.append(enterBtn, quickBtn);
    heroWrap.append(titleMenu);

    const titleControls = el('div', 'title-controls');
    const addHint = (key: string, desc: string): void => {
      const span = el('span');
      span.append(el('span', 'kbd', key), document.createTextNode(` ${desc}`));
      titleControls.append(span);
    };
    addHint('WASD / Click', 'Move');
    addHint('Shift', 'Dash');
    addHint('E / Click', 'Inspect Shrine');
    addHint('H', 'Photo Mode');
    heroWrap.append(titleControls);

    this.titleScreen.append(heroWrap);
    this.root.append(this.titleScreen);

    // --- 2. 顶部精简 HUD（左侧 45° 菱形立绘与进度铭牌 + 右侧鎏金快捷操作栏） ---
    const hudTop = el('div', 'hud-top');
    const partyUnit = el('div', 'hud-party-unit');

    const diamondFrame = el('div', 'hud-diamond-frame');
    diamondFrame.title = 'Click to switch character [C]';
    diamondFrame.addEventListener('click', () => {
      const nextSkin = this.actions.onCycleCharacter();
      this.applyHeroSkin(nextSkin);
    });
    this.portraitImg = el('img', 'hud-diamond-portrait');
    this.portraitImg.src = './art/hero-portrait.png';
    this.portraitImg.alt = `${PORTFOLIO_DATA.owner.name} Portrait`;
    diamondFrame.append(this.portraitImg);

    const statusPlate = el('div', 'ff-panel hud-status-plate');
    const statusHead = el('div', 'hud-status-head');
    const brandName = el('div', 'hud-brand-name');
    brandName.append(
      document.createTextNode(`${PORTFOLIO_DATA.owner.name} `),
      el('span', 'hud-brand-handle', `@${PORTFOLIO_DATA.owner.handle}`),
    );
    statusHead.append(
      brandName,
      el('span', 'hud-brand-class', 'LV 99'),
    );

    const barRow = el('div', 'hud-bar-row');
    this.progressText = el('span', 'hud-progress-label', `PROJECTS 0/${PORTFOLIO_DATA.projects.length}`);
    const barTrack = el('div', 'hud-bar-track');
    this.progressFill = el('div', 'hud-bar-fill');
    this.progressFill.style.width = '0%';
    barTrack.append(this.progressFill);
    this.visionsText = el('span', 'hud-visions-count', `0/${PALACE_EXHIBITS.length}`);
    this.visionsText.title = 'Total sanctuary visions discovered';
    barRow.append(this.progressText, barTrack, this.visionsText);

    statusPlate.append(statusHead, barRow);
    partyUnit.append(diamondFrame, statusPlate);
    hudTop.append(partyUnit);

    const hudActions = el('div', 'hud-actions');
    const projectsBtn = el(
      'button',
      'ff-btn ff-btn--primary hud-codex-btn',
      `✦ Portfolio Codex (${PORTFOLIO_DATA.projects.length})`,
    );
    projectsBtn.type = 'button';
    projectsBtn.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.toggleDrawer();
    });

    const mapBtn = el('button', 'ff-btn ff-btn--ghost hud-map-btn', 'Map');
    mapBtn.type = 'button';
    mapBtn.title = 'Toggle World Map [M]';
    mapBtn.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.toggleMinimap();
    });

    const utilityBar = el('div', 'ff-panel hud-utility-bar');

    this.heroBtn = el('button', 'ff-btn ff-btn--mini', 'Hero');
    this.heroBtn.type = 'button';
    this.heroBtn.title = 'Switch Hero [C]';
    this.heroBtn.addEventListener('click', () => {
      const nextSkin = this.actions.onCycleCharacter();
      this.applyHeroSkin(nextSkin);
    });

    this.qualityBtn = el('button', 'ff-btn ff-btn--mini', `GFX ${formatQualityLabel(initialQuality)}`);
    this.qualityBtn.type = 'button';
    this.qualityBtn.title = 'Cycle Graphics Quality';
    this.qualityBtn.addEventListener('click', () => {
      const next = this.actions.onCycleQuality();
      this.qualityBtn.textContent = `GFX ${formatQualityLabel(next)}`;
      this.showToast(`Graphics: ${next.toUpperCase()}`);
    });

    this.bgmInput = el('input');
    this.bgmInput.type = 'file';
    this.bgmInput.accept = 'audio/*';
    this.bgmInput.style.display = 'none';
    this.bgmInput.addEventListener('change', () => {
      const file = this.bgmInput.files?.[0];
      if (!file) {
        return;
      }
      const trackName = this.actions.onLoadBgmFile(file);
      this.soundBtn.textContent = '♪ ON';
      this.showToast(`♪ ${this.activeRealm.name}: ${trackName}`);
      this.bgmInput.value = '';
    });

    const bgmBtn = el('button', 'ff-btn ff-btn--mini', 'BGM');
    bgmBtn.type = 'button';
    bgmBtn.title = 'Load an MP3/OGG/WAV OST for this realm';
    bgmBtn.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.bgmInput.click();
    });

    this.soundBtn = el('button', 'ff-btn ff-btn--mini', '♪ ON');
    this.soundBtn.type = 'button';
    this.soundBtn.title = 'Toggle Audio';
    this.soundBtn.addEventListener('click', () => {
      const on = this.actions.onToggleSound();
      this.soundBtn.textContent = on ? '♪ ON' : '♪ OFF';
    });

    this.hideUiBtn = el('button', 'ff-btn ff-btn--mini', 'Hide UI [H]');
    this.hideUiBtn.type = 'button';
    this.hideUiBtn.title = 'Toggle Photo Mode [H]';
    this.hideUiBtn.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.toggleHudHidden();
    });

    utilityBar.append(this.heroBtn, this.qualityBtn, bgmBtn, this.bgmInput, this.soundBtn, this.hideUiBtn);
    hudActions.append(projectsBtn, mapBtn, utilityBar);
    hudTop.append(hudActions);
    this.root.append(hudTop);

    // --- 2b. 左侧可折叠 JRPG 作品任务追踪器（Portfolio Quest Log） ---
    this.questLogEl = el('aside', 'ff-panel quest-log');
    if (this.questCollapsed) {
      this.questLogEl.classList.add('collapsed');
    }
    const questHead = el('div', 'quest-log-header');
    const questTitleWrap = el('div', 'quest-log-title-wrap');
    questTitleWrap.append(
      el('span', 'quest-log-star', '✦'),
      el('span', 'quest-log-title', 'PORTFOLIO QUEST'),
    );
    const questHeadRight = el('div', 'quest-log-head-right');
    this.questCountEl = el('span', 'quest-log-count', `0/${PORTFOLIO_DATA.projects.length}`);
    this.questToggleBtn = el('button', 'quest-log-toggle', this.questCollapsed ? '+' : '–');
    this.questToggleBtn.type = 'button';
    this.questToggleBtn.title = 'Collapse / expand quest log';
    this.questToggleBtn.setAttribute('aria-expanded', String(!this.questCollapsed));
    this.questToggleBtn.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.questCollapsed = !this.questCollapsed;
      this.questLogEl.classList.toggle('collapsed', this.questCollapsed);
      this.questToggleBtn.textContent = this.questCollapsed ? '+' : '–';
      this.questToggleBtn.setAttribute('aria-expanded', String(!this.questCollapsed));
    });
    questHeadRight.append(this.questCountEl, this.questToggleBtn);
    questHead.append(questTitleWrap, questHeadRight);

    this.questListEl = el('div', 'quest-log-body');
    this.questLogEl.append(questHead, this.questListEl);
    this.root.append(this.questLogEl);

    // --- 2c. 摄影模式右下角轻提示（仅在 hud-hidden 时淡入） ---
    this.hudWhisperEl = el('button', 'ff-panel hud-whisper', 'Press [H] to show UI');
    this.hudWhisperEl.type = 'button';
    this.hudWhisperEl.title = 'Restore HUD';
    this.hudWhisperEl.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.setHudHidden(false);
    });
    this.root.append(this.hudWhisperEl);

    // --- 3. Zone Arrival Ribbon ---
    this.zoneBanner = el('div', 'zone-banner');
    this.zoneNameEl = el('div', 'zone-banner-name');
    this.zoneSubEl = el('div', 'zone-banner-sub');
    this.zoneBanner.append(this.zoneNameEl, this.zoneSubEl);
    this.root.append(this.zoneBanner);

    // --- 4. Floating World-Space Prompt ---
    this.worldPrompt = el('div', 'ff-panel world-prompt hidden');
    this.worldPrompt.append(el('span', 'world-prompt-key', 'E'));
    this.worldPromptText = el('span', 'world-prompt-text', 'Inspect');
    this.worldPrompt.append(this.worldPromptText);
    this.worldPrompt.addEventListener('click', () => {
      this.actions.onInteractCurrent();
    });
    this.root.append(this.worldPrompt);

    // --- 5. Bottom-Left Controls Bar ---
    const controlsBar = el('div', 'ff-panel controls-bar');
    const appendControl = (k: string, label: string): void => {
      const wrap = el('span');
      wrap.append(el('span', 'kbd', k), document.createTextNode(` ${label}`));
      controlsBar.append(wrap);
    };
    appendControl('WASD / Click', 'Move');
    appendControl('Shift', 'Dash');
    appendControl('Space', 'Jump');
    appendControl('Scroll', 'Zoom');
    appendControl('R-Drag', 'Orbit');
    appendControl('E', 'Inspect');
    appendControl('P', 'Codex');
    appendControl('H', 'Photo');
    this.root.append(controlsBar);

    // --- 6. Interactive World Map (switch across all 4 realms + warp to any diamond) ---
    this.minimapWrap = el('div', 'ff-panel minimap-wrap');
    const mapHeader = el('div', 'minimap-header');
    mapHeader.append(el('span', undefined, 'WORLD MAP'), el('span', 'minimap-key', '[M]'));

    const mapTabs = el('div', 'minimap-tabs');
    this.mapTabPalace = el('button', 'minimap-tab active', 'Starlight');
    this.mapTabPalace.type = 'button';
    this.mapTabPalace.addEventListener('click', () => {
      if (this.activeRealm.id !== 'palace') {
        this.actions.onSwitchRealm('palace');
      }
    });
    this.mapTabChurch = el('button', 'minimap-tab', 'Church');
    this.mapTabChurch.type = 'button';
    this.mapTabChurch.addEventListener('click', () => {
      if (this.activeRealm.id !== 'church') {
        this.actions.onSwitchRealm('church');
      }
    });
    this.mapTabSakura = el('button', 'minimap-tab', 'Sakura');
    this.mapTabSakura.type = 'button';
    this.mapTabSakura.addEventListener('click', () => {
      if (this.activeRealm.id !== 'sakura') {
        this.actions.onSwitchRealm('sakura');
      }
    });
    this.mapTabMeadow = el('button', 'minimap-tab', 'Meadow');
    this.mapTabMeadow.type = 'button';
    this.mapTabMeadow.addEventListener('click', () => {
      if (this.activeRealm.id !== 'meadow') {
        this.actions.onSwitchRealm('meadow');
      }
    });
    mapTabs.append(this.mapTabPalace, this.mapTabChurch, this.mapTabSakura, this.mapTabMeadow);

    this.minimapCanvas = el('canvas', 'minimap-canvas');
    this.minimapCanvas.width = 152;
    this.minimapCanvas.height = 196;
    this.minimapCtx = this.minimapCanvas.getContext('2d');
    this.minimapCanvas.addEventListener('click', this.handleMinimapClick);
    this.minimapWrap.append(
      mapHeader,
      mapTabs,
      this.minimapCanvas,
      el('div', 'minimap-hint', 'Switch realm or click gem'),
    );
    this.root.append(this.minimapWrap);

    // --- 7. Compact RPG Dialogue Box (Palace Archivist + Realm Cast · 逐字打字机演出) ---
    this.dialogueBox = el('div', 'ff-panel dialogue-box hidden');
    this.dialoguePortraitEl = el('img', 'dialogue-portrait');
    this.dialoguePortraitEl.src = './art/archivist-portrait.png?v=6';
    this.dialoguePortraitEl.alt = PORTFOLIO_DATA.archivistDialogue.speaker;

    const dialogueBody = el('div', 'dialogue-body');
    const speakerRow = el('div', 'dialogue-speaker');
    this.dialogueNameEl = el('span', 'dialogue-name', PORTFOLIO_DATA.archivistDialogue.speaker);
    this.dialogueRoleEl = el('span', 'dialogue-role', PORTFOLIO_DATA.archivistDialogue.title);
    speakerRow.append(this.dialogueNameEl, this.dialogueRoleEl);
    this.dialogueTextEl = el('p', 'dialogue-text');
    this.dialogueTextEl.title = 'Click or press [E] to advance';
    this.dialogueTextEl.addEventListener('click', () => this.advanceDialogue());
    this.dialogueChoicesEl = el('div', 'dialogue-choices hidden');

    const dialogueFooter = el('div', 'dialogue-footer');
    this.dialoguePageEl = el('span', 'dialogue-page', '1 / 2');
    const dialogueFooterRight = el('div', 'dialogue-footer-right');
    this.dialogueCaretEl = el('span', 'dialogue-caret', '▼');
    this.dialogueCaretEl.setAttribute('aria-hidden', 'true');
    this.dialogueNextBtn = el('button', 'ff-btn ff-btn--ghost', 'NEXT [E]');
    this.dialogueNextBtn.type = 'button';
    this.dialogueNextBtn.addEventListener('click', () => this.advanceDialogue());
    dialogueFooterRight.append(this.dialogueCaretEl, this.dialogueNextBtn);
    dialogueFooter.append(this.dialoguePageEl, dialogueFooterRight);

    dialogueBody.append(speakerRow, this.dialogueTextEl, this.dialogueChoicesEl, dialogueFooter);
    this.dialogueBox.append(this.dialoguePortraitEl, dialogueBody);
    this.root.append(this.dialogueBox);

    // --- 8. Crystal Chronicle Exhibit Modal ---
    this.modalBackdrop = el('div', 'modal-backdrop hidden');
    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) {
        this.closeModal();
      }
    });
    this.modalCard = el('div', 'ff-panel modal-card');
    this.modalBackdrop.append(this.modalCard);
    this.root.append(this.modalBackdrop);

    // --- 9. Portfolio Codex Drawer（含 6 格鎏金完成度条 + 一键 Guided Tour） ---
    this.drawerBackdrop = el('div', 'drawer-backdrop hidden');
    this.drawerBackdrop.addEventListener('click', (e) => {
      if (e.target === this.drawerBackdrop) {
        this.closeDrawer();
      }
    });
    const drawerPanel = el('div', 'ff-panel drawer-panel');
    const drawerHeader = el('div', 'modal-header drawer-header');
    const drawerTitles = el('div');
    drawerTitles.append(
      el('div', 'modal-eyebrow', 'PORTFOLIO CODEX'),
      el('h2', 'modal-title', `${PORTFOLIO_DATA.owner.name}'s Chronicle`),
      el('div', 'modal-subtitle', PORTFOLIO_DATA.owner.title),
    );
    const drawerCloseBtn = el('button', 'ff-btn ff-btn--ghost modal-close-btn', '✕');
    drawerCloseBtn.type = 'button';
    drawerCloseBtn.setAttribute('aria-label', 'Close Codex');
    drawerCloseBtn.addEventListener('click', () => this.closeDrawer());
    drawerHeader.append(drawerTitles, drawerCloseBtn);

    const drawerTourStrip = el('div', 'drawer-tour-strip');
    const codexProgressWrap = el('div', 'codex-progress-wrap');
    const codexProgressHead = el('div', 'codex-progress-head');
    this.codexProgressLabel = el('span', 'codex-progress-label', `0 / ${PORTFOLIO_DATA.projects.length} CHRONICLES`);
    codexProgressHead.append(el('span', 'codex-progress-eyebrow', 'DISCOVERY'), this.codexProgressLabel);
    const codexPipsRow = el('div', 'codex-pips');
    for (const proj of PORTFOLIO_DATA.projects) {
      const pip = el('span', 'codex-pip');
      pip.title = proj.title;
      this.codexPips.push(pip);
      codexPipsRow.append(pip);
    }
    codexProgressWrap.append(codexProgressHead, codexPipsRow);

    const startTourBtn = el('button', 'ff-btn ff-btn--tour codex-tour-btn', '✦ Start Guided Tour');
    startTourBtn.type = 'button';
    startTourBtn.title = 'Walk to the next undiscovered project shrine';
    startTourBtn.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.startGuidedTour();
    });
    drawerTourStrip.append(codexProgressWrap, startTourBtn);

    this.drawerBody = el('div', 'drawer-body');
    drawerPanel.append(drawerHeader, drawerTourStrip, this.drawerBody);
    this.drawerBackdrop.append(drawerPanel);
    this.root.append(this.drawerBackdrop);

    // --- 9b. 6/6 全作品探索达成仪式横幅（Sanctuary Mastered Banner） ---
    this.masteryBannerEl = el('div', 'ff-panel mastery-banner hidden');
    const masteryTop = el('div', 'mastery-banner-top');
    const masteryHead = el('div', 'mastery-banner-head');
    masteryHead.append(
      el('div', 'mastery-eyebrow', `✦ SANCTUARY MASTERED · ${PORTFOLIO_DATA.projects.length}/${PORTFOLIO_DATA.projects.length}`),
      el('div', 'mastery-title', 'ALL 6 CHRONICLES DISCOVERED'),
      el('div', 'mastery-sub', `You've explored all of ${PORTFOLIO_DATA.owner.name}'s projects — connect directly below.`),
    );
    const masteryCloseBtn = el('button', 'ff-btn ff-btn--ghost modal-close-btn', '✕');
    masteryCloseBtn.type = 'button';
    masteryCloseBtn.setAttribute('aria-label', 'Dismiss mastery banner');
    masteryCloseBtn.addEventListener('click', () => this.hideMasteryBanner());
    masteryTop.append(masteryHead, masteryCloseBtn);

    const masteryActions = el('div', 'mastery-actions');
    const masteryContactBtn = el('button', 'ff-btn ff-btn--primary', '✦ Contact Waystone');
    masteryContactBtn.type = 'button';
    masteryContactBtn.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.hideMasteryBanner();
      this.openContactModal();
    });
    masteryActions.append(masteryContactBtn);
    const masteryLi = createSafeLink('✦ LinkedIn', PORTFOLIO_DATA.owner.linkedinUrl, false);
    const masteryGh = createSafeLink('GitHub', PORTFOLIO_DATA.owner.githubUrl, false);
    if (masteryLi) masteryActions.append(masteryLi);
    if (masteryGh) masteryActions.append(masteryGh);

    this.masteryBannerEl.append(masteryTop, masteryActions);
    this.root.append(this.masteryBannerEl);

    // --- 10. Mobile Touch Controls ---
    this.mobileControls = el('div', 'mobile-controls');
    const isTouch = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    if (isTouch) {
      this.mobileControls.classList.add('active');
    }
    const joyBase = el('div', 'joystick-base');
    const joyKnob = el('div', 'joystick-knob');
    joyBase.append(joyKnob);
    this.bindJoystick(joyBase, joyKnob);

    this.mobileInteractBtn = el('button', 'ff-btn ff-btn--primary mobile-interact-btn hidden', 'INSPECT');
    this.mobileInteractBtn.type = 'button';
    this.mobileInteractBtn.addEventListener('click', () => this.actions.onInteractCurrent());

    this.mobileControls.append(joyBase, this.mobileInteractBtn);
    this.root.append(this.mobileControls);

    // --- 11. Toast & Realm Transition Flash ---
    this.toastEl = el('div', 'ff-panel toast-msg');
    this.root.append(this.toastEl);

    this.realmFadeEl = el('div', 'realm-fade');
    this.root.append(this.realmFadeEl);

    this.renderQuestLog();
    this.populateDrawer();
  }

  private startGuidedTour(): void {
    const projects = PORTFOLIO_DATA.projects;
    const targetProject =
      projects.find((p) => !this.discoveredIds.has(p.id)) ?? projects[0];
    if (!targetProject) {
      return;
    }
    const targetExhibit = PALACE_EXHIBITS.find((e) => e.id === targetProject.id);
    if (!targetExhibit) {
      return;
    }
    this.guideToExhibit(targetExhibit);
    if (this.actions.onWalkToExhibit) {
      this.showToast(`✦ Guided Tour: Walking to ${targetProject.title}…`);
    }
  }

  private showMasteryBanner(): void {
    this.masteryShown = true;
    this.masteryVisible = true;
    this.masteryBannerEl.classList.remove('hidden');
  }

  private hideMasteryBanner(): void {
    this.masteryVisible = false;
    this.masteryBannerEl.classList.add('hidden');
  }

  private updateCodexProgress(): void {
    const discoveredProjects = this.getDiscoveredProjectCount();
    this.codexProgressLabel.textContent = `${discoveredProjects} / ${PORTFOLIO_DATA.projects.length} CHRONICLES`;
    PORTFOLIO_DATA.projects.forEach((proj, idx) => {
      const pip = this.codexPips[idx];
      if (pip) {
        pip.classList.toggle('discovered', this.discoveredIds.has(proj.id));
      }
    });
  }

  /**
   * 优先触发平滑自动步行巡游；若调用方未接入 onWalkToExhibit 则降级为瞬移定位。
   */
  private guideToExhibit(exhibit: PalaceExhibit): void {
    this.dismissTitle();
    this.closeModal(true);
    this.closeDrawer(true);
    this.closeDialogue(true);
    if (this.actions.onWalkToExhibit) {
      this.actions.onWalkToExhibit(exhibit);
    } else {
      this.actions.onTeleportToExhibit(exhibit);
    }
  }

  private getDiscoveredProjectCount(): number {
    let count = 0;
    for (const id of this.discoveredIds) {
      if (this.projectIds.has(id)) {
        count++;
      }
    }
    return count;
  }

  private renderQuestLog(): void {
    const discoveredProjects = this.getDiscoveredProjectCount();
    const totalProjects = PORTFOLIO_DATA.projects.length;
    this.questCountEl.textContent = `${discoveredProjects}/${totalProjects}`;

    this.questListEl.replaceChildren();

    const projectSection = el('div', 'quest-section-label', 'FEATURED PROJECTS');
    this.questListEl.append(projectSection);

    for (const project of PORTFOLIO_DATA.projects) {
      const exhibit = PALACE_EXHIBITS.find((e) => e.id === project.id);
      if (!exhibit) {
        continue;
      }
      const discovered = this.discoveredIds.has(exhibit.id);
      const itemBtn = el('button', discovered ? 'quest-item discovered' : 'quest-item');
      itemBtn.type = 'button';
      itemBtn.title = `Walk to ${project.title} (${project.category})`;

      const marker = el('span', 'quest-item-marker', discovered ? '✦' : '◇');
      if (!discovered) {
        marker.style.color = project.accentHex;
      }
      const textWrap = el('span', 'quest-item-text');
      textWrap.append(
        el('span', 'quest-item-name', project.title),
        el('span', 'quest-item-meta', project.year),
      );
      itemBtn.append(marker, textWrap);
      itemBtn.addEventListener('click', () => {
        this.actions.onPlayCursor();
        this.guideToExhibit(exhibit);
      });
      this.questListEl.append(itemBtn);
    }

    const hallSection = el('div', 'quest-section-label quest-section-label--halls', 'SANCTUARY HALLS');
    this.questListEl.append(hallSection);

    for (const hall of QUEST_HALL_LABELS) {
      const exhibit = PALACE_EXHIBITS.find((e) => e.id === hall.id);
      if (!exhibit) {
        continue;
      }
      const discovered = this.discoveredIds.has(exhibit.id);
      const itemBtn = el('button', discovered ? 'quest-item quest-item--hall discovered' : 'quest-item quest-item--hall');
      itemBtn.type = 'button';
      itemBtn.title = `Walk to ${hall.label}`;

      const marker = el('span', 'quest-item-marker', discovered ? '✦' : '◇');
      if (!discovered) {
        marker.style.color = exhibit.accentHex;
      }
      const textWrap = el('span', 'quest-item-text');
      textWrap.append(el('span', 'quest-item-name', hall.label));
      itemBtn.append(marker, textWrap);
      itemBtn.addEventListener('click', () => {
        this.actions.onPlayCursor();
        this.guideToExhibit(exhibit);
      });
      this.questListEl.append(itemBtn);
    }
  }

  public setHudHidden(hidden: boolean): void {
    this.hudHidden = hidden;
    this.root.classList.toggle('hud-hidden', hidden);
    this.hideUiBtn.textContent = hidden ? 'Show UI [H]' : 'Hide UI [H]';
    this.hideUiBtn.setAttribute('aria-pressed', String(hidden));
  }

  public toggleHudHidden(): boolean {
    this.setHudHidden(!this.hudHidden);
    return this.hudHidden;
  }

  public isHudHidden(): boolean {
    return this.hudHidden;
  }

  private setQuestCollapsed(collapsed: boolean): void {
    this.questCollapsed = collapsed;
    this.questLogEl.classList.toggle('collapsed', collapsed);
    this.questToggleBtn.textContent = collapsed ? '+' : '–';
    this.questToggleBtn.setAttribute('aria-expanded', String(!collapsed));
  }

  public setActiveRealm(realm: RealmDefinition): void {
    this.activeRealm = realm;
    this.currentZoneId = '';
    this.mapTabPalace.classList.toggle('active', realm.id === 'palace');
    this.mapTabChurch.classList.toggle('active', realm.id === 'church');
    this.mapTabSakura.classList.toggle('active', realm.id === 'sakura');
    this.mapTabMeadow.classList.toggle('active', realm.id === 'meadow');
    const isDesktop = typeof window === 'undefined' || window.innerWidth > 960;
    this.setQuestCollapsed(realm.id !== 'palace' || !isDesktop);
  }

  public flashRealmTransition(): void {
    this.realmFadeEl.classList.add('active');
    window.setTimeout(() => {
      this.realmFadeEl.classList.remove('active');
    }, 340);
  }

  public applyHeroSkin(skin: HeroSkin): void {
    this.portraitImg.src = skin.portraitUrl;
    this.heroBtn.textContent = skin.shortLabel;
    this.showToast(`Character: ${skin.name}`);
  }

  public isTitleOpen(): boolean {
    return this.titleOpen;
  }

  public isOverlayBlockingMovement(): boolean {
    return this.titleOpen || this.modalOpen || this.drawerOpen || this.dialogueOpen;
  }

  public dismissTitle(): void {
    if (!this.titleOpen) {
      return;
    }
    this.titleOpen = false;
    this.titleScreen.classList.add('hidden');
    this.root.classList.remove('title-active');
  }

  public markDiscovered(exhibitId: string): void {
    const prevProjects = this.getDiscoveredProjectCount();
    const prevSize = this.discoveredIds.size;
    this.discoveredIds.add(exhibitId);

    const discoveredProjects = this.getDiscoveredProjectCount();
    const totalProjects = Math.max(1, PORTFOLIO_DATA.projects.length);
    const pct = Math.round((discoveredProjects / totalProjects) * 100);

    this.progressText.textContent = `PROJECTS ${discoveredProjects}/${PORTFOLIO_DATA.projects.length}`;
    this.visionsText.textContent = `${this.discoveredIds.size}/${PALACE_EXHIBITS.length}`;
    this.progressFill.style.width = `${pct}%`;

    if (prevProjects < PORTFOLIO_DATA.projects.length && discoveredProjects === PORTFOLIO_DATA.projects.length) {
      this.showToast('✦ All 6 Chronicles Discovered!');
      if (!this.masteryShown) {
        this.showMasteryBanner();
      }
    } else if (prevSize < PALACE_EXHIBITS.length && this.discoveredIds.size === PALACE_EXHIBITS.length) {
      this.showToast('✦ All Sanctuary Visions Discovered!');
    }

    this.renderQuestLog();
    this.populateDrawer();
  }

  public getDiscoveredIds(): ReadonlySet<string> {
    return this.discoveredIds;
  }

  public updateZone(zone: PalaceZone): void {
    if (zone.id === this.currentZoneId || this.titleOpen) {
      return;
    }
    this.currentZoneId = zone.id;
    this.zoneNameEl.textContent = zone.name;
    this.zoneSubEl.textContent = zone.subtitle;
    this.zoneBanner.classList.add('visible');
    if (this.zoneBannerTimer !== null) {
      window.clearTimeout(this.zoneBannerTimer);
    }
    this.zoneBannerTimer = window.setTimeout(() => {
      this.zoneBanner.classList.remove('visible');
    }, 2200);
  }

  public updateWorldPrompt(
    exhibit: PalaceExhibit | null,
    screenPos: { x: number; y: number; visible: boolean } | null,
  ): void {
    if (!exhibit || !screenPos || !screenPos.visible || this.isOverlayBlockingMovement()) {
      this.worldPrompt.classList.add('hidden');
      this.mobileInteractBtn.classList.add('hidden');
      return;
    }
    const verb = exhibit.kind === 'npc' ? 'Talk' : 'Inspect';
    const nextLabel = `${verb} · ${exhibit.title}`;
    if (nextLabel !== this.lastPromptLabel) {
      this.lastPromptLabel = nextLabel;
      this.worldPromptText.textContent = nextLabel;
      this.mobileInteractBtn.textContent = verb.toUpperCase();
    }
    const px = Math.round(screenPos.x);
    const py = Math.round(Math.max(76, screenPos.y - 18));
    if (px !== this.lastPromptX || py !== this.lastPromptY) {
      this.lastPromptX = px;
      this.lastPromptY = py;
      // 仅更新 GPU 合成层 transform，避免每帧写入 left/top 触发浏览器布局重排
      this.worldPrompt.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -100%)`;
    }
    this.worldPrompt.classList.remove('hidden');
    this.mobileInteractBtn.classList.remove('hidden');
  }

  public openExhibit(exhibit: PalaceExhibit): void {
    if (exhibit.id === 'portal-to-church') {
      this.actions.onSwitchRealm('church');
      return;
    }
    if (exhibit.id === 'portal-to-sakura') {
      this.actions.onSwitchRealm('sakura');
      return;
    }
    if (exhibit.id === 'portal-to-palace') {
      this.actions.onSwitchRealm('palace');
      return;
    }
    if (exhibit.id === 'portal-to-meadow') {
      this.actions.onSwitchRealm('meadow');
      return;
    }

    const meadowDialogue = MEADOW_DIALOGUES[exhibit.id];
    if (meadowDialogue) {
      const portraitUrl =
        NPC_PORTRAIT_FILES[meadowDialogue.portraitId] ?? './art/npc-hinata-portrait.png?v=1';
      const choices: DialogueChoice[] =
        exhibit.id === 'meadow-friend'
          ? [
              {
                label: '✿ 一起坐在树下吹吹风',
                primary: true,
                onSelect: () => {
                  this.openCustomDialogue(
                    'Hinata',
                    'Under the Whispering Oak',
                    portraitUrl,
                    [
                      '嗯！我就知道你会喜欢这里。阳光透过树叶晃呀晃的，什么烦恼都被风吹远了。',
                      '随时想安静待一会儿，就回这棵老树和秋千下找我吧，这片花海永远给你留着位置～',
                    ],
                    [
                      {
                        label: '✦ 继续在花海里逛逛',
                        primary: true,
                        onSelect: () => this.closeDialogue(true),
                      },
                      {
                        label: '✦ 回星辉圣殿',
                        onSelect: () => this.actions.onSwitchRealm('palace'),
                      },
                    ],
                  );
                },
              },
              {
                label: '✦ 去樱花坂道',
                onSelect: () => this.actions.onSwitchRealm('sakura'),
              },
              {
                label: '✦ 回星辉圣殿',
                onSelect: () => this.actions.onSwitchRealm('palace'),
              },
            ]
          : [
              {
                label: '✦ 继续逛花海',
                primary: true,
                onSelect: () => this.closeDialogue(true),
              },
              {
                label: '✦ 回星辉圣殿',
                onSelect: () => this.actions.onSwitchRealm('palace'),
              },
            ];
      this.openCustomDialogue(
        meadowDialogue.speaker,
        meadowDialogue.title,
        portraitUrl,
        meadowDialogue.lines,
        choices,
      );
      return;
    }

    const churchDialogue = CHURCH_DIALOGUES[exhibit.id];
    if (churchDialogue) {
      let portraitUrl = NPC_PORTRAIT_FILES[churchDialogue.portraitId] ?? this.ff7PortraitCache.get(churchDialogue.portraitId);
      if (!portraitUrl) {
        portraitUrl = createFF7PortraitDataUrl(churchDialogue.portraitId);
        this.ff7PortraitCache.set(churchDialogue.portraitId, portraitUrl);
      }
      const choices: DialogueChoice[] =
        exhibit.id === 'ff7-zack'
          ? [
              {
                label: '✦ Swap Hero Skin [C]',
                primary: true,
                onSelect: () => {
                  this.closeDialogue(true);
                  this.applyHeroSkin(this.actions.onCycleCharacter());
                },
              },
              {
                label: '✦ Back to Starlight Plaza',
                onSelect: () => this.actions.onSwitchRealm('palace'),
              },
            ]
          : [
              {
                label: '✦ Visit Sakura Hill',
                onSelect: () => this.actions.onSwitchRealm('sakura'),
              },
              {
                label: '✦ Back to Starlight Plaza',
                primary: true,
                onSelect: () => this.actions.onSwitchRealm('palace'),
              },
            ];
      this.openCustomDialogue(
        churchDialogue.speaker,
        churchDialogue.title,
        portraitUrl,
        churchDialogue.lines,
        choices,
      );
      return;
    }

    const sakuraDialogue = SAKURA_DIALOGUES[exhibit.id];
    if (sakuraDialogue) {
      let portraitUrl = NPC_PORTRAIT_FILES[sakuraDialogue.portraitId] ?? this.remakePortraitCache.get(sakuraDialogue.portraitId);
      if (!portraitUrl) {
        portraitUrl = createRemakePortraitDataUrl(sakuraDialogue.portraitId);
        this.remakePortraitCache.set(sakuraDialogue.portraitId, portraitUrl);
      }
      const choices: DialogueChoice[] = [
        {
          label: '✦ Open Portfolio Codex',
          primary: true,
          onSelect: () => {
            this.closeDialogue(true);
            this.openDrawer();
          },
        },
        {
          label: '✦ Visit Sector 5 Church',
          onSelect: () => this.actions.onSwitchRealm('church'),
        },
        {
          label: '✦ Return to Starlight Plaza',
          onSelect: () => this.actions.onSwitchRealm('palace'),
        },
      ];
      this.openCustomDialogue(
        sakuraDialogue.speaker,
        sakuraDialogue.title,
        portraitUrl,
        sakuraDialogue.lines,
        choices,
      );
      return;
    }

    this.markDiscovered(exhibit.id);
    if (exhibit.kind === 'npc') {
      const firstProjectExhibit = PALACE_EXHIBITS.find((e) => e.kind === 'project');
      const aboutExhibit = PALACE_EXHIBITS.find((e) => e.id === 'royal-throne-about');
      const luminaChoices: DialogueChoice[] = [];
      if (firstProjectExhibit) {
        luminaChoices.push({
          label: `✦ Walk to ${firstProjectExhibit.title}`,
          primary: true,
          onSelect: () => {
            this.guideToExhibit(firstProjectExhibit);
          },
        });
      }
      luminaChoices.push(
        {
          label: `✦ Portfolio Codex (${PORTFOLIO_DATA.projects.length})`,
          onSelect: () => {
            this.closeDialogue(true);
            this.openDrawer();
          },
        },
        {
          label: '✦ Sector 5 Church',
          onSelect: () => this.actions.onSwitchRealm('church'),
        },
        {
          label: '✦ Sakura Campus Hill',
          onSelect: () => this.actions.onSwitchRealm('sakura'),
        },
        {
          label: '✿ Whispering Meadow',
          onSelect: () => this.actions.onSwitchRealm('meadow'),
        },
      );
      if (aboutExhibit) {
        luminaChoices.push({
          label: '✦ Creator Chronicle',
          onSelect: () => {
            this.guideToExhibit(aboutExhibit);
          },
        });
      }
      this.openCustomDialogue(
        PORTFOLIO_DATA.archivistDialogue.speaker,
        PORTFOLIO_DATA.archivistDialogue.title,
        './art/archivist-portrait.png?v=6',
        PORTFOLIO_DATA.archivistDialogue.lines,
        luminaChoices,
      );
      return;
    }
    if (exhibit.kind === 'project' && exhibit.projectId) {
      const project = PORTFOLIO_DATA.projects.find((p) => p.id === exhibit.projectId);
      if (project) {
        this.openProjectModal(project);
      }
      return;
    }
    if (exhibit.kind === 'skills') {
      this.openSkillsModal();
      return;
    }
    if (exhibit.kind === 'about') {
      this.openAboutModal();
      return;
    }
    if (exhibit.kind === 'contact') {
      this.openContactModal();
    }
  }

  public openCustomDialogue(
    speaker: string,
    role: string,
    portraitUrl: string,
    lines: string[],
    choices: DialogueChoice[] = [],
  ): void {
    this.closeModal(true);
    this.closeDrawer(true);
    this.dialogueNameEl.textContent = speaker;
    this.dialogueRoleEl.textContent = role;
    this.dialoguePortraitEl.src = portraitUrl;
    this.dialoguePortraitEl.alt = speaker;
    this.activeDialogueLines = lines;
    this.dialogueIndex = 0;

    this.dialogueChoicesEl.replaceChildren();
    if (choices.length > 0) {
      for (const ch of choices) {
        const btn = el(
          'button',
          ch.primary ? 'ff-btn ff-btn--primary dialogue-choice-btn' : 'ff-btn ff-btn--ghost dialogue-choice-btn',
          ch.label,
        );
        btn.type = 'button';
        btn.addEventListener('click', () => {
          this.actions.onPlayCursor();
          ch.onSelect();
        });
        this.dialogueChoicesEl.append(btn);
      }
      this.dialogueChoicesEl.classList.remove('hidden');
    } else {
      this.dialogueChoicesEl.classList.add('hidden');
    }

    this.dialogueOpen = true;
    this.dialogueBox.classList.remove('hidden');
    this.renderDialogueLine();
    this.actions.onModalStateChange(true);
  }

  private stopDialogueTyping(): void {
    if (this.dialogueTypingTimer !== null) {
      window.clearInterval(this.dialogueTypingTimer);
      this.dialogueTypingTimer = null;
    }
  }

  private isDialogueTyping(): boolean {
    return this.dialogueTypingTimer !== null && this.dialogueTypedLen < this.dialogueFullChars.length;
  }

  private finishCurrentDialogueLine(): void {
    this.stopDialogueTyping();
    this.dialogueTypedLen = this.dialogueFullChars.length;
    this.dialogueTextEl.textContent = this.dialogueFullChars.join('');
    this.dialogueCaretEl.classList.add('ready');
    const isLast = this.dialogueIndex >= this.activeDialogueLines.length - 1;
    this.dialogueNextBtn.textContent = isLast ? 'CLOSE [E]' : 'NEXT [E]';
  }

  public advanceDialogue(): void {
    if (!this.dialogueOpen) {
      return;
    }
    // 正在逐字打字时按 E 或点击先瞬间补全当前句，再按一次才切换下一句
    if (this.isDialogueTyping()) {
      this.finishCurrentDialogueLine();
      return;
    }
    this.dialogueIndex++;
    if (this.dialogueIndex >= this.activeDialogueLines.length) {
      this.closeDialogue();
      return;
    }
    this.actions.onPlayDialogueBlip();
    this.renderDialogueLine();
  }

  public closeDialogue(silent = false): void {
    if (!this.dialogueOpen) {
      return;
    }
    this.stopDialogueTyping();
    this.dialogueOpen = false;
    this.dialogueBox.classList.add('hidden');
    if (!silent) {
      this.actions.onPlayClose();
    }
    this.actions.onModalStateChange(this.isOverlayBlockingMovement());
  }

  private renderDialogueLine(): void {
    this.stopDialogueTyping();
    const rawLine = this.activeDialogueLines[this.dialogueIndex] ?? '';
    this.dialogueFullChars = Array.from(rawLine);
    this.dialogueTypedLen = 0;
    this.dialogueTextEl.textContent = '';
    this.dialoguePageEl.textContent = `${this.dialogueIndex + 1} / ${this.activeDialogueLines.length}`;
    this.dialogueCaretEl.classList.remove('ready');
    this.dialogueNextBtn.textContent = 'SKIP [E]';

    if (this.dialogueFullChars.length === 0) {
      this.finishCurrentDialogueLine();
      return;
    }

    let nonSpaceCount = 0;
    this.dialogueTypingTimer = window.setInterval(() => {
      const ch = this.dialogueFullChars[this.dialogueTypedLen] ?? '';
      this.dialogueTypedLen++;
      this.dialogueTextEl.textContent = this.dialogueFullChars.slice(0, this.dialogueTypedLen).join('');

      if (ch.trim().length > 0) {
        nonSpaceCount++;
        if (nonSpaceCount % 3 === 1) {
          this.actions.onPlayDialogueBlip();
        }
      }

      if (this.dialogueTypedLen >= this.dialogueFullChars.length) {
        this.finishCurrentDialogueLine();
      }
    }, 20);
  }

  public isDialogueOpen(): boolean {
    return this.dialogueOpen;
  }

  /**
   * 晶耀纪事卡（Crystal Chronicle Card）：HD-2D 原画横幅 + 3 格工程指标条 + 亮点 + 技术栈 + 引导式巡游。
   */
  public openProjectModal(project: ProjectItem): void {
    this.closeDialogue(true);
    this.closeDrawer(true);
    this.modalCard.replaceChildren();
    this.modalCard.className = 'ff-panel modal-card modal-card--project';

    const projects = PORTFOLIO_DATA.projects;
    const idx = projects.findIndex((p) => p.id === project.id);

    const header = el('div', 'modal-header');
    const titleGroup = el('div', 'modal-title-group');

    const pillRow = el('div', 'modal-pill-row');
    const catPill = el('span', 'modal-category-pill', project.category);
    catPill.style.borderColor = `${project.accentHex}88`;
    catPill.style.color = project.accentHex;
    const yearPill = el('span', 'modal-year-pill', project.year);
    const badgePill = el('span', 'modal-badge-pill', `✦ ${project.badge}`);
    pillRow.append(catPill, yearPill, badgePill);

    titleGroup.append(
      pillRow,
      el('h2', 'modal-title', project.title),
      el('div', 'modal-subtitle', project.tagline),
    );
    const closeBtn = el('button', 'ff-btn ff-btn--ghost modal-close-btn', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => this.closeModal());
    header.append(titleGroup, closeBtn);

    const body = el('div', 'modal-body modal-body--project');

    // 高清定制 HD-2D 项目原画横幅，加载失败时优雅降级为 CSS 星图徽章
    const artStage = el('div', 'modal-artwork-stage');
    artStage.style.borderColor = `${project.accentHex}70`;
    artStage.style.setProperty('--art-accent', project.accentHex);

    const fallbackCrest = el('div', 'modal-artwork-fallback');
    const crestRings = el('div', 'modal-crest-rings');
    crestRings.append(
      el('span', 'modal-crest-ring modal-crest-ring--outer'),
      el('span', 'modal-crest-ring modal-crest-ring--inner'),
      el('span', 'modal-crest-diamond', '✦'),
    );
    const crestText = el('div', 'modal-crest-caption');
    crestText.append(
      el('span', 'modal-crest-cat', project.category),
      el('span', 'modal-crest-title', project.title),
    );
    fallbackCrest.append(crestRings, crestText);

    const artImg = el('img', 'modal-artwork-img');
    artImg.alt = `${project.title} HD-2D Key Art`;
    artImg.decoding = 'async';
    artImg.addEventListener('load', () => {
      artStage.classList.add('has-art');
    });
    artImg.addEventListener('error', () => {
      artImg.remove();
      artStage.classList.add('art-fallback');
    });
    artImg.src = `./art/${project.id}.png?v=1`;
    if (artImg.complete && artImg.naturalWidth > 0) {
      artStage.classList.add('has-art');
    }

    const artVignette = el('div', 'modal-artwork-vignette');
    const artIndex = el(
      'span',
      'modal-artwork-index',
      `CHRONICLE ${String(Math.max(1, idx + 1)).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`,
    );
    artStage.append(fallbackCrest, artImg, artVignette, artIndex);
    body.append(artStage);

    // 3 格工程指标条：Role / Architecture / Outcome
    const specsBar = el('div', 'modal-specs-bar');
    const addSpecCell = (label: string, value: string): void => {
      const cell = el('div', 'modal-spec-cell');
      cell.append(
        el('div', 'modal-spec-label', label),
        el('div', 'modal-spec-value', value),
      );
      specsBar.append(cell);
    };
    addSpecCell('ROLE', project.role);
    addSpecCell('ARCHITECTURE', project.architecture);
    addSpecCell('OUTCOME', project.impact);
    body.append(specsBar);

    const highlightsSection = el('div', 'modal-section');
    highlightsSection.append(el('div', 'modal-section-title', 'KEY ENGINEERING HIGHLIGHTS'));
    const ul = el('ul', 'modal-list');
    for (const item of project.highlights) {
      ul.append(el('li', undefined, item));
    }
    highlightsSection.append(ul);
    body.append(highlightsSection);

    const stackSection = el('div', 'modal-section');
    stackSection.append(el('div', 'modal-section-title', 'TECH STACK'));
    const tags = el('div', 'tech-tags');
    for (const tech of project.techStack) {
      tags.append(el('span', 'tech-tag', tech));
    }
    stackSection.append(tags);
    body.append(stackSection);

    const footer = el('div', 'modal-footer modal-footer--project');
    const linksGroup = el('div', 'modal-footer-group');
    const liveLink = createSafeLink(`✦ ${project.liveLabel ?? 'LIVE DEMO'}`, project.liveUrl, true);
    const repoLink = createSafeLink('GITHUB REPO', project.repoUrl, !liveLink);
    if (liveLink) linksGroup.append(liveLink);
    if (repoLink) linksGroup.append(repoLink);

    const navGroup = el('div', 'modal-footer-group modal-footer-nav');
    const prevProject = projects[(idx - 1 + projects.length) % projects.length];
    const nextProject = projects[(idx + 1) % projects.length];

    // 优先挑选下一个尚未探索的项目，全部探索完毕后按顺序轮转
    let nextTourProject = nextProject;
    for (let offset = 1; offset < projects.length; offset++) {
      const candidate = projects[(idx + offset) % projects.length];
      if (candidate && !this.discoveredIds.has(candidate.id)) {
        nextTourProject = candidate;
        break;
      }
    }

    if (prevProject) {
      const prevBtn = el('button', 'ff-btn ff-btn--ghost modal-nav-arrow', '←');
      prevBtn.type = 'button';
      prevBtn.title = `Preview: ${prevProject.title}`;
      prevBtn.addEventListener('click', () => {
        this.actions.onPlayCursor();
        this.markDiscovered(prevProject.id);
        this.openProjectModal(prevProject);
      });
      navGroup.append(prevBtn);
    }
    if (nextProject) {
      const nextBtn = el('button', 'ff-btn ff-btn--ghost modal-nav-arrow', '→');
      nextBtn.type = 'button';
      nextBtn.title = `Preview: ${nextProject.title}`;
      nextBtn.addEventListener('click', () => {
        this.actions.onPlayCursor();
        this.markDiscovered(nextProject.id);
        this.openProjectModal(nextProject);
      });
      navGroup.append(nextBtn);
    }

    const nextExhibit = nextTourProject
      ? PALACE_EXHIBITS.find((e) => e.id === nextTourProject.id)
      : undefined;
    if (nextTourProject && nextExhibit) {
      const walkNextBtn = el(
        'button',
        'ff-btn ff-btn--tour',
        '✦ Walk to Next Project →',
      );
      walkNextBtn.type = 'button';
      walkNextBtn.title = `Guide to ${nextTourProject.title}`;
      walkNextBtn.addEventListener('click', () => {
        this.actions.onPlayCursor();
        this.guideToExhibit(nextExhibit);
        if (this.actions.onWalkToExhibit) {
          this.showToast(`✦ Walking to ${nextTourProject.title}…`);
        }
      });
      navGroup.append(walkNextBtn);
    }

    footer.append(linksGroup, navGroup);
    this.modalCard.append(header, body, footer);
    this.showModal();
  }

  private openSkillsModal(): void {
    this.closeDialogue(true);
    this.closeDrawer(true);
    this.modalCard.replaceChildren();
    this.modalCard.className = 'ff-panel modal-card';

    const header = el('div', 'modal-header');
    const titleGroup = el('div', 'modal-title-group');
    const eyebrow = el('div', 'modal-eyebrow', 'ASTRAL GRIMOIRE · SKILLS & ARCHIVE');
    eyebrow.style.color = '#c7a4ff';
    titleGroup.append(eyebrow, el('h2', 'modal-title', 'Skills & More Repos'));
    const closeBtn = el('button', 'ff-btn ff-btn--ghost modal-close-btn', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => this.closeModal());
    header.append(titleGroup, closeBtn);

    const body = el('div', 'modal-body');

    const grid = el('div', 'skill-grid');
    for (const group of PORTFOLIO_DATA.skillGroups) {
      const card = el('div', 'skill-group-card');
      const gTitle = el('div', 'modal-section-title', group.classTitle);
      gTitle.style.color = group.accentHex;
      card.append(gTitle);

      for (const skill of group.skills) {
        const row = el('div');
        const head = el('div', 'skill-row-head');
        head.append(el('span', undefined, skill.name), el('span', 'skill-level-num', `${skill.level}`));
        const track = el('div', 'skill-bar-track');
        const fill = el('div', 'skill-bar-fill');
        fill.style.width = `${Math.max(0, Math.min(100, skill.level))}%`;
        fill.style.background = `linear-gradient(90deg, ${group.accentHex}, #f5dfae)`;
        track.append(fill);
        row.append(head, track);
        card.append(row);
      }
      grid.append(card);
    }
    body.append(grid);

    const archiveWrap = el('div', 'modal-section');
    archiveWrap.append(el('div', 'modal-section-title', 'ARCHIVE REPOSITORIES'));
    const archiveGrid = el('div', 'archive-grid');
    for (const repo of PORTFOLIO_DATA.archiveRepos) {
      const card = el('div', 'archive-card');
      card.append(
        el('div', 'archive-card-name', repo.name),
        el('div', 'archive-card-desc', repo.tagline),
      );
      const repoLink = createSafeLink(repo.tech, repo.url, false);
      if (repoLink) card.append(repoLink);
      archiveGrid.append(card);
    }
    archiveWrap.append(archiveGrid);
    body.append(archiveWrap);

    this.modalCard.append(header, body);
    this.showModal();
  }

  private openAboutModal(): void {
    this.closeDialogue(true);
    this.closeDrawer(true);
    this.modalCard.replaceChildren();
    this.modalCard.className = 'ff-panel modal-card';

    const header = el('div', 'modal-header');
    const titleGroup = el('div', 'modal-title-group');
    const eyebrow = el('div', 'modal-eyebrow', 'STARLIGHT TERRACE · CREATOR CHRONICLE');
    eyebrow.style.color = '#e4c686';
    titleGroup.append(
      eyebrow,
      el('h2', 'modal-title', `${PORTFOLIO_DATA.owner.name} (@${PORTFOLIO_DATA.owner.handle})`),
      el('div', 'modal-subtitle', `${PORTFOLIO_DATA.owner.title} · ${PORTFOLIO_DATA.owner.location}`),
    );
    const closeBtn = el('button', 'ff-btn ff-btn--ghost modal-close-btn', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => this.closeModal());
    header.append(titleGroup, closeBtn);

    const body = el('div', 'modal-body');
    body.append(el('p', 'modal-paragraph', PORTFOLIO_DATA.owner.tagline));

    const timeline = el('div', 'timeline');
    for (const item of PORTFOLIO_DATA.milestones) {
      const card = el('div', 'timeline-item');
      card.append(
        el('div', 'timeline-period', `${item.period} · ${item.place}`),
        el('div', 'timeline-role', item.title),
      );
      timeline.append(card);
    }
    body.append(timeline);

    const footer = el('div', 'modal-footer');
    const links = el('div', 'modal-footer-group');
    const li = createSafeLink('✦ LINKEDIN', PORTFOLIO_DATA.owner.linkedinUrl, true);
    const gh = createSafeLink('GITHUB', PORTFOLIO_DATA.owner.githubUrl, false);
    const fyp = createSafeLink('NTU FYP', PORTFOLIO_DATA.owner.fypReportUrl, false);
    if (li) links.append(li);
    if (gh) links.append(gh);
    if (fyp) links.append(fyp);
    footer.append(links);

    this.modalCard.append(header, body, footer);
    this.showModal();
  }

  private openContactModal(): void {
    this.closeDialogue(true);
    this.closeDrawer(true);
    this.modalCard.replaceChildren();
    this.modalCard.className = 'ff-panel modal-card';

    const header = el('div', 'modal-header');
    const titleGroup = el('div', 'modal-title-group');
    const eyebrow = el('div', 'modal-eyebrow', 'SKY WAYSTONE · SUMMON & LINKS');
    eyebrow.style.color = '#9ed8ff';
    titleGroup.append(eyebrow, el('h2', 'modal-title', `Connect with ${PORTFOLIO_DATA.owner.name}`));
    const closeBtn = el('button', 'ff-btn ff-btn--ghost modal-close-btn', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => this.closeModal());
    header.append(titleGroup, closeBtn);

    const body = el('div', 'modal-body');
    const grid = el('div', 'contact-grid');

    const addPortal = (title: string, sub: string, label: string, url: string, primary: boolean) => {
      const card = el('div', 'contact-card');
      card.append(el('div', 'modal-section-title', title), el('div', 'archive-card-desc', sub));
      const link = createSafeLink(label, url, primary);
      if (link) card.append(link);
      grid.append(card);
    };

    addPortal('LinkedIn', 'linkedin.com/in/czj99', '✦ OPEN LINKEDIN', PORTFOLIO_DATA.owner.linkedinUrl, true);
    addPortal('GitHub', 'github.com/zijian99', '✦ OPEN GITHUB', PORTFOLIO_DATA.owner.githubUrl, true);
    addPortal('NTU Research', 'Digital Makeup FYP', 'READ THESIS', PORTFOLIO_DATA.owner.fypReportUrl, false);

    body.append(grid);
    this.modalCard.append(header, body);
    this.showModal();
  }

  private showModal(): void {
    this.modalOpen = true;
    this.modalBackdrop.classList.remove('hidden');
    this.actions.onModalStateChange(true);
  }

  public closeModal(silent = false): void {
    if (!this.modalOpen) {
      return;
    }
    this.modalOpen = false;
    this.modalBackdrop.classList.add('hidden');
    if (!silent) {
      this.actions.onPlayClose();
    }
    this.actions.onModalStateChange(this.isOverlayBlockingMovement());
  }

  public openDrawer(): void {
    this.closeModal(true);
    this.closeDialogue(true);
    this.drawerOpen = true;
    this.drawerBackdrop.classList.remove('hidden');
    this.actions.onModalStateChange(true);
  }

  public closeDrawer(silent = false): void {
    if (!this.drawerOpen) {
      return;
    }
    this.drawerOpen = false;
    this.drawerBackdrop.classList.add('hidden');
    if (!silent) {
      this.actions.onPlayClose();
    }
    this.actions.onModalStateChange(this.isOverlayBlockingMovement());
  }

  public toggleDrawer(): void {
    if (this.drawerOpen) {
      this.closeDrawer();
    } else {
      this.openDrawer();
    }
  }

  public toggleMinimap(): void {
    this.minimapWrap.classList.toggle('hidden');
  }

  public closeAnyOverlay(): boolean {
    if (this.modalOpen) {
      this.closeModal();
      return true;
    }
    if (this.drawerOpen) {
      this.closeDrawer();
      return true;
    }
    if (this.dialogueOpen) {
      this.closeDialogue();
      return true;
    }
    if (this.masteryVisible) {
      this.hideMasteryBanner();
      return true;
    }
    return false;
  }

  private populateDrawer(): void {
    this.updateCodexProgress();
    this.drawerBody.replaceChildren();

    const addGroupHeading = (label: string): void => {
      const h = el('div', 'modal-section-title drawer-section-title', label);
      this.drawerBody.append(h);
    };

    const discoveredProjects = this.getDiscoveredProjectCount();
    addGroupHeading(`Featured Projects (${discoveredProjects}/${PORTFOLIO_DATA.projects.length} discovered)`);
    for (const exhibit of PALACE_EXHIBITS) {
      if (exhibit.kind !== 'project') continue;
      this.drawerBody.append(this.buildDrawerCard(exhibit));
    }

    addGroupHeading('Sanctuary Halls & Portals');
    for (const exhibit of PALACE_EXHIBITS) {
      if (exhibit.kind === 'project') continue;
      this.drawerBody.append(this.buildDrawerCard(exhibit));
    }
  }

  private buildDrawerCard(exhibit: PalaceExhibit): HTMLElement {
    const card = el('div', 'drawer-item');
    const top = el('div', 'drawer-item-top');
    const info = el('div');
    const visited = this.discoveredIds.has(exhibit.id);
    const project = exhibit.projectId
      ? PORTFOLIO_DATA.projects.find((p) => p.id === exhibit.projectId)
      : undefined;

    info.append(
      el('div', 'drawer-item-title', visited ? `✦ ${exhibit.title}` : exhibit.title),
      el(
        'div',
        'drawer-item-sub',
        project ? `${project.category} · ${project.year} · ${exhibit.zoneName}` : exhibit.zoneName,
      ),
    );
    const dot = el('span', 'drawer-item-gem');
    dot.style.background = visited ? '#e4c686' : exhibit.accentHex;
    top.append(info, dot);

    card.append(top);

    if (project) {
      card.append(el('div', 'drawer-item-tagline', project.tagline));
    }

    const actions = el('div', 'drawer-item-actions');
    const inspectBtn = el('button', 'ff-btn ff-btn--primary', 'INSPECT');
    inspectBtn.type = 'button';
    inspectBtn.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.openExhibit(exhibit);
    });

    const walkLabel = this.actions.onWalkToExhibit ? 'WALK TO SHRINE' : 'WARP TO SHRINE';
    const walkBtn = el('button', 'ff-btn ff-btn--ghost', walkLabel);
    walkBtn.type = 'button';
    walkBtn.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.guideToExhibit(exhibit);
    });

    actions.append(inspectBtn, walkBtn);
    card.append(actions);
    return card;
  }

  public renderMinimap(playerX: number, playerZ: number, nearestExhibitId: string | null): void {
    const ctx = this.minimapCtx;
    if (!ctx || this.minimapWrap.classList.contains('hidden')) {
      return;
    }

    const bounds = this.activeRealm.bounds;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const pad = 10;
    const worldW = bounds.maxX - bounds.minX;
    const worldH = bounds.maxZ - bounds.minZ;

    const toMapX = (wx: number): number => pad + ((wx - bounds.minX) / worldW) * (w - pad * 2);
    const toMapY = (wz: number): number => pad + ((wz - bounds.minZ) / worldH) * (h - pad * 2);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle =
      this.activeRealm.id === 'church'
        ? '#141210'
        : this.activeRealm.id === 'sakura'
          ? '#161b2a'
          : this.activeRealm.id === 'meadow'
            ? '#101f17'
            : '#0b1222';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle =
      this.activeRealm.id === 'church'
        ? 'rgba(228, 198, 134, 0.16)'
        : this.activeRealm.id === 'sakura'
          ? 'rgba(255, 190, 214, 0.16)'
          : this.activeRealm.id === 'meadow'
            ? 'rgba(138, 214, 140, 0.18)'
            : 'rgba(228, 198, 134, 0.15)';
    ctx.strokeStyle =
      this.activeRealm.id === 'sakura'
        ? 'rgba(255, 184, 210, 0.72)'
        : this.activeRealm.id === 'meadow'
          ? 'rgba(154, 224, 152, 0.72)'
          : 'rgba(228, 198, 134, 0.72)';
    ctx.lineWidth = 1.25;
    ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

    if (this.activeRealm.id === 'palace') {
      const daisX1 = toMapX(-7.4);
      const daisX2 = toMapX(7.4);
      const daisY1 = toMapY(-22.6);
      const daisY2 = toMapY(-13.8);
      ctx.fillStyle = 'rgba(228, 198, 134, 0.28)';
      ctx.fillRect(daisX1, daisY1, daisX2 - daisX1, daisY2 - daisY1);
    } else if (this.activeRealm.id === 'sakura') {
      const pathX1 = toMapX(-4.8);
      const pathX2 = toMapX(4.8);
      ctx.fillStyle = 'rgba(246, 224, 214, 0.28)';
      ctx.fillRect(pathX1, pad + 2, pathX2 - pathX1, h - pad * 2 - 4);
      ctx.fillStyle = 'rgba(255, 164, 198, 0.36)';
      ctx.fillRect(pad + 2, pad + 6, pathX1 - pad - 4, h - pad * 2 - 12);
      ctx.fillRect(pathX2 + 2, pad + 6, w - pad - pathX2 - 4, h - pad * 2 - 12);
    } else if (this.activeRealm.id === 'meadow') {
      const hillX = toMapX(0);
      const hillY = toMapY(-7.2);
      ctx.fillStyle = 'rgba(236, 208, 132, 0.24)';
      ctx.beginPath();
      ctx.arc(hillX, hillY, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.activeRealm.minimapFeature) {
      const feat = this.activeRealm.minimapFeature;
      const fx = toMapX(feat.x);
      const fy = toMapY(feat.z);
      ctx.fillStyle = feat.color;
      ctx.fillRect(fx - feat.halfSize, fy - feat.halfSize, feat.halfSize * 2, feat.halfSize * 2);
    }

    this.activeMinimapExhibitHits = [];
    for (const exhibit of this.activeRealm.exhibits) {
      const ex = toMapX(exhibit.x);
      const ey = toMapY(exhibit.z);
      this.activeMinimapExhibitHits.push({ x: ex, y: ey, exhibit });

      const isNear = exhibit.id === nearestExhibitId;
      const isVisited = this.discoveredIds.has(exhibit.id);
      const r = isNear ? 5.2 : 4.0;

      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = isVisited ? '#e4c686' : exhibit.accentHex;
      ctx.fillRect(-r / 1.4, -r / 1.4, r * 1.4, r * 1.4);
      if (isVisited || isNear) {
        ctx.strokeStyle = '#fffaf0';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(-r / 1.4, -r / 1.4, r * 1.4, r * 1.4);
      }
      ctx.restore();
    }

    const pxPos = toMapX(playerX);
    const pyPos = toMapY(playerZ);
    ctx.beginPath();
    ctx.arc(pxPos, pyPos, 4.6, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf7';
    ctx.fill();
    ctx.strokeStyle =
      this.activeRealm.id === 'church'
        ? '#6ee7b7'
        : this.activeRealm.id === 'sakura'
          ? '#ff9ec4'
          : this.activeRealm.id === 'meadow'
            ? '#86efac'
            : '#e4c686';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  private readonly handleMinimapClick = (e: MouseEvent): void => {
    const rect = this.minimapCanvas.getBoundingClientRect();
    const scaleX = this.minimapCanvas.width / Math.max(1, rect.width);
    const scaleY = this.minimapCanvas.height / Math.max(1, rect.height);
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    let closest: PalaceExhibit | null = null;
    let bestDist = 18;
    for (const hit of this.activeMinimapExhibitHits) {
      const d = Math.hypot(mx - hit.x, my - hit.y);
      if (d < bestDist) {
        bestDist = d;
        closest = hit.exhibit;
      }
    }

    if (closest) {
      this.dismissTitle();
      this.actions.onTeleportToExhibit(closest);
    }
  };

  private bindJoystick(base: HTMLElement, knob: HTMLElement): void {
    let activePointerId: number | null = null;
    const maxRadius = 36;

    const updateFromClient = (clientX: number, clientY: number): void => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(maxRadius, dist);
      const nx = dist > 0.001 ? (dx / dist) * (clamped / maxRadius) : 0;
      const nz = dist > 0.001 ? (dy / dist) * (clamped / maxRadius) : 0;
      knob.style.transform = `translate(calc(-50% + ${nx * maxRadius}px), calc(-50% + ${nz * maxRadius}px))`;
      this.actions.onJoystickChange(nx, nz);
    };

    const reset = (): void => {
      activePointerId = null;
      knob.style.transform = 'translate(-50%, -50%)';
      this.actions.onJoystickChange(0, 0);
    };

    base.addEventListener('pointerdown', (e) => {
      activePointerId = e.pointerId;
      base.setPointerCapture(e.pointerId);
      updateFromClient(e.clientX, e.clientY);
    });
    base.addEventListener('pointermove', (e) => {
      if (activePointerId === e.pointerId) {
        updateFromClient(e.clientX, e.clientY);
      }
    });
    base.addEventListener('pointerup', (e) => {
      if (activePointerId === e.pointerId) {
        reset();
      }
    });
    base.addEventListener('pointercancel', reset);
  }

  public showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, 2400);
  }

  public showWebGLFallback(): void {
    this.dismissTitle();
    this.showToast('WebGL unavailable — switched to Portfolio Codex');
    this.openDrawer();
  }
}
