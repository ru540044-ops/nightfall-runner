// 超軽量 pub/sub。モジュール間の疎結合用（テストでは createBus() で独立インスタンスを作る）
export function createBus() {
  const map = new Map();
  return {
    on(name, fn) {
      if (!map.has(name)) map.set(name, new Set());
      map.get(name).add(fn);
      return () => map.get(name).delete(fn);
    },
    emit(name, data) {
      const set = map.get(name);
      if (set) for (const fn of [...set]) fn(data);
    },
  };
}
export const bus = createBus();
