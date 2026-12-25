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

type DrawerTab = 'none' | 'inspector' | 'layers' | 'menu';

export class ObservatoryUI {
  private root: HTMLElement;
  private hotspotLayer: HTMLElement;
  private store: WorldStateStore;
  private sceneManager: SceneManager;
  private engine: Engine;
  private audio: AudioEngine;
  private activeModal: ModalKind = 'none';
  private activeDrawer: DrawerTab = 'none';
  private timelineOpen = false;
  private activeHotspotId: string | null = null;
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
      if (e.key === 'Escape') {
        if (this.activeModal !== 'none') {
          this.activeModal = 'none';
          this.render();
        } else if (this.activeDrawer !== 'none') {
          this.activeDrawer = 'none';
          this.render();
        } else if (this.timelineOpen) {
          this.timelineOpen = false;
          this.render();
        }
      }
    });

    this.render();
  }

  public openInspectorIfRelevant(changedKeys: string[]): void {
    const state = this.store.getState();
    if (
      changedKeys.includes('selectedEntityId') && state.selectedEntityId ||
      changedKeys.includes('activeSettlementEntityId') && state.activeSettlementEntityId ||
      changedKeys.includes('selectedArtifactId') && state.selectedArtifactId
    ) {
      this.activeDrawer = 'inspector';
    }
  }

  public render(): void {
    const state = this.store.getState();
    const epoch = this.store.getCurrentEpoch();

    document.documentElement.classList.toggle('text-large', state.settings.textScale === 'large');
    document.documentElement.classList.toggle('migraine-mode', state.settings.migraineMode);

    this.root.innerHTML = '';

    // === 1. COMPACT TOP-LEFT CORNER PILL ===
    const cornerPill = document.createElement('header');
    cornerPill.className = 'hud-corner-pill';
    cornerPill.id = 'observatory-main';

    const title = document.createElement('h1');
    title.className = 'brand-title';
    title.textContent = 'ARDA';

    const meta = document.createElement('span');
    meta.className = 'corner-meta';
    meta.textContent = `${epoch.title} · ${state.scale}`;
    cornerPill.append(title, meta);

    if (state.viewpointHistory.length > 0) {
      const backBtn = document.createElement('button');
      backBtn.className = 'btn btn-pill';
      backBtn.dataset.testid = 'btn-back-view';
      backBtn.textContent = '← Back';
      backBtn.onclick = () => {
        this.audio.playUiClick();
        this.store.popViewpoint();
      };
      cornerPill.appendChild(backBtn);
    }

    if (state.experimentLabel) {
      const warn = document.createElement('span');
      warn.className = 'badge badge-warn';
      warn.textContent = 'Hypothetical';
      cornerPill.appendChild(warn);
    }

    this.root.appendChild(cornerPill);
    this.liveAnnouncer.textContent = `${epoch.title}, ${epoch.dateLabel}, ${state.scale} scale`;

    // Diagnostics HUD (optional in Settings)
    if (state.settings.showDiagnostics) {
      const diag = document.createElement('div');
      diag.className = 'diagnostics-hud';
      diag.dataset.testid = 'diagnostics-hud';
      this.diagEl = diag;
      this.root.appendChild(diag);
    } else {
      this.diagEl = null;
    }

    // === 2. OPTIONAL CONTEXTUAL FLOATING BANNERS (Guided Journey / Revelation) ===
    if (state.activeJourneyId) {
      const journey = GUIDED_JOURNEYS.find((j) => j.id === state.activeJourneyId);
      if (journey) {
        const stop = journey.stops[state.activeJourneyStep] ?? journey.stops[0];
        const banner = document.createElement('div');
        banner.className = 'journey-float';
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
          prev.textContent = '← Prev';
          prev.onclick = () => this.applyJourneyStop(journey.id, state.activeJourneyStep - 1);
          row.appendChild(prev);
        }
        if (state.activeJourneyStep < journey.stops.length - 1) {
          const next = document.createElement('button');
          next.className = 'btn btn-primary';
          next.textContent = 'Next →';
          next.onclick = () => this.applyJourneyStop(journey.id, state.activeJourneyStep + 1);
          row.appendChild(next);
        }
        const exit = document.createElement('button');
        exit.className = 'btn';
        exit.dataset.testid = 'btn-exit-journey';
        exit.textContent = 'Exit';
        exit.onclick = () => this.store.exitGuidedJourney();
        row.appendChild(exit);
        banner.appendChild(row);
        this.root.appendChild(banner);
      }
    } else if (state.activeRevelationId) {
      const rev = CARTOGRAPHIC_REVELATIONS.find((r) => r.id === state.activeRevelationId);
      if (rev) {
        const revCard = document.createElement('div');
        revCard.className = 'journey-float';
        revCard.innerHTML = `
          <div class="section-label">Cartographic Revelation</div>
          <strong>${rev.title}</strong>
          <p class="panel-sub">${rev.anomalyDetail}</p>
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
        closeRev.textContent = 'Clear';
        closeRev.onclick = () => this.store.clearRevelation();
        row.append(earlierBtn, closeRev);
        revCard.appendChild(row);
        this.root.appendChild(revCard);
      }
    }

    // === 3. RIGHT-EDGE PULL-OUT TAB RAIL & DRAWER ===
    const railWrap = document.createElement('div');
    railWrap.className = 'drawer-rail';

    if (this.activeDrawer !== 'none') {
      const drawer = this.buildActiveDrawer();
      if (drawer) railWrap.appendChild(drawer);
    }

    const tabs = document.createElement('nav');
    tabs.className = 'rail-tabs';
    tabs.setAttribute('aria-label', 'Observatory Drawers');

    const addTab = (id: Exclude<DrawerTab, 'none'>, label: string, testId: string) => {
      const b = document.createElement('button');
      b.className = `rail-tab ${this.activeDrawer === id ? 'is-active' : ''}`;
      b.dataset.testid = testId;
      b.textContent = label;
      b.setAttribute('aria-expanded', String(this.activeDrawer === id));
      b.onclick = () => {
        this.audio.unlock();
        this.audio.playUiClick(540);
        this.activeDrawer = this.activeDrawer === id ? 'none' : id;
        this.render();
      };
      tabs.appendChild(b);
    };

    addTab('inspector', 'Inspect', 'tab-inspector');
    addTab('layers', 'Layers', 'tab-layers');
    addTab('menu', 'Menu', 'tab-menu');

    railWrap.appendChild(tabs);
    this.root.appendChild(railWrap);

    // === 4. COMPACT BOTTOM-CENTER TIMELINE PILL & TRAY ===
    const bottomHud = document.createElement('footer');
    bottomHud.className = 'bottom-hud';

    if (state.epochId === 'ainulindale' && !state.musicSkipped) {
      const musicBar = document.createElement('div');
      musicBar.className = 'music-float-bar';
      const p0 = document.createElement('button');
      p0.className = 'btn btn-pill';
      p0.textContent = 'Harmony';
      p0.onclick = () => this.sceneManager.setMusicPhase(0);
      const p1 = document.createElement('button');
      p1.className = 'btn btn-pill';
      p1.textContent = 'Discord';
      p1.onclick = () => this.sceneManager.setMusicPhase(1);
      const p2 = document.createElement('button');
      p2.className = 'btn btn-pill';
      p2.textContent = 'Vision';
      p2.onclick = () => this.sceneManager.setMusicPhase(2);
      const enter = document.createElement('button');
      enter.className = 'btn btn-pill btn-primary';
      enter.dataset.testid = 'btn-enter-observatory';
      enter.textContent = 'Enter Observatory →';
      enter.onclick = () => this.store.enterObservatoryFromMusic();
      musicBar.append(p0, p1, p2, enter);
      bottomHud.appendChild(musicBar);
    }

    if (this.timelineOpen) {
      const tray = document.createElement('div');
      tray.className = 'timeline-tray';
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
      tray.appendChild(track);
      bottomHud.appendChild(tray);
    }

    // Always-visible compact bottom pill
    const pillBar = document.createElement('div');
    pillBar.className = 'timeline-pill-bar';

    const curIdx = EPOCHS.findIndex((e) => e.epochId === state.epochId);
    const prevBtn = document.createElement('button');
    prevBtn.className = 'btn btn-pill';
    prevBtn.setAttribute('aria-label', 'Previous epoch');
    prevBtn.textContent = '◀';
    prevBtn.disabled = curIdx <= 0;
    prevBtn.onclick = () => {
      if (curIdx > 0) this.store.setEpoch(EPOCHS[curIdx - 1].epochId);
    };

    const epLabel = document.createElement('span');
    epLabel.className = 'timeline-pill-label';
    epLabel.textContent = `${epoch.title} (${epoch.dateLabel})`;

    const nextBtn = document.createElement('button');
    nextBtn.className = 'btn btn-pill';
    nextBtn.setAttribute('aria-label', 'Next epoch');
    nextBtn.textContent = '▶';
    nextBtn.disabled = curIdx < 0 || curIdx >= EPOCHS.length - 1;
    nextBtn.onclick = () => {
      if (curIdx >= 0 && curIdx < EPOCHS.length - 1) this.store.setEpoch(EPOCHS[curIdx + 1].epochId);
    };

    const toggleTlBtn = document.createElement('button');
    toggleTlBtn.className = `btn btn-pill ${this.timelineOpen ? 'btn-active' : 'btn-primary'}`;
    toggleTlBtn.dataset.testid = 'btn-toggle-timeline';
    toggleTlBtn.textContent = this.timelineOpen ? 'Timeline ▼' : 'Timeline ▲';
    toggleTlBtn.setAttribute('aria-expanded', String(this.timelineOpen));
    toggleTlBtn.onclick = () => {
      this.audio.playUiClick(520);
      this.timelineOpen = !this.timelineOpen;
      this.render();
    };

    pillBar.append(prevBtn, epLabel, nextBtn, toggleTlBtn);
    bottomHud.appendChild(pillBar);
    this.root.appendChild(bottomHud);

    // === 5. MODAL ===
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

  private buildActiveDrawer(): HTMLElement | null {
    const state = this.store.getState();
    const epoch = this.store.getCurrentEpoch();
    const drawer = document.createElement('aside');
    drawer.className = 'pullout-drawer';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn btn-pill';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', 'Close drawer');
    closeBtn.onclick = () => {
      this.activeDrawer = 'none';
      this.render();
    };

    if (this.activeDrawer === 'menu') {
      drawer.setAttribute('aria-label', 'Observatory Menu');
      const hdr = document.createElement('div');
      hdr.className = 'drawer-header';
      hdr.innerHTML = '<h2 class="panel-heading" style="margin:0">Observatory</h2>';
      hdr.appendChild(closeBtn);
      drawer.appendChild(hdr);

      const stack = document.createElement('div');
      stack.className = 'drawer-stack';
      const addItem = (label: string, onClick: () => void, cls = 'btn', testId?: string) => {
        const b = document.createElement('button');
        b.className = cls;
        b.textContent = label;
        if (testId) b.dataset.testid = testId;
        b.onclick = () => {
          this.audio.unlock();
          this.audio.playUiClick();
          onClick();
        };
        stack.appendChild(b);
      };

      addItem('Discoveries & Guided Journeys', () => { this.activeModal = 'discoveries'; this.activeDrawer = 'none'; this.render(); }, 'btn btn-primary', 'btn-discoveries');
      addItem('Lineages & Rings of Power', () => { this.activeModal = 'lineage'; this.activeDrawer = 'none'; this.render(); }, 'btn', 'btn-lineage');
      addItem('Lost Archive & Witnesses', () => { this.activeModal = 'archive'; this.activeDrawer = 'none'; this.render(); }, 'btn', 'btn-archive');
      addItem('Discovery Journal', () => { this.activeModal = 'journal'; this.activeDrawer = 'none'; this.render(); }, 'btn', 'btn-journal');
      addItem(state.paused ? 'Resume Simulation' : 'Pause Simulation', () => this.store.togglePause(), 'btn', 'btn-pause');
      addItem(
        state.settings.migraineMode ? 'Migraine Mode: ON' : 'Migraine Mode: OFF',
        () => this.store.updateSettings({ migraineMode: !state.settings.migraineMode }),
        state.settings.migraineMode ? 'btn btn-active' : 'btn',
        'btn-migraine'
      );
      addItem('Settings & Audio', () => { this.activeModal = 'settings'; this.activeDrawer = 'none'; this.render(); }, 'btn', 'btn-settings');
      drawer.appendChild(stack);
      return drawer;
    }

    if (this.activeDrawer === 'layers') {
      drawer.setAttribute('aria-label', 'Layers and Historical Palimpsest');
      const hdr = document.createElement('div');
      hdr.className = 'drawer-header';
      hdr.innerHTML = '<h2 class="panel-heading" style="margin:0">Scale, Layers & Palimpsest</h2>';
      hdr.appendChild(closeBtn);
      drawer.appendChild(hdr);

      const scaleRow = document.createElement('div');
      scaleRow.className = 'toolbar-actions';
      const atlasBtn = document.createElement('button');
      atlasBtn.className = `btn ${state.scale === 'continental' ? 'btn-active' : ''}`;
      atlasBtn.dataset.testid = 'btn-atlas';
      atlasBtn.textContent = 'Atlas (Map)';
      atlasBtn.onclick = () => this.store.setScale('continental');

      const cosmoBtn = document.createElement('button');
      cosmoBtn.className = `btn ${state.scale === 'cosmological' ? 'btn-active' : ''}`;
      cosmoBtn.dataset.testid = 'btn-cosmology';
      cosmoBtn.textContent = 'Cosmology';
      cosmoBtn.onclick = () => this.store.setScale('cosmological');
      scaleRow.append(atlasBtn, cosmoBtn);
      drawer.appendChild(scaleRow);

      const palDiv = document.createElement('div');
      palDiv.innerHTML = '<div class="section-label">Historical Palimpsest</div>';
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
      palDiv.appendChild(palToggle);

      if (state.palimpsest.enabled) {
        const sel = document.createElement('select');
        sel.className = 'btn';
        sel.style.width = '100%';
        sel.style.marginTop = '6px';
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
        sel.onchange = () => this.store.setPalimpsest({ compareEpochId: sel.value as typeof state.epochId });

        const slider = document.createElement('input');
        slider.type = 'range';
        slider.min = '0';
        slider.max = '1';
        slider.step = '0.05';
        slider.value = String(state.palimpsest.blend);
        slider.style.width = '100%';
        slider.style.marginTop = '6px';
        slider.setAttribute('aria-label', 'Palimpsest temporal dissolve');
        slider.dataset.testid = 'slider-palimpsest';
        slider.oninput = () => this.store.setPalimpsest({ blend: Number(slider.value) });
        palDiv.append(sel, slider);
      }
      drawer.appendChild(palDiv);

      const layerDiv = document.createElement('div');
      layerDiv.innerHTML = '<div class="section-label">Living Atlas Layers</div>';
      const layerRow = document.createElement('div');
      layerRow.className = 'toolbar-actions';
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
        layerRow.appendChild(lb);
      }
      layerDiv.appendChild(layerRow);

      const revLabel = document.createElement('div');
      revLabel.className = 'section-label';
      revLabel.textContent = 'Cartographic Revelations';
      const revSel = document.createElement('select');
      revSel.className = 'btn';
      revSel.style.width = '100%';
      revSel.setAttribute('aria-label', 'Select cartographic revelation');
      revSel.dataset.testid = 'select-revelation';
      const defOpt = document.createElement('option');
      defOpt.value = '';
      defOpt.textContent = 'Choose an anomaly…';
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
      drawer.append(layerDiv, revLabel, revSel);
      return drawer;
    }

    // Inspector Drawer
    drawer.setAttribute('aria-label', 'Historical Inspector');
    const hdr = document.createElement('div');
    hdr.className = 'drawer-header';
    hdr.innerHTML = '<span class="section-label" style="margin:0">Inspector</span>';
    hdr.appendChild(closeBtn);
    drawer.appendChild(hdr);

    if (state.scale === 'artifact' && state.selectedArtifactId) {
      const art = ARTIFACT_MAP[state.selectedArtifactId];
      if (art) {
        const activeHs = art.hotspots.find((h) => h.id === this.activeHotspotId) ?? art.hotspots[0];
        const body = document.createElement('div');
        body.innerHTML = `
          <h2 class="panel-heading">${art.name}</h2>
          <p class="panel-sub">${art.subtitle}</p>
          <p class="panel-body">${art.summary}</p>
          ${activeHs ? `<hr class="editorial-divider" /><h3 class="panel-heading" style="font-size:0.92rem;">Hotspot: ${activeHs.label}</h3><p class="panel-body">${activeHs.detail}</p>` : ''}
        `;
        const row = document.createElement('div');
        row.className = 'toolbar-actions';
        const linBtn = document.createElement('button');
        linBtn.className = 'btn btn-primary';
        linBtn.textContent = 'Open Lineage';
        linBtn.onclick = () => {
          this.activeModal = 'lineage';
          this.activeDrawer = 'none';
          this.render();
        };
        const exitBtn = document.createElement('button');
        exitBtn.className = 'btn';
        exitBtn.textContent = 'Exit Artifact';
        exitBtn.onclick = () => this.store.setScale('continental');
        row.append(linBtn, exitBtn);
        drawer.append(body, row);
        return drawer;
      }
    }

    const targetEntityId = state.activeSettlementEntityId ?? state.selectedEntityId;
    if (targetEntityId && ENTITY_MAP[targetEntityId]) {
      const ent = ENTITY_MAP[targetEntityId];
      const eState = this.store.getEntityStateInEpoch(ent);
      const srcNames = ent.sourceRefs.map((id) => CANONICAL_SOURCES[id]?.work ?? id).join(', ');
      const inhCount = state.activeSettlementEntityId ? this.sceneManager.getSettlementInhabitantCount() : null;

      const body = document.createElement('div');
      body.innerHTML = `
        <div class="section-label">${ent.type.toUpperCase()} · ${ent.architecturalFamily.replace('_', ' ')}</div>
        <h2 class="panel-heading">${ent.name}</h2>
        <p class="panel-sub">${eState.label} · ${ent.confidence.replace('_', ' ')}</p>
        <p class="panel-body">${eState.description}</p>
        ${inhCount !== null ? `<p class="panel-sub">Active Inhabitants (Simulated): ${inhCount} (${eState.inhabitantPolicy})</p>` : ''}
        <p class="panel-sub">Sources: ${srcNames}</p>
      `;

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
          probeBtn.textContent = 'Sightline Probe';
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
      drawer.append(body, row);
      return drawer;
    }

    const overview = document.createElement('div');
    overview.innerHTML = `
      <h2 class="panel-heading">${epoch.title}</h2>
      <p class="panel-sub">${epoch.subtitle} · ${epoch.chronologicalSystem}</p>
      <p class="panel-body">${epoch.summary}</p>
      ${epoch.uncertaintyNote ? `<p class="panel-sub">${epoch.uncertaintyNote}</p>` : ''}
    `;
    drawer.appendChild(overview);
    return drawer;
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

  public updateFrame(): void {
    if (this.diagEl) {
      const d = this.engine.getDiagnostics();
      this.diagEl.textContent = `${d.fps} FPS | ${d.frameTimeMs}ms | Draws ${d.drawCalls} | Geo ${d.geometries}`;
    }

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
            this.activeDrawer = 'inspector';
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
