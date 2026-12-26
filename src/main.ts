import './styles/main.css';
import * as THREE from 'three';
import { SoundEngine, type FootstepSurface } from './audio/SoundEngine';
import { UIManager } from './ui/UIManager';
import { buildChurchWorld } from './world/ChurchBuilder';
import {
  HD2DRenderer,
  detectDefaultQuality,
  type GraphicsQuality,
} from './world/HD2DRenderer';
import { buildMeadowWorld } from './world/MeadowBuilder';
import { buildPalaceWorld } from './world/PalaceBuilder';
import { DEFAULT_HERO, PlayerController } from './world/PlayerController';
import { buildSakuraWorld } from './world/SakuraBuilder';
import { CHURCH_REALM } from './world/churchLayout';
import { MEADOW_REALM } from './world/meadowLayout';
import { PALACE_REALM, type PalaceExhibit } from './world/palaceLayout';
import type { RealmDefinition, RealmId, RealmWorld } from './world/realmTypes';
import { SAKURA_REALM } from './world/sakuraLayout';

const QUALITY_CYCLE: readonly GraphicsQuality[] = ['high', 'medium', 'low'];
const REALM_CYCLE: readonly RealmId[] = ['palace', 'church', 'sakura', 'meadow'];

function getRealmDefinition(id: RealmId): RealmDefinition {
  if (id === 'church') {
    return CHURCH_REALM;
  }
  if (id === 'sakura') {
    return SAKURA_REALM;
  }
  if (id === 'meadow') {
    return MEADOW_REALM;
  }
  return PALACE_REALM;
}

function getRealmFootstepSurface(id: RealmId): FootstepSurface {
  if (id === 'church') {
    return 'wood';
  }
  if (id === 'sakura' || id === 'meadow') {
    return 'grass';
  }
  return 'stone';
}

function buildRealmWorld(id: RealmId, scene: THREE.Scene): RealmWorld {
  if (id === 'church') {
    return buildChurchWorld(scene);
  }
  if (id === 'sakura') {
    return buildSakuraWorld(scene);
  }
  if (id === 'meadow') {
    return buildMeadowWorld(scene);
  }
  return buildPalaceWorld(scene);
}

