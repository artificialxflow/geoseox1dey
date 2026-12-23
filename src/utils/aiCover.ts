function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const PALETTES = [
  { bg1: '#1E1B4B', bg2: '#312E81', accent: '#14B8A6', soft: '#A5B4FC', grid: '#FFFFFF' },
  { bg1: '#0F172A', bg2: '#0F766E', accent: '#818CF8', soft: '#99F6E4', grid: '#FFFFFF' },
  { bg1: '#312E81', bg2: '#4F46E5', accent: '#2DD4BF', soft: '#E0E7FF', grid: '#FFFFFF' },
  { bg1: '#134E4A', bg2: '#1E293B', accent: '#A78BFA', soft: '#CCFBF1', grid: '#FFFFFF' },
  { bg1: '#1E293B', bg2: '#4338CA', accent: '#34D399', soft: '#C7D2FE', grid: '#FFFFFF' },
];

export function generateEditorialCoverDataUrl(
  promptOrTitle: string,
  subtitle = 'GeoSEOx',
  variantIndex?: number
): string {
  const cleanTitle = promptOrTitle.trim() || 'کاور محتوای بهینه برای گوگل و هوش مصنوعی';
  let hash = 0;
  for (let i = 0; i < cleanTitle.length; i += 1) {
    hash = (hash * 31 + cleanTitle.charCodeAt(i)) | 0;
  }
  const idx =
    variantIndex !== undefined
      ? Math.abs(variantIndex) % PALETTES.length
      : Math.abs(hash) % PALETTES.length;
  const p = PALETTES[idx];

  const displayTitle =
    cleanTitle.length > 42 ? `${cleanTitle.slice(0, 40)}...` : cleanTitle;
  const displaySub = subtitle.length > 28 ? `${subtitle.slice(0, 26)}...` : subtitle;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${p.bg1}"/>
      <stop offset="100%" stop-color="${p.bg2}"/>
    </linearGradient>
    <radialGradient id="r" cx="0.2" cy="0.25" r="0.65">
      <stop offset="0%" stop-color="${p.accent}" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="450" fill="url(#g)"/>
  <rect width="800" height="450" fill="url(#r)"/>
  <g stroke="${p.grid}" stroke-opacity="0.08" stroke-width="1">
    <line x1="0" y1="90" x2="800" y2="90"/>
    <line x1="0" y1="180" x2="800" y2="180"/>
    <line x1="0" y1="270" x2="800" y2="270"/>
    <line x1="0" y1="360" x2="800" y2="360"/>
    <line x1="160" y1="0" x2="160" y2="450"/>
    <line x1="320" y1="0" x2="320" y2="450"/>
    <line x1="480" y1="0" x2="480" y2="450"/>
    <line x1="640" y1="0" x2="640" y2="450"/>
  </g>
  <g fill="none" stroke="${p.accent}" stroke-opacity="0.4" stroke-width="2">
    <circle cx="150" cy="145" r="56"/>
    <circle cx="150" cy="145" r="96" stroke-opacity="0.2"/>
    <rect x="86" y="256" width="168" height="104" rx="18" fill="${p.grid}" fill-opacity="0.06" stroke="${p.soft}" stroke-opacity="0.25"/>
    <line x1="112" y1="292" x2="226" y2="292" stroke="${p.accent}" stroke-width="5" stroke-linecap="round"/>
    <line x1="112" y1="316" x2="196" y2="316" stroke="${p.soft}" stroke-opacity="0.6" stroke-width="4" stroke-linecap="round"/>
    <line x1="112" y1="336" x2="174" y2="336" stroke="${p.soft}" stroke-opacity="0.35" stroke-width="4" stroke-linecap="round"/>
  </g>
  <circle cx="150" cy="145" r="22" fill="${p.accent}" fill-opacity="0.9"/>
  <rect x="318" y="130" width="420" height="2" fill="${p.soft}" fill-opacity="0.3"/>
  <text x="738" y="106" text-anchor="end" font-family="Shabnam, Tahoma, sans-serif" font-size="19" font-weight="700" fill="${p.soft}">${escapeXml(displaySub)}</text>
  <text x="738" y="220" text-anchor="end" font-family="Shabnam, Tahoma, sans-serif" font-size="30" font-weight="700" fill="#FFFFFF">${escapeXml(displayTitle)}</text>
  <rect x="520" y="268" width="218" height="8" rx="4" fill="${p.accent}" fill-opacity="0.85"/>
  <rect x="420" y="294" width="318" height="6" rx="3" fill="#FFFFFF" fill-opacity="0.26"/>
  <rect x="560" y="316" width="178" height="6" rx="3" fill="#FFFFFF" fill-opacity="0.18"/>
  <text x="738" y="398" text-anchor="end" font-family="Tahoma, sans-serif" font-size="15" font-weight="700" fill="${p.soft}" fill-opacity="0.85">GeoSEOx · AI &amp; SEO Cover</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
