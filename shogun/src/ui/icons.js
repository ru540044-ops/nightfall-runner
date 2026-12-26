// 線の絵（SVG）。飾りなので読み上げない
const svg = (d, fill = 'none') => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${fill}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICON = {
  rice: svg('<path d="M12 21V9M12 13c-4 0-6-2-6-5 4 0 6 2 6 5zM12 13c4 0 6-2 6-5-4 0-6 2-6 5zM12 8c-2-1.600-2-4 0-6 2 2 2 4.400 0 6zM12 18c-3 0-5-1.500-5-4 3 0 5 1.500 5 4zM12 18c3 0 5-1.500 5-4-3 0-5 1.500-5 4z"/>'),
  wood: svg('<ellipse cx="6" cy="12" rx="2.500" ry="5"/><path d="M6 7h12c1.400 0 2.500 2.200 2.500 5s-1.100 5-2.500 5H6M11 10h5M10 14h7"/>'),
  stone: svg('<path d="M3 18l3-8 6-4 6 3 3 9zM6 10l5 3 7-4M11 13l-1 5"/>'),
  gold: svg('<ellipse cx="12" cy="12" rx="6.500" ry="9"/><path d="M9 8h6M9 12h6M9 16h6"/>'),
  build: svg('<path d="M3 21h18M5 21v-6h14v6M3 15l4-4h10l4 4M8 11V7h8v4M6 7l3-3h6l3 3M12 4V2"/>'),
  army: svg('<path d="M4 20L18 4M18 4l-4 .600M18 4l-.600 4M20 20L6 4M6 4l4 .600M6 4l.600 4"/>'),
  charge: svg('<path d="M4 6l7 6-7 6M12 6l7 6-7 6"/>'),
  home: svg('<path d="M4 12l8-7 8 7M7 10v9h10v-9M10 19v-5h4v5"/>'),
  shield: svg('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  pause: svg('<path d="M8 5v14M16 5v14"/>'), play: svg('<path d="M7 4l13 8-13 8z"/>'),
  help: svg('<path d="M9 9a3 3 0 1 1 4.500 2.600C12.500 12.300 12 13 12 14M12 17.500v.100"/><circle cx="12" cy="12" r="9.500"/>'),
  moat: svg('<path d="M3 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>'),
  camp: svg('<path d="M3 20L12 5l9 15zM12 5V2M12 12l-3 8M12 12l3 8"/>'),
};
export function icon(name, parent, cls = 'ico') {
  const s = document.createElement('span'); s.className = cls; s.innerHTML = ICON[name] || ''; parent.appendChild(s); return s;
}
