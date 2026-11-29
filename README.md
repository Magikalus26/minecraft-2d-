# Minecraft 2D × Create — Kinetic Sandbox (iPhone 16e Edition)

Jeu sandbox 2D complet en TypeScript + HTML5 Canvas 2D avec rendu par chunks `16×16` mis en cache sur `OffscreenCanvas` (60 FPS), intégrant **400 blocs distincts**, **8 biomes × 3 variantes**, le **moteur cinétique complet du mod Create**, et un **système de dirigeables volants assemblés bloc par bloc**.

## Lancement rapide

```bash
npm install
npm run dev
```

Build de production :

```bash
npm run build
```

## Architecture

- `index.html` & `style.css` — Interface mobile-first iPhone 16e (`safe-area-inset-*`, mode Paysage & Portrait, HUD tactile multi-touch + mode pilotage dirigeable).
- `src/blocks/BlockRegistry.ts` — Registre exact de **400 IDs de blocs** (120 naturels, 160 architecturaux avec dalles horizontales/verticales et escaliers 4 orientations, 70 Create, 50 fonctionnels/fluides/lingots) + atlas pixel-art 16×16 procédural.
- `src/world/WorldGenerator.ts` — Générateur multi-octaves Perlin (`src/world/Noise.ts`), **8 biomes** (24 variantes), grottes, filons de minerais (Cuivre, Zinc, Fer, Or, Charbon, Redstone, Quartz), fluides cellulaires et plans d'usine/dirigeable.
- `src/create/KineticNetwork.ts` — Graphe cinétique temps réel (RPM, Stress Units, détection Overstressed, ratios d'engrenages ×2, Roue à eau, Éolienne, Moteur à vapeur, Tapis roulants, Presse, Mélangeur Laiton, Meule/Broyage ×2, Scie, Foreuse).
- `src/physics/ContraptionEntity.ts` & `src/physics/PlayerPhysics.ts` — Assemblage Grille ↔ Contraption Volante via Super Glue / Châssis + Clé à molette, physique de vol (masse, portance, poussée, ballast), foreuses embarquées, marche libre sur le pont en plein vol, et montée fluide des dalles et escaliers.
- `src/rendering/ChunkRenderer.ts` — Cache `OffscreenCanvas` 16×16 avec éviction LRU, animations Create temps réel et éclairage dynamique.
- `src/ui/TouchControls.ts` & `src/ui/InventoryUI.ts` — Stick analogique virtuel, pinch-to-zoom, barre rapide 9 slots, inventaire, recettes Create, navigateur 400 blocs et manuel visuel animé *Ponder*.
- `src/world/SaveSystem.ts` & `src/main.ts` — Boucle 60 FPS, audio synthétisé WebAudio et sauvegarde automatique `IndexedDB` / `localStorage`.