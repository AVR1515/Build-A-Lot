// Iconos dibujados (SVG propios) que sustituyen a los emojis en toda la interfaz.
const K = '#2a1708';
const S = (b: string) => `<g stroke="${K}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${b}</g>`;
const star = (cx: number, cy: number, R: number, r: number, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / n, d = i % 2 ? r : R; return (cx + Math.cos(a) * d).toFixed(1) + ',' + (cy + Math.sin(a) * d).toFixed(1); }).join(' ');
const ICONS: Record<string, string> = {
  house: S('<path d="M4 11v10h16V11" fill="#f5e6b8"/><path d="M2 12 12 3l10 9z" fill="#d8452f"/><rect x="10" y="14" width="4" height="7" fill="#7a3b22"/><rect x="5.5" y="13" width="3" height="3" fill="#9fd4f0"/>'),
  town: S('<path d="M1.5 21V12l4-3.5 4 3.5v9z" fill="#f5e6b8"/><path d="M.5 12.5l5-4.5 5 4.5z" fill="#3a82d6"/><path d="M12.5 21V9l5-4.5 5 4.5v12z" fill="#fff1c4"/><path d="M11.5 9.5l6-5.5 6 5.5z" fill="#d8452f"/><rect x="15.5" y="15" width="4" height="6" fill="#7a3b22"/>'),
  bank: S('<path d="M2 9 12 3l10 6z" fill="#f7bd2a"/><rect x="4" y="10" width="2.6" height="8" fill="#fff1c4"/><rect x="10.7" y="10" width="2.6" height="8" fill="#fff1c4"/><rect x="17.4" y="10" width="2.6" height="8" fill="#fff1c4"/><rect x="2" y="18.5" width="20" height="3" fill="#d9d4c8"/>'),
  sun: S('<g stroke="#f2a91c" stroke-width="2"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></g><circle cx="12" cy="12" r="5.2" fill="#ffd23a"/>'),
  infinity: '<path d="M6.5 8.5c-3.5 0-3.5 7 0 7 3 0 7-7 11-7 3.5 0 3.5 7 0 7-4 0-8-7-11-7z" fill="none" stroke="#2a1708" stroke-width="5.4" stroke-linejoin="round"/><path d="M6.5 8.5c-3.5 0-3.5 7 0 7 3 0 7-7 11-7 3.5 0 3.5 7 0 7-4 0-8-7-11-7z" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>',
  palette: S('<path d="M12 3C6 3 2 7 2 12c0 5 4 8 8 8 2 0 2-1.5 1.5-2.5-.6-1.3.3-2.5 1.8-2.5H17c3 0 5-1.5 5-4.5C22 6 17.5 3 12 3z" fill="#f2c27a"/><circle cx="7" cy="11" r="1.6" fill="#e8553f"/><circle cx="10.5" cy="7" r="1.6" fill="#3a82d6"/><circle cx="15.5" cy="7.5" r="1.6" fill="#3aa24a"/><circle cx="18" cy="11.5" r="1.6" fill="#8a3ad6"/>'),
  tools: S('<path d="M4 20 15 9" stroke-width="3.4" stroke="#7a3b22"/><path d="M11 3.5 15 2l3 3-1.5 4-3-1-3-3z" fill="#9aa8b0"/><path d="M20 20 9 9" stroke-width="3.4" stroke="#a9a9ae"/><path d="M6 6l3 3 1.2-3.5L8.5 3z" fill="#e8553f"/>'),
  question: S('<circle cx="12" cy="12" r="10" fill="#3ac6b8"/><path d="M8.6 9.4c0-2 1.6-3.2 3.5-3.2s3.4 1.2 3.4 3c0 2.6-3.4 2.6-3.4 5" fill="none" stroke="#fff" stroke-width="2.6"/><circle cx="12.1" cy="17.8" r="1.5" fill="#fff" stroke="none"/>'),
  gear: S('<path d="M10 2h4l.7 3 2.2 1 2.6-1.6 2.8 2.8-1.6 2.6 1 2.2 3 .7v4l-3 .7-1 2.2 1.6 2.6-2.8 2.8-2.6-1.6-2.2 1-.7 3h-4l-.7-3-2.2-1-2.6 1.6L1.7 19.6l1.6-2.6-1-2.2-3-.7v-4l3-.7 1-2.2L1.7 4.6l2.8-2.8L7.1 3.4 9.3 2.4z" transform="translate(1.2 1.2) scale(.9)" fill="#9aa8b0"/><circle cx="12" cy="12" r="3.4" fill="#5e6b73"/>'),
  phone: S('<rect x="6" y="2" width="12" height="20" rx="3" fill="#3a82d6"/><rect x="8" y="5" width="8" height="12" rx="1" fill="#bfe3ff"/><path d="M12 7v6m-2.5-2.5L12 13l2.5-2.5" fill="none" stroke="#2a1708" stroke-width="1.8"/>'),
  trophy: S('<path d="M7 3h10v6a5 5 0 0 1-10 0z" fill="#ffd34a"/><path d="M7 5H3c0 4 1.5 5.5 4 6M17 5h4c0 4-1.5 5.5-4 6" fill="none"/><path d="M10.5 14h3v3h-3z" fill="#f2a91c"/><rect x="7.5" y="17" width="9" height="4" rx="1" fill="#e8a313"/>'),
  star: S(`<polygon points="${star(12, 12.5, 10, 4.4)}" fill="#ffd23a"/>`),
  starO: S(`<polygon points="${star(12, 12.5, 10, 4.4)}" fill="#fff6" stroke-width="1.4"/>`),
  lock: S('<path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" stroke-width="2.4"/><rect x="4.5" y="10.5" width="15" height="11" rx="2.5" fill="#f2b01a"/><circle cx="12" cy="15.5" r="1.8" fill="#2a1708"/><path d="M12 16v2.5" stroke-width="1.8"/>'),
  gift: S('<rect x="3" y="10" width="18" height="11" rx="1.5" fill="#e8553f"/><rect x="2" y="7" width="20" height="4.5" rx="1" fill="#ff7a62"/><path d="M12 7v14" stroke="#ffd34a" stroke-width="3.2"/><path d="M12 7C9 1 5 4 8 6.5zM12 7c3-6 7-3 4 -.5z" fill="#ffd34a"/>'),
  tag: S('<path d="M3 3h9l9 9-9 9-9-9z" fill="#f2c27a"/><circle cx="7.5" cy="7.5" r="1.8" fill="#fff"/>'),
  hammer: S('<path d="M5 21 14 12" stroke="#7a3b22" stroke-width="3.6"/><path d="M11 3h8l2 4-3 3-2-2-3 1-3-3z" fill="#9aa8b0"/>'),
  coin: S('<circle cx="12" cy="12" r="9.5" fill="#f7bd2a"/><circle cx="12" cy="12" r="6.4" fill="#ffe27a"/><path d="M12 7.5v9M14.4 9.4c-.6-.9-1.5-1.1-2.4-1.1-1.4 0-2.3.7-2.3 1.7 0 2.4 5 1.1 5 3.7 0 1-1 1.8-2.6 1.8-1.1 0-2-.4-2.5-1.2" fill="none" stroke="#8a5a08" stroke-width="1.5"/>'),
  wrench: S('<path d="M20 5.5a5 5 0 0 1-6.6 6L5 20l-2-2 8.5-8.4A5 5 0 0 1 17.5 3l-3 3 .5 3 3 .5z" fill="#c8cfd4"/>'),
  factory: S('<path d="M2 21V11l6 4v-4l6 4V6h3v9h2v6z" fill="#b0793c"/><rect x="4.5" y="17" width="2.5" height="2.5" fill="#ffe27a"/><rect x="10" y="17" width="2.5" height="2.5" fill="#ffe27a"/><rect x="15.5" y="17" width="2.5" height="2.5" fill="#ffe27a"/>'),
  target: S('<circle cx="12" cy="12" r="10" fill="#fff"/><circle cx="12" cy="12" r="7" fill="#e8553f"/><circle cx="12" cy="12" r="4.2" fill="#fff"/><circle cx="12" cy="12" r="2" fill="#e8553f"/>'),
  hand: S('<path d="M7 12V5.5a1.5 1.5 0 0 1 3 0V11m0-6.5a1.5 1.5 0 0 1 3 0V11m0-5a1.5 1.5 0 0 1 3 0v6l1.5-2a1.6 1.6 0 0 1 2.4 2L17 18a5 5 0 0 1-5 3H11a5 5 0 0 1-4-2l-3-4a1.6 1.6 0 0 1 2.5-2L7 14" fill="#ffd9a0"/>'),
  flame: S('<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 3-6 1 1 1 2 2 2 0-3-1-5 1-8z" fill="#ff8a2a"/><path d="M12 11c1 2 3 3 3 5.5a3 3 0 0 1-6 0c0-1.7 2-2.5 3-5.5z" fill="#ffe27a"/>'),
  magnifier: S('<circle cx="10" cy="10" r="6.5" fill="#d7f0ff"/><path d="m15 15 6.5 6.5" stroke-width="3.4" stroke="#7a3b22"/>'),
  burst: S(`<polygon points="${star(12, 12, 11, 6, 9)}" fill="#ffd23a"/><polygon points="${star(12, 12, 6.5, 3.6, 9)}" fill="#ff7a2a" stroke="none"/>`),
  moneybag: S('<path d="M9 3h6l-1.5 3h-3z" fill="#b0793c"/><path d="M9.5 6C4 10 3 14 3 16.5 3 20 7 22 12 22s9-2 9-5.5C21 14 20 10 14.5 6z" fill="#e0b24a"/><path d="M12 10v9M14.3 12c-.5-.8-1.3-1-2.3-1-1.3 0-2.1.6-2.1 1.5 0 2.2 4.6 1 4.6 3.3 0 .9-.9 1.6-2.4 1.6-1 0-1.9-.4-2.4-1.1" fill="none" stroke="#7a4c08" stroke-width="1.4"/>'),
  worker: S('<circle cx="12" cy="13.5" r="7.5" fill="#ffd9a0"/><path d="M4.5 12.5C4.5 7 8 4 12 4s7.5 3 7.5 8.5z" fill="#ffc21a"/><rect x="3.5" y="11.5" width="17" height="3" rx="1.5" fill="#f2a91c"/><rect x="10.5" y="2.5" width="3" height="4" rx="1" fill="#f2a91c"/><circle cx="9.3" cy="16" r="1" fill="#2a1708" stroke="none"/><circle cx="14.7" cy="16" r="1" fill="#2a1708" stroke="none"/><path d="M9.5 19c1.4 1 3.6 1 5 0" fill="none"/>'),
  log: S('<path d="M3 8h15a3 3 0 0 1 0 8H3z" fill="#b0793c"/><ellipse cx="3" cy="12" rx="2.4" ry="4" fill="#f0c88a"/><ellipse cx="3" cy="12" rx="1" ry="1.8" fill="none" stroke-width="1"/><path d="M8 10.5h8M8 13.5h6" stroke-width="1" fill="none"/>'),
  scroll: S('<path d="M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2z" fill="#fff1c4"/><path d="M6 4a2 2 0 0 0-2 2v2h3" fill="#e8c880"/><path d="M10 9h7M10 12h7M10 15h5" fill="none" stroke-width="1.2"/>'),
  pause: '<rect x="5" y="4" width="5" height="16" rx="1.5" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="1.5" fill="currentColor"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  fast: '<path d="M3 5v14l9-7zM12 5v14l9-7z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  stopwatch: S('<circle cx="12" cy="13.5" r="8" fill="#fff"/><path d="M9.5 2.5h5M12 2.5v3M18.5 6.5l1.6-1.6" fill="none" stroke-width="2"/><path d="M12 13.5V8.5M12 13.5l3.2 2" fill="none"/>'),
  check: S('<circle cx="12" cy="12" r="10" fill="#3aa24a"/><path d="m6.8 12.4 3.6 3.6 7-7.4" fill="none" stroke="#fff" stroke-width="3"/>'),
  box: S('<rect x="4" y="4" width="16" height="16" rx="3" fill="#fffbe9"/>'),
  boxc: S('<rect x="4" y="4" width="16" height="16" rx="3" fill="#8fe070"/><path d="m7.5 12.5 3 3 6-7" fill="none" stroke-width="2.4"/>'),
  truck: S('<path d="M2 7h12v10H2z" fill="#e8553f"/><path d="M14 10h4.5L22 13.5V17h-8z" fill="#ff8a6a"/><circle cx="7" cy="18" r="2.6" fill="#555"/><circle cx="17.5" cy="18" r="2.6" fill="#555"/>'),
  bath: S('<path d="M2 12h20v2a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6z" fill="#e8eef0"/><path d="M5 12V6a2.5 2.5 0 0 1 5 0" fill="none" stroke-width="2"/><path d="M6 20l-1 2M18 20l1 2" fill="none"/>'),
  window: S('<rect x="3" y="3" width="18" height="18" rx="2" fill="#9fd4f0"/><path d="M12 3v18M3 12h18" fill="none"/><path d="M5.5 8.5l3-2.5" stroke="#fff" fill="none"/>'),
  warn: S('<path d="M12 2.5 22.5 21h-21z" fill="#ffd23a"/><path d="M12 9v6" stroke-width="2.4" fill="none"/><circle cx="12" cy="17.8" r="1.3" fill="#2a1708" stroke="none"/>'),
  smile: S('<circle cx="12" cy="12" r="10" fill="#ffd23a"/><circle cx="8.6" cy="10" r="1.3" fill="#2a1708" stroke="none"/><circle cx="15.4" cy="10" r="1.3" fill="#2a1708" stroke="none"/><path d="M7.5 14c1.2 3 7.8 3 9 0" fill="none"/>'),
  sad: S('<circle cx="12" cy="12" r="10" fill="#ffd23a"/><circle cx="8.6" cy="10" r="1.3" fill="#2a1708" stroke="none"/><circle cx="15.4" cy="10" r="1.3" fill="#2a1708" stroke="none"/><path d="M7.5 17c1.2-3 7.8-3 9 0" fill="none"/>'),
  tree: S('<rect x="10.5" y="15" width="3" height="7" fill="#7a3b22"/><circle cx="12" cy="9" r="7" fill="#3fa83a"/><circle cx="9" cy="7.5" r="2.2" fill="#6bd05a" stroke="none"/>'),
  tulip: S('<path d="M12 22v-9" stroke="#2f8f33" stroke-width="2" fill="none"/><path d="M6 4c0 6 2 9 6 9s6-3 6-9l-3 2-3-3-3 3z" fill="#ff6aa0"/><path d="M12 18c-3 0-5-1-6-3 3 0 5 1 6 3z" fill="#5fcf52"/>'),
  landscape: S('<rect x="2" y="3" width="20" height="18" rx="2.5" fill="#9ad8ff"/><circle cx="17" cy="8" r="2.4" fill="#ffd23a" stroke="none"/><path d="M2 21l6-9 4 5 3-3 7 7z" fill="#3fa83a"/>'),
  leaf: S('<path d="M12 3c-4 0-8 4-8 8 0 3 3 3 5 2l-2 6h2l2-6c2 1 6 1 6-3 0-3-2-7-5-7z" fill="#f08a2a"/>'),
  snow: S('<g stroke="#5a8fd0" stroke-width="2.2"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7"/><path d="M9.5 3.8 12 6l2.5-2.2M9.5 20.2 12 18l2.5 2.2" stroke-width="1.6" fill="none"/></g>'),
  cactus: S('<path d="M9.5 22V6a2.5 2.5 0 0 1 5 0v16z" fill="#3fa83a"/><path d="M9.5 14H6.5a1.5 1.5 0 0 1-1.5-1.5V9.5M14.5 12h3a1.5 1.5 0 0 0 1.5-1.5V7" fill="none" stroke-width="3.4" stroke="#2a1708"/><path d="M9.5 14H6.5a1.5 1.5 0 0 1-1.5-1.5V9.5M14.5 12h3a1.5 1.5 0 0 0 1.5-1.5V7" fill="none" stroke-width="1.6" stroke="#3fa83a"/>'),
  palm: S('<path d="M12 22c0-5 .5-8 1.5-11" stroke-width="3" fill="none" stroke="#7a3b22"/><path d="M13.5 11C9 12 6 9 4 9c2-4 7-3 9.5 2zM13.5 11c0-5 4-6 7-5-1 4-4 5-7 5zM13.5 11c4 2 5 5 4 8-3-1-4-4-4-8zM13.5 11C10 13 8 16 9 19c3-1 4-4 4.5-8z" fill="#3fa83a"/>'),
  weights: S('<rect x="2" y="8" width="3.5" height="8" rx="1" fill="#6a6a72"/><rect x="18.5" y="8" width="3.5" height="8" rx="1" fill="#6a6a72"/><rect x="5.5" y="10" width="2.5" height="4" fill="#9aa8b0"/><rect x="16" y="10" width="2.5" height="4" fill="#9aa8b0"/><path d="M8 12h8" stroke-width="2.6" fill="none"/>'),
  dynamite: S('<rect x="6" y="8" width="7" height="14" rx="1.5" fill="#e8553f" transform="rotate(25 9.5 15)"/><rect x="10" y="7" width="7" height="14" rx="1.5" fill="#ff6a50" transform="rotate(25 13.5 14)"/><path d="M17 4c1-1 2-1 3 0" fill="none" stroke-width="1.8"/><circle cx="20.5" cy="4" r="1.6" fill="#ffd23a" stroke="none"/>'),
  bill: S('<rect x="2" y="6" width="20" height="12" rx="2" fill="#7fd05a"/><circle cx="12" cy="12" r="3.2" fill="#cdf3b4"/><path d="M5.5 9v0M18.5 15v0" stroke-width="2.4"/>'),
  bolt: S('<path d="M14 2 5 13.5h6L9.5 22 19 9.5h-6z" fill="#ffd23a"/>'),
  shower: S('<path d="M4 20V8a4 4 0 0 1 8 0" fill="none" stroke-width="2.4"/><path d="M10 9h10l-1.5 4h-7z" fill="#9aa8b0"/><path d="M12 16v2M15 16v3M18 16v2" stroke="#3a82d6" stroke-width="1.8" fill="none"/>'),
  bulb: S('<path d="M12 2.5a6.5 6.5 0 0 0-4 11.6c.7.6 1 1.3 1 2.4h6c0-1.1.3-1.8 1-2.4A6.5 6.5 0 0 0 12 2.5z" fill="#ffe27a"/><rect x="9" y="17.5" width="6" height="3" rx="1" fill="#9aa8b0"/>'),
  clip: S('<rect x="4" y="4" width="16" height="18" rx="2" fill="#f0c88a"/><rect x="8" y="2" width="8" height="4" rx="1.5" fill="#9aa8b0"/><path d="M8 11h8M8 15h8" fill="none"/>'),
  inbox: S('<path d="M3 13l3-8h12l3 8v7H3z" fill="#9fd4f0"/><path d="M3 13h5l1.5 3h5L16 13h5" fill="none"/><path d="M12 3.5v6m-2.5-2.5L12 9.5 14.5 7" fill="none" stroke-width="1.8"/>'),
  mail: S('<rect x="2.5" y="5" width="19" height="14" rx="2" fill="#fff8dc"/><path d="m3 6.5 9 7 9-7" fill="none"/>'),
  ribbon: S('<circle cx="12" cy="9" r="6.5" fill="#ffd23a"/><circle cx="12" cy="9" r="3.5" fill="#f2a91c"/><path d="M8 14 6 22l6-3 6 3-2-8" fill="#e8553f"/>'),
  ruin: S('<path d="M3 21V10l6-4v15zM9 21V12l5 2 3-3 4 3v7z" fill="#b9a58a"/><path d="M4 14l4 2M15 16l3 2" fill="none"/>'),
  cloud: S('<path d="M7 17a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5 4 4 0 0 1 17.5 17z" fill="#cfe6ff"/><path d="M8 20l-1 2M12 20l-1 2M16 20l-1 2" stroke="#3a82d6" stroke-width="1.8" fill="none"/>'),
  fort: S('<path d="M2 21V8h4v3h3V8h6v3h3V8h4v13z" fill="#d9d4c8"/><path d="M9 21v-5a3 3 0 0 1 6 0v5z" fill="#7a3b22"/>'),
  hammerX: S('<path d="M5 21 14 12" stroke="#7a3b22" stroke-width="3.6"/><path d="M11 3h8l2 4-3 3-2-2-3 1-3-3z" fill="#9aa8b0"/>'),
};
const MAP: Record<string, string> = {
  '🏠': 'house', '🏘': 'town', '🏛': 'bank', '☀': 'sun', '♾': 'infinity', '🎨': 'palette', '🛠': 'tools', '❓': 'question', '⚙': 'gear', '📲': 'phone', '🏆': 'trophy', '⭐': 'star',
  '🔒': 'lock', '🎁': 'gift', '🏷': 'tag', '🔨': 'hammer', '🪙': 'coin', '🔧': 'wrench', '🏭': 'factory', '🎯': 'target', '🖐': 'hand', '🔥': 'flame', '🕵': 'magnifier', '🔍': 'magnifier', '💥': 'burst',
  '💰': 'moneybag', '👷': 'worker', '🪵': 'log', '📜': 'scroll', '⏸': 'pause', '▶': 'play', '⏩': 'fast', '⏱': 'stopwatch', '✅': 'check', '✔': 'check', '☑': 'boxc', '☐': 'box', '⬜': 'box',
  '🚚': 'truck', '🛁': 'bath', '🪟': 'window', '⚠': 'warn', '🙂': 'smile', '🙁': 'sad', '🌳': 'tree', '🌷': 'tulip', '🏞': 'landscape', '🍂': 'leaf', '❄': 'snow', '🌵': 'cactus', '🌴': 'palm',
  '🏋': 'weights', '🧨': 'dynamite', '💵': 'bill', '⚡': 'bolt', '🚿': 'shower', '💡': 'bulb', '📋': 'clip', '📥': 'inbox', '✉': 'mail', '🎀': 'ribbon', '🏚': 'ruin', '🪓': 'hammer', '🧹': 'hammer', '📢': 'bolt', '📈': 'bill', '🚑': 'warn', '🚓': 'warn', '🌧': 'cloud', '⬆': 'inbox', '⬇': 'inbox',
};
export const iconSvg = (name: string, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] ?? ''}</svg>`;
const strip = (s: string) => s.replace(/\uFE0F/g, '');
const RE = new RegExp('(' + Object.keys(MAP).map(k => k).join('|') + ')\\uFE0F?', 'gu');
const FAST = new RegExp('[' + Object.keys(MAP).join('') + ']', 'u');
export const iconOfEmoji = (e: string) => MAP[strip(e)];
const IMGS = new Map<string, HTMLImageElement>();
/** Imagen cacheada de un icono para pintarlo en el lienzo. */
export function iconImg(nameOrEmoji: string): HTMLImageElement | null {
  const name = ICONS[nameOrEmoji] ? nameOrEmoji : MAP[strip(nameOrEmoji)]; if (!name) return null;
  let im = IMGS.get(name);
  if (!im) { im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96">${ICONS[name]}</svg>`); IMGS.set(name, im); }
  return im.complete && im.naturalWidth ? im : null;
}
/** Sustituye los emojis de los nodos de texto de un elemento por iconos SVG. */
export function iconize(root: Node) {
  const walk = (n: Node) => {
    if (n.nodeType === 3) {
      const t = n.nodeValue ?? ''; if (!FAST.test(t)) return;
      const frag = document.createDocumentFragment(); let last = 0; RE.lastIndex = 0; let m: RegExpExecArray | null;
      while ((m = RE.exec(t))) { if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index))); const name = MAP[strip(m[1])]; const sp = document.createElement('span'); sp.className = 'ico'; sp.innerHTML = iconSvg(name); frag.appendChild(sp); last = m.index + m[0].length; }
      if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
      n.parentNode?.replaceChild(frag, n);
    } else if (n.nodeType === 1) { const e = n as HTMLElement; if (e.tagName === 'SCRIPT' || e.tagName === 'STYLE' || e.tagName === 'CANVAS' || e.tagName === 'SVG' || e.tagName === 'svg' || e.id === 'diag') return; for (const c of Array.from(e.childNodes)) walk(c); }
  };
  walk(root);
}
export function startIconize() {
  const mo = new MutationObserver(recs => { for (const r of recs) { if (r.type === 'characterData') iconize(r.target); else r.addedNodes.forEach(n => iconize(n)); } });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  iconize(document.body);
}
