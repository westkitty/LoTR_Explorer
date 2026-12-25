import { ARTIFACT_MAP, ARTIFACTS } from '../data/artifacts';
import { EPOCH_MAP } from '../data/chronology';
import { GUIDED_JOURNEYS, SIGNATURE_EXPERIENCES } from '../data/discoveries';
import { ENTITIES, ENTITY_MAP, LAST_WITNESSES } from '../data/entities';
import { CANONICAL_SOURCES } from '../data/sources';
import { WorldStateStore } from '../state/worldState';
import { AudioEngine } from '../audio/AudioEngine';

export type ModalKind = 'none' | 'discoveries' | 'lineage' | 'journal' | 'settings' | 'archive';

export function renderModalContent(
  kind: ModalKind,
  store: WorldStateStore,
  audio: AudioEngine,
  closeModal: () => void,
  rerender: () => void
): HTMLElement | null {
  if (kind === 'none') return null;
  const state = store.getState();

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');

  const card = document.createElement('div');
  card.className = 'modal-card';

  const header = document.createElement('div');
  header.className = 'modal-header';
  const titleMap: Record<Exclude<ModalKind, 'none'>, string> = {
    discoveries: 'Twelve Signature Experiences & Guided Journeys',
    lineage: 'Artifact Lineage & Rings of Power Network',
    journal: 'Persistent Discovery Journal',
    settings: 'Observatory Settings & Accessibility',
    archive: 'Observatory of Things That No Longer Exist & Last Witnesses',
  };
  const h2 = document.createElement('h2');
  h2.className = 'panel-heading';
  h2.textContent = titleMap[kind];

  const closeBtn = document.createElement('button');
  closeBtn.className = 'btn';
  closeBtn.textContent = 'Close (Esc)';
  closeBtn.onclick = () => {
    audio.playUiClick(440);
    closeModal();
  };
  header.append(h2, closeBtn);
  card.appendChild(header);

  if (kind === 'discoveries') {
    const jLabel = document.createElement('div');
    jLabel.className = 'section-label';
    jLabel.textContent = 'Guided Journeys';
    card.appendChild(jLabel);

    const jGrid = document.createElement('div');
    jGrid.className = 'grid-cards';
    for (const j of GUIDED_JOURNEYS) {
      const box = document.createElement('div');
      box.className = 'card-item';
      box.innerHTML = `<strong>${j.title}</strong><span class="panel-sub">${j.subtitle}</span><p class="panel-body">${j.description}</p>`;
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent = 'Begin Guided Journey';
      btn.onclick = () => {
        audio.playUiClick(580);
        store.startGuidedJourney(j.id);
        const first = j.stops[0];
        store.setEpoch(first.epochId);
        if (first.entityId && first.scale === 'settlement') {
          store.enterSettlement(first.entityId);
        } else {
          store.setScale(first.scale, first.entityId ?? null);
        }
        if (first.compareEpochId) {
          store.setPalimpsest({ enabled: true, compareEpochId: first.compareEpochId, blend: 0.45 });
        }
        closeModal();
      };
      box.appendChild(btn);
      jGrid.appendChild(box);
    }
    card.appendChild(jGrid);

    const sLabel = document.createElement('div');
    sLabel.className = 'section-label';
    sLabel.textContent = 'Twelve Mandatory Signature Experiences';
    card.appendChild(sLabel);

    const sGrid = document.createElement('div');
    sGrid.className = 'grid-cards';
    for (const exp of SIGNATURE_EXPERIENCES) {
      const done = state.journal.completedDiscoveries.includes(exp.id);
      const box = document.createElement('div');
      box.className = 'card-item';
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="badge badge-gold">${exp.number}</span>
          <span class="badge">${done ? 'Discovered' : exp.theme}</span>
        </div>
        <strong>${exp.title}</strong>
        <span class="panel-sub">${exp.subtitle}</span>
        <p class="panel-body">${exp.interactionInstruction}</p>
      `;
      const goBtn = document.createElement('button');
      goBtn.className = 'btn btn-primary';
      goBtn.textContent = 'Enter Experience';
      goBtn.onclick = () => {
        audio.playUiClick(620);
        store.recordDiscovery(exp.id);
        store.setEpoch(exp.epochId);
        if (exp.compareEpochId) {
          store.setPalimpsest({ enabled: true, compareEpochId: exp.compareEpochId, blend: 0.0 });
        } else {
          store.setPalimpsest({ enabled: false, blend: 0 });
        }
        if (exp.scale === 'artifact' && exp.targetArtifactId) {
          store.inspectArtifact(exp.targetArtifactId);
        } else if ((exp.scale === 'settlement' || exp.scale === 'personal') && exp.targetEntityId) {
          store.enterSettlement(exp.targetEntityId, exp.scale);
        } else {
          store.setScale(exp.scale, exp.targetEntityId ?? null);
        }
        closeModal();
      };
      box.appendChild(goBtn);
      sGrid.appendChild(box);
    }
    card.appendChild(sGrid);
  }

  if (kind === 'lineage') {
    const activeArtifactId = state.selectedArtifactId ?? 'white_tree';
    const tabs = document.createElement('div');
    tabs.className = 'toolbar-actions';
    tabs.style.marginBottom = '12px';
    for (const art of ARTIFACTS) {
      const b = document.createElement('button');
      b.className = `btn ${art.id === activeArtifactId ? 'btn-active' : ''}`;
      b.textContent = art.name;
      b.onclick = () => {
        audio.playUiClick(540);
        store.inspectArtifact(art.id);
        store.recordLineageTraversal(art.id);
        rerender();
      };
      tabs.appendChild(b);
    }
    card.appendChild(tabs);

    const art = ARTIFACT_MAP[activeArtifactId];
    if (art) {
      store.recordLineageTraversal(art.id);
      const summary = document.createElement('p');
      summary.className = 'panel-body';
      summary.textContent = art.summary;
      card.appendChild(summary);

      const linLabel = document.createElement('div');
      linLabel.className = 'section-label';
      linLabel.textContent = 'Historical Lineage & Relationships';
      card.appendChild(linLabel);

      const grid = document.createElement('div');
      grid.className = 'grid-cards';
      for (const node of art.lineage) {
        const box = document.createElement('div');
        box.className = 'card-item';
        const ep = EPOCH_MAP[node.epochId];
        box.innerHTML = `
          <span class="badge badge-gold">${node.relationLabel}</span>
          <strong>${node.name}</strong>
          <span class="panel-sub">${ep?.title ?? node.epochId}</span>
          <p class="panel-body">${node.description}</p>
          <span class="panel-sub">Source: ${CANONICAL_SOURCES[node.sourceRef]?.work ?? node.sourceRef}</span>
        `;
        const jump = document.createElement('button');
        jump.className = 'btn';
        jump.textContent = 'Visit Historical State';
        jump.onclick = () => {
          audio.playUiClick(600);
          store.setEpoch(node.epochId);
          const ent = ENTITY_MAP[node.entityId];
          if (ent?.hasSettlementScene) {
            store.enterSettlement(ent.id);
          } else {
            store.setScale('continental', node.entityId);
          }
          closeModal();
        };
        box.appendChild(jump);
        grid.appendChild(box);
      }
      card.appendChild(grid);
    }
  }

  if (kind === 'archive') {
    const lost = store.getLostEntitiesForEpoch();
    const lLabel = document.createElement('div');
    lLabel.className = 'section-label';
    lLabel.textContent = `Lost, Submerged & Ruined Places in ${EPOCH_MAP[state.epochId].title} (${lost.length})`;
    card.appendChild(lLabel);

    const grid = document.createElement('div');
    grid.className = 'grid-cards';
    for (const ent of lost) {
      const st = store.getEntityStateInEpoch(ent);
      const box = document.createElement('div');
      box.className = 'card-item';
      box.innerHTML = `
        <span class="badge">${st.presence}</span>
        <strong>${ent.name}</strong>
        <p class="panel-body">${st.description}</p>
      `;
      const firstActiveEpoch = ent.existenceEpochs.find((epId) => {
        const s = store.getEntityStateInEpoch(ent, epId);
        return s.presence === 'active';
      });
      if (firstActiveEpoch) {
        const restoreBtn = document.createElement('button');
        restoreBtn.className = 'btn btn-primary';
        restoreBtn.textContent = `Reconstruct in ${EPOCH_MAP[firstActiveEpoch].title}`;
        restoreBtn.onclick = () => {
          audio.playUiClick(580);
          store.setEpoch(firstActiveEpoch);
          if (ent.hasSettlementScene) store.enterSettlement(ent.id);
          else store.setScale('continental', ent.id);
          closeModal();
        };
        box.appendChild(restoreBtn);
      }
      grid.appendChild(box);
    }
    card.appendChild(grid);

    const wLabel = document.createElement('div');
    wLabel.className = 'section-label';
    wLabel.textContent = 'The Last Witnesses (Documented Lifespans)';
    card.appendChild(wLabel);

    const wGrid = document.createElement('div');
    wGrid.className = 'grid-cards';
    for (const w of LAST_WITNESSES) {
      const box = document.createElement('div');
      box.className = 'card-item';
      box.innerHTML = `
        <strong>${w.name}</strong>
        <span class="panel-sub">${w.title}</span>
        <p class="panel-body">${w.lifespanNote}</p>
        <p class="panel-sub">${w.documentedAssociations.join(' ')}</p>
      `;
      wGrid.appendChild(box);
    }
    card.appendChild(wGrid);
  }

  if (kind === 'journal') {
    const j = state.journal;
    const summary = document.createElement('div');
    summary.className = 'stat-strip';
    summary.innerHTML = `
      <div class="stat-cell"><span class="stat-value">${j.visitedEpochs.length} / 14</span><span class="panel-sub">Epochs Witnessed</span></div>
      <div class="stat-cell"><span class="stat-value">${j.visitedEntities.length} / ${ENTITIES.length}</span><span class="panel-sub">Locations Explored</span></div>
      <div class="stat-cell"><span class="stat-value">${j.inspectedArtifacts.length} / ${ARTIFACTS.length}</span><span class="panel-sub">Artifacts Inspected</span></div>
      <div class="stat-cell"><span class="stat-value">${j.completedComparisons.length}</span><span class="panel-sub">Palimpsest Comparisons</span></div>
      <div class="stat-cell"><span class="stat-value">${j.completedDiscoveries.length} / 12</span><span class="panel-sub">Signature Discoveries</span></div>
      <div class="stat-cell"><span class="stat-value">${j.traversedLineages.length}</span><span class="panel-sub">Lineages Traversed</span></div>
    `;
    card.appendChild(summary);

    const actions = document.createElement('div');
    actions.className = 'toolbar-actions';
    actions.style.marginTop = '14px';

    const expBtn = document.createElement('button');
    expBtn.className = 'btn btn-primary';
    expBtn.textContent = 'Export Journal JSON';
    expBtn.onclick = () => {
      const blob = new Blob([store.exportJournalJson()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'arda_discovery_journal.json';
      a.click();
      URL.revokeObjectURL(url);
    };

    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn';
    resetBtn.textContent = 'Reset Journal';
    resetBtn.onclick = () => {
      store.resetJournal();
      rerender();
    };
    actions.append(expBtn, resetBtn);
    card.appendChild(actions);
  }

  if (kind === 'settings') {
    const s = state.settings;
    const form = document.createElement('div');
    form.className = 'grid-cards';

    // Quality tier
    const qBox = document.createElement('div');
    qBox.className = 'card-item';
    qBox.innerHTML = '<strong>Rendering Quality</strong>';
    const qSelect = document.createElement('select');
    qSelect.className = 'btn';
    for (const tier of ['low', 'medium', 'high'] as const) {
      const opt = document.createElement('option');
      opt.value = tier;
      opt.textContent = tier.toUpperCase();
      opt.selected = s.quality === tier;
      qSelect.appendChild(opt);
    }
    qSelect.onchange = () => {
      store.updateSettings({ quality: qSelect.value as 'low' | 'medium' | 'high' });
    };
    qBox.appendChild(qSelect);
    form.appendChild(qBox);

    // Accessibility toggles
    const aBox = document.createElement('div');
    aBox.className = 'card-item';
    aBox.innerHTML = '<strong>Accessibility & Migraine Mode</strong>';

    const makeToggle = (label: string, checked: boolean, onChange: (v: boolean) => void) => {
      const row = document.createElement('label');
      row.style.display = 'flex';
      row.style.alignItems = 'center';
      row.style.gap = '8px';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = checked;
      cb.onchange = () => onChange(cb.checked);
      row.append(cb, document.createTextNode(label));
      return row;
    };

    aBox.append(
      makeToggle('Migraine Mode (dampens motion, particles, waves, glare)', s.migraineMode, (v) =>
        store.updateSettings({ migraineMode: v })
      ),
      makeToggle('Reduced Motion', s.reducedMotion, (v) => store.updateSettings({ reducedMotion: v })),
      makeToggle('Large Text Size', s.textScale === 'large', (v) =>
        store.updateSettings({ textScale: v ? 'large' : 'normal' })
      ),
      makeToggle('Show Reconstruction Uncertainty Badges', s.showUncertaintyBadges, (v) =>
        store.updateSettings({ showUncertaintyBadges: v })
      ),
      makeToggle('Show Performance Diagnostics HUD', s.showDiagnostics, (v) =>
        store.updateSettings({ showDiagnostics: v })
      )
    );
    form.appendChild(aBox);

    // Audio sliders
    const audBox = document.createElement('div');
    audBox.className = 'card-item';
    audBox.innerHTML = '<strong>Audio Controls</strong>';
    const makeSlider = (label: string, val: number, onInput: (v: number) => void) => {
      const wrap = document.createElement('label');
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.fontSize = '0.8rem';
      wrap.textContent = `${label}: ${Math.round(val * 100)}%`;
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = '0';
      inp.max = '1';
      inp.step = '0.05';
      inp.value = String(val);
      inp.oninput = () => onInput(Number(inp.value));
      wrap.appendChild(inp);
      return wrap;
    };
    audBox.append(
      makeToggle('Mute All Audio', s.muted, (v) => store.updateSettings({ muted: v })),
      makeSlider('Master Volume', s.masterVolume, (v) => store.updateSettings({ masterVolume: v })),
      makeSlider('Music Volume', s.musicVolume, (v) => store.updateSettings({ musicVolume: v })),
      makeSlider('Environment Volume', s.ambientVolume, (v) => store.updateSettings({ ambientVolume: v })),
      makeSlider('Interface Volume', s.uiVolume, (v) => store.updateSettings({ uiVolume: v }))
    );
    form.appendChild(audBox);

    card.appendChild(form);
  }

  backdrop.appendChild(card);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });
  return backdrop;
}
