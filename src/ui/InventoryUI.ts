// ============================================================================
// InventoryUI.ts — 8-Slot Hotbar + 1.5s Universe Toast, Unified 4-Tab Atelier
// (Sac/Créatif 6 Univers, Craft x1/x10, Machine Active Hook, Ponder par Univers)
// ============================================================================

import {
  BLOCKS,
  ID,
  blockId,
  drawBlockIconToCanvas,
  getBlock,
} from '../blocks/BlockRegistry';
import { CREATE_RECIPES, CreateRecipe } from '../create/KineticNetwork';
import { InventorySlotData } from '../world/SaveSystem';
import {
  UNIVERSES,
  UniverseId,
  blockMatchesUniverse,
  getPrimaryUniverse,
  recipeMatchesUniverse,
} from './UniverseTaxonomy';

export const TOTAL_SLOTS = 36;
export const HOTBAR_SLOTS = 8;

export type AtelierTab = 'sac' | 'craft' | 'machine' | 'ponder';

interface PonderChapter {
  id: string;
  universe: UniverseId;
  title: string;
  caption: string;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;
}

export class InventoryUI {
  public slots: InventorySlotData[] = [];
  public selectedSlot = 0;

  private hotbarEl: HTMLElement;
  private hotbarToastEl: HTMLElement;
  private hotbarToastTimer: number | null = null;

  private modalInv: HTMLElement;
  private invGrid: HTMLElement;
  private craftList: HTMLElement;
  private selectedNameEl: HTMLElement;
  private sacSearch: HTMLInputElement;
  private craftSearch: HTMLInputElement;

  private activeTab: AtelierTab = 'sac';
  private sacMode: 'survival' | 'creative' = 'survival';
  private sacUniverse: UniverseId | 'all' = 'all';
  private sacSubCat = 'all';

  private craftUniverse: UniverseId | 'all' = 'all';
  private craftSubCat = 'all';

  private ponderUniverse: UniverseId | 'all' = 'all';
  private activePonderId = 'kinetic';
  private ponderAnimId: number | null = null;

  private onToast: (msg: string, warn?: boolean) => void;
  private onMachineTabOpened?: () => void;

  private ponderChapters: PonderChapter[];

  constructor(
    onToast: (msg: string, warn?: boolean) => void,
    onMachineTabOpened?: () => void,
  ) {
    this.onToast = onToast;
    this.onMachineTabOpened = onMachineTabOpened;
    this.hotbarEl = document.getElementById('hotbar-slots')!;
    this.hotbarToastEl = document.getElementById('hotbar-toast')!;
    this.modalInv = document.getElementById('modal-inventory')!;
    this.invGrid = document.getElementById('inventory-grid')!;
    this.craftList = document.getElementById('craft-list')!;
    this.selectedNameEl = document.getElementById('inv-selected-name')!;
    this.sacSearch = document.getElementById('sac-search') as HTMLInputElement;
    this.craftSearch = document.getElementById('craft-search') as HTMLInputElement;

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
      // Backpack (slots 8..35)
      [ID.MECHANICAL_PRESS, 4],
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
    this.showHotbarBlockLabel();
  }

  private showHotbarBlockLabel(): void {
    const s = this.slots[this.selectedSlot];
    if (!s || s.blockId <= 0 || s.count <= 0) {
      this.hotbarToastEl.classList.remove('visible');
      return;
    }
    const def = getBlock(s.blockId);
    const uni = getPrimaryUniverse(def);
    this.hotbarToastEl.innerHTML = `${def.name} <span class="ht-uni" style="color:${uni.accent}">· ${uni.shortLabel}</span>`;
    this.hotbarToastEl.classList.add('visible');
    if (this.hotbarToastTimer !== null) window.clearTimeout(this.hotbarToastTimer);
    this.hotbarToastTimer = window.setTimeout(() => {
      this.hotbarToastEl.classList.remove('visible');
      this.hotbarToastTimer = null;
    }, 1500);
  }

