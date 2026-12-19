const paths = {
  layers: 'M2 7 12 2l10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 12h8 M8 16h6',
  building: 'M3 21h18 M5 21V4a1 1 0 0 1 1-1h9v18 M15 9h4v12 M9 7h2 M9 11h2 M9 15h2 M9 21v-2h2v2',
  down: 'm6 9 6 6 6-6',
  copy: 'M8 10a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2z M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1',
  sliders: 'M3 7h3m4 0h11 M3 17h11m4 0h3 M6 7a2 2 0 1 1 4 0 2 2 0 1 1-4 0 M14 17a2 2 0 1 1 4 0 2 2 0 1 1-4 0',
  close: 'M6 6l12 12 M6 18 18 6',
  download: 'M12 3v12m-5-5 5 5 5-5 M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  check: 'm5 12 4.5 4.5L19 7',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2',
  right: 'm9 6 6 6-6 6',
}

export function icon(name) {
  return `<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor"
    fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true"><path d="${paths[name]}"/></svg>`
}
