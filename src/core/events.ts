type Handler = (data: any) => void;

/** Tiny event bus. Quests (M8) listen to things like 'enemyKilled'. */
export class Events {
  private h = new Map<string, Handler[]>();
  on(name: string, fn: Handler) { (this.h.get(name) ?? this.h.set(name, []).get(name)!).push(fn); }
  emit(name: string, data?: unknown) { (this.h.get(name) ?? []).forEach((f) => f(data)); }
}
