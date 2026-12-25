import { AudioEngine } from '../audio/AudioEngine';
import { ARTIFACT_MAP } from '../data/artifacts';
import { EPOCHS } from '../data/chronology';
import { GUIDED_JOURNEYS } from '../data/discoveries';
import { ENTITY_MAP } from '../data/entities';
import { CARTOGRAPHIC_REVELATIONS } from '../data/geography';
import { CANONICAL_SOURCES } from '../data/sources';
import { ScaleLevel } from '../data/types';
import { Engine } from '../engine/Engine';
import { SceneManager } from '../engine/scenes/SceneManager';
import { WorldStateStore } from '../state/worldState';
import { ModalKind, renderModalContent } from './modals';

export class ObservatoryUI {
  private root: HTMLElement;
  private hotspotLayer: HTMLElement;
  private store: WorldStateStore;
  private sceneManager: SceneManager;
  private engine: Engine;
  private audio: AudioEngine;
  private activeModal: ModalKind = 'none';
  private activeHotspotId: string | null = null;
  private inspectorCollapsed = false;
  private diagEl: HTMLElement | null = null;
  private liveAnnouncer: HTMLElement;

  constructor(
    root: HTMLElement,
    hotspotLayer: HTMLElement,
    store: WorldStateStore,
    sceneManager: SceneManager,
    engine: Engine,
    audio: AudioEngine
  ) {
    this.root = root;
    this.hotspotLayer = hotspotLayer;
    this.store = store;
    this.sceneManager = sceneManager;
    this.engine = engine;
    this.audio = audio;

    this.liveAnnouncer = document.createElement('div');
    this.liveAnnouncer.className = 'sr-only';
    this.liveAnnouncer.setAttribute('aria-live', 'polite');
    document.body.appendChild(this.liveAnnouncer);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.activeModal !== 'none') {
        this.activeModal = 'none';
        this.render();
      }
    });

    this.render();
  }

  public render(): void {
    const state = this.store.getState();
    const epoch = this.store.getCurrentEpoch();

    document.documentElement.classList.toggle('text-large', state.settings.textScale === 'large');
    document.documentElement.classList.toggle('migraine-mode', state.settings.migraineMode);

    this.root.innerHTML = '';

    // 1. TOP BAR
    const topBar = document.createElement('header');
    topBar.className = 'top-bar';

    const brand = document.createElement('div');
    brand.className = 'brand-block';
    const title = document.createElement('h1');
    title.className = 'brand-title';
    title.textContent = 'ARDA — THE WORLD THAT WAS';
    const meta = document.createElement('div');
    meta.className = 'epoch-meta';
    meta.innerHTML = `
      <span><strong>${epoch.title}</strong> · ${epoch.dateLabel}</span>
      <span class="badge badge-gold">Scale: ${state.scale.toUpperCase()}</span>
      ${state.settings.showUncertaintyBadges ? `<span class="badge">${epoch.confidence.replace('_', ' ')}</span>` : ''}
      ${state.experimentLabel ? `<span class="badge badge-warn">${state.experimentLabel}</span>` : ''}
    `;
    brand.append(title, meta);

    const actions = document.createElement('div');
    actions.className = 'toolbar-actions';
    actions.id = 'observatory-main';

    const addBtn = (label: string, onClick: () => void, cls = 'btn', testId?: string) => {
      const b = document.createElement('button');
      b.className = cls;
      b.textContent = label;
      if (testId) b.dataset.testid = testId;
      b.onclick = () => {
        this.audio.unlock();
        this.audio.playUiClick();
        onClick();
      };
      actions.appendChild(b);
    };

    if (state.viewpointHistory.length > 0) {
      addBtn('Back Viewpoint', () => this.store.popViewpoint(), 'btn', 'btn-back-view');
    }
    addBtn('Atlas (Map)', () => this.store.setScale('continental'), state.scale === 'continental' ? 'btn btn-active' : 'btn', 'btn-atlas');
    addBtn('Cosmology', () => this.store.setScale('cosmological'), state.scale === 'cosmological' ? 'btn btn-active' : 'btn', 'btn-cosmology');
    addBtn('Discoveries & Journeys', () => { this.activeModal = 'discoveries'; this.render(); }, 'btn btn-primary', 'btn-discoveries');
    addBtn('Lineages & Rings', () => { this.activeModal = 'lineage'; this.render(); }, 'btn', 'btn-lineage');

    const div = document.createElement('span');
    div.className = 'toolbar-divider';
    div.setAttribute('aria-hidden', 'true');
    actions.appendChild(div);

    addBtn('Lost Archive', () => { this.activeModal = 'archive'; this.render(); }, 'btn', 'btn-archive');
    addBtn('Journal', () => { this.activeModal = 'journal'; this.render(); }, 'btn', 'btn-journal');
    addBtn(state.paused ? 'Resume' : 'Pause', () => this.store.togglePause(), 'btn', 'btn-pause');
    addBtn(
      state.settings.migraineMode ? 'Migraine Mode: ON' : 'Migraine Mode',
      () => this.store.updateSettings({ migraineMode: !state.settings.migraineMode }),
      state.settings.migraineMode ? 'btn btn-active' : 'btn',
      'btn-migraine'
    );
    addBtn('Settings', () => { this.activeModal = 'settings'; this.render(); }, 'btn', 'btn-settings');

    this.liveAnnouncer.textContent = `${epoch.title}, ${epoch.dateLabel}, ${state.scale} scale`;

    if (state.settings.showDiagnostics) {
      const diag = document.createElement('div');
      diag.className = 'diagnostics-hud';
      diag.dataset.testid = 'diagnostics-hud';
      this.diagEl = diag;
      actions.appendChild(diag);
    } else {
      this.diagEl = null;
    }

    topBar.append(brand, actions);
    this.root.appendChild(topBar);

    // 2. MIDDLE GRID (Contextual Inspector / Music Intro / Guided Journey)
    const middle = document.createElement('div');
    middle.className = 'middle-grid';

    const leftSlot = document.createElement('div');
    if (state.epochId === 'ainulindale' && !state.musicSkipped) {
      const intro = document.createElement('div');
      intro.className = 'music-intro-card';
      intro.innerHTML = `
        <h2 class="panel-heading">Chapter 0 — The Music of the Ainur</h2>
        <p class="panel-body">Before Eä was spoken into being, the Ainur sang in the Timeless Halls. Observe Harmony, Melkor’s Discord, and the Vision of the World.</p>
      `;
      const row = document.createElement('div');
      row.className = 'toolbar-actions';
      const p0 = document.createElement('button');
      p0.className = 'btn';
      p0.textContent = 'Harmony';
      p0.onclick = () => this.sceneManager.setMusicPhase(0);
      const p1 = document.createElement('button');
      p1.className = 'btn';
      p1.textContent = 'Discord';
      p1.onclick = () => this.sceneManager.setMusicPhase(1);
      const p2 = document.createElement('button');
      p2.className = 'btn';
      p2.textContent = 'Vision of Eä';
      p2.onclick = () => this.sceneManager.setMusicPhase(2);
      const enter = document.createElement('button');
      enter.className = 'btn btn-primary';
      enter.dataset.testid = 'btn-enter-observatory';
      enter.textContent = 'Enter World Observatory →';
      enter.onclick = () => this.store.enterObservatoryFromMusic();
      row.append(p0, p1, p2, enter);
      intro.appendChild(row);
      leftSlot.appendChild(intro);
    } else if (state.activeJourneyId) {
      const journey = GUIDED_JOURNEYS.find((j) => j.id === state.activeJourneyId);
      if (journey) {
        const stop = journey.stops[state.activeJourneyStep] ?? journey.stops[0];
        const banner = document.createElement('div');
        banner.className = 'journey-banner';
        banner.innerHTML = `
          <div class="section-label">Guided Journey · ${journey.title}</div>
          <strong>${stop.title}</strong>
          <p class="panel-body">${stop.narrative}</p>
        `;
        const row = document.createElement('div');
        row.className = 'toolbar-actions';
        if (state.activeJourneyStep > 0) {
          const prev = document.createElement('button');
          prev.className = 'btn';
          prev.textContent = '← Previous';
          prev.onclick = () => this.applyJourneyStop(journey.id, state.activeJourneyStep - 1);
          row.appendChild(prev);
        }
        if (state.activeJourneyStep < journey.stops.length - 1) {
          const next = document.createElement('button');
          next.className = 'btn btn-primary';
          next.textContent = 'Next Stop →';
          next.onclick = () => this.applyJourneyStop(journey.id, state.activeJourneyStep + 1);
          row.appendChild(next);
        }
        const exit = document.createElement('button');
        exit.className = 'btn';
        exit.dataset.testid = 'btn-exit-journey';
        exit.textContent = 'Exit Journey';
        exit.onclick = () => this.store.exitGuidedJourney();
        row.appendChild(exit);
        banner.appendChild(row);
        leftSlot.appendChild(banner);
      }
    } else if (state.activeRevelationId) {
      const rev = CARTOGRAPHIC_REVELATIONS.find((r) => r.id === state.activeRevelationId);
      if (rev) {
        const revCard = document.createElement('div');
        revCard.className = 'journey-banner';
        revCard.innerHTML = `
          <div class="section-label">Cartographic Revelation</div>
          <strong>${rev.title}</strong>
          <p class="panel-sub">Anomaly: ${rev.anomalyDetail}</p>
          <p class="panel-body">${rev.revealedTruth}</p>
        `;
        const row = document.createElement('div');
        row.className = 'toolbar-actions';
        const earlierBtn = document.createElement('button');
        earlierBtn.className = 'btn btn-primary';
        earlierBtn.textContent = 'Reveal Earlier Layer';
        earlierBtn.onclick = () => {
          this.store.setEpoch(rev.presentEpochId);
          this.store.setPalimpsest({ enabled: true, compareEpochId: rev.earlierEpochId, blend: 0.6 });
          if (rev.scale === 'settlement') this.store.enterSettlement(rev.entityId);
          else this.store.setScale('continental', rev.entityId);
        };
        const closeRev = document.createElement('button');
        closeRev.className = 'btn';
        closeRev.textContent = 'Clear Revelation';
        closeRev.onclick = () => this.store.clearRevelation();
        row.append(earlierBtn, closeRev);
        revCard.appendChild(row);
        leftSlot.appendChild(revCard);
      }
    }

    const rightSlot = this.buildInspectorPanel();
    middle.append(leftSlot, rightSlot ?? document.createElement('div'));
    this.root.appendChild(middle);

    // 3. BOTTOM TIMELINE & PALIMPSEST DOCK
    const dock = document.createElement('footer');
    dock.className = 'bottom-dock';

    // Palimpsest bar
    const palBar = document.createElement('div');
    palBar.className = 'palimpsest-bar';
    const palLabel = document.createElement('strong');
    palLabel.textContent = 'Historical Palimpsest:';
    const palToggle = document.createElement('button');
    palToggle.className = `btn ${state.palimpsest.enabled ? 'btn-active' : ''}`;
    palToggle.dataset.testid = 'btn-palimpsest-toggle';
    palToggle.textContent = state.palimpsest.enabled ? 'Compare Active (ON)' : 'Compare Earlier State';
    palToggle.onclick = () => {
      const defaultCompare =
        state.palimpsest.compareEpochId ??
        (epoch.epochId === 'beleriand_sunken'
          ? 'beleriand_high'
          : epoch.epochId === 'numenor_downfall'
          ? 'numenor_zenith'
          : epoch.epochId === 'trees_darkened'
          ? 'trees_bloom'
          : 'numenor_zenith');
      this.store.setPalimpsest({
        enabled: !state.palimpsest.enabled,
        compareEpochId: defaultCompare,
        blend: !state.palimpsest.enabled ? 0.5 : 0,
      });
    };
    palBar.append(palLabel, palToggle);

    if (state.palimpsest.enabled) {
      const sel = document.createElement('select');
      sel.className = 'btn';
      sel.setAttribute('aria-label', 'Compare historical epoch');
      sel.dataset.testid = 'select-palimpsest-epoch';
      for (const ep of EPOCHS) {
        if (ep.epochId === state.epochId) continue;
        const opt = document.createElement('option');
        opt.value = ep.epochId;
        opt.textContent = ep.title;
        opt.selected = state.palimpsest.compareEpochId === ep.epochId;
        sel.appendChild(opt);
      }
      sel.onchange = () => {
        this.store.setPalimpsest({ compareEpochId: sel.value as typeof state.epochId });
      };

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '1';
      slider.step = '0.05';
      slider.value = String(state.palimpsest.blend);
      slider.setAttribute('aria-label', 'Palimpsest temporal dissolve');
      slider.dataset.testid = 'slider-palimpsest';
      slider.oninput = () => {
        this.store.setPalimpsest({ blend: Number(slider.value) });
      };
      const pct = document.createElement('span');
      pct.textContent = `${Math.round(state.palimpsest.blend * 100)}%`;
      palBar.append(sel, slider, pct);
    }

    if (state.scale === 'continental' || state.scale === 'regional') {
      const layerSep = document.createElement('span');
      layerSep.textContent = '| Atlas Layers:';
      layerSep.style.marginLeft = '6px';
      palBar.appendChild(layerSep);

      const layerDefs: Array<{ key: keyof typeof state.atlasLayers; label: string }> = [
        { key: 'rivers', label: 'Rivers' },
        { key: 'roads', label: 'Roads & Sea Lanes' },
        { key: 'realms', label: 'Realms' },
        { key: 'anchors', label: 'Beleriand Anchors' },
      ];
      for (const l of layerDefs) {
        const lb = document.createElement('button');
        lb.className = `btn ${state.atlasLayers[l.key] ? 'btn-active' : ''}`;
        lb.dataset.testid = `btn-layer-${l.key}`;
        lb.textContent = l.label;
        lb.onclick = () => this.store.toggleAtlasLayer(l.key);
        palBar.appendChild(lb);
      }

      const revSel = document.createElement('select');
      revSel.className = 'btn';
      revSel.setAttribute('aria-label', 'Select cartographic revelation');
      revSel.dataset.testid = 'select-revelation';
      const defOpt = document.createElement('option');
      defOpt.value = '';
      defOpt.textContent = 'Cartographic Revelations…';
      revSel.appendChild(defOpt);
      for (const rev of CARTOGRAPHIC_REVELATIONS) {
        const opt = document.createElement('option');
        opt.value = rev.id;
        opt.textContent = rev.title;
        opt.selected = state.activeRevelationId === rev.id;
        revSel.appendChild(opt);
      }
      revSel.onchange = () => {
        if (revSel.value) this.store.triggerRevelation(revSel.value);
        else this.store.clearRevelation();
      };
      palBar.appendChild(revSel);
    }
    dock.appendChild(palBar);

    // Timeline pills
    const track = document.createElement('div');
    track.className = 'timeline-track';
    track.setAttribute('role', 'navigation');
    track.setAttribute('aria-label', 'Historical Timeline');
    for (const ep of EPOCHS) {
      const pill = document.createElement('button');
      pill.className = `epoch-pill ${ep.epochId === state.epochId ? 'is-current' : ''} ${ep.catastrophe ? 'is-catastrophe' : ''}`;
      pill.dataset.epochId = ep.epochId;
      pill.innerHTML = `<div class="epoch-title">${ep.title}</div><div style="font-size:0.68rem;opacity:0.8">${ep.dateLabel}</div>`;
      pill.onclick = () => {
        this.audio.unlock();
        this.audio.playUiClick(500);
        this.store.setEpoch(ep.epochId);
      };
      track.appendChild(pill);
    }
    dock.appendChild(track);
    this.root.appendChild(dock);

    // 4. MODAL
    const modal = renderModalContent(
      this.activeModal,
      this.store,
      this.audio,
      () => {
        this.activeModal = 'none';
        this.render();
      },
      () => this.render()
    );
    if (modal) this.root.appendChild(modal);
  }

  private applyJourneyStop(journeyId: string, stepIndex: number): void {
    const journey = GUIDED_JOURNEYS.find((j) => j.id === journeyId);
    if (!journey) return;
    const stop = journey.stops[stepIndex];
    if (!stop) return;
    this.store.setGuidedJourneyStep(stepIndex);
    this.store.setEpoch(stop.epochId);
    if (stop.entityId && stop.scale === 'settlement') {
      this.store.enterSettlement(stop.entityId);
    } else {
      this.store.setScale(stop.scale, stop.entityId ?? null);
    }
    if (stop.compareEpochId) {
      this.store.setPalimpsest({ enabled: true, compareEpochId: stop.compareEpochId, blend: 0.45 });
    } else {
      this.store.setPalimpsest({ enabled: false, blend: 0 });
    }
  }

  private buildInspectorPanel(): HTMLElement | null {
    const state = this.store.getState();
    const epoch = this.store.getCurrentEpoch();
    const panel = document.createElement('aside');
    panel.className = `side-panel ${this.inspectorCollapsed ? 'is-collapsed' : ''}`;
    panel.setAttribute('aria-label', 'Historical Inspector');

    const headerRow = document.createElement('div');
    headerRow.className = 'panel-header-row';
    const collapseBtn = document.createElement('button');
    collapseBtn.className = 'btn';
    collapseBtn.dataset.testid = 'btn-toggle-inspector';
    collapseBtn.textContent = this.inspectorCollapsed ? 'Expand Inspector' : 'Collapse';
    collapseBtn.setAttribute('aria-expanded', String(!this.inspectorCollapsed));
    collapseBtn.onclick = () => {
      this.inspectorCollapsed = !this.inspectorCollapsed;
      this.render();
    };
    if (this.inspectorCollapsed) {
      headerRow.appendChild(collapseBtn);
      panel.appendChild(headerRow);
      return panel;
    }

    if (state.scale === 'artifact' && state.selectedArtifactId) {
      const art = ARTIFACT_MAP[state.selectedArtifactId];
      if (!art) return null;
      const activeHs = art.hotspots.find((h) => h.id === this.activeHotspotId) ?? art.hotspots[0];
      panel.innerHTML = `
        <div class="section-label">Artifact Scale</div>
        <h2 class="panel-heading">${art.name}</h2>
        <p class="panel-sub">${art.subtitle}</p>
        <p class="panel-body">${art.summary}</p>
        ${activeHs ? `<hr class="editorial-divider" /><h3 class="panel-heading" style="font-size:0.94rem;">Hotspot: ${activeHs.label}</h3><p class="panel-body">${activeHs.detail}</p>` : ''}
      `;
      panel.prepend(collapseBtn);
      const row = document.createElement('div');
      row.className = 'toolbar-actions';
      row.style.marginTop = '10px';
      const linBtn = document.createElement('button');
      linBtn.className = 'btn btn-primary';
      linBtn.textContent = 'Open Lineage & Network';
      linBtn.onclick = () => {
        this.activeModal = 'lineage';
        this.render();
      };
      const exitBtn = document.createElement('button');
      exitBtn.className = 'btn';
      exitBtn.textContent = 'Exit Artifact View';
      exitBtn.onclick = () => this.store.setScale('continental');
      row.append(linBtn, exitBtn);
      panel.appendChild(row);
      return panel;
    }

    const targetEntityId = state.activeSettlementEntityId ?? state.selectedEntityId;
    if (targetEntityId && ENTITY_MAP[targetEntityId]) {
      const ent = ENTITY_MAP[targetEntityId];
      const eState = this.store.getEntityStateInEpoch(ent);
      const srcNames = ent.sourceRefs.map((id) => CANONICAL_SOURCES[id]?.work ?? id).join(', ');
      const inhCount = state.activeSettlementEntityId ? this.sceneManager.getSettlementInhabitantCount() : null;

      panel.innerHTML = `
        <div class="section-label">${ent.type.toUpperCase()} · ${ent.architecturalFamily.replace('_', ' ')}</div>
        <h2 class="panel-heading">${ent.name}</h2>
        <p class="panel-sub">${eState.label} · Confidence: ${ent.confidence.replace('_', ' ')}</p>
        <p class="panel-body">${eState.description}</p>
        ${inhCount !== null ? `<p class="panel-sub">Active Inhabitants (Simulated): ${inhCount} (${eState.inhabitantPolicy})</p>` : ''}
        <p class="panel-sub">Sources: ${srcNames}</p>
        <p class="panel-sub">Note: ${ent.uncertaintyNote}</p>
      `;
      panel.prepend(collapseBtn);

      const row = document.createElement('div');
      row.className = 'toolbar-actions';
      if (ent.hasSettlementScene && state.activeSettlementEntityId !== ent.id) {
        const enterBtn = document.createElement('button');
        enterBtn.className = 'btn btn-primary';
        enterBtn.dataset.testid = 'btn-enter-settlement';
        enterBtn.textContent = 'Enter Settlement';
        enterBtn.onclick = () => this.store.enterSettlement(ent.id, 'settlement');
        row.appendChild(enterBtn);
      }
      if (state.activeSettlementEntityId === ent.id) {
        if (ent.personalScaleNote) {
          const pBtn = document.createElement('button');
          pBtn.className = `btn ${state.scale === 'personal' ? 'btn-active' : ''}`;
          pBtn.textContent = state.scale === 'personal' ? 'Settlement View' : 'Personal Scale';
          pBtn.onclick = () => this.store.setScale(state.scale === 'personal' ? 'settlement' : 'personal', ent.id);
          row.appendChild(pBtn);
        }
        if (ent.id === 'gondolin') {
          const probeBtn = document.createElement('button');
          probeBtn.className = `btn ${state.sightlineProbeActive ? 'btn-active' : ''}`;
          probeBtn.dataset.testid = 'btn-sightline-probe';
          probeBtn.textContent = 'Concealment Sightline Probe';
          probeBtn.onclick = () => this.store.toggleSightlineProbe();
          row.appendChild(probeBtn);
        }
        const exitBtn = document.createElement('button');
        exitBtn.className = 'btn';
        exitBtn.dataset.testid = 'btn-exit-settlement';
        exitBtn.textContent = 'Return to Atlas';
        exitBtn.onclick = () => this.store.setScale('continental');
        row.appendChild(exitBtn);
      }
      if (ent.relatedArtifacts.length > 0) {
        const artId = ent.relatedArtifacts[0];
        const artBtn = document.createElement('button');
        artBtn.className = 'btn';
        artBtn.textContent = `Inspect ${ARTIFACT_MAP[artId]?.name ?? 'Artifact'}`;
        artBtn.onclick = () => this.store.inspectArtifact(artId);
        row.appendChild(artBtn);
      }
      panel.appendChild(row);
      return panel;
    }

    // Default Epoch Overview Inspector
    panel.innerHTML = `
      <div class="section-label">Epoch Overview</div>
      <h2 class="panel-heading">${epoch.title}</h2>
      <p class="panel-sub">${epoch.subtitle} · ${epoch.chronologicalSystem}</p>
      <p class="panel-body">${epoch.summary}</p>
      ${epoch.uncertaintyNote ? `<p class="panel-sub">Canonical Note: ${epoch.uncertaintyNote}</p>` : ''}
      <p class="panel-sub">Click any marker on the map to inspect a realm, enter a settlement, or compare historical states.</p>
    `;
    panel.prepend(collapseBtn);
    return panel;
  }

  public updateFrame(): void {
    // Diagnostics HUD
    if (this.diagEl) {
      const d = this.engine.getDiagnostics();
      this.diagEl.textContent = `${d.fps} FPS | ${d.frameTimeMs}ms | Draws ${d.drawCalls} | Geo ${d.geometries}`;
    }

    // Projected Map Pins or Artifact Hotspots (reused in-place to preserve focus, click stability & performance)
    const kind = this.sceneManager.getActiveKind();
    const desiredKeys = new Set<string>();

    if (kind === 'world_map') {
      const markers = this.sceneManager.getProjectedMarkers();
      const selectedId = this.store.getState().selectedEntityId;
      for (const m of markers) {
        if (!m.visible) continue;
        const key = `entity:${m.entity.id}`;
        desiredKeys.add(key);
        let btn = this.hotspotLayer.querySelector<HTMLButtonElement>(`[data-pin-key="${key}"]`);
        if (!btn) {
          btn = document.createElement('button');
          btn.dataset.pinKey = key;
          btn.dataset.entityId = m.entity.id;
          btn.textContent = m.entity.name;
          btn.onclick = () => {
            this.audio.unlock();
            this.audio.playUiClick(560);
            this.store.selectEntity(m.entity.id);
          };
          this.hotspotLayer.appendChild(btn);
        }
        const cls = `map-pin ${m.entity.id === selectedId ? 'is-selected' : ''} is-${m.presence}`;
        if (btn.className !== cls) btn.className = cls;
        btn.style.left = `${m.screenX.toFixed(1)}px`;
        btn.style.top = `${m.screenY.toFixed(1)}px`;
      }
    } else if (kind === 'artifact') {
      const spots = this.sceneManager.getProjectedHotspots();
      for (const s of spots) {
        const key = `hotspot:${s.id}`;
        desiredKeys.add(key);
        let btn = this.hotspotLayer.querySelector<HTMLButtonElement>(`[data-pin-key="${key}"]`);
        if (!btn) {
          btn = document.createElement('button');
          btn.dataset.pinKey = key;
          btn.textContent = s.label;
          btn.onclick = () => {
            this.audio.playUiClick(640);
            this.activeHotspotId = s.id;
            this.render();
          };
          this.hotspotLayer.appendChild(btn);
        }
        const cls = `map-pin ${s.id === this.activeHotspotId ? 'is-selected' : ''}`;
        if (btn.className !== cls) btn.className = cls;
        btn.style.left = `${s.screenX.toFixed(1)}px`;
        btn.style.top = `${s.screenY.toFixed(1)}px`;
      }
    }

    for (const child of Array.from(this.hotspotLayer.children)) {
      const el = child as HTMLElement;
      if (!el.dataset.pinKey || !desiredKeys.has(el.dataset.pinKey)) {
        el.remove();
      }
    }
  }
}

export type { ScaleLevel };
