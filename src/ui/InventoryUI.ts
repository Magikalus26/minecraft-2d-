// ============================================================================
// InventoryUI.ts — 9-Slot Hotbar, Inventory, Crafting, 400-Block Browser & Ponder Guide
// ============================================================================

import {
  BLOCKS,
  BlockCategory,
  ID,
  blockId,
  drawBlockIconToCanvas,
  getBlock,
} from '../blocks/BlockRegistry';
import { CREATE_RECIPES, CreateRecipe } from '../create/KineticNetwork';
import { InventorySlotData } from '../world/SaveSystem';

export const TOTAL_SLOTS = 36;
export const HOTBAR_SLOTS = 9;

interface PonderChapter {
  id: string;
  title: string;
  caption: string;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;
}

export class InventoryUI {
  public slots: InventorySlotData[] = [];
  public selectedSlot = 0;

  private hotbarEl: HTMLElement;
  private modalInv: HTMLElement;
  private modalPonder: HTMLElement;
  private invGrid: HTMLElement;
  private craftList: HTMLElement;
  private catalogGrid: HTMLElement;
  private catalogSearch: HTMLInputElement;
  private selectedNameEl: HTMLElement;

  private activeCraftFilter = 'all';
  private activeCatalogCat: BlockCategory | 'all' = 'all';
  private activePonderIdx = 0;
  private ponderAnimId: number | null = null;
  private onToast: (msg: string, warn?: boolean) => void;

  private ponderChapters: PonderChapter[];

  constructor(onToast: (msg: string, warn?: boolean) => void) {
    this.onToast = onToast;
    this.hotbarEl = document.getElementById('hotbar-slots')!;
    this.modalInv = document.getElementById('modal-inventory')!;
    this.modalPonder = document.getElementById('modal-ponder')!;
    this.invGrid = document.getElementById('inventory-grid')!;
    this.craftList = document.getElementById('craft-list')!;
    this.catalogGrid = document.getElementById('catalog-grid')!;
    this.catalogSearch = document.getElementById('catalog-search') as HTMLInputElement;
    this.selectedNameEl = document.getElementById('inv-selected-name')!;

    for (let i = 0; i < TOTAL_SLOTS; i++) {
      this.slots.push({ blockId: 0, count: 0 });
    }
    this.giveStarterEngineerKit();

    this.ponderChapters = this.createPonderChapters();
    this.bindEvents();
    this.renderHotbar();
  }

  public giveStarterEngineerKit(): void {
    const kit: Array<[number, number]> = [
      [ID.OAK_PLANKS, 64],
      [ID.OAK_PLANKS_STAIRS, 32],
      [ID.OAK_PLANKS_HSLAB, 32],
      [ID.COGWHEEL, 32],
      [ID.LARGE_COGWHEEL, 16],
      [ID.SHAFT, 32],
      [ID.WINDMILL_BEARING, 4],
      [ID.WINDMILL_SAIL, 24],
      [ID.MECHANICAL_PRESS, 4],
      // Backpack (slots 9..35)
      [ID.DEPOT, 8],
      [ID.MECHANICAL_BELT, 24],
      [ID.MECHANICAL_MIXER, 4],
      [ID.BASIN, 4],
      [ID.BLAZE_BURNER, 4],
      [ID.STEAM_ENGINE, 4],
      [ID.FLUID_TANK, 8],
      [ID.WATER_WHEEL, 4],
      [ID.AIRSHIP_HELM, 2],
      [ID.AIRSHIP_BALLOON, 24],
      [ID.KINETIC_PROPELLER, 8],
      [ID.STEAM_THRUSTER, 4],
      [ID.LINEAR_CHASSIS, 16],
      [ID.MECHANICAL_DRILL, 6],
      [ID.IRON_INGOT, 32],
      [ID.COPPER_INGOT, 32],
      [ID.ZINC_INGOT, 32],
      [ID.BRASS_INGOT, 24],
      [ID.ANDESITE_ALLOY, 32],
      [ID.BRASS_LANTERN, 16],
      [ID.WATER, 16],
      [ID.OAK_PLANKS_VSLAB, 24],
      [blockId('stone_bricks'), 64],
      [ID.CHEST, 8],
      [ID.CLUTCH, 4],
      [ID.GEARSHIFT, 4],
      [ID.MILLSTONE, 4],
    ];
    for (let i = 0; i < TOTAL_SLOTS; i++) {
      const entry = kit[i];
      this.slots[i] = entry ? { blockId: entry[0], count: entry[1] } : { blockId: 0, count: 0 };
    }
    this.renderHotbar();
  }