  public addItem(blockIdVal: number, count: number): boolean {
    if (blockIdVal <= 0 || count <= 0) return false;
    let remaining = count;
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

  public tryTransactItems(
    inputs: Array<{ blockId: number; count: number }>,
    outId: number,
    outCount: number,
  ): boolean {
    for (const inp of inputs) {
      if (this.countItem(inp.blockId) < inp.count) return false;
    }
    for (const inp of inputs) {
      this.consumeItem(inp.blockId, inp.count);
    }
    this.addItem(outId, outCount);
    this.renderHotbar();
    return true;
  }

  public isModalOpen(): boolean {
    return (
      !this.modalInv.classList.contains('hidden') ||
      !document.getElementById('modal-menu')!.classList.contains('hidden')
    );
  }

  public openAtelierTab(tab: AtelierTab): void {
    this.closeAllModals();
    this.modalInv.classList.remove('hidden');
    this.switchAtelierTab(tab);
  }

  public toggleInventory(): void {
    const opening = this.modalInv.classList.contains('hidden');
    this.closeAllModals();
    if (opening) {
      this.modalInv.classList.remove('hidden');
      this.switchAtelierTab(this.activeTab === 'ponder' ? 'sac' : this.activeTab);
    }
  }

  public togglePonder(): void {
    const isPonderOpen = !this.modalInv.classList.contains('hidden') && this.activeTab === 'ponder';
    if (isPonderOpen) {
      this.closeAllModals();
    } else {
      this.openAtelierTab('ponder');
    }
  }

  public closeAllModals(): void {
    this.modalInv.classList.add('hidden');
    document.getElementById('modal-menu')!.classList.add('hidden');
    this.stopPonderLoop();
  }

  private switchAtelierTab(tab: AtelierTab): void {
    this.activeTab = tab;
    document.querySelectorAll<HTMLElement>('#atelier-tabs .atelier-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.querySelectorAll<HTMLElement>('#modal-inventory .tab-pane').forEach((pane) => {
      pane.classList.toggle('active', pane.id === `tab-${tab}`);
    });

    if (tab === 'ponder') {
      this.renderPonderUniverseBar();
      this.renderPonderSidebar();
      this.startPonderLoop();
    } else {
      this.stopPonderLoop();
    }

    if (tab === 'sac') {
      this.renderSacUniverseBars();
      this.renderSacGrid();
    } else if (tab === 'craft') {
      this.renderCraftUniverseBars();
      this.renderCraftList();
    } else if (tab === 'machine') {
      this.onMachineTabOpened?.();
    }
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

  // ============================================================================
  // 2-Row Horizontal Universe & Sub-Category Chip Builders
  // ============================================================================
  private renderUniverseChips(
    uniRowId: string,
    subRowId: string,
    activeUni: UniverseId | 'all',
    activeSub: string,
    allLabel: string,
    onSelectUni: (u: UniverseId | 'all') => void,
    onSelectSub: (s: string) => void,
  ): void {
    const uniRow = document.getElementById(uniRowId);
    const subRow = document.getElementById(subRowId);
    if (!uniRow || !subRow) return;

    uniRow.innerHTML = '';
    const allBtn = document.createElement('button');
    allBtn.className = `uni-chip${activeUni === 'all' ? ' active' : ''}`;
    allBtn.textContent = allLabel;
    allBtn.addEventListener('click', () => onSelectUni('all'));
    uniRow.appendChild(allBtn);

    for (const u of UNIVERSES) {
      const btn = document.createElement('button');
      btn.className = `uni-chip${activeUni === u.id ? ' active' : ''}`;
      btn.style.setProperty('--uni-accent', u.accent);
      btn.innerHTML = `<span class="uni-dot"></span>${u.shortLabel}`;
      btn.addEventListener('click', () => onSelectUni(u.id));
      uniRow.appendChild(btn);
    }

    subRow.innerHTML = '';
    if (activeUni === 'all') {
      subRow.classList.add('hidden');
      return;
    }
    subRow.classList.remove('hidden');
    const uniDef = UNIVERSES.find((u) => u.id === activeUni);
    if (!uniDef) return;

    for (const sc of uniDef.subCategories) {
      const btn = document.createElement('button');
      btn.className = `filter-chip${activeSub === sc.id ? ' active' : ''}`;
      btn.textContent = sc.label;
      btn.addEventListener('click', () => onSelectSub(sc.id));
      subRow.appendChild(btn);
    }
  }

  private renderSacUniverseBars(): void {
    const btnCreative = document.getElementById('btn-sac-creative');
    if (btnCreative) btnCreative.textContent = `Créatif (${BLOCKS.length})`;
    document.getElementById('btn-sac-survival')?.classList.toggle('active', this.sacMode === 'survival');
    btnCreative?.classList.toggle('active', this.sacMode === 'creative');

    this.renderUniverseChips(
      'sac-universes',
      'sac-subcats',
      this.sacUniverse,
      this.sacSubCat,
      'Tous (6 Univers)',
      (u) => {
        this.sacUniverse = u;
        this.sacSubCat = 'all';
        this.renderSacUniverseBars();
        this.renderSacGrid();
      },
      (sc) => {
        this.sacSubCat = sc;
        this.renderSacUniverseBars();
        this.renderSacGrid();
      },
    );
  }

  public renderSacGrid(): void {
    this.invGrid.innerHTML = '';
    const q = this.sacSearch.value.trim().toLowerCase();

    if (this.sacMode === 'survival') {
      this.selectedNameEl.textContent = `Mode Survie · Touchez un slot pour l'assigner au Slot #${this.selectedSlot + 1}`;
      for (let i = 0; i < TOTAL_SLOTS; i++) {
        const s = this.slots[i];
        if (s.blockId > 0 && s.count > 0) {
          const def = getBlock(s.blockId);
          if (this.sacUniverse !== 'all' && !blockMatchesUniverse(def, this.sacUniverse, this.sacSubCat)) continue;
          if (q && !def.name.toLowerCase().includes(q) && !def.key.toLowerCase().includes(q) && String(def.id) !== q) continue;
        } else if (this.sacUniverse !== 'all' || q) {
          continue;
        }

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
          if (i !== this.selectedSlot) {
            const tmp = this.slots[this.selectedSlot];
            this.slots[this.selectedSlot] = this.slots[i];
            this.slots[i] = tmp;
          }
          const cur = this.slots[this.selectedSlot];
          this.selectedNameEl.textContent =
            cur.blockId > 0
              ? `Hotbar #${this.selectedSlot + 1} : ${getBlock(cur.blockId).name} (×${cur.count})`
              : `Hotbar #${this.selectedSlot + 1} vide`;
          this.renderHotbar();
          this.showHotbarBlockLabel();
          this.renderSacGrid();
        });

        this.invGrid.appendChild(cell);
      }
      return;
    }

