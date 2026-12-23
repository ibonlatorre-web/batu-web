/* Iconos de línea, símbolo de BATU y dibujos de los lugares sin foto */
const ICONOS = {
  calendario: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>', mas: '<path d="M12 5v14M5 12h14"/>',
  corazon: '<path d="M12 20S4 15 4 9.300A4.200 4.200 0 0 1 12 7.500a4.200 4.200 0 0 1 8 1.800C20 15 12 20 12 20z"/>',
  casa: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  mapa: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  chat: '<path d="M4 18.500V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8z"/>',
  persona: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>',
  lupa: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  campana: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.500h4"/>',
  atras: '<path d="M15 5l-7 7 7 7"/>', sig: '<path d="M9 5l7 7-7 7"/>',
  marca: '<path d="M6 4h12v16l-6-4.500L6 20z"/>',
  camara: '<path d="M4 8h3.500L9 5.500h6L16.5 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  play: '<path d="M8 5.500v13l10.5-6.500z" fill="currentColor"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor"/>',
  ruta: '<path d="M20 4L4 11l7 2 2 7z"/>',
  cultura: '<path d="M4 9l8-5 8 5zM5 20h14M6.5 9.500V17M10.2 9.500V17M13.8 9.500V17M17.5 9.500V17"/>',
  educacion: '<path d="M2.5 9.500L12 5l9.5 4.500L12 14z"/><path d="M6.5 11.700V16c1.5 1.5 3.3 2.2 5.5 2.200s4-.7 5.5-2.200v-4.300M21.5 9.500V15"/>',
  tramites: '<path d="M6 3.500h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20z"/><path d="M14 3.500v4h4M9 12h6M9 15.500h6"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  mira: '<circle cx="12" cy="12" r="6"/><path d="M12 2.500V6M12 18v3.500M2.5 12H6M18 12h3.5"/>',
  check: '<path d="M5 12.500l4.5 4.500L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  enviar: '<path d="M12 19.500V5M5.5 11L12 4.5 18.5 11"/>',
  globo: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.500c2.5 2.5 3.7 5.3 3.7 8.500s-1.2 6-3.7 8.500c-2.5-2.5-3.7-5.3-3.7-8.500s1.2-6 3.7-8.500z"/>',
  letra: '<path d="M4 18L9 6l5 12M5.7 14h6.600M15.5 18l2.7-7 2.8 7M16.4 15.700h3.7"/>',
  voz: '<path d="M4 10v4h3.500L12 18V6L7.5 10zM15.5 9a4.5 4.5 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  flecha: '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>',
  papelera: '<path d="M5 7h14M10 4h4M7 7l1 13h8l1-13"/>', correo: '<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="M4 7l8 6 8-6"/>',
};
const ico = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n]}</svg>`;

const ARCO = 'M323.7 213.38c-16.16-29.27-30.54-71.83-71.05-71.83s-55.63 41.79-71.04 69.74l-81.86 148.52c-10.31 18.7-24.12 29.51-47.05 28.89-17.26-.47-35.17-6.59-43.79-20.17-8.98-14.15-12.78-34.09-3.71-50.27L153.29 54.3C172.83 19.49 213.12.68 249.71.02c36.71-.67 78.99 16.54 98.87 51.57l149.01 262.59c9.66 17.02 8.4 36.28-.51 51.69-8.88 15.35-26.26 22.33-44.35 22.82-25.2.68-38.82-11.92-50.09-32.32z';
const simbolo = (c = '') => `<svg class="${c}" viewBox="0 0 504.3 388.7" aria-hidden="true"><path d="${ARCO}"/><circle cx="251.7" cy="281.2" r="54.9"/></svg>`;

/* foto grande de un lugar, y la pequeña para listas y pines (img/lugares/) */
const imagen = (l, alt = '') => `<img src="img/lugares/${l.id}.webp" alt="${alt}" draggable="false">`;
const miniatura = l => `<img src="img/lugares/${l.id}-p.webp" alt="" draggable="false">`;
