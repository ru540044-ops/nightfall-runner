// 捕らえた敵将の処遇: 切腹させるか、家臣にするか
import { RECRUIT_RICE, SEPPUKU } from '../core/config.js';
import { pay } from '../world/build.js';
import { giveOfficer } from './army.js';
export function decide(s, choice) {
  const c = s.captives[0];
  if (!c) return false;
  if (choice === 'seppuku') {
    s.renown += SEPPUKU.renown; s.res.gold += SEPPUKU.gold;
  } else if (choice === 'recruit') {
    if (!pay(s, { rice: RECRUIT_RICE })) return false;
    s.retainers.push({ name: c.name });
    const u = s.units.find((v) => !v.officer);
    if (u) giveOfficer(u, c.name);
  } else return false;
  s.captives.shift();
  return true;
}
