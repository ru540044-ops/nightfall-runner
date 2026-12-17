// CSV 出力。表計算ソフトで開いたときに式として実行されないよう、= + - @ で始まるセルの先頭に ' を付ける
const risky = /^[=+\-@\t\r]/;
export function cell(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (risky.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
// columns: [['見出し', row => 値], ...]
export function toCsv(columns, rows) {
  const head = columns.map(([h]) => cell(h)).join(',');
  const body = rows.map((r) => columns.map(([, f]) => cell(f(r))).join(','));
  return '\ufeff' + [head, ...body].join('\r\n') + '\r\n';   // 先頭の BOM で Excel でも文字化けしない
}