function bootstrap(): void {
  const canvas = document.getElementById('palace-canvas');
  const uiRoot = document.getElementById('ui-root');
  if (!(canvas instanceof HTMLCanvasElement) || !uiRoot) {
    console.error('[App] Required root DOM elements are missing');
    return;
  }

  const sound = new SoundEngine();
  const initialQuality = detectDefaultQuality();

  let hd2d: HD2DRenderer | null = null;
  let activeRealm: RealmDefinition = PALACE_REALM;
  let activeWorld: RealmWorld | null = null;
  let player: PlayerController | null = null;
  let nearestExhibit: PalaceExhibit | null = null;
  let hoveredExhibitId: string | null = null;
  let inspectCameraActive = false;
  let inspectFocusTarget: THREE.Vector3 | null = null;

  const openExhibitWithFocus = (exhibit: PalaceExhibit): void => {
    const floorY = activeRealm.getFloorHeightAt(exhibit.x, exhibit.z);
    inspectFocusTarget = new THREE.Vector3(exhibit.x, floorY, exhibit.z);
    player?.triggerResonanceBurst(exhibit.x, floorY, exhibit.z, exhibit.accentHex);
    sound.playCrystalInspect();
    ui.openExhibit(exhibit);
  };

  const switchRealm = (targetId: RealmId): void => {
    if (!hd2d || !player) {
      return;
    }
    const nextRealm = getRealmDefinition(targetId);
    if (activeWorld && activeRealm.id === nextRealm.id) {
      return;
    }

    ui.closeAnyOverlay();
    ui.flashRealmTransition();
    sound.playTeleport();

    activeWorld?.dispose();
    activeRealm = nextRealm;
    hoveredExhibitId = null;
    inspectFocusTarget = null;
    activeWorld = buildRealmWorld(nextRealm.id, hd2d.scene);
    activeWorld.setShadowsEnabled(hd2d.getQuality() === 'high');
    hd2d.applyRealmAtmosphere(nextRealm.id);
    hd2d.resetCameraOffsets();

    player.setRealm(nextRealm);
    ui.setActiveRealm(nextRealm);
    hd2d.updateCamera(0.016, 0, 'explore', player.position, 0, 0, true);
    ui.updateZone(nextRealm.getZoneAt(player.position.x, player.position.z));

    sound.setRealmBgm(nextRealm.id);
  };

  const ui = new UIManager(
    uiRoot,
    {
      onStartExplore: () => {
        sound.playCrystalInspect();
        sound.setRealmBgm(activeRealm.id);
        if (player) {
          ui.updateZone(activeRealm.getZoneAt(player.position.x, player.position.z));
        }
      },
      onSwitchRealm: (target) => {
        switchRealm(target);
      },
      onTeleportToExhibit: (exhibit) => {
        if (!player || !hd2d) {
          return;
        }
        const inCurrent = activeRealm.exhibits.some((e) => e.id === exhibit.id);
        if (!inCurrent) {
          switchRealm('palace');
        }
        sound.playTeleport();
        player.teleportTo(exhibit.teleportX, exhibit.teleportZ);
        hd2d.updateCamera(0.016, 0, 'explore', player.position, 0, 0, true);
        ui.updateZone(activeRealm.getZoneAt(player.position.x, player.position.z));
        ui.showToast(`Warped to ${exhibit.title}`);
      },
      onWalkToExhibit: (exhibit) => {
        if (!player || !hd2d) {
          return;
        }
        const inCurrent = activeRealm.exhibits.some((e) => e.id === exhibit.id);
        if (!inCurrent) {
          switchRealm('palace');
        }
        const dist = Math.hypot(player.position.x - exhibit.x, player.position.z - exhibit.z);
        if (dist <= exhibit.interactRadius + 0.5) {
          openExhibitWithFocus(exhibit);
          return;
        }
        sound.playCursor();
        player.setMoveTarget(exhibit.teleportX, exhibit.teleportZ, exhibit.id);
      },
      onInteractCurrent: () => {
        if (nearestExhibit) {
          openExhibitWithFocus(nearestExhibit);
        }
      },
      onCycleQuality: () => {
        const current = hd2d?.getQuality() ?? initialQuality;
        const idx = QUALITY_CYCLE.indexOf(current);
        const next = QUALITY_CYCLE[(idx + 1) % QUALITY_CYCLE.length] ?? 'medium';
        hd2d?.applyQuality(next);
        activeWorld?.setShadowsEnabled(next === 'high');
        sound.playCursor();
        return next;
      },
      onCycleCharacter: () => {
        sound.playCrystalInspect();
        return player ? player.cycleCharacter() : DEFAULT_HERO;
      },
      onToggleSound: () => sound.toggle(),
      onLoadBgmFile: (file) => sound.loadCustomTrackForRealm(activeRealm.id, file),
      onJoystickChange: (x, z) => {
        player?.setJoystickInput(x, z);
      },
      onModalStateChange: (isOpen) => {
        inspectCameraActive = isOpen;
        if (!isOpen) {
          inspectFocusTarget = null;
        }
      },
      onPlayCursor: () => sound.playCursor(),
      onPlayClose: () => sound.playClose(),
      onPlayDialogueBlip: () => sound.playDialogueBlip(),
    },
    initialQuality,
  );

  try {
    hd2d = new HD2DRenderer(canvas, initialQuality);
    activeWorld = buildPalaceWorld(hd2d.scene);
    activeWorld.setShadowsEnabled(initialQuality === 'high');
    player = new PlayerController(hd2d.scene, () =>
      sound.playFootstep(getRealmFootstepSurface(activeRealm.id)),
    );
  } catch (err) {
    console.error('[App] Failed to initialize WebGL HD-2D palace:', err);
    ui.showWebGLFallback();
    return;
  }

  // --- Click-to-move, Hover Highlight, Wheel Zoom & Right-Drag Camera Orbit ---
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };
  let isRightDragging = false;
  let lastDragX = 0;
  let lastHoverCheck = 0;

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!hd2d || ui.isOverlayBlockingMovement()) {
        return;
      }
      e.preventDefault();
      hd2d.adjustZoom(Math.sign(e.deltaY) * 0.08);
    },
    { passive: false },
  );

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) {
      isRightDragging = true;
      lastDragX = e.clientX;
      return;
    }
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  canvas.addEventListener('pointermove', (e) => {
    if (isRightDragging && hd2d) {
      const dx = e.clientX - lastDragX;
      lastDragX = e.clientX;
      hd2d.adjustYaw(-dx * 0.0045);
      return;
    }
    if (!hd2d || !activeWorld || ui.isOverlayBlockingMovement()) {
      hoveredExhibitId = null;
      return;
    }
    const now = performance.now();
    if (now - lastHoverCheck < 55) {
      return;
    }
    lastHoverCheck = now;
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, hd2d.camera);
    const hits = raycaster.intersectObjects(activeWorld.clickableExhibits, false);
    const id = hits[0]?.object.userData.exhibitId;
    hoveredExhibitId = typeof id === 'string' ? id : null;
    canvas.style.cursor = hoveredExhibitId ? 'pointer' : 'default';
  });

  window.addEventListener('pointerup', (e) => {
    if (e.button === 2) {
      isRightDragging = false;
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (e.button === 2) {
      isRightDragging = false;
      return;
    }
    if (!hd2d || !activeWorld || !player || ui.isOverlayBlockingMovement()) {
      return;
    }
    const dragDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (dragDist > 12) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, hd2d.camera);

    const exhibitHits = raycaster.intersectObjects(activeWorld.clickableExhibits, false);
    const firstExhibitHit = exhibitHits[0];
    if (firstExhibitHit) {
      const exhibitId = firstExhibitHit.object.userData.exhibitId;
      if (typeof exhibitId === 'string') {
        const exhibit = activeRealm.exhibits.find((item) => item.id === exhibitId);
        if (exhibit) {
          const dist = Math.hypot(player.position.x - exhibit.x, player.position.z - exhibit.z);
          if (dist <= exhibit.interactRadius + 0.6) {
            openExhibitWithFocus(exhibit);
          } else {
            sound.playCursor();
            player.setMoveTarget(exhibit.teleportX, exhibit.teleportZ, exhibit.id);
          }
          return;
        }
      }
    }

    const floorHits = raycaster.intersectObjects(activeWorld.floorMeshes, false);
    const firstFloorHit = floorHits[0];
    if (firstFloorHit) {
      player.setMoveTarget(firstFloorHit.point.x, firstFloorHit.point.z, null);
    }
  });

  // --- Global Keyboard Shortcuts ---
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      ui.closeAnyOverlay();
      return;
    }

    if (ui.isTitleOpen()) {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        ui.dismissTitle();
        sound.playCrystalInspect();
        sound.setRealmBgm(activeRealm.id);
        if (player) {
          ui.updateZone(activeRealm.getZoneAt(player.position.x, player.position.z));
        }
      }
      return;
    }

    if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
      if (ui.isDialogueOpen()) {
        e.preventDefault();
        ui.advanceDialogue();
        return;
      }
      if (!ui.isOverlayBlockingMovement() && nearestExhibit) {
        e.preventDefault();
        openExhibitWithFocus(nearestExhibit);
        return;
      }
      if (e.code === 'Space' && !e.repeat && !ui.isOverlayBlockingMovement() && !nearestExhibit && player) {
        e.preventDefault();
        if (player.triggerJump()) {
          sound.playJump();
        }
      }
      return;
    }

    if (e.code === 'KeyV' && !ui.isOverlayBlockingMovement()) {
      hd2d?.resetCameraOffsets();
      ui.showToast('Camera reset');
      return;
    }

    if (e.code === 'KeyM' && !ui.isOverlayBlockingMovement()) {
      sound.playCursor();
      ui.toggleMinimap();
      return;
    }

    if (e.code === 'KeyH' && !ui.isOverlayBlockingMovement()) {
      sound.playCursor();
      ui.toggleHudHidden();
      return;
    }

    if (e.code === 'KeyC' && !ui.isOverlayBlockingMovement() && player) {
      sound.playCrystalInspect();
      ui.applyHeroSkin(player.cycleCharacter());
      return;
    }

    if (e.code === 'KeyR' && !ui.isOverlayBlockingMovement()) {
      const idx = REALM_CYCLE.indexOf(activeRealm.id);
      const next = REALM_CYCLE[(idx + 1) % REALM_CYCLE.length] ?? 'palace';
      switchRealm(next);
      return;
    }

    if (e.code === 'KeyP') {
      sound.playCursor();
      ui.toggleDrawer();
    }
  });

  window.addEventListener('resize', () => {
    hd2d?.resize(window.innerWidth, window.innerHeight);
  });

  // --- Main Render Loop ---
  let lastTime = performance.now();
  let elapsed = 0;
  const promptAnchor = new THREE.Vector3();

  const animate = (now: number): void => {
    window.requestAnimationFrame(animate);
    if (!hd2d || !activeWorld || !player) {
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    const locked = ui.isOverlayBlockingMovement();
    const step = player.update(dt, elapsed, locked);

    if (step.arrivedAtExhibitId && !locked) {
      const arrived = activeRealm.exhibits.find((ex) => ex.id === step.arrivedAtExhibitId);
      if (arrived) {
        openExhibitWithFocus(arrived);
      }
    }

    nearestExhibit = activeRealm.findNearestExhibit(step.position.x, step.position.z);
    const titleShowing = ui.isTitleOpen();
    activeWorld.update(
      dt,
      elapsed,
      titleShowing ? null : (nearestExhibit?.id ?? null),
      ui.getDiscoveredIds(),
      titleShowing ? undefined : step.position,
      titleShowing ? null : hoveredExhibitId,
    );

    const camMode = titleShowing
      ? 'title'
      : inspectCameraActive
        ? 'inspect'
        : 'explore';
    hd2d.setSprinting(step.isSprinting);
    hd2d.updateCamera(
      dt,
      elapsed,
      camMode,
      step.position,
      step.velocityX,
      step.velocityZ,
      false,
      inspectFocusTarget,
    );
    hd2d.render();

    if (!ui.isTitleOpen()) {
      ui.updateZone(activeRealm.getZoneAt(step.position.x, step.position.z));
      ui.renderMinimap(step.position.x, step.position.z, nearestExhibit?.id ?? null);
    }

    if (nearestExhibit && !locked) {
      const floorY = activeRealm.getFloorHeightAt(nearestExhibit.x, nearestExhibit.z);
      promptAnchor.set(nearestExhibit.x, floorY + 2.95, nearestExhibit.z);
      ui.updateWorldPrompt(nearestExhibit, hd2d.projectToScreen(promptAnchor));
    } else {
      ui.updateWorldPrompt(null, null);
    }
  };

  window.requestAnimationFrame(animate);
}

bootstrap();
