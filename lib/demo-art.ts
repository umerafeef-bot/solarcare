/** Clearly-labelled demo illustrations used only for the seeded demo account. */
export function demoPhotoSvg(phase: 'before' | 'after', stamp: string): Buffer {
  const clean = phase === 'after';
  const dustOpacity = clean ? 0 : 0.62;
  const cells = Array.from({ length: 6 }, (_, col) =>
    Array.from({ length: 4 }, (_, row) => {
      const x = 150 + col * 112;
      const y = 230 + row * 55 + col * -9;
      return `<rect x="${x}" y="${y}" width="102" height="47" rx="3" fill="${clean ? '#1E5FA8' : '#5B5348'}" stroke="#DDE7E2" stroke-width="3"/>`;
    }).join(''),
  ).join('');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600" role="img" aria-label="Demo illustration: ${phase} panel clean">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${clean ? '#DDF3E7' : '#E9E1D2'}"/>
      <stop offset="1" stop-color="${clean ? '#F8FBF9' : '#F4EEE3'}"/>
    </linearGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="${clean ? '0.55' : '0'}"/>
      <stop offset="0.5" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="1" stop-color="#7FD1A0" stop-opacity="${clean ? '0.35' : '0'}"/>
    </linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="10"/></filter>
  </defs>
  <rect width="960" height="600" fill="url(#sky)"/>
  <circle cx="790" cy="110" r="58" fill="${clean ? '#FFE08A' : '#E3C28A'}" opacity="0.9"/>
  <g opacity="0.35" fill="#8FA99A">
    <rect x="50" y="300" width="70" height="180"/>
    <rect x="132" y="250" width="52" height="230"/>
    <rect x="820" y="280" width="86" height="200"/>
  </g>
  <rect x="840" y="170" width="18" height="260" fill="#B9826B" opacity="0.55"/>
  <path d="M0 440 L960 390 L960 600 L0 600 Z" fill="#31453A"/>
  <path d="M0 440 L960 390 L960 420 L0 472 Z" fill="#486052"/>
  <g transform="skewY(-3.5)">
    ${cells}
  </g>
  <rect x="140" y="222" width="684" height="238" rx="10" fill="none" stroke="#D7E2DC" stroke-width="8" transform="skewY(-3.5)" opacity="0.85"/>
  <rect x="140" y="222" width="684" height="238" rx="10" fill="url(#shine)" transform="skewY(-3.5)"/>
  <g opacity="${dustOpacity}" fill="#B99462">
    <ellipse cx="300" cy="300" rx="180" ry="48" filter="url(#soft)"/>
    <ellipse cx="610" cy="370" rx="230" ry="58" filter="url(#soft)"/>
    <ellipse cx="500" cy="260" rx="140" ry="34" filter="url(#soft)"/>
    ${Array.from({ length: 40 }, (_, i) => {
      const x = 170 + ((i * 97) % 640);
      const y = 250 + ((i * 53) % 200);
      const r = 2 + (i % 5);
      return `<circle cx="${x}" cy="${y}" r="${r}" opacity="0.55"/>`;
    }).join('')}
  </g>
  <g opacity="${clean ? '0.75' : '0'}">
    <path d="M500 430 C560 470 690 470 760 400" stroke="#7FD1A0" stroke-width="8" fill="none" stroke-linecap="round" opacity="0.7"/>
    <circle cx="340" cy="330" r="7" fill="#ffffff"/>
    <circle cx="420" cy="290" r="4" fill="#ffffff"/>
    <circle cx="630" cy="330" r="6" fill="#ffffff"/>
  </g>
  <rect x="0" y="520" width="960" height="80" fill="#0F4C2E" opacity="0.92"/>
  <text x="32" y="553" font-family="Arial, Helvetica, sans-serif" font-size="21" fill="#ffffff" font-weight="700">SolarCare · ${clean ? 'AFTER' : 'BEFORE'} (demo illustration)</text>
  <text x="32" y="581" font-family="Arial, Helvetica, sans-serif" font-size="16" fill="#BFE8D1">Not a customer photograph · ${stamp}</text>
</svg>`;
  return Buffer.from(svg, 'utf8');
}
