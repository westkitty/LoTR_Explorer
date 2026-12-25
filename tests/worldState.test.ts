import { describe, expect, it } from 'vitest';
import { ARTIFACT_MAP } from '../src/data/artifacts';
import { EPOCHS, EPOCH_MAP } from '../src/data/chronology';
import { SIGNATURE_EXPERIENCES } from '../src/data/discoveries';
import { ENTITY_MAP } from '../src/data/entities';
import { WorldStateStore } from '../src/state/worldState';

describe('ARDA Authoritative World State & Canonical Invariants', () => {
  it('contains all 14 chronological epochs and 12 mandatory signature experiences', () => {
    expect(EPOCHS).toHaveLength(14);
    expect(SIGNATURE_EXPERIENCES).toHaveLength(12);
  });

  it('removes Beleriand realms and Númenor after their respective catastrophes and preserves them in archive', () => {
    const store = new WorldStateStore('beleriand_high');
    expect(store.getActiveEntitiesForEpoch('beleriand_high').some((e) => e.id === 'gondolin')).toBe(true);

    store.setEpoch('beleriand_sunken');
    expect(store.getActiveEntitiesForEpoch('beleriand_sunken').some((e) => e.id === 'gondolin')).toBe(false);
    expect(store.getLostEntitiesForEpoch('beleriand_sunken').some((e) => e.id === 'gondolin')).toBe(true);

    // Returning to earlier state restores Gondolin cleanly
    store.setEpoch('beleriand_high');
    expect(store.getActiveEntitiesForEpoch('beleriand_high').some((e) => e.id === 'gondolin')).toBe(true);

    // Númenor present in zenith, absent after downfall
    expect(EPOCH_MAP.numenor_zenith.numenorPresent).toBe(true);
    expect(EPOCH_MAP.numenor_downfall.numenorPresent).toBe(false);
    expect(store.getActiveEntitiesForEpoch('numenor_downfall').some((e) => e.id === 'numenor_armenelos')).toBe(false);
    expect(store.getLostEntitiesForEpoch('numenor_downfall').some((e) => e.id === 'numenor_armenelos')).toBe(true);
  });

  it('enforces zero ordinary inhabitants in abandoned Moria and sunken Númenor', () => {
    const store = new WorldStateStore('numenor_zenith');
    const khazad = ENTITY_MAP.khazad_dum;
    expect(store.getEntityStateInEpoch(khazad, 'numenor_zenith').inhabitantPolicy).toBe('inhabited');
    expect(store.getEntityStateInEpoch(khazad, 'war_of_the_ring').inhabitantPolicy).toBe('abandoned');

    const numenor = ENTITY_MAP.numenor_armenelos;
    expect(store.getEntityStateInEpoch(numenor, 'numenor_downfall').inhabitantPolicy).toBe('none');
  });

  it('distinguishes symbolic derivation (Galathilion) from botanical descent in White Tree lineage', () => {
    const whiteTree = ARTIFACT_MAP.white_tree;
    const galathilion = whiteTree.lineage.find((n) => n.id === 'galathilion');
    const celeborn = whiteTree.lineage.find((n) => n.id === 'celeborn_tree');
    expect(galathilion?.relationKind).toBe('symbolic_derivation');
    expect(celeborn?.relationKind).toBe('botanical_descent');
    expect(whiteTree.lineage).toHaveLength(6);
  });

  it('supports Migraine Mode enabling reducedMotion and journal export/reset safely', () => {
    const store = new WorldStateStore('trees_bloom');
    store.updateSettings({ migraineMode: true });
    expect(store.getState().settings.migraineMode).toBe(true);
    expect(store.getState().settings.reducedMotion).toBe(true);

    store.recordDiscovery('sig_01_light_before_sun');
    const exported = JSON.parse(store.exportJournalJson());
    expect(exported.journal.completedDiscoveries).toContain('sig_01_light_before_sun');

    store.resetJournal();
    expect(store.getState().journal.completedDiscoveries).toHaveLength(0);
  });
});
