import { game } from '../core/state.js';
import { bus } from '../core/events.js';
import { input } from '../input/input-state.js';

// 近くの操作物を探して prompt を更新し、ACT 入力で実行する。結果は bus イベントでストーリーへ通知する
export function createInteract(interactables) {
  return {
    update(p) {
      const near = interactables.nearest(p.x, p.y, p.z);
      const key = near ? near.id : null;
      if (key !== (game.prompt && game.prompt.id)) game.prompt = near;
      if (!input.take('act') || !near) return;
      if (near.kind === 'terminal') bus.emit('log:found', { id: near.log });
      else bus.emit('interact', { id: near.id, kind: near.kind });
      bus.emit('act', { kind: near.kind });
      interactables.refresh(); game.prompt = interactables.nearest(p.x, p.y, p.z);
    },
  };
}
