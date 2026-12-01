/** The three robot factories of the Land of Z and their big red reset buttons (pure rules). */
export type RebootResult = 'ok' | 'guard' | 'done' | 'locked';

/** How close the hero must be to a button to press it (E). */
export const BUTTON_RADIUS = 3;

export class Factories {
  rebooted: boolean[] = [false, false, false];
  /** The quest may keep the buttons locked until it needs them (set by the Robot rebellion quest). Open for now. */
  unlocked = true;

  get count() { return this.rebooted.filter(Boolean).length; }
  get all() { return this.count === 3; }

  /** Press the button of factory `i`. The guard robot must be beaten first. */
  press(i: number, guardDown: boolean): RebootResult {
    if (this.rebooted[i]) return 'done';
    if (!this.unlocked) return 'locked';
    if (!guardDown) return 'guard';
    this.rebooted[i] = true;
    return 'ok';
  }

  load(list: unknown) { this.rebooted = [0, 1, 2].map((i) => Array.isArray(list) && list[i] === true); }
}
