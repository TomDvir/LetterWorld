/** In VR the page's normal menus (talking, shop, pause, travel, trade...) cannot be seen. This copies whatever menu is open onto a canvas that
 *  hangs in the air, and a click on a drawn button clicks the real button. */

export interface PanelItem { kind: 'text' | 'button'; text: string; el?: HTMLElement; disabled?: boolean; big?: boolean }

const visible = (e: HTMLElement) => { const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden'; };
const BLOCK = new Set(['DIV', 'P', 'H1', 'H2', 'H3', 'LI', 'TR', 'SECTION', 'BR']);

/** The menu that is open right now (or null). */
export function findOverlay(doc: Document = document): HTMLElement | null {
  const open = (e: HTMLElement | null) => !!e && e.style.display !== 'none' && e.style.display !== '';
  const screens = Array.from(doc.querySelectorAll<HTMLElement>('.screen')).filter((e) => e.style.display === 'flex');
  const top = screens.find((e) => e.id === 'trade') ?? screens.find((e) => e.id === 'onlinepanel') ?? screens[screens.length - 1];
  if (top) return top;
  return [doc.getElementById('shop'), doc.getElementById('inventory'), doc.getElementById('dialogue')].find((e) => open(e)) ?? null;
}

/** Texts and buttons of a menu, in the order they are on the page. */
export function extractItems(root: HTMLElement): PanelItem[] {
  const items: PanelItem[] = [];
  let para = '';
  const flush = () => { const t = para.replace(/\s+/g, ' ').trim(); if (t) items.push({ kind: 'text', text: t, big: items.length === 0 && t.length < 40 }); para = ''; };
  const walk = (n: Node) => {
    if (n.nodeType === 3) { para += n.textContent ?? ''; return; }
    if (n.nodeType !== 1) return;
    const e = n as HTMLElement;
    if (e.tagName === 'STYLE' || e.tagName === 'SCRIPT' || e.tagName === 'INPUT' || e.tagName === 'CANVAS') return;
    if (!visible(e)) return;
    if (e.tagName === 'BUTTON') { flush(); items.push({ kind: 'button', text: (e.textContent ?? '').replace(/\s+/g, ' ').trim() || 'OK', el: e, disabled: (e as HTMLButtonElement).disabled || e.classList.contains('off') }); return; }
    const block = BLOCK.has(e.tagName);
    if (block) flush();
    e.childNodes.forEach(walk);
    if (block) flush();
  };
  walk(root); flush();
  return items;
}

export const PANEL_W = 1024, PANEL_H = 768;
const PAD = 36, ROW_H = 70, GAP = 12;

export interface Laid { item: PanelItem; y: number; h: number; lines?: string[] }

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const words = text.split(' '), lines: string[] = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > width && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines;
}

/** Works out where everything goes (top to bottom). Returns the items and the total height. */
export function layout(ctx: CanvasRenderingContext2D, items: PanelItem[]): { rows: Laid[]; total: number } {
  const rows: Laid[] = []; let y = PAD;
  for (const item of items) {
    if (item.kind === 'text') {
      ctx.font = item.big ? '800 44px system-ui, sans-serif' : '600 30px system-ui, sans-serif';
      const lines = wrap(ctx, item.text, PANEL_W - PAD * 2), h = lines.length * (item.big ? 54 : 40) + 6;
      rows.push({ item, y, h, lines }); y += h + GAP;
    } else { rows.push({ item, y, h: ROW_H }); y += ROW_H + GAP; }
  }
  return { rows, total: y + PAD };
}

/** Draws the menu. Returns the rectangles of the buttons (in canvas pixels) for pointing at them. */
export function draw(ctx: CanvasRenderingContext2D, items: PanelItem[], scroll: number, hover: PanelItem | null): { rect: { x: number; y: number; w: number; h: number }; item: PanelItem }[] {
  ctx.clearRect(0, 0, PANEL_W, PANEL_H);
  ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = '#1f2433'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.roundRect(5, 5, PANEL_W - 10, PANEL_H - 10, 36); ctx.fill(); ctx.stroke();
  const { rows } = layout(ctx, items), hits: { rect: { x: number; y: number; w: number; h: number }; item: PanelItem }[] = [];
  ctx.save(); ctx.beginPath(); ctx.rect(20, 20, PANEL_W - 40, PANEL_H - 40); ctx.clip();
  ctx.textBaseline = 'middle';
  for (const r of rows) {
    const y = r.y - scroll;
    if (y > PANEL_H || y + r.h < 0) continue;
    if (r.item.kind === 'text') {
      ctx.fillStyle = '#1f2433'; ctx.font = r.item.big ? '800 44px system-ui, sans-serif' : '600 30px system-ui, sans-serif'; ctx.textAlign = 'left';
      r.lines!.forEach((l, i) => ctx.fillText(l, PAD, y + (r.item.big ? 27 : 20) + i * (r.item.big ? 54 : 40)));
    } else {
      const rect = { x: PAD, y, w: PANEL_W - PAD * 2, h: r.h }, on = hover === r.item && !r.item.disabled;
      ctx.fillStyle = r.item.disabled ? '#e3dcc9' : on ? '#ffd966' : '#f5b81b'; ctx.strokeStyle = on ? '#2f6fed' : '#1f2433'; ctx.lineWidth = on ? 8 : 5;
      ctx.beginPath(); ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = r.item.disabled ? '#7b7566' : '#1f2433'; ctx.font = '800 32px system-ui, sans-serif'; ctx.textAlign = 'center';
      let t = r.item.text; while (ctx.measureText(t).width > rect.w - 30 && t.length > 4) t = t.slice(0, -2);
      ctx.fillText(t === r.item.text ? t : t + '…', rect.x + rect.w / 2, rect.y + rect.h / 2 + 2);
      hits.push({ rect, item: r.item });
    }
  }
  ctx.restore();
  return hits;
}

/** The button under a point of the canvas, if any. */
export function pick(hits: { rect: { x: number; y: number; w: number; h: number }; item: PanelItem }[], px: number, py: number): PanelItem | null {
  for (const h of hits) if (px >= h.rect.x && px <= h.rect.x + h.rect.w && py >= h.rect.y && py <= h.rect.y + h.rect.h) return h.item;
  return null;
}

/** How far the list can scroll. */
export function maxScroll(ctx: CanvasRenderingContext2D, items: PanelItem[]) { return Math.max(0, layout(ctx, items).total - PANEL_H); }
