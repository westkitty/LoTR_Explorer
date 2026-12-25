# REFERENCE_INTELLIGENCE.md

## High-Value Cartographic & Architectural Findings

1. **Beleriand-to-Lindon Alignment (*Atlas of Middle-earth*, Silmarillion Ch. 24)**
   - **Finding**: Ered Luin forms the eastern baseline; **Tol Fuin** aligns with the highlands of Dorthonion (Taur-nu-Fuin) and **Himling** aligns with the hill of Himring.
   - **Implementation**: Encoded `SURVIVING_ANCHORS` (`tol_fuin`, `himling`) in `src/data/geography.ts` and rendered them as persistent 3D anchor cones across First Age Beleriand and post-Wrath epochs (`WorldMapScene.ts`), plus the `rev_tol_fuin` Cartographic Revelation.

2. **Númenor Five-Pointed Star Pentangle (*Unfinished Tales*, "A Description of the Island of Númenor")**
   - **Finding**: Númenor was shaped as a five-pointed star radiating from central **Mittalmar** and flat-topped **Meneltarma** into **Forostar** (north, rocky/star-tower), **Andustar** (northwest), **Hyarnustar** (southwest), **Hyarrostar** (southeast), and **Orrostar** (northeast), with **Rómenna** at the head of an eastern firth near **Armenelos**.
   - **Implementation**: Replaced cylindrical island geometry with a custom 5-pointed star `ExtrudeGeometry` in both `WorldMapScene.ts` and `Architecture.ts` (`numenor`), adding flat-topped Meneltarma, the Firth of Rómenna quays, Armenelos (Tower of Elros & Nimloth / Sauron's dark dome), and Forostar's star-tower.

3. **Middle-earth & Beleriand Mountain & River Backbones**
   - **Finding**: Mountain chains (Pelóri, Ered Luin, Hithaeglir, Ered Mithrin, Ered Nimrais, Ered Lithui & Ephel Dúath, Ered Wethrin, Echoriath, Ered Gorgoroth) and river basins (Anduin, Sirion, Gelion, Narog, Teiglin, Baranduin, Gwathló, Celduin) govern settlement placement and historic roads (Great East Road, The Greenway, Men-i-Naugrim).
   - **Implementation**: `MOUNTAIN_RANGES` and `RIVER_SYSTEMS` splines in `src/data/geography.ts` directly shape `WorldMapScene.ts` terrain elevation and render toggleable 3D river tubes, historic roads, and sea lanes.

4. **Architectural Landmark Silhouettes**
   - **Minas Tirith**: 7 concentric ascending white stone tiers backed by Mount Mindolluin, divided by a colossal keel-shaped rock bastion, crowned by the White Tower of Ecthelion and the White Tree.
   - **Khazad-dûm (Twenty-first Hall)**: Seventh-level columned hall with octagonal beveled pillars, vaulted ceiling arch ribs, Chamber of Mazarbul doorway, and chasm bridge.
   - **Gondolin**: Terraced Amon Gwareth inside Tumladen ringed by Echoriath with a narrow hidden ravine.
