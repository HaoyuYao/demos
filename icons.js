const art = {
  sidebar:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  layers:'<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 4 2.2c-1.2.7-1.5 1.2-1.5 2.4M12 17h.01"/>',
  panels:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M9 4v16m6-16v16"/>',
  film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4"/>',
  box:'<path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10m-5-17 9 5"/>',
  activity:'<path d="M2 12h5l3-8 4.5 16 3-8H22"/>',
  expand:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  collapse:'<path d="M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5"/>',
  play:'<path fill="currentColor" stroke="none" d="M6.8 3.9a.8.8 0 0 1 1.2-.7l12.2 8a.9.9 0 0 1 0 1.6l-12.2 8a.8.8 0 0 1-1.2-.7z"/>',
  pause:'<path fill="currentColor" stroke="none" d="M6 4h4v16H6zm8 0h4v16h-4z"/>',
  rewind:'<path d="M5 5v14m13-14L8 12l10 7z"/>',
  focus:'<path d="M8 3H4v4m12-4h4v4M4 17v4h4m12-4v4h-4"/><circle cx="12" cy="12" r="3"/>',
  reset:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  sliders:'<path d="M4 6h6m4 0h6M4 12h10m4 0h2M4 18h2m4 0h10"/><circle cx="12" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  pointer:'<path d="m4 3 6.2 17L13 13l7-2.8z"/>',
  move:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3"/>',
  rotate:'<path d="M4 12a8 8 0 1 0 8-8m-3 3 3-3-3-3"/><path d="M7 12h5v5"/>',
  inspect:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/><path d="m7 9 5-3 5 3v6l-5 3-5-3zM7 9l5 3 5-3m-5 3v6"/>',
  close:'<path d="m6 6 12 12m0-12L6 18"/>'
};
export function icon(name){return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+(art[name]||'')+'</svg>';}
export function initIcons(){for(const i of document.querySelectorAll('[data-icon]'))i.outerHTML=icon(i.dataset.icon);}