    // Creative Full Catalog Mode (All 716+ blocks organized by 6 Universes)
    let shown = 0;
    for (let id = 1; id < BLOCKS.length; id++) {
      const b = BLOCKS[id];
      if (this.sacUniverse !== 'all' && !blockMatchesUniverse(b, this.sacUniverse, this.sacSubCat)) continue;
      if (q && !b.name.toLowerCase().includes(q) && !b.key.toLowerCase().includes(q) && String(b.id) !== q) continue;
      shown++;

      const cell = document.createElement('button');
      cell.className = 'inv-cell';
      cell.title = `#${b.id} ${b.name} — Touchez pour obtenir ×64 dans Slot #${this.selectedSlot + 1}`;

      const idTag = document.createElement('span');
      idTag.className = 'inv-cell-id';
      idTag.textContent = `#${b.id}`;
      cell.appendChild(idTag);

      const cv = document.createElement('canvas');
      cv.width = 32;
      cv.height = 32;
      drawBlockIconToCanvas(cv, b.id, 0);
      cell.appendChild(cv);

      const nm = document.createElement('span');
      nm.className = 'inv-cell-name';
      nm.textContent = b.name;
      cell.appendChild(nm);

      cell.addEventListener('click', () => {
        this.slots[this.selectedSlot] = { blockId: b.id, count: 64 };
        this.renderHotbar();
        this.showHotbarBlockLabel();
        this.onToast(`+${b.name} ×64 (Slot ${this.selectedSlot + 1})`);
      });

      this.invGrid.appendChild(cell);
    }
    this.selectedNameEl.textContent = `Catalogue Créatif · ${shown} blocs affichés (touchez pour ×64 dans Slot #${this.selectedSlot + 1})`;
  }

  // ============================================================================
  // Craft Tab (6 Universes, Sub-Categories, Instant Search, Green/Red Reqs, x1/x10)
  // ============================================================================
  private renderCraftUniverseBars(): void {
    this.renderUniverseChips(
      'craft-universes',
      'craft-subcats',
      this.craftUniverse,
      this.craftSubCat,
      `Toutes (${CREATE_RECIPES.length})`,
      (u) => {
        this.craftUniverse = u;
        this.craftSubCat = 'all';
        this.renderCraftUniverseBars();
        this.renderCraftList();
      },
      (sc) => {
        this.craftSubCat = sc;
        this.renderCraftUniverseBars();
        this.renderCraftList();
      },
    );
  }

  private renderCraftList(): void {
    this.craftList.innerHTML = '';
    const q = this.craftSearch.value.trim().toLowerCase();

    const filtered = CREATE_RECIPES.filter((r) => {
      const outDef = getBlock(r.output.blockId);
      if (this.craftUniverse !== 'all' && !recipeMatchesUniverse(r, outDef, this.craftUniverse, this.craftSubCat)) {
        return false;
      }
      if (!q) return true;
      return (
        outDef.name.toLowerCase().includes(q) ||
        outDef.key.toLowerCase().includes(q) ||
        r.stationLabel.toLowerCase().includes(q) ||
        r.inputs.some((inp) => getBlock(inp.blockId).name.toLowerCase().includes(q))
      );
    });

    // Place craftable recipes first for instant mobile convenience
    filtered.sort((a, b) => {
      const ca = a.inputs.every((i) => this.countItem(i.blockId) >= i.count) ? 1 : 0;
      const cb = b.inputs.every((i) => this.countItem(i.blockId) >= i.count) ? 1 : 0;
      return cb - ca;
    });

    for (const r of filtered) {
      const maxCrafts = r.inputs.reduce((m, inp) => Math.min(m, Math.floor(this.countItem(inp.blockId) / inp.count)), 999);
      const canCraft1 = maxCrafts >= 1;
      const canCraft10 = maxCrafts >= 10;
      const outDef = getBlock(r.output.blockId);
      const uni = getPrimaryUniverse(outDef);

      const card = document.createElement('div');
      card.className = `craft-card${canCraft1 ? ' craftable' : ''}`;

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
      st.textContent = `${uni.shortLabel} · ${r.stationLabel}${r.heated ? ' 🔥' : ''}`;

      const reqs = document.createElement('div');
      reqs.className = 'craft-reqs';
      for (const inp of r.inputs) {
        const owned = this.countItem(inp.blockId);
        const ok = owned >= inp.count;
        const pill = document.createElement('span');
        pill.className = `ing-pill ${ok ? 'ing-ok' : 'ing-miss'}`;
        pill.textContent = `${getBlock(inp.blockId).name} ${owned}/${inp.count}`;
        reqs.appendChild(pill);
      }

      meta.appendChild(title);
      meta.appendChild(st);
      meta.appendChild(reqs);
      left.appendChild(meta);

      const actions = document.createElement('div');
      actions.className = 'craft-actions';

      const btn1 = document.createElement('button');
      btn1.className = 'btn-brass-sm';
      btn1.textContent = 'Créer ×1';
      btn1.disabled = !canCraft1;
      btn1.addEventListener('click', () => this.executeRecipe(r, 1));

      const btn10 = document.createElement('button');
      btn10.className = 'btn-iron';
      btn10.style.padding = '4px 8px';
      btn10.style.fontSize = '10.5px';
      btn10.textContent = '×10';
      btn10.disabled = !canCraft10;
      btn10.addEventListener('click', () => this.executeRecipe(r, 10));

      actions.appendChild(btn1);
      actions.appendChild(btn10);

      card.appendChild(left);
      card.appendChild(actions);
      this.craftList.appendChild(card);
    }

    if (filtered.length === 0) {
      this.craftList.innerHTML = `<div class="tech-dim">Aucune recette ne correspond à ce filtre.</div>`;
    }
  }

  private executeRecipe(r: CreateRecipe, times: number): void {
    for (const inp of r.inputs) {
      if (this.countItem(inp.blockId) < inp.count * times) return;
    }
    for (const inp of r.inputs) {
      this.consumeItem(inp.blockId, inp.count * times);
    }
    const totalOut = r.output.count * times;
    this.addItem(r.output.blockId, totalOut);
    this.onToast(`Fabriqué : ${getBlock(r.output.blockId).name} ×${totalOut}`);
    this.renderCraftList();
    this.renderSacGrid();
  }

  private bindEvents(): void {
    document.getElementById('btn-inventory')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleInventory();
    });
    document.getElementById('btn-close-inventory')!.addEventListener('click', () => this.closeAllModals());

    document.getElementById('btn-refill-kit')!.addEventListener('click', () => {
      this.giveStarterEngineerKit();
      this.renderSacGrid();
      this.onToast('Kit Ingénieur Create rechargé !');
    });

    // Atelier 4-Tab Switching
    document.querySelectorAll<HTMLElement>('#atelier-tabs .atelier-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab as AtelierTab;
        if (tab) this.switchAtelierTab(tab);
      });
    });

    // Sac Survival / Creative toggle & search
    document.getElementById('btn-sac-survival')!.addEventListener('click', () => {
      this.sacMode = 'survival';
      this.renderSacUniverseBars();
      this.renderSacGrid();
    });
    document.getElementById('btn-sac-creative')!.addEventListener('click', () => {
      this.sacMode = 'creative';
      this.renderSacUniverseBars();
      this.renderSacGrid();
    });
    this.sacSearch.addEventListener('input', () => this.renderSacGrid());
    this.craftSearch.addEventListener('input', () => this.renderCraftList());
  }

  // ============================================================================
  // Interactive Ponder Visual Manual (Organized by Universe)
  // ============================================================================
  private getVisiblePonderChapters(): PonderChapter[] {
    if (this.ponderUniverse === 'all') return this.ponderChapters;
    return this.ponderChapters.filter((ch) => ch.universe === this.ponderUniverse);
  }

  private renderPonderUniverseBar(): void {
    const row = document.getElementById('ponder-universes');
    if (!row) return;
    row.innerHTML = '';

    const allBtn = document.createElement('button');
    allBtn.className = `uni-chip${this.ponderUniverse === 'all' ? ' active' : ''}`;
    allBtn.textContent = 'Tous les Guides';
    allBtn.addEventListener('click', () => {
      this.ponderUniverse = 'all';
      this.renderPonderUniverseBar();
      this.renderPonderSidebar();
    });
    row.appendChild(allBtn);

    for (const u of UNIVERSES) {
      const btn = document.createElement('button');
      btn.className = `uni-chip${this.ponderUniverse === u.id ? ' active' : ''}`;
      btn.style.setProperty('--uni-accent', u.accent);
      btn.innerHTML = `<span class="uni-dot"></span>${u.shortLabel}`;
      btn.addEventListener('click', () => {
        this.ponderUniverse = u.id;
        const vis = this.getVisiblePonderChapters();
        if (vis.length > 0 && !vis.some((c) => c.id === this.activePonderId)) {
          this.activePonderId = vis[0].id;
        }
        this.renderPonderUniverseBar();
        this.renderPonderSidebar();
      });
      row.appendChild(btn);
    }
  }

  private renderPonderSidebar(): void {
    const sb = document.getElementById('ponder-chapters');
    if (!sb) return;
    sb.innerHTML = '';
    const list = this.getVisiblePonderChapters();
    if (list.length === 0) return;

    if (!list.some((c) => c.id === this.activePonderId)) {
      this.activePonderId = list[0].id;
    }

    for (const ch of list) {
      const btn = document.createElement('button');
      btn.className = `ponder-chap-btn${ch.id === this.activePonderId ? ' active' : ''}`;
      btn.textContent = ch.title;
      btn.addEventListener('click', () => {
        this.activePonderId = ch.id;
        this.renderPonderSidebar();
      });
      sb.appendChild(btn);
    }

    const active = list.find((c) => c.id === this.activePonderId) || list[0];
    const capEl = document.getElementById('ponder-caption');
    if (capEl) capEl.innerHTML = active.caption;
  }

  private startPonderLoop(): void {
    this.stopPonderLoop();
    const canvas = document.getElementById('ponder-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const start = performance.now();

    const loop = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const ch = this.ponderChapters.find((c) => c.id === this.activePonderId) || this.ponderChapters[0];
      ch.draw(ctx, canvas.width, canvas.height, t);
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
        id: 'vanilla_arch',
        universe: 'vanilla',
        title: 'Architecture & Dalles',
        caption:
          '<strong>Dalles, Escaliers & Murs de Fond :</strong> Utilisez le bouton <strong>↻ 0°/90°/180°/270°</strong> pour orienter vos dalles horizontales, verticales et escaliers avant de poser (prévisualisation verte = valide, rouge = bloqué). Basculez sur <strong>FOND</strong> pour poser des murs intérieurs !',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#141a24';
          ctx.fillRect(0, 0, w, h);
          const step = Math.floor(t * 1.4) % 4;
          // Stair + HSlab + VSlab showcase
          ctx.fillStyle = '#9e7242';
          ctx.fillRect(80, 150, 72, 36);
          ctx.fillRect(step % 2 === 0 ? 80 : 116, 114, 36, 36);
          ctx.fillStyle = '#7c8798';
          ctx.fillRect(215, step < 2 ? 150 : 114, 72, 36);
          ctx.fillStyle = '#b45c44';
          ctx.fillRect(step % 2 === 0 ? 350 : 386, 114, 36, 72);
          ctx.strokeStyle = '#54d17a';
          ctx.lineWidth = 2;
          ctx.strokeRect(80, 114, 72, 72);
          ctx.strokeRect(215, 114, 72, 72);
          ctx.strokeRect(350, 114, 72, 72);
          ctx.fillStyle = '#ffe5a3';
          ctx.font = '700 12px monospace';
          ctx.fillText(`Rotation ↻ ${step * 90}° — Prévisualisation Verte/Rouge`, 85, 226);
        },
      },
      {
        id: 'kinetic',
        universe: 'create',
        title: '1. RPM & Stress (SU)',
        caption:
          '<strong>Énergie Cinétique :</strong> Les générateurs (Roue à eau, Éolienne, Moteur à vapeur) produisent des <strong>RPM</strong> et une capacité en <strong>SU (Stress Units)</strong>. Activez l\'icône <strong>◉ (Overlay Réseaux)</strong> en haut pour afficher les badges RPM/SU, FE et Canaux directement au-dessus des blocs !',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#141a24';
          ctx.fillRect(0, 0, w, h);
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
          ctx.fillStyle = '#8b95a0';
          ctx.fillRect(130, 128, 175, 14);
          drawCog(ctx, 325, 135, 34, 8, t * 2.2, '#b5884c');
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
        universe: 'create',
        title: '2. Engrenages (×2 RPM)',
        caption:
          '<strong>Démultiplication :</strong> Connectez un <strong>Grand Engrenage</strong> à un <strong>Petit Engrenage</strong> pour <strong>doubler le RPM</strong> (et inverser le sens de rotation). Utile pour accélérer vos Presses, Mélangeurs et Tapis roulants !',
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
        universe: 'create',
        title: '3. Presse & Laiton',
        caption:
          '<strong>Transformation Automatisée :</strong> Placez une <strong>Presse Mécanique</strong> au-dessus d\'un <strong>Dépôt</strong> ou d\'un <strong>Tapis Roulant</strong> pour forger des <em>Plaques</em>. Placez un <strong>Mélangeur</strong> au-dessus d\'un <strong>Bassin</strong> chauffé par un <strong>Brûleur de Blaze</strong> pour fondre Cuivre + Zinc en <strong>Alliage de Laiton</strong>.',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#141a24';
          ctx.fillRect(0, 0, w, h);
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
        universe: 'aeronautics',
        title: 'Dirigeables Volants',
        caption:
          '<strong>Véhicules Assemblés Bloc par Bloc :</strong> Posez un <strong>Poste de Pilotage</strong>, reliez vos blocs avec la <strong>Super Glue (🧪)</strong>, ajoutez <strong>Ballons</strong> & <strong>Hélices</strong>, puis touchez le Poste avec la <strong>Clé (🔧)</strong> pour décoller ! En vol, utilisez <strong>+GAZ/−GAZ</strong>, <strong>⛏ FORAGE ON/OFF</strong> ou <strong>PONT</strong>.',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#1d324d';
          ctx.fillRect(0, 0, w, h);
          const bob = Math.sin(t * 2.5) * 10;
          const x = ((t * 55) % (w + 180)) - 90;
          const y = 128 + bob;
          ctx.fillStyle = '#e8d8b7';
          ctx.fillRect(x - 48, y - 54, 96, 34);
          ctx.fillStyle = '#b84237';
          ctx.fillRect(x - 32, y - 54, 14, 34);
          ctx.fillRect(x + 18, y - 54, 14, 34);
          ctx.fillStyle = '#8f5d2c';
          ctx.fillRect(x - 42, y - 6, 84, 22);
          ctx.fillStyle = '#d9a441';
          ctx.fillRect(x - 8, y - 22, 16, 16);
          ctx.fillStyle = '#dce4eb';
          const ph = 8 + Math.abs(Math.sin(t * 18)) * 18;
          ctx.fillRect(x - 52, y + 4 - ph * 0.5, 6, ph);
          ctx.fillStyle = '#cbd6e0';
          ctx.beginPath();
          ctx.moveTo(x + 42, y - 4);
          ctx.lineTo(x + 62, y + 5);
          ctx.lineTo(x + 42, y + 14);
          ctx.fill();
          ctx.fillStyle = '#ffe5a3';
          ctx.font = '700 12px monospace';
          ctx.fillText('Clé à molette (🔧) sur le Poste = DÉCOLLAGE !', 95, 245);
        },
      },
      {
        id: 'aeronautics',
        universe: 'aeronautics',
        title: 'Rovers & Tunneliers 3×3',
        caption:
          '<strong>Create: Aeronautics :</strong> Combinez l\'<strong>Assembleur Physique</strong>, des <strong>Pneus Tout-Terrain</strong>, la <strong>Levitite</strong> (anti-gravité) et une <strong>Tête de Tunnelier (Borehead)</strong> pour creuser des galeries 3×3 automatiquement !',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#1b2029';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#555b66';
          ctx.fillRect(0, 175, w, 95);
          const x = 110 + ((t * 48) % 270);
          ctx.fillStyle = '#242933';
          ctx.fillRect(0, 95, x + 55, 80);
          ctx.fillStyle = '#8f5d2c';
          ctx.fillRect(x - 45, 118, 90, 34);
          ctx.fillStyle = '#7952d9';
          ctx.fillRect(x - 10, 102, 20, 16);
          ctx.fillStyle = '#14171c';
          ctx.beginPath();
          ctx.arc(x - 28, 160, 15, 0, Math.PI * 2);
          ctx.arc(x + 28, 160, 15, 0, Math.PI * 2);
          ctx.fill();
          drawCog(ctx, x + 54, 136, 28, 10, t * 7, '#dce6f2');
          ctx.fillStyle = '#ffe3a3';
          ctx.font = '700 12px monospace';
          ctx.fillText('Rover Offroad + Tunnelier 3×3 (Borehead)', 110, 48);
        },
      },
      {
        id: 'mekanism',
        universe: 'mekanism',
        title: 'FE, Usines ×5 & Nucléaire',
        caption:
          '<strong>Mekanism :</strong> Produisez de l\'énergie <strong>FE/J</strong> (Solaire, Turbine, <strong>Fission</strong>, <strong>Fusion D+T</strong>), multipliez vos minerais jusqu\'à <strong>×5</strong> en usines parallèles (×9), synthétisez l\'<strong>Antimatière (SPS)</strong> et inspectez tout dans <strong>Atelier → Machine</strong> !',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#121822';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#39473d';
          ctx.fillRect(54, 72, 86, 110);
          const pulse = 0.6 + Math.sin(t * 5) * 0.4;
          ctx.fillStyle = `rgba(117, 255, 77, ${pulse.toFixed(2)})`;
          ctx.fillRect(72, 92, 50, 70);
          ctx.fillStyle = '#4ce067';
          ctx.fillRect(140, 122, 160, 10);
          const px = 145 + ((t * 110) % 150);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px, 120, 14, 14);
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
        id: 'ae2_spatial',
        universe: 'ae2',
        title: 'AE2 : Canaux & Spatial',
        caption:
          '<strong>Applied Energistics 2 :</strong> Trouvez les <strong>Météorites en Skystone</strong> (4 Presses AE2), activez/désactivez le <strong>Mode Canaux AE2</strong> dans le Menu (☰), lancez l\'<strong>Autocrafting CPU</strong> et capturez une salle d\'usine 11×7 dans une <strong>Cellule Spatiale</strong> !',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#121524';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#7852e6';
          ctx.fillRect(88, 60, 18, 130);
          ctx.fillRect(410, 60, 18, 130);
          const alpha = 0.16 + Math.abs(Math.sin(t * 2.5)) * 0.24;
          ctx.fillStyle = `rgba(128, 240, 255, ${alpha.toFixed(2)})`;
          ctx.fillRect(106, 68, 304, 114);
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
          ctx.fillText('Stockage AE2 + Pylônes Spatiaux (11×7)', 106, 38);
          ctx.fillStyle = '#ffe5a3';
          ctx.fillText('Bouton ⚡ latéral = Accès Grid & Spatial Sans-Fil !', 80, 232);
        },
      },
      {
        id: 'rs_grid',
        universe: 'rs',
        title: 'Refined Storage Sans-Fil',
        caption:
          '<strong>Refined Storage (RS) :</strong> Connectez un <strong>Controller</strong>, une <strong>Baie à Disques</strong> (1k..64k) et des <strong>Crafters Fer → Netherite</strong> sans aucune limite de canaux ! Utilisez le raccourci <strong>⚡</strong> à droite pour déposer ou retirer vos items même en plein vol.',
        draw: (ctx, w, h, t) => {
          ctx.fillStyle = '#111a26';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#1f2b3d';
          ctx.fillRect(105, 86, 64, 64);
          ctx.fillStyle = '#49c6e6';
          ctx.fillRect(122, 103, 30, 30);
          ctx.fillRect(169, 114, 170, 8);
          const wave = Math.sin(t * 6) * 8;
          ctx.fillStyle = '#1f2b3d';
          ctx.fillRect(339, 86, 64, 64);
          ctx.fillStyle = '#6cf0a8';
          ctx.fillRect(355, 102, 32, 32);
          ctx.strokeStyle = 'rgba(73,198,230,0.65)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(254, 118, 22 + Math.abs(wave), 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#b9f3ff';
          ctx.font = '700 12px monospace';
          ctx.fillText('Refined Storage : Grid Sans-Fil & Crafters Rapides', 84, 48);
          ctx.fillStyle = '#ffe5a3';
          ctx.fillText('0 Canal requis — Idéal pour les bases rapides !', 94, 226);
        },
      },
    ];
  }
}
