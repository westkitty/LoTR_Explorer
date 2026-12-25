import * as THREE from 'three';
import { EntityEpochState } from '../data/types';

export interface BuiltSettlementArchitecture {
  group: THREE.Group;
  waypoints: THREE.Vector3[];
  sightlineProbeGroup?: THREE.Group;
}

function makeMat(color: string, roughness = 0.72, metalness = 0.08, emissive?: string, emissiveIntensity = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive ? new THREE.Color(emissive) : new THREE.Color('#000000'),
    emissiveIntensity,
  });
}

export function buildSettlementArchitecture(
  settlementKey: string,
  state: EntityEpochState
): BuiltSettlementArchitecture {
  const group = new THREE.Group();
  const waypoints: THREE.Vector3[] = [];
  const isRuined = state.presence === 'ruined' || state.presence === 'submerged';
  const isCorrupted = Boolean(state.corrupted);
  const isDarkened = Boolean(state.darkened);

  if (settlementKey === 'khazad_dum') {
    // Monumental Dwarven Hall: same 12 carved pillars in both Khazad-dûm & Moria
    const stoneMat = makeMat(isRuined ? '#2c3038' : '#585c66', 0.85, 0.12);
    const floorMat = makeMat(isRuined ? '#1b1e24' : '#3a3e47', 0.9);
    const goldTrim = makeMat(isRuined ? '#3b352c' : '#d4a44a', 0.4, 0.6, isRuined ? undefined : '#fb923c', isRuined ? 0 : 0.35);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(34, 1, 44), floorMat);
    floor.position.y = -0.5;
    floor.receiveShadow = true;
    group.add(floor);

    const pillarGeo = new THREE.BoxGeometry(1.8, 12, 1.8);
    const lampGeo = new THREE.SphereGeometry(0.45, 8, 8);
    for (let row = -2; row <= 2; row++) {
      for (const side of [-1, 1]) {
        const px = side * 7.5;
        const pz = row * 7.5;
        const pillar = new THREE.Mesh(pillarGeo, stoneMat);
        pillar.position.set(px, 6, pz);
        pillar.castShadow = true;
        group.add(pillar);

        // Forge-lamp sconce on pillar
        const lamp = new THREE.Mesh(lampGeo, goldTrim);
        lamp.position.set(px - side * 1.1, 4.8, pz);
        group.add(lamp);

        if (!isRuined && side === 1) {
          const light = new THREE.PointLight('#ffb26b', 28, 20, 1.5);
          light.position.set(0, 5.5, pz);
          group.add(light);
        }
      }
      waypoints.push(new THREE.Vector3(0, 0, row * 6));
    }
    // Bridge of Khazad-dûm span at far end
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 10), stoneMat);
    bridge.position.set(0, 0.1, -24);
    group.add(bridge);
    return { group, waypoints };
  }

  if (settlementKey === 'minas_ithil') {
    // Shared-anchor transformation: Minas Ithil (moonlit marble) vs Minas Morgul (corrupted green pallor)
    const wallColor = isCorrupted ? '#3b4240' : isRuined ? '#474c52' : '#d8dde3';
    const glowColor = isCorrupted ? '#7ef29d' : '#cfe7ff';
    const wallMat = makeMat(wallColor, 0.65, 0.1, isCorrupted ? '#34d399' : undefined, isCorrupted ? 0.28 : 0);
    const bridgeMat = makeMat(isCorrupted ? '#434a46' : '#e2e8f0', 0.6);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(16, 19, 3, 12), wallMat);
    base.position.y = 1.5;
    group.add(base);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.6, 16, 8), wallMat);
    tower.position.set(0, 10, -4);
    tower.castShadow = true;
    group.add(tower);

    const crown = new THREE.Mesh(new THREE.ConeGeometry(2.8, 4.5, 8), wallMat);
    crown.position.set(0, 20, -4);
    group.add(crown);

    // Shared white bridge across Morgul-vale stream
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 16), bridgeMat);
    bridge.position.set(0, 1.8, 12);
    group.add(bridge);

    const beacon = new THREE.PointLight(glowColor, isRuined ? 5 : 45, 45, 1.5);
    beacon.position.set(0, 14, 0);
    group.add(beacon);

    waypoints.push(new THREE.Vector3(0, 2.2, 10), new THREE.Vector3(0, 3.0, 2), new THREE.Vector3(-4, 3.0, 0));
    return { group, waypoints };
  }

  if (settlementKey === 'gondolin') {
    // Hidden Elven city in Tumladen ringed by Encircling Mountains + Sightline Probe
    const marbleMat = makeMat(isRuined ? '#4b4e54' : '#e8edf2', 0.55, 0.1);
    const spireMat = makeMat(isRuined ? '#33363b' : '#cbd5e1', 0.45, 0.25);
    const mountainMat = makeMat('#475569', 0.92);

    // Valley floor
    const floor = new THREE.Mesh(new THREE.CircleGeometry(22, 32), makeMat(isRuined ? '#2b2d2f' : '#3a5f40', 0.9));
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    // Encircling Mountains (Echoriath)
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(9.5, 19 + (i % 3) * 4, 6), mountainMat);
      peak.position.set(Math.cos(ang) * 27, 9, Math.sin(ang) * 27);
      peak.castShadow = true;
      group.add(peak);
    }

    // Amon Gwareth hill & Tower of Turgon
    const hill = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 10, 3.2, 12), marbleMat);
    hill.position.y = 1.6;
    group.add(hill);

    const towerHeight = isRuined ? 5.5 : 14.5;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.0, towerHeight, 10), spireMat);
    tower.position.set(0, 3.2 + towerHeight * 0.5, 0);
    tower.castShadow = true;
    group.add(tower);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const house = new THREE.Mesh(new THREE.BoxGeometry(2.2, isRuined ? 1.1 : 2.6, 2.2), marbleMat);
      house.position.set(Math.cos(a) * 5.2, 3.8, Math.sin(a) * 5.2);
      group.add(house);
      waypoints.push(new THREE.Vector3(Math.cos(a) * 4.5, 3.2, Math.sin(a) * 4.5));
    }

    // Terrain Concealment Sightline Probe (rays from external ridges blocked by Echoriath)
    const sightlineProbeGroup = new THREE.Group();
    sightlineProbeGroup.visible = false;
    const rayMat = new THREE.LineBasicMaterial({ color: '#f59e0b' });
    const blockedMat = new THREE.LineBasicMaterial({ color: '#ef4444' });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const outer = new THREE.Vector3(Math.cos(a) * 38, 6, Math.sin(a) * 38);
      const ridge = new THREE.Vector3(Math.cos(a) * 26, 15, Math.sin(a) * 26);
      const geo = new THREE.BufferGeometry().setFromPoints([outer, ridge]);
      sightlineProbeGroup.add(new THREE.Line(geo, blockedMat));

      const innerGeo = new THREE.BufferGeometry().setFromPoints([ridge, new THREE.Vector3(0, 10, 0)]);
      sightlineProbeGroup.add(new THREE.Line(innerGeo, rayMat));
    }
    group.add(sightlineProbeGroup);

    return { group, waypoints, sightlineProbeGroup };
  }

  if (settlementKey === 'doriath') {
    // Woodland Elven Menegroth + atmospheric Girdle of Melian mist rings
    const barkMat = makeMat(isRuined ? '#2c2724' : '#4a3728', 0.85);
    const leafMat = makeMat(isRuined ? '#2b302b' : '#2d6a4f', 0.78);
    const mistMat = new THREE.MeshBasicMaterial({
      color: '#cbd5e1',
      transparent: true,
      opacity: isRuined ? 0.0 : 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const floor = new THREE.Mesh(new THREE.CircleGeometry(24, 32), makeMat('#243b28', 0.92));
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = 6 + (i % 3) * 5;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 7, 7), barkMat);
      trunk.position.set(Math.cos(a) * r, 3.5, Math.sin(a) * r);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 1), leafMat);
      crown.position.set(Math.cos(a) * r, 7.5, Math.sin(a) * r);
      group.add(trunk, crown);
      if (i % 3 === 0) waypoints.push(new THREE.Vector3(Math.cos(a) * 5, 0, Math.sin(a) * 5));
    }

    // Girdle of Melian represented as soft concentric mist veils (active only before Thingol's fall)
    if (!isRuined) {
      for (const r of [15, 19]) {
        const veil = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 7, 32, 1, true), mistMat);
        veil.position.y = 3.5;
        group.add(veil);
      }
    }
    return { group, waypoints };
  }

  if (settlementKey === 'numenor') {
    // Númenórean maritime harbor (Rómenna), Armenelos, and Meneltarma
    if (state.presence === 'submerged') {
      // Sunken Númenor: only swirling ocean and a faint submerged star-contour
      const ghostMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true, transparent: true, opacity: 0.22 });
      const ghostIsland = new THREE.Mesh(new THREE.CylinderGeometry(16, 18, 1.5, 5), ghostMat);
      ghostIsland.position.y = -1.2;
      group.add(ghostIsland);
      return { group, waypoints };
    }

    const stoneMat = makeMat(isCorrupted ? '#3b3736' : '#e5dec9', 0.65);
    const domeMat = makeMat(isCorrupted ? '#7f1d1d' : '#d4a44a', 0.4, 0.5);

    // Star-shaped island terrace
    const island = new THREE.Mesh(new THREE.CylinderGeometry(18, 22, 2.4, 5), makeMat('#4b6b4c', 0.88));
    island.position.y = 0.6;
    island.receiveShadow = true;
    group.add(island);

    // Meneltarma central sacred peak
    const meneltarma = new THREE.Mesh(new THREE.ConeGeometry(6.5, 12, 8), makeMat('#64748b', 0.88));
    meneltarma.position.set(0, 7.2, -3);
    group.add(meneltarma);

    // Armenelos citadel & harbor quay
    const citadel = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.2, 5.5), stoneMat);
    citadel.position.set(6, 3.6, 4);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.3, 12, 8), domeMat);
    dome.position.set(6, 6.2, 4);
    group.add(citadel, dome);

    // Rómenna stone piers
    const pier = new THREE.Mesh(new THREE.BoxGeometry(10, 1.0, 2.6), stoneMat);
    pier.position.set(-12, 1.2, 7);
    group.add(pier);

    waypoints.push(new THREE.Vector3(4, 1.8, 7), new THREE.Vector3(-8, 1.8, 7), new THREE.Vector3(8, 1.8, 1));
    return { group, waypoints };
  }

  if (settlementKey === 'minas_tirith') {
    // Seven-tiered Gondorian citadel + White Tree in Court of the Fountain
    const whiteStone = makeMat('#e6e4dc', 0.62);
    for (let tier = 0; tier < 5; tier++) {
      const r = 13 - tier * 2.1;
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.5, 2.2, 16), whiteStone);
      wall.position.y = 1.1 + tier * 2.0;
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);
    }
    const ecthelionTower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 9.5, 10), whiteStone);
    ecthelionTower.position.set(0, 14.5, -1.5);
    group.add(ecthelionTower);

    // White Tree in Court of the Fountain
    const treeTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 2.6, 7), makeMat('#cbd5e1', 0.5));
    treeTrunk.position.set(0, 11.4, 2.2);
    const blossomMat = makeMat(isDarkened ? '#64748b' : '#f8fafc', 0.4, 0.1, '#e2e8f0', isDarkened ? 0 : 0.35);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 1), blossomMat);
    crown.position.set(0, 13.0, 2.2);
    group.add(treeTrunk, crown);

    waypoints.push(new THREE.Vector3(2.5, 10.2, 2.2), new THREE.Vector3(-2.5, 10.2, 2.2), new THREE.Vector3(0, 8.2, 6.2));
    return { group, waypoints };
  }

  if (settlementKey === 'shire') {
    // Intimate rural Hobbiton: green turf hill, round-door smials, wooden bridge, gardens
    const grass = new THREE.Mesh(new THREE.CircleGeometry(24, 32), makeMat('#4b7f3e', 0.92));
    grass.rotation.x = -Math.PI / 2;
    group.add(grass);

    const hill = new THREE.Mesh(new THREE.SphereGeometry(7.5, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), makeMat('#3f7035', 0.9));
    hill.position.set(0, -1.2, -5);
    group.add(hill);

    // Bag End round green door & chimney
    const door = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.3, 16), makeMat('#2f7d44', 0.5));
    door.rotation.x = Math.PI / 2;
    door.position.set(0, 2.1, 1.9);
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 2.2, 8), makeMat('#a85d44', 0.85));
    chimney.position.set(1.8, 5.6, -4.5);
    group.add(door, chimney);

    // Garden fence & wooden bridge over The Water
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.4, 5.5), makeMat('#7c5533', 0.85));
    bridge.position.set(-4, 0.4, 9);
    group.add(bridge);

    // Party Tree
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 4.5, 8), makeMat('#5c4033', 0.85));
    trunk.position.set(7, 2.2, 6);
    const leaves = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 1), makeMat('#4a8f3d', 0.75));
    leaves.position.set(7, 5.0, 6);
    group.add(trunk, leaves);

    waypoints.push(new THREE.Vector3(-4, 0.6, 9), new THREE.Vector3(0, 0, 5), new THREE.Vector3(5, 0, 6));
    return { group, waypoints };
  }

  if (settlementKey === 'arnor') {
    // Arnorian Annúminas: intact lakeside city vs grass-grown ruins
    const stone = makeMat(isRuined ? '#646b70' : '#d6d3c9', 0.82);
    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(13, 15, 1.8, 12), makeMat('#3f5e3a', 0.9));
    terrace.position.y = 0.9;
    group.add(terrace);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const h = isRuined ? 1.4 + (i % 3) * 0.8 : 4.8;
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.6, h, 1.6), stone);
      col.position.set(Math.cos(a) * 7, 1.8 + h * 0.5, Math.sin(a) * 7);
      group.add(col);
    }
    if (!isRuined) {
      waypoints.push(new THREE.Vector3(0, 1.8, 3), new THREE.Vector3(4, 1.8, -2));
    }
    return { group, waypoints };
  }

  if (settlementKey === 'grey_havens') {
    // Mithlond stone quays & lighthouse tower looking west across the Gulf of Lune
    const quayMat = makeMat('#cbd5e1', 0.68);
    const quay = new THREE.Mesh(new THREE.BoxGeometry(14, 1.4, 5), quayMat);
    quay.position.set(6, 0.7, 0);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(10, 0.8, 2.6), quayMat);
    pier.position.set(-4, 0.45, 0);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 11, 10), quayMat);
    tower.position.set(9, 6.2, -3);
    const beacon = new THREE.PointLight('#fde68a', 40, 40, 1.5);
    beacon.position.set(9, 11.8, -3);
    group.add(quay, pier, tower, beacon);

    waypoints.push(new THREE.Vector3(4, 1.4, 0), new THREE.Vector3(-2, 0.9, 0));
    return { group, waypoints };
  }

  // Fallback / Almaren primordial isle
  const isle = new THREE.Mesh(new THREE.CylinderGeometry(12, 16, 2.5, 16), makeMat(isRuined ? '#334155' : '#4a7c59', 0.85));
  isle.position.y = isRuined ? -1.4 : 1.0;
  group.add(isle);
  if (!isRuined) {
    const shrine = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 4, 8), makeMat('#e2c88c', 0.45));
    shrine.position.y = 4.2;
    group.add(shrine);
  }
  return { group, waypoints };
}
