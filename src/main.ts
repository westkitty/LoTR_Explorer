import './styles/observatory.css';
import { AudioEngine } from './audio/AudioEngine';
import { CameraRig } from './engine/CameraRig';
import { Engine } from './engine/Engine';
import { SceneManager } from './engine/scenes/SceneManager';
import { WorldStateStore } from './state/worldState';
import { ObservatoryUI } from './ui/ObservatoryUI';

function bootstrap(): void {
  const canvas = document.getElementById('arda-canvas') as HTMLCanvasElement | null;
  const hotspotLayer = document.getElementById('hotspot-layer');
  const uiOverlay = document.getElementById('ui-overlay');

  if (!canvas || !hotspotLayer || !uiOverlay) {
    throw new Error('Missing required observatory DOM mount points.');
  }

  const store = new WorldStateStore('ainulindale');
  const audio = new AudioEngine(store.getState().settings);
  const engine = new Engine(canvas);
  const cameraRig = new CameraRig(engine.camera, canvas);
  const sceneManager = new SceneManager(engine, cameraRig, store, canvas);
  const ui = new ObservatoryUI(uiOverlay, hotspotLayer, store, sceneManager, engine, audio);

  const unlockAudioOnce = () => {
    audio.unlock();
    window.removeEventListener('pointerdown', unlockAudioOnce);
    window.removeEventListener('keydown', unlockAudioOnce);
  };
  window.addEventListener('pointerdown', unlockAudioOnce);
  window.addEventListener('keydown', unlockAudioOnce);

  store.subscribe((state, changedKeys) => {
    sceneManager.syncFromStore(changedKeys);
    if (changedKeys.includes('settings')) {
      audio.applySettings(state.settings);
    }
    if (changedKeys.includes('epochId')) {
      audio.playEpochSoundscape(state.epochId);
    }
    ui.openInspectorIfRelevant(changedKeys);
    ui.render();
  });

  // Expose lightweight read-only diagnostic hook for automated QA
  (window as unknown as { __ARDA_QA__?: unknown }).__ARDA_QA__ = {
    getState: () => store.getState(),
    getDiagnostics: () => engine.getDiagnostics(),
    getActiveSceneKind: () => sceneManager.getActiveKind(),
    getInhabitantCount: () => sceneManager.getSettlementInhabitantCount(),
    getActiveEntities: () => store.getActiveEntitiesForEpoch().map((e) => e.id),
    getLostEntities: () => store.getLostEntitiesForEpoch().map((e) => e.id),
  };

  let rafId = 0;
  const loop = (now: number) => {
    const dt = engine.renderFrame(now);
    sceneManager.update(dt);
    ui.updateFrame();
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(rafId);
    cameraRig.dispose();
    audio.dispose();
    engine.dispose();
  });
}

bootstrap();
