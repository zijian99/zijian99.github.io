import { createFF7PortraitDataUrl } from '../art/churchTextures';
import { createProjectBannerDataUrl } from '../art/pixelTextures';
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
  hinata: './art/npc-shinoaki-portrait.png?v=6',
  nanako: './art/npc-nanako-portrait.png?v=6',
  eiko: './art/npc-eiko-portrait.png?v=6',
};

export interface UIActions {
  onStartExplore: () => void;
  onSwitchRealm: (target: RealmId) => void;
  onTeleportToExhibit: (exhibit: PalaceExhibit) => void;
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
  private readonly bannerCache = new Map<string, string>();

  private readonly titleScreen: HTMLElement;
  private readonly portraitImg: HTMLImageElement;
  private readonly heroBtn: HTMLButtonElement;
  private readonly progressText: HTMLElement;
  private readonly progressFill: HTMLElement;
  private readonly qualityBtn: HTMLButtonElement;
  private readonly bgmInput: HTMLInputElement;
  private readonly soundBtn: HTMLButtonElement;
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
  private readonly modalBackdrop: HTMLElement;
  private readonly modalCard: HTMLElement;
  private readonly drawerBackdrop: HTMLElement;
  private readonly drawerBody: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly realmFadeEl: HTMLElement;
  private readonly mobileControls: HTMLElement;
  private readonly mobileInteractBtn: HTMLButtonElement;

  private activeRealm: RealmDefinition = PALACE_REALM;
  private activeDialogueLines: string[] = PORTFOLIO_DATA.archivistDialogue.lines;
  private readonly ff7PortraitCache = new Map<string, string>();
  private readonly remakePortraitCache = new Map<string, string>();

  private titleOpen = true;
  private modalOpen = false;
  private drawerOpen = false;
  private dialogueOpen = false;
  private dialogueIndex = 0;
  private currentZoneId = '';
  private zoneBannerTimer: number | null = null;
  private toastTimer: number | null = null;
  private activeMinimapExhibitHits: Array<{ x: number; y: number; exhibit: PalaceExhibit }> = [];
  private discoveredIds = new Set<string>();