  public loadSlots(saved: InventorySlotData[], selectedSlot: number): void {
    for (let i = 0; i < TOTAL_SLOTS; i++) {
      this.slots[i] = saved[i] ? { blockId: saved[i].blockId, count: saved[i].count } : { blockId: 0, count: 0 };
    }
    this.selectedSlot = Math.max(0, Math.min(HOTBAR_SLOTS - 1, selectedSlot));
    this.renderHotbar();
  }

  public getSelectedBlockId(): number {
    const s = this.slots[this.selectedSlot];
    return s && s.count > 0 ? s.blockId : 0;
  }

  public selectSlot(index: number): void {
    this.selectedSlot = Math.max(0, Math.min(HOTBAR_SLOTS - 1, index));
    this.renderHotbar();
  }

  public addItem(blockIdVal: number, count: number): boolean {
    if (blockIdVal <= 0 || count <= 0) return false;
    let remaining = count;
    // Stack onto existing matching slots first
    for (const s of this.slots) {
      if (s.blockId === blockIdVal && s.count < 999) {
        const take = Math.min(999 - s.count, remaining);
        s.count += take;
        remaining -= take;
        if (remaining <= 0) {
          this.renderHotbar();
          return true;
        }
      }
    }
    // Fill empty slots
    for (const s of this.slots) {
      if (s.count === 0 || s.blockId === 0) {
        s.blockId = blockIdVal;
        s.count = Math.min(999, remaining);
        remaining -= s.count;
        if (remaining <= 0) {
          this.renderHotbar();
          return true;
        }
      }
    }
    this.renderHotbar();
    return remaining < count;
  }

  public consumeSelected(amount = 1): boolean {
    const s = this.slots[this.selectedSlot];
    if (!s || s.blockId === 0 || s.count < amount) return false;
    s.count -= amount;
    if (s.count <= 0) {
      s.blockId = 0;
      s.count = 0;
    }
    this.renderHotbar();
    return true;
  }

  public countItem(blockIdVal: number): number {
    let total = 0;
    for (const s of this.slots) {
      if (s.blockId === blockIdVal) total += s.count;
    }
    return total;
  }

  private consumeItem(blockIdVal: number, amount: number): boolean {
    if (this.countItem(blockIdVal) < amount) return false;
    let rem = amount;
    for (const s of this.slots) {
      if (s.blockId === blockIdVal) {
        const take = Math.min(s.count, rem);
        s.count -= take;
        rem -= take;
        if (s.count <= 0) s.blockId = 0;
        if (rem <= 0) break;
      }
    }
    return true;
  }

  public isModalOpen(): boolean {
    const tech = document.getElementById('modal-tech');
    return (
      !this.modalInv.classList.contains('hidden') ||
      !this.modalPonder.classList.contains('hidden') ||
      !document.getElementById('modal-menu')!.classList.contains('hidden') ||
      Boolean(tech && !tech.classList.contains('hidden'))
    );
  }

  public toggleInventory(): void {
    const opening = this.modalInv.classList.contains('hidden');
    this.closeAllModals();
    if (opening) {
      this.modalInv.classList.remove('hidden');
      this.renderInventoryGrid();
      this.renderCraftList();
      this.renderCatalogGrid();
    }
  }

