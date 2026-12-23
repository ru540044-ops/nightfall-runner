// お金の見せ方。財布は 1 つ（円で数える）。アメリカでは、ドルに直して見せる
export const RATE = 150;
export function money(yen, land) { return land?.money === 'usd' ? '$' + (Math.round((yen / RATE) * 100) / 100).toLocaleString('en-US', yen < RATE * 1000 && yen % RATE ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 }) : '¥' + Math.round(yen).toLocaleString('ja-JP'); }