  constructor(root: HTMLElement, actions: UIActions, initialQuality: GraphicsQuality) {
    this.root = root;
    this.root.classList.add('title-active');
    this.actions = actions;

    // --- 1. Authentic Yoshitaka Amano / Final Fantasy Resonance Title Screen ---
    this.titleScreen = el('div', 'title-screen');
    const heroWrap = el('div', 'title-hero-wrap');

    const emblemStage = el('div', 'title-emblem-stage');
    const keyArt = el('img', 'title-keyart-img');
    keyArt.src = './art/title-keyart.png?v=6';
    keyArt.alt = 'Azur Starfield Celestial Compass Emblem';
    emblemStage.append(keyArt);

    const wordmark = el('div', 'title-wordmark');
    wordmark.append(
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
    const enterBtn = el('button', 'title-cmd');
    enterBtn.type = 'button';
    enterBtn.append(el('span', 'title-cmd-diamond', '✦'), el('span', undefined, 'ENTER STARLIGHT PLAZA'));
    enterBtn.addEventListener('click', () => {
      this.dismissTitle();
      this.actions.onStartExplore();
    });

    const quickBtn = el('button', 'title-cmd');
    quickBtn.type = 'button';
    quickBtn.append(
      el('span', 'title-cmd-diamond', '✦'),
      el('span', undefined, `QUICK PROJECT LIST (${PORTFOLIO_DATA.projects.length})`),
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
    addHint('E / Click', 'Open Shrine');
    heroWrap.append(titleControls);

    this.titleScreen.append(heroWrap);
    this.root.append(this.titleScreen);

    // --- 2. Top HUD Bar (FF Resonance 45° Diamond Hero Portrait + Sleek Command Ribbon) ---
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
    statusHead.append(
      el('div', 'hud-brand-name', `${PORTFOLIO_DATA.owner.name} · @${PORTFOLIO_DATA.owner.handle}`),
      el('span', 'hud-brand-class', 'LV 99'),
    );

    const barRow = el('div', 'hud-bar-row');
    this.progressText = el('span', undefined, `VISIONS 0/${PALACE_EXHIBITS.length}`);
    const barTrack = el('div', 'hud-bar-track');
    this.progressFill = el('div', 'hud-bar-fill');
    this.progressFill.style.width = '0%';
    barTrack.append(this.progressFill);
    barRow.append(this.progressText, barTrack);

    statusPlate.append(statusHead, barRow);
    partyUnit.append(diamondFrame, statusPlate);
    hudTop.append(partyUnit);

    const hudActions = el('div', 'hud-actions');
    const projectsBtn = el('button', 'ff-btn ff-btn--primary', `✦ Projects (${PORTFOLIO_DATA.projects.length})`);
    projectsBtn.type = 'button';
    projectsBtn.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.toggleDrawer();
    });

    this.heroBtn = el('button', 'ff-btn ff-btn--ghost', 'Hero: Azure');
    this.heroBtn.type = 'button';
    this.heroBtn.addEventListener('click', () => {
      const nextSkin = this.actions.onCycleCharacter();
      this.applyHeroSkin(nextSkin);
    });

    const mapBtn = el('button', 'ff-btn ff-btn--ghost', 'Map');
    mapBtn.type = 'button';
    mapBtn.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.toggleMinimap();
    });

    this.qualityBtn = el('button', 'ff-btn ff-btn--ghost', `GFX: ${initialQuality.toUpperCase()}`);
    this.qualityBtn.type = 'button';
    this.qualityBtn.addEventListener('click', () => {
      const next = this.actions.onCycleQuality();
      this.qualityBtn.textContent = `GFX: ${next.toUpperCase()}`;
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
      this.soundBtn.textContent = 'AUDIO: ON';
      this.showToast(`♪ ${this.activeRealm.name}: ${trackName}`);
      this.bgmInput.value = '';
    });

    const bgmBtn = el('button', 'ff-btn ff-btn--ghost', '♪ BGM');
    bgmBtn.type = 'button';
    bgmBtn.title = 'Load an MP3/OGG/WAV OST for this map (or drop palace.mp3 / church.mp3 / sakura.mp3 into public/audio/)';
    bgmBtn.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.bgmInput.click();
    });

    this.soundBtn = el('button', 'ff-btn ff-btn--ghost', 'AUDIO: ON');
    this.soundBtn.type = 'button';
    this.soundBtn.addEventListener('click', () => {
      const on = this.actions.onToggleSound();
      this.soundBtn.textContent = `AUDIO: ${on ? 'ON' : 'OFF'}`;
    });

    hudActions.append(projectsBtn, this.heroBtn, mapBtn, this.qualityBtn, bgmBtn, this.bgmInput, this.soundBtn);
    hudTop.append(hudActions);
    this.root.append(hudTop);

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
    appendControl('Scroll', 'Zoom');
    appendControl('R-Drag', 'Camera');
    appendControl('E', 'Open');
    appendControl('C', 'Hero');
    appendControl('M', 'Map');
    appendControl('P', 'Projects');
    this.root.append(controlsBar);

    // --- 6. Interactive World Map (switch between Grand Palace & Sector 5 Church + warp to any diamond) ---
    this.minimapWrap = el('div', 'ff-panel minimap-wrap');
    const mapHeader = el('div', 'minimap-header');
    mapHeader.append(el('span', undefined, 'WORLD MAP'), el('span', undefined, '[M]'));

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

    // --- 7. Compact RPG Dialogue Box (Palace Archivist + FF7 Church Cast) ---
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
    this.dialogueChoicesEl = el('div', 'dialogue-choices hidden');

    const dialogueFooter = el('div', 'dialogue-footer');
    this.dialoguePageEl = el('span', undefined, '1 / 2');
    const nextDialogueBtn = el('button', 'ff-btn ff-btn--ghost', 'NEXT [E]');
    nextDialogueBtn.type = 'button';
    nextDialogueBtn.addEventListener('click', () => this.advanceDialogue());
    dialogueFooter.append(this.dialoguePageEl, nextDialogueBtn);

    dialogueBody.append(speakerRow, this.dialogueTextEl, this.dialogueChoicesEl, dialogueFooter);
    this.dialogueBox.append(this.dialoguePortraitEl, dialogueBody);
    this.root.append(this.dialogueBox);

    // --- 8. Compact Visual-First Exhibit Modal ---
    this.modalBackdrop = el('div', 'modal-backdrop hidden');
    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) {
        this.closeModal();
      }
    });
    this.modalCard = el('div', 'ff-panel modal-card');
    this.modalBackdrop.append(this.modalCard);
    this.root.append(this.modalBackdrop);

    // --- 9. Quick Project Drawer ---
    this.drawerBackdrop = el('div', 'drawer-backdrop hidden');
    this.drawerBackdrop.addEventListener('click', (e) => {
      if (e.target === this.drawerBackdrop) {
        this.closeDrawer();
      }
    });
    const drawerPanel = el('div', 'ff-panel drawer-panel');
    const drawerHeader = el('div', 'modal-header');
    const drawerTitles = el('div');
    drawerTitles.append(
      el('div', 'modal-eyebrow', 'QUICK ACCESS'),
      el('h2', 'modal-title', `${PORTFOLIO_DATA.owner.name}'s Projects`),
    );
    const drawerCloseBtn = el('button', 'ff-btn ff-btn--ghost', 'CLOSE');
    drawerCloseBtn.type = 'button';
    drawerCloseBtn.addEventListener('click', () => this.closeDrawer());
    drawerHeader.append(drawerTitles, drawerCloseBtn);
    this.drawerBody = el('div', 'drawer-body');
    drawerPanel.append(drawerHeader, this.drawerBody);
    this.drawerBackdrop.append(drawerPanel);
    this.root.append(this.drawerBackdrop);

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

    this.mobileInteractBtn = el('button', 'ff-btn ff-btn--primary mobile-interact-btn hidden', 'OPEN');
    this.mobileInteractBtn.type = 'button';
    this.mobileInteractBtn.addEventListener('click', () => this.actions.onInteractCurrent());

    this.mobileControls.append(joyBase, this.mobileInteractBtn);
    this.root.append(this.mobileControls);

    // --- 11. Toast & Realm Transition Flash ---
    this.toastEl = el('div', 'ff-panel toast-msg');
    this.root.append(this.toastEl);

    this.realmFadeEl = el('div', 'realm-fade');
    this.root.append(this.realmFadeEl);

    this.populateDrawer();
  }

  public setActiveRealm(realm: RealmDefinition): void {
    this.activeRealm = realm;
    this.currentZoneId = '';
    this.mapTabPalace.classList.toggle('active', realm.id === 'palace');
    this.mapTabChurch.classList.toggle('active', realm.id === 'church');
    this.mapTabSakura.classList.toggle('active', realm.id === 'sakura');
    this.mapTabMeadow.classList.toggle('active', realm.id === 'meadow');
  }

  public flashRealmTransition(): void {
    this.realmFadeEl.classList.add('active');
    window.setTimeout(() => {
      this.realmFadeEl.classList.remove('active');
    }, 340);
  }

  public applyHeroSkin(skin: HeroSkin): void {
    this.portraitImg.src = skin.portraitUrl;
    this.heroBtn.textContent = `Hero: ${skin.shortLabel}`;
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
    const prevSize = this.discoveredIds.size;
    this.discoveredIds.add(exhibitId);
    const pct = Math.round((this.discoveredIds.size / Math.max(1, PALACE_EXHIBITS.length)) * 100);
    this.progressText.textContent = `VISIONS ${this.discoveredIds.size}/${PALACE_EXHIBITS.length}`;
    this.progressFill.style.width = `${pct}%`;
    if (prevSize < PALACE_EXHIBITS.length && this.discoveredIds.size === PALACE_EXHIBITS.length) {
      this.showToast('All Visions Discovered!');
    }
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
    this.worldPromptText.textContent = `${verb} · ${exhibit.title}`;
    this.worldPrompt.style.left = `${Math.round(screenPos.x)}px`;
    this.worldPrompt.style.top = `${Math.round(Math.max(76, screenPos.y - 18))}px`;
    this.worldPrompt.classList.remove('hidden');

    this.mobileInteractBtn.textContent = verb.toUpperCase();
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
        NPC_PORTRAIT_FILES[meadowDialogue.portraitId] ?? './art/npc-shinoaki-portrait.png?v=6';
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
          label: '✦ Browse ZJ Projects',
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
      const aboutExhibit = PALACE_EXHIBITS.find((e) => e.id === 'royal-throne-about');
      const luminaChoices: DialogueChoice[] = [
        {
          label: '✦ Quick Project List',
          primary: true,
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
      ];
      if (aboutExhibit) {
        luminaChoices.push({
          label: '✦ Warp to Creator Terrace',
          onSelect: () => {
            this.closeDialogue(true);
            this.actions.onTeleportToExhibit(aboutExhibit);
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

  public advanceDialogue(): void {
    if (!this.dialogueOpen) {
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
    this.dialogueOpen = false;
    this.dialogueBox.classList.add('hidden');
    if (!silent) {
      this.actions.onPlayClose();
    }
    this.actions.onModalStateChange(this.isOverlayBlockingMovement());
  }

  private renderDialogueLine(): void {
    this.dialogueTextEl.textContent = this.activeDialogueLines[this.dialogueIndex] ?? '';
    this.dialoguePageEl.textContent = `${this.dialogueIndex + 1} / ${this.activeDialogueLines.length}`;
  }

  public isDialogueOpen(): boolean {
    return this.dialogueOpen;
  }

  /**
   * 3 秒速览型项目卡片：零长段落堆砌，标题 + 一句话 + 技术标签 + 3 条短要点 + 直达按钮
   */
  public openProjectModal(project: ProjectItem): void {
    this.closeDialogue(true);
    this.closeDrawer(true);
    this.modalCard.replaceChildren();

    const header = el('div', 'modal-header');
    const titleGroup = el('div');
    const eyebrow = el('div', 'modal-eyebrow', `${project.category} · ${project.year} · ${project.badge}`);
    eyebrow.style.color = project.accentHex;
    titleGroup.append(
      eyebrow,
      el('h2', 'modal-title', project.title),
      el('div', 'modal-subtitle', project.tagline),
    );
    const closeBtn = el('button', 'ff-btn ff-btn--ghost', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => this.closeModal());
    header.append(titleGroup, closeBtn);

    const body = el('div', 'modal-body');

    let bannerUrl = this.bannerCache.get(project.id);
    if (!bannerUrl) {
      bannerUrl = createProjectBannerDataUrl(project.icon, project.accentHex);
      this.bannerCache.set(project.id, bannerUrl);
    }
    const banner = el('img', 'modal-banner');
    banner.src = bannerUrl;
    banner.alt = `${project.title} emblem`;
    body.append(banner);

    const tags = el('div', 'tech-tags');
    for (const tech of project.techStack) {
      tags.append(el('span', 'tech-tag', tech));
    }
    body.append(tags);

    const ul = el('ul', 'modal-list');
    for (const item of project.highlights) {
      ul.append(el('li', undefined, item));
    }
    body.append(ul);

    const footer = el('div', 'modal-footer');
    const linksGroup = el('div', 'modal-footer-group');
    const liveLink = createSafeLink(project.liveLabel ?? 'LIVE DEMO', project.liveUrl, true);
    const repoLink = createSafeLink('GITHUB', project.repoUrl, !liveLink);
    if (liveLink) linksGroup.append(liveLink);
    if (repoLink) linksGroup.append(repoLink);

    const navGroup = el('div', 'modal-footer-group');
    const idx = PORTFOLIO_DATA.projects.findIndex((p) => p.id === project.id);
    const prevProject =
      PORTFOLIO_DATA.projects[(idx - 1 + PORTFOLIO_DATA.projects.length) % PORTFOLIO_DATA.projects.length];
    const nextProject = PORTFOLIO_DATA.projects[(idx + 1) % PORTFOLIO_DATA.projects.length];

    if (prevProject) {
      const prevBtn = el('button', 'ff-btn ff-btn--ghost', '←');
      prevBtn.type = 'button';
      prevBtn.title = prevProject.title;
      prevBtn.addEventListener('click', () => {
        this.actions.onPlayCursor();
        this.markDiscovered(prevProject.id);
        this.openProjectModal(prevProject);
      });
      navGroup.append(prevBtn);
    }
    if (nextProject) {
      const nextBtn = el('button', 'ff-btn ff-btn--ghost', '→');
      nextBtn.type = 'button';
      nextBtn.title = nextProject.title;
      nextBtn.addEventListener('click', () => {
        this.actions.onPlayCursor();
        this.markDiscovered(nextProject.id);
        this.openProjectModal(nextProject);
      });
      navGroup.append(nextBtn);
    }

    footer.append(linksGroup, navGroup);
    this.modalCard.append(header, body, footer);
    this.showModal();
  }

  private openSkillsModal(): void {
    this.closeDialogue(true);
    this.closeDrawer(true);
    this.modalCard.replaceChildren();

    const header = el('div', 'modal-header');
    const titleGroup = el('div');
    const eyebrow = el('div', 'modal-eyebrow', 'ARCANE LIBRARY');
    eyebrow.style.color = '#b482ff';
    titleGroup.append(eyebrow, el('h2', 'modal-title', 'Skills & More Repos'));
    const closeBtn = el('button', 'ff-btn ff-btn--ghost', '✕');
    closeBtn.type = 'button';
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
        head.append(el('span', undefined, skill.name), el('span', undefined, `${skill.level}`));
        const track = el('div', 'skill-bar-track');
        const fill = el('div', 'skill-bar-fill');
        fill.style.width = `${Math.max(0, Math.min(100, skill.level))}%`;
        fill.style.background = group.accentHex;
        track.append(fill);
        row.append(head, track);
        card.append(row);
      }
      grid.append(card);
    }
    body.append(grid);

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
    body.append(archiveGrid);

    this.modalCard.append(header, body);
    this.showModal();
  }

  private openAboutModal(): void {
    this.closeDialogue(true);
    this.closeDrawer(true);
    this.modalCard.replaceChildren();

    const header = el('div', 'modal-header');
    const titleGroup = el('div');
    const eyebrow = el('div', 'modal-eyebrow', 'ROYAL DAIS · PROFILE');
    eyebrow.style.color = '#f5ca60';
    titleGroup.append(
      eyebrow,
      el('h2', 'modal-title', `${PORTFOLIO_DATA.owner.name} (@${PORTFOLIO_DATA.owner.handle})`),
      el('div', 'modal-subtitle', `${PORTFOLIO_DATA.owner.title} · ${PORTFOLIO_DATA.owner.location}`),
    );
    const closeBtn = el('button', 'ff-btn ff-btn--ghost', '✕');
    closeBtn.type = 'button';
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
    const li = createSafeLink('LINKEDIN', PORTFOLIO_DATA.owner.linkedinUrl, true);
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

    const header = el('div', 'modal-header');
    const titleGroup = el('div');
    const eyebrow = el('div', 'modal-eyebrow', 'CRYSTAL WAYSTONE');
    eyebrow.style.color = '#7be4ff';
    titleGroup.append(eyebrow, el('h2', 'modal-title', `Connect with ${PORTFOLIO_DATA.owner.name}`));
    const closeBtn = el('button', 'ff-btn ff-btn--ghost', '✕');
    closeBtn.type = 'button';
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

    addPortal('LinkedIn', 'linkedin.com/in/czj99', 'OPEN LINKEDIN', PORTFOLIO_DATA.owner.linkedinUrl, true);
    addPortal('GitHub', 'github.com/zijian99', 'OPEN GITHUB', PORTFOLIO_DATA.owner.githubUrl, true);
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
    return false;
  }

  private populateDrawer(): void {
    this.drawerBody.replaceChildren();

    const addGroupHeading = (label: string): void => {
      const h = el('div', 'modal-section-title', label);
      h.style.marginTop = '4px';
      this.drawerBody.append(h);
    };

    addGroupHeading(`Projects (${PORTFOLIO_DATA.projects.length})`);
    for (const exhibit of PALACE_EXHIBITS) {
      if (exhibit.kind !== 'project') continue;
      this.drawerBody.append(this.buildDrawerCard(exhibit));
    }

    addGroupHeading('Halls');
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
    info.append(
      el('div', 'drawer-item-title', visited ? `✓ ${exhibit.title}` : exhibit.title),
      el('div', 'drawer-item-sub', exhibit.zoneName),
    );
    const dot = el('span');
    dot.style.width = '10px';
    dot.style.height = '10px';
    dot.style.borderRadius = '2px';
    dot.style.transform = 'rotate(45deg)';
    dot.style.background = exhibit.accentHex;
    dot.style.flexShrink = '0';
    dot.style.marginTop = '4px';
    top.append(info, dot);

    const actions = el('div', 'drawer-item-actions');
    const inspectBtn = el('button', 'ff-btn ff-btn--primary', 'OPEN');
    inspectBtn.type = 'button';
    inspectBtn.addEventListener('click', () => {
      this.actions.onPlayCursor();
      this.openExhibit(exhibit);
    });

    const warpBtn = el('button', 'ff-btn ff-btn--ghost', 'WARP');
    warpBtn.type = 'button';
    warpBtn.addEventListener('click', () => {
      this.closeDrawer(true);
      this.actions.onTeleportToExhibit(exhibit);
    });

    actions.append(inspectBtn, warpBtn);
    card.append(top, actions);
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
        ? '#1c1814'
        : this.activeRealm.id === 'sakura'
          ? '#1e2736'
          : this.activeRealm.id === 'meadow'
            ? '#16291c'
            : '#132130';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle =
      this.activeRealm.id === 'church'
        ? 'rgba(222, 205, 168, 0.2)'
        : this.activeRealm.id === 'sakura'
          ? 'rgba(255, 196, 218, 0.2)'
          : this.activeRealm.id === 'meadow'
            ? 'rgba(148, 224, 132, 0.24)'
            : 'rgba(230, 220, 192, 0.22)';
    ctx.strokeStyle =
      this.activeRealm.id === 'sakura'
        ? '#ffb8d2'
        : this.activeRealm.id === 'meadow'
          ? '#a8e69a'
          : '#e6dcc0';
    ctx.lineWidth = 1.4;
    ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

    if (this.activeRealm.id === 'palace') {
      const daisX1 = toMapX(-7.4);
      const daisX2 = toMapX(7.4);
      const daisY1 = toMapY(-22.6);
      const daisY2 = toMapY(-13.8);
      ctx.fillStyle = 'rgba(230, 220, 192, 0.38)';
      ctx.fillRect(daisX1, daisY1, daisX2 - daisX1, daisY2 - daisY1);
    } else if (this.activeRealm.id === 'sakura') {
      // 樱花坡道与两侧樱花林带
      const pathX1 = toMapX(-4.8);
      const pathX2 = toMapX(4.8);
      ctx.fillStyle = 'rgba(246, 224, 214, 0.34)';
      ctx.fillRect(pathX1, pad + 2, pathX2 - pathX1, h - pad * 2 - 4);
      ctx.fillStyle = 'rgba(255, 164, 198, 0.52)';
      ctx.fillRect(pad + 2, pad + 6, pathX1 - pad - 4, h - pad * 2 - 12);
      ctx.fillRect(pathX2 + 2, pad + 6, w - pad - pathX2 - 4, h - pad * 2 - 12);
    } else if (this.activeRealm.id === 'meadow') {
      // 花海空地中央山丘与四周林带
      const hillX = toMapX(0);
      const hillY = toMapY(-7.2);
      ctx.fillStyle = 'rgba(255, 232, 150, 0.26)';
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
      ctx.fillStyle = exhibit.accentHex;
      ctx.fillRect(-r / 1.4, -r / 1.4, r * 1.4, r * 1.4);
      if (isVisited) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(-r / 1.4, -r / 1.4, r * 1.4, r * 1.4);
      }
      ctx.restore();
    }

    const pxPos = toMapX(playerX);
    const pyPos = toMapY(playerZ);
    ctx.beginPath();
    ctx.arc(pxPos, pyPos, 4.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle =
      this.activeRealm.id === 'church'
        ? '#52e5a8'
        : this.activeRealm.id === 'sakura'
          ? '#ff8eb8'
          : '#38bdf8';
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
    this.showToast('WebGL unavailable — switched to Quick Project List');
    this.openDrawer();
  }
}
