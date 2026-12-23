import { SLOTS, letterColor, type Equipment, type Slot } from '../hero/equipment';
import { WEAPON_IDS, weaponInfo, type Weapons, type WeaponId } from '../combat/weapons';

const SLOT_NAMES: Record<Slot, string> = {
  belly: 'Belly', head: 'Head', leftArm: 'Left arm', rightArm: 'Right arm', leftLeg: 'Left leg', rightLeg: 'Right leg',
};
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/** Inventory and equipment screen (key I). */
export class InventoryUI {
  el = document.createElement('div');
  private selected: Slot | null = null;

  constructor(private eq: Equipment, private weapons: Weapons, private onChange: () => void, private onWeapon: () => void) {
    this.el.id = 'inventory';
    this.el.style.cssText = 'position:fixed;inset:0;display:none;place-items:center;background:#1f243366;z-index:10;font-family:system-ui,sans-serif';
    document.body.appendChild(this.el);
    this.render();
  }

  get open() { return this.el.style.display !== 'none'; }
  setOpen(v: boolean) {
    this.el.style.display = v ? 'grid' : 'none';
    if (v) { document.exitPointerLock?.(); this.render(); }
  }
  toggle() { this.setOpen(!this.open); }

  render() {
    const eq = this.eq;
    const slotBtn = (s: Slot) => {
      const l = eq.slots[s];
      return `<button class="slot${this.selected === s ? ' sel' : ''}" data-slot="${s}">
        <span class="sn">${SLOT_NAMES[s]}</span>
        <span class="sl" style="color:${l ? hex(letterColor(l)) : '#8c93a8'}">${l ?? '–'}</span></button>`;
    };
    const owned = [...eq.owned].sort();
    this.el.innerHTML = `
      <style>
        #inventory .box{background:#fffdf6;border-radius:20px;padding:20px 24px;width:min(640px,92vw);max-height:90vh;overflow:auto;color:#1f2433;box-shadow:0 10px 40px #0005}
        #inventory h2{margin:0 0 4px;font-size:24px} #inventory p{margin:0 0 12px;color:#5b6275;font-size:14px}
        #inventory .row{display:flex;gap:20px;flex-wrap:wrap}
        #inventory .col{flex:1;min-width:220px}
        #inventory .slots{display:grid;grid-template-columns:1fr 1fr;gap:8px}
        #inventory button{font:inherit;cursor:pointer;border:2px solid #e3dcc9;background:#fff;border-radius:12px;padding:6px 10px;color:#1f2433}
        #inventory button.sel{border-color:#2f6fed;background:#e8f0ff}
        #inventory button:focus-visible{outline:3px solid #f5b81b}
        #inventory .slot{display:flex;justify-content:space-between;align-items:center}
        #inventory .sl{font-size:30px;font-family:'Lilita One',system-ui,sans-serif;font-weight:400;-webkit-text-stroke:3px #1f2433;paint-order:stroke fill}
        #inventory .sn{font-size:13px}
        #inventory .letters{display:flex;flex-wrap:wrap;gap:8px}
        #inventory .lt{font-size:32px;font-family:'Lilita One',system-ui,sans-serif;font-weight:400;-webkit-text-stroke:3px #1f2433;paint-order:stroke fill;width:52px;height:52px;padding:0}
        #inventory .hint{font-size:13px;color:#5b6275;margin-top:10px}
      </style>
      <div class="box" role="dialog" aria-label="Inventory">
        <button id="inv-close" style="float:right;font-weight:800">✕ Close</button>
        <h2>Your letters</h2>
        <p>Pick a body part, then pick a letter to wear. Only worn letters give their power.</p>
        <div class="row">
          <div class="col"><div class="slots">${SLOTS.map(slotBtn).join('')}</div>
            <button id="inv-remove" style="margin-top:8px">Take off selected part</button></div>
          <div class="col"><b style="font-size:14px">Letters you own</b>
            <div class="letters" style="margin-top:6px">${owned.length ? owned.map((l) => `<button class="lt" data-letter="${l}" style="color:${hex(letterColor(l))}">${l}</button>`).join('') : '<span style="color:#5b6275;font-size:14px">None yet. Finish a land\'s storyline to win its letter.</span>'}</div></div>
        </div>
        <div style="margin-top:14px"><b style="font-size:14px">Weapons</b>
          <div class="letters" style="margin-top:6px">${WEAPON_IDS.filter((w) => this.weapons.owned.has(w)).map((w) => `<button class="wp${this.weapons.held === w ? ' sel' : ''}" data-weapon="${w}" style="font-size:13px;font-weight:700;padding:6px 10px">${weaponInfo(w).name}<br><span style="font-weight:400;color:#5b6275">${weaponInfo(w).damage} dmg</span></button>`).join('')}</div></div>
        <div class="hint">Press I to close. Your belly letter is fixed.</div>
      </div>`;
    this.el.querySelectorAll<HTMLButtonElement>('[data-slot]').forEach((b) =>
      b.addEventListener('click', () => { this.selected = b.dataset.slot as Slot; this.render(); }));
    this.el.querySelectorAll<HTMLButtonElement>('[data-letter]').forEach((b) =>
      b.addEventListener('click', () => {
        if (this.selected && eq.equip(this.selected, b.dataset.letter!)) { this.onChange(); this.render(); }
      }));
    this.el.querySelectorAll<HTMLButtonElement>('[data-weapon]').forEach((b) =>
      b.addEventListener('click', () => { if (this.weapons.hold(b.dataset.weapon as WeaponId)) { this.onWeapon(); this.render(); } }));
    this.el.querySelector<HTMLButtonElement>('#inv-close')!.addEventListener('click', () => this.setOpen(false));
    this.el.querySelector<HTMLButtonElement>('#inv-remove')!.addEventListener('click', () => {
      if (this.selected && eq.unequip(this.selected)) { this.onChange(); this.render(); }
    });
  }
}