  public togglePonder(): void {
    const opening = this.modalPonder.classList.contains('hidden');
    this.closeAllModals();
    if (opening) {
      this.modalPonder.classList.remove('hidden');
      this.renderPonderSidebar();
      this.startPonderLoop();
    }
  }

  public closeAllModals(): void {
    this.modalInv.classList.add('hidden');
    this.modalPonder.classList.add('hidden');
    document.getElementById('modal-menu')!.classList.add('hidden');
    document.getElementById('modal-tech')?.classList.add('hidden');
    this.stopPonderLoop();
  }

  public renderHotbar(): void {
    this.hotbarEl.innerHTML = '';
    for (let i = 0; i < HOTBAR_SLOTS; i++) {
      const s = this.slots[i];
      const div = document.createElement('button');
      div.className = `hotbar-slot${i === this.selectedSlot ? ' selected' : ''}`;
      div.title = s.blockId > 0 ? getBlock(s.blockId).name : `Slot ${i + 1}`;

      const keyTag = document.createElement('span');
      keyTag.className = 'slot-key';
      keyTag.textContent = String(i + 1);
      div.appendChild(keyTag);

      if (s.blockId > 0 && s.count > 0) {
        const cv = document.createElement('canvas');
        cv.width = 32;
        cv.height = 32;
        drawBlockIconToCanvas(cv, s.blockId, 0);
        div.appendChild(cv);

        const cnt = document.createElement('span');
        cnt.className = 'slot-count';
        cnt.textContent = String(s.count);
        div.appendChild(cnt);
      }

      div.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectSlot(i);
      });
      this.hotbarEl.appendChild(div);
    }
  }

  private renderInventoryGrid(): void {
    this.invGrid.innerHTML = '';
    for (let i = 0; i < TOTAL_SLOTS; i++) {
      const s = this.slots[i];
      const cell = document.createElement('button');
      cell.className = `inv-cell${i === this.selectedSlot ? ' selected' : ''}`;

      if (s.blockId > 0 && s.count > 0) {
        const def = getBlock(s.blockId);
        const cv = document.createElement('canvas');
        cv.width = 32;
        cv.height = 32;
        drawBlockIconToCanvas(cv, s.blockId, 0);
        cell.appendChild(cv);

        const name = document.createElement('span');
        name.className = 'inv-cell-name';
        name.textContent = def.name;
        cell.appendChild(name);

        const cnt = document.createElement('span');
        cnt.className = 'slot-count';
        cnt.textContent = String(s.count);
        cell.appendChild(cnt);
      } else {
        const empty = document.createElement('span');
        empty.className = 'inv-cell-name';
        empty.textContent = i < HOTBAR_SLOTS ? `Bar ${i + 1}` : 'Vide';
        cell.appendChild(empty);
      }

      cell.addEventListener('click', () => {
        // Swap clicked slot with currently active hotbar slot!
        if (i !== this.selectedSlot) {
          const tmp = this.slots[this.selectedSlot];
          this.slots[this.selectedSlot] = this.slots[i];
          this.slots[i] = tmp;
        }
        const cur = this.slots[this.selectedSlot];
        this.selectedNameEl.textContent =
          cur.blockId > 0
            ? `Hotbar #${this.selectedSlot + 1} : ${getBlock(cur.blockId).name} (x${cur.count})`
            : `Hotbar #${this.selectedSlot + 1} vide`;
        this.renderHotbar();
        this.renderInventoryGrid();
      });

      this.invGrid.appendChild(cell);
    }
  }

  private renderCraftList(): void {
    this.craftList.innerHTML = '';
    const filtered = CREATE_RECIPES.filter(
      (r) => this.activeCraftFilter === 'all' || r.station === this.activeCraftFilter,
    );

    for (const r of filtered) {
      const canCraft = r.inputs.every((inp) => this.countItem(inp.blockId) >= inp.count);
      const outDef = getBlock(r.output.blockId);

      const card = document.createElement('div');
      card.className = `craft-card${canCraft ? ' craftable' : ''}`;

      const left = document.createElement('div');
      left.className = 'craft-left';
      const cv = document.createElement('canvas');
      cv.width = 32;
      cv.height = 32;
      drawBlockIconToCanvas(cv, r.output.blockId, 0);
      left.appendChild(cv);

      const meta = document.createElement('div');
      meta.className = 'craft-meta';
      const title = document.createElement('div');
      title.className = 'craft-title';
      title.textContent = `${outDef.name} ×${r.output.count}`;
      const st = document.createElement('div');
      st.className = 'craft-station';
      st.textContent = r.stationLabel + (r.heated ? ' 🔥' : '');
      const req = document.createElement('div');
      req.className = 'craft-reqs';
      req.textContent = r.inputs
        .map((inp) => `${getBlock(inp.blockId).name} ×${inp.count} (${this.countItem(inp.blockId)})`)
        .join(' + ');

      meta.appendChild(title);
      meta.appendChild(st);
      meta.appendChild(req);
      left.appendChild(meta);

      const btn = document.createElement('button');
      btn.className = 'btn-brass-sm';
      btn.textContent = 'Créer';
      btn.disabled = !canCraft;
      btn.addEventListener('click', () => this.executeRecipe(r));

      card.appendChild(left);
      card.appendChild(btn);
      this.craftList.appendChild(card);
    }
  }

  private executeRecipe(r: CreateRecipe): void {
    for (const inp of r.inputs) {
      if (this.countItem(inp.blockId) < inp.count) return;
    }
    for (const inp of r.inputs) {
      this.consumeItem(inp.blockId, inp.count);
    }
    this.addItem(r.output.blockId, r.output.count);
    this.onToast(`Fabriqué : ${getBlock(r.output.blockId).name} ×${r.output.count}`);
    this.renderCraftList();
    this.renderInventoryGrid();
  }

  private renderCatalogGrid(): void {
    const allBtn = document.getElementById('catalog-all-btn');
    if (allBtn) allBtn.textContent = `Tous (${BLOCKS.length})`;
    this.catalogGrid.innerHTML = '';
    const q = this.catalogSearch.value.trim().toLowerCase();

    for (let id = 1; id < BLOCKS.length; id++) {
      const b = BLOCKS[id];
      if (this.activeCatalogCat !== 'all' && b.category !== this.activeCatalogCat) continue;
      if (q && !b.name.toLowerCase().includes(q) && !b.key.toLowerCase().includes(q) && String(b.id) !== q) {
        continue;
      }

      const item = document.createElement('button');
      item.className = 'catalog-item';
      item.title = `#${b.id} ${b.name} (${b.shape}) — Cliquer pour ajouter x64`;

      const cv = document.createElement('canvas');
      cv.width = 32;
      cv.height = 32;
      drawBlockIconToCanvas(cv, b.id, 0);
      item.appendChild(cv);

      const idSpan = document.createElement('span');
      idSpan.className = 'catalog-id';
      idSpan.textContent = `#${String(b.id).padStart(3, '0')}`;
      item.appendChild(idSpan);

      const nm = document.createElement('span');
      nm.textContent = b.name;
      item.appendChild(nm);

      item.addEventListener('click', () => {
        this.slots[this.selectedSlot] = { blockId: b.id, count: 64 };
        this.renderHotbar();
        this.onToast(`+${b.name} ×64 (Slot ${this.selectedSlot + 1})`);
      });

      this.catalogGrid.appendChild(item);
    }
  }

  private bindEvents(): void {
    document.getElementById('btn-inventory')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleInventory();
    });
    document.getElementById('btn-close-inventory')!.addEventListener('click', () => this.closeAllModals());
    document.getElementById('btn-ponder')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.togglePonder();
    });
    document.getElementById('btn-close-ponder')!.addEventListener('click', () => this.closeAllModals());

    document.getElementById('btn-refill-kit')!.addEventListener('click', () => {
      this.giveStarterEngineerKit();
      this.renderInventoryGrid();
      this.onToast('Kit Ingénieur Create rechargé !');
    });

    // Inventory Modal Tabs
    document.querySelectorAll<HTMLElement>('#inv-tabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab!;
        document.querySelectorAll('#inv-tabs .tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('#modal-inventory .tab-pane').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`tab-${tab}`)!.classList.add('active');
        if (tab === 'craft') this.renderCraftList();
        if (tab === 'catalog') this.renderCatalogGrid();
      });
    });

    // Craft Station Filters
    document.querySelectorAll<HTMLElement>('#craft-filters .filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#craft-filters .filter-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        this.activeCraftFilter = chip.dataset.station || 'all';
        this.renderCraftList();
      });
    });

    // 400-Block Catalog Filters
    document.querySelectorAll<HTMLElement>('#catalog-cats .filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#catalog-cats .filter-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        this.activeCatalogCat = (chip.dataset.cat as BlockCategory | 'all') || 'all';
        this.renderCatalogGrid();
      });
    });
    this.catalogSearch.addEventListener('input', () => this.renderCatalogGrid());
  }

  // ============================================================================
  // Interactive Ponder Visual Manual (Animated Mini-Scenes)
  // ============================================================================
  private renderPonderSidebar(): void {
    const sb = document.getElementById('ponder-chapters')!;
    sb.innerHTML = '';
    this.ponderChapters.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.className = `ponder-chap-btn${idx === this.activePonderIdx ? ' active' : ''}`;
      btn.textContent = ch.title;
      btn.addEventListener('click', () => {
        this.activePonderIdx = idx;
        this.renderPonderSidebar();
      });
      sb.appendChild(btn);
    });
    document.getElementById('ponder-caption')!.innerHTML = this.ponderChapters[this.activePonderIdx].caption;
  }

  private startPonderLoop(): void {
    this.stopPonderLoop();
    const canvas = document.getElementById('ponder-canvas') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    const start = performance.now();

    const loop = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      this.ponderChapters[this.activePonderIdx].draw(ctx, canvas.width, canvas.height, t);
      this.ponderAnimId = requestAnimationFrame(loop);
    };
    this.ponderAnimId = requestAnimationFrame(loop);
  }

  private stopPonderLoop(): void {
    if (this.ponderAnimId !== null) {
      cancelAnimationFrame(this.ponderAnimId);
      this.ponderAnimId = null;
    }
  }

  private createPonderChapters(): PonderChapter[] {
    const drawCog = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, teeth: number, angle: number, col: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.fillRect(-4, -r, 8, r * 0.35);
        ctx.restore();
      }
      ctx.fillStyle = '#2c333d';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    return [
      {
        id: 'kinetic',
        title: '1. RPM & Stress (SU)',
        caption:
          '<strong>Énergie Cinétique :</strong> Les générateurs (Roue à eau, Éolienne, Moteur à vapeur) produisent des <strong>RPM</strong> et une capacité en <strong>SU (Stress Units)</strong>. Si la consommation des machines dépasse la capacité, le réseau passe en <strong>SURCHARGE (Overstressed)</strong> et s\'arrête avec de la fumée rouge. Activez les <em>Goggles</em> en haut pour inspecter chaque bloc !',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#141a24';
          ctx.fillRect(0, 0, w, h);
          // Windmill sails rotating
          ctx.save();
          ctx.translate(115, 135);
          ctx.rotate(t * 1.4);
          ctx.fillStyle = '#efe9d8';
          for (let i = 0; i < 4; i++) {
            ctx.rotate(Math.PI / 2);
            ctx.fillRect(-8, -72, 16, 62);
          }
          ctx.fillStyle = '#d9a441';
          ctx.fillRect(-12, -12, 24, 24);
          ctx.restore();
          // Shaft & gauge
          ctx.fillStyle = '#8b95a0';
          ctx.fillRect(130, 128, 175, 14);
          drawCog(ctx, 325, 135, 34, 8, t * 2.2, '#b5884c');
          // SU capacity bar
          ctx.fillStyle = '#202836';
          ctx.fillRect(180, 42, 280, 26);
          const load = 0.45 + Math.sin(t * 1.2) * 0.3;
          ctx.fillStyle = load > 0.7 ? '#e2554c' : '#59c97a';
          ctx.fillRect(183, 45, 274 * load, 20);
          ctx.fillStyle = '#fff';
          ctx.font = '700 12px monospace';
          ctx.fillText(`SU: ${Math.round(load * 1024)} / 1024 SU`, 192, 60);
        },
      },
      {
        id: 'ratios',
        title: '2. Engrenages (×2 RPM)',
        caption:
          '<strong>Démultiplication :</strong> Connectez un <strong>Grand Engrenage</strong> à un <strong>Petit Engrenage</strong> pour <strong>doubler le RPM</strong> (et inverser le sens de rotation). Utile pour accélérer vos Presses, Mélangeurs et Tapis roulants ! Attention : doubler le RPM double aussi les SU consommés par les machines.',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#141a24';
          ctx.fillRect(0, 0, w, h);
          drawCog(ctx, 180, 140, 62, 12, t * 1.5, '#d9a441');
          drawCog(ctx, 275, 140, 34, 8, -t * 3.0 + 0.3, '#b5884c');
          ctx.fillStyle = '#ffe3a3';
          ctx.font = '700 14px monospace';
          ctx.fillText('16 RPM (Grand)', 116, 228);
          ctx.fillStyle = '#59c97a';
          ctx.fillText('-32 RPM (Petit ×2)', 245, 228);
        },
      },
      {
        id: 'press_mixer',
        title: '3. Presse & Laiton',
        caption:
          '<strong>Transformation Automatisée :</strong> Placez une <strong>Presse Mécanique</strong> au-dessus d\'un <strong>Dépôt</strong> ou d\'un <strong>Tapis Roulant</strong> (touche <code>F</code> pour déposer un lingot) pour forger des <em>Plaques</em>. Placez un <strong>Mélangeur</strong> au-dessus d\'un <strong>Bassin</strong> chauffé par un <strong>Brûleur de Blaze</strong> pour fondre Cuivre + Zinc en <strong>Alliage de Laiton</strong>.',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#141a24';
          ctx.fillRect(0, 0, w, h);
          // Press on left
          const slam = Math.abs(Math.sin(t * 3)) * 46;
          ctx.fillStyle = '#7c828a';
          ctx.fillRect(95, 45, 64, 42);
          ctx.fillStyle = '#383e47';
          ctx.fillRect(118, 87, 18, slam);
          ctx.fillRect(102, 87 + slam, 50, 14);
          ctx.fillStyle = '#656c78';
          ctx.fillRect(92, 168, 70, 22);
          ctx.fillStyle = slam > 35 ? '#e0b143' : '#dfe4eb';
          ctx.fillRect(112, 156, 30, slam > 35 ? 6 : 12);
          ctx.fillStyle = '#dce3eb';
          ctx.font = '700 12px monospace';
          ctx.fillText('Presse -> Plaque', 74, 218);

          // Mixer + Basin + Blaze on right
          ctx.fillStyle = '#8f6c43';
          ctx.fillRect(320, 45, 64, 38);
          ctx.fillStyle = '#d4dce6';
          ctx.fillRect(348, 83, 8, 48);
          ctx.fillRect(334 + Math.sin(t * 14) * 8, 126, 36, 8);
          ctx.fillStyle = '#535963';
          ctx.fillRect(318, 134, 68, 38);
          ctx.fillStyle = '#ff8a1f';
          ctx.fillRect(324, 174, 56, 26);
          ctx.fillStyle = '#ffe27a';
          ctx.fillText('Cuivre+Zinc -> Laiton', 284, 224);
        },
      },
      {
        id: 'airship',
        title: '4. Dirigeables Volants',
        caption:
          '<strong>Véhicules Assemblés Bloc par Bloc :</strong> Posez un <strong>Poste de Pilotage</strong>, reliez vos blocs avec la <strong>Super Glue (🧪)</strong> ou des <strong>Châssis Linéaires</strong>, ajoutez des <strong>Ballons</strong> (portance) et des <strong>Hélices / Propulseurs</strong>. Cliquez sur le Poste avec la <strong>Clé à molette (🔧)</strong> pour décoller ! Vous pouvez même <strong>marcher sur le pont en plein vol</strong> ou forer la montagne avec des Foreuses embarquées.',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#1d324d';
          ctx.fillRect(0, 0, w, h);
          const bob = Math.sin(t * 2.5) * 10;
          const x = ((t * 55) % (w + 180)) - 90;
          const y = 128 + bob;
          // Balloon
          ctx.fillStyle = '#e8d8b7';
          ctx.fillRect(x - 48, y - 54, 96, 34);
          ctx.fillStyle = '#b84237';
          ctx.fillRect(x - 32, y - 54, 14, 34);
          ctx.fillRect(x + 18, y - 54, 14, 34);
          // Struts & Hull
          ctx.fillStyle = '#8f5d2c';
          ctx.fillRect(x - 42, y - 6, 84, 22);
          ctx.fillStyle = '#d9a441';
          ctx.fillRect(x - 8, y - 22, 16, 16); // Helm
          // Spinning rear propeller
          ctx.fillStyle = '#dce4eb';
          const ph = 8 + Math.abs(Math.sin(t * 18)) * 18;
          ctx.fillRect(x - 52, y + 4 - ph * 0.5, 6, ph);
          // Front drill
          ctx.fillStyle = '#cbd6e0';
          ctx.beginPath();
          ctx.moveTo(x + 42, y - 4);
          ctx.lineTo(x + 62, y + 5);
          ctx.lineTo(x + 42, y + 14);
          ctx.fill();
          ctx.fillStyle = '#ffe5a3';
          ctx.font = '700 12px monospace';
          ctx.fillText('Clé à molette sur le Poste = DÉCOLLAGE !', 110, 245);
        },
      },
      {
        id: 'aeronautics',
        title: '5. Aeronautics & Tunneliers',
        caption:
          '<strong>Create: Aeronautics & Simulated :</strong> Utilisez l\'<strong>Assembleur Physique</strong>, des <strong>Ballons 16 couleurs</strong>, des <strong>Blocs de Levitite</strong> (anti-gravité), des <strong>Ailes Airfoil</strong> et un <strong>Gimbal Gyroscopique</strong>. En mode terrestre, montez des <strong>Pneus Tout-Terrain</strong> et une <strong>Tête de Tunnelier (Borehead + Roues tailleuses)</strong> pour forer des tunnels 3×3 automatiquement !',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#1b2029';
          ctx.fillRect(0, 0, w, h);
          // Rock tunnel
          ctx.fillStyle = '#555b66';
          ctx.fillRect(0, 175, w, 95);
          const x = 110 + ((t * 48) % 270);
          ctx.fillStyle = '#242933';
          ctx.fillRect(0, 95, x + 55, 80);
          // Rover body
          ctx.fillStyle = '#8f5d2c';
          ctx.fillRect(x - 45, 118, 90, 34);
          ctx.fillStyle = '#7952d9';
          ctx.fillRect(x - 10, 102, 20, 16); // Levitite
          // Tires
          ctx.fillStyle = '#14171c';
          ctx.beginPath();
          ctx.arc(x - 28, 160, 15, 0, Math.PI * 2);
          ctx.arc(x + 28, 160, 15, 0, Math.PI * 2);
          ctx.fill();
          // Spinning Borehead
          drawCog(ctx, x + 54, 136, 28, 10, t * 7, '#dce6f2');
          ctx.fillStyle = '#ffe3a3';
          ctx.font = '700 12px monospace';
          ctx.fillText('Rover Offroad + Tunnelier 3×3 (Borehead)', 110, 48);
        },
      },
      {
        id: 'mekanism',
        title: '6. Mekanism (FE, ×5 & Nucléaire)',
        caption:
          '<strong>Mekanism :</strong> Produisez de l\'énergie <strong>FE/J</strong> (Solaire, Éolienne, Turbine, <strong>Fission</strong>, <strong>Fusion D+T</strong>), multipliez vos minerais de <strong>×2 à ×5</strong> avec des <strong>Usines Parallèles (×3..×9)</strong>, générez Hydrogène/Polonium/<strong>Antimatière (SPS)</strong>, et utilisez le <strong>Digital Miner</strong>, le <strong>Jetpack H₂</strong>, le <strong>Meka-Tool</strong> et la <strong>MekaSuit</strong> !',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#121822';
          ctx.fillRect(0, 0, w, h);
          // Fission Reactor + Universal Cable + SPS Antimatter
          ctx.fillStyle = '#39473d';
          ctx.fillRect(54, 72, 86, 110);
          const pulse = 0.6 + Math.sin(t * 5) * 0.4;
          ctx.fillStyle = `rgba(117, 255, 77, ${pulse.toFixed(2)})`;
          ctx.fillRect(72, 92, 50, 70);
          // Cable with energy pulse
          ctx.fillStyle = '#4ce067';
          ctx.fillRect(140, 122, 160, 10);
          const px = 145 + ((t * 110) % 150);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px, 120, 14, 14);
          // SPS Antimatter Core
          ctx.fillStyle = '#4a2b61';
          ctx.fillRect(300, 72, 96, 110);
          ctx.fillStyle = '#e66bff';
          ctx.beginPath();
          ctx.arc(348, 127, 22 + Math.sin(t * 6) * 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#b8f2ff';
          ctx.font = '700 12px monospace';
          ctx.fillText('Fission / Fusion (FE/J) → SPS Antimatière', 105, 42);
          ctx.fillStyle = '#ffe5a3';
          ctx.fillText('Les Tapis Create alimentent vos Usines Mekanism !', 82, 232);
        },
      },
      {
        id: 'storage',
        title: '7. AE2 / RS & Stockage Spatial',
        caption:
          '<strong>Stockage Numérique Unifié :</strong> Trouvez les <strong>Météorites en Skystone</strong> (4 Presses AE2), construisez un <strong>Controller ME/RS</strong> + <strong>Baie à Disques (1k..256k)</strong>, ouvrez votre <strong>Grid Sans-Fil (⚡)</strong> même en plein vol, lancez l\'<strong>Autocrafting CPU</strong> et capturez une salle d\'usine entière dans une <strong>Cellule Spatiale AE2</strong> !',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#121524';
          ctx.fillRect(0, 0, w, h);
          // Spatial Pylons beaming around a mini factory
          ctx.fillStyle = '#7852e6';
          ctx.fillRect(88, 60, 18, 130);
          ctx.fillRect(410, 60, 18, 130);
          const alpha = 0.16 + Math.abs(Math.sin(t * 2.5)) * 0.24;
          ctx.fillStyle = `rgba(128, 240, 255, ${alpha.toFixed(2)})`;
          ctx.fillRect(106, 68, 304, 114);
          // ME Controller & Drives inside
          ctx.fillStyle = '#242938';
          ctx.fillRect(160, 108, 48, 48);
          ctx.fillStyle = '#6be6ff';
          ctx.fillRect(172, 120, 24, 24);
          ctx.fillStyle = '#59e08a';
          ctx.fillRect(230, 108, 48, 48);
          ctx.fillStyle = '#b46bff';
          ctx.fillRect(300, 108, 48, 48);
          ctx.fillStyle = '#c4f6ff';
          ctx.font = '700 12px monospace';
          ctx.fillText('Stockage ME/RS + Pylônes Spatiaux (11×7)', 106, 38);
          ctx.fillStyle = '#ffe5a3';
          ctx.fillText('Bouton ⚡ ME/Mek = Accès Sans-Fil & Spatial !', 94, 232);
        },
      },
    ];
  }
}
