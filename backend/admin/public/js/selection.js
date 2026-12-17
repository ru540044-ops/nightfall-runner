// 一括操作の選択状態（DOM に触らない）
export function createSelection(onChange = () => {}) {
  const set = new Set(), fire = () => onChange(set.size);
  return {
    toggle(id) { set.has(id) ? set.delete(id) : set.add(id); fire(); return set.has(id); },
    has: (id) => set.has(id), size: () => set.size, ids: () => [...set],
    setAll(ids) { for (const i of ids) set.add(i); fire(); },
    clear() { set.clear(); fire(); },
  };
}
