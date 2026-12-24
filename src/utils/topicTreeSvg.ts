import type { TopicFolder, TopicItem } from '@/types';
import { toPersianDigits } from '@/utils/format';

export interface TopicTreeExportResult {
  svgText: string;
  width: number;
  height: number;
}

const FONT_STACK = 'Shabnam, Vazirmatn, Tahoma, Arial, sans-serif';

function getExportStatusMeta(item?: TopicItem): {
  label: string;
  exportBg: string;
  exportText: string;
  badgeW: number;
} {
  if (!item) {
    return { label: 'نیاز به بازبینی', exportBg: '#FEF3C7', exportText: '#92400E', badgeW: 94 };
  }
  if (item.status === 'published') {
    return { label: 'آماده', exportBg: '#D1FAE5', exportText: '#065F46', badgeW: 62 };
  }
  if (item.promptPack?.approved) {
    return { label: 'تأییدشده', exportBg: '#ECFDF5', exportText: '#059669', badgeW: 74 };
  }
  return { label: 'نیاز به بازبینی', exportBg: '#FEF3C7', exportText: '#92400E', badgeW: 94 };
}

function escapeXml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/**
 * Wrap Persian text with Unicode Right-to-Left Isolate (RLI ... PDI)
 * so mixed Persian/English/numbers keep natural Persian reading order
 * inside an explicit direction="ltr" SVG coordinate canvas.
 */
function isolateRtl(text: string): string {
  return `\u2067${text}\u2069`;
}

/**
 * Conservative pixel width estimator for Persian/Latin text so wrapped lines
 * never exceed their card's inner text width across Chrome, Edge, and Canvas.
 */
function estimateTextWidthPx(text: string, fontSize: number, isBold = false): number {
  let units = 0;
  for (const ch of text) {
    if (ch === ' ' || ch === '\u200c') {
      units += ch === ' ' ? 0.34 : 0.08;
    } else if ('اآأإلرذدزژو1iIl|!.,:;\''.includes(ch)) {
      units += 0.42;
    } else if ('شسصضقغعکگمچحخجWMD@'.includes(ch)) {
      units += 0.78;
    } else if (/[A-Za-z0-9]/.test(ch)) {
      units += 0.62;
    } else {
      units += 0.6;
    }
  }
  const boldFactor = isBold ? 1.09 : 1.0;
  const safetyBuffer = 1.12;
  return units * fontSize * boldFactor * safetyBuffer;
}

function wrapTextByPxWidth(
  text: string,
  maxWidthPx: number,
  fontSize: number,
  isBold = false,
  maxLines = 4
): string[] {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (!cleaned) return [''];

  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  const clipSingleWord = (word: string): string => {
    let clipped = word;
    while (clipped.length > 2 && estimateTextWidthPx(`${clipped}…`, fontSize, isBold) > maxWidthPx) {
      clipped = clipped.slice(0, -1);
    }
    return `${clipped}…`;
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (estimateTextWidthPx(candidate, fontSize, isBold) <= maxWidthPx) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
      }
      if (estimateTextWidthPx(word, fontSize, isBold) > maxWidthPx) {
        current = clipSingleWord(word);
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    const sliced = lines.slice(0, maxLines);
    let last = sliced[maxLines - 1];
    while (last.length > 2 && estimateTextWidthPx(`${last}…`, fontSize, isBold) > maxWidthPx) {
      last = last.slice(0, -1).trimEnd();
    }
    sliced[maxLines - 1] = `${last}…`;
    return sliced;
  }

  return lines;
}

export function buildTopicTreeExportSvg(
  projectName: string,
  projectDomain: string,
  folders: TopicFolder[]
): TopicTreeExportResult {
  const normalizedFolders = folders.map((folder) => {
    const pillarItem = folder.items.find((it) => it.type === 'pillar');
    const clusterItems = folder.items.filter((it) => it.id !== pillarItem?.id);
    return { folder, pillarItem, clusterItems };
  });

  const totalClusters = normalizedFolders.reduce((acc, f) => acc + f.clusterItems.length, 0);

  // Generous outer canvas padding so PNG & SVG never clip near edges
  const padX = 64;
  const padY = 58;
  const headerH = 54;
  const footerH = 44;

  // Dynamic card dimensions and explicit connector corridors (zero line/box overlap)
  const rootW = 268;
  const pillarW = 336;
  const clusterW = 424;
  const colGapRootToPillar = 112;
  const colGapPillarToCluster = 124;

  const svgW =
    padX * 2 + clusterW + colGapPillarToCluster + pillarW + colGapRootToPillar + rootW;

  // Right-to-left visual hierarchy laid out cleanly in deterministic LTR coordinates:
  // [Cluster Column (left)] <--- [Pillar Column (middle)] <--- [Root Card (right)]
  const rootX = svgW - padX - rootW;
  const pillarX = rootX - colGapRootToPillar - pillarW;
  const clusterX = pillarX - colGapPillarToCluster - clusterW;

  const cardPadX = 16;
  const pillarLineH = 22;
  const clusterLineH = 21;
  const subtopicLineH = 17;
  const clusterGap = 20;
  const groupGap = 36;

  interface ExportSubtopicLayout {
    lines: string[];
  }

  interface ExportClusterLayout {
    id: string;
    clipId: string;
    lines: string[];
    subtopics: ExportSubtopicLayout[];
    badge: string;
    badgeBg: string;
    badgeText: string;
    badgeW: number;
    x: number;
    y: number;
    w: number;
    h: number;
  }

  interface ExportPillarLayout {
    id: string;
    clipId: string;
    titleLines: string[];
    badge: string;
    badgeBg: string;
    badgeText: string;
    badgeW: number;
    x: number;
    y: number;
    w: number;
    h: number;
    clusters: ExportClusterLayout[];
  }

  const laidOutPillars: ExportPillarLayout[] = [];
  let cursorY = padY + headerH;

  normalizedFolders.forEach(({ folder, pillarItem, clusterItems }, pIdx) => {
    const pTextMaxW = pillarW - cardPadX * 2;
    const pLines = wrapTextByPxWidth(folder.title, pTextMaxW, 13, true, 4);
    const pMeta = getExportStatusMeta(pillarItem);
    // Top padding (14) + badge row (22) + gap (16) + lines + bottom padding (16)
    const pH = Math.max(88, 56 + pLines.length * pillarLineH + 14);

    const clusterLayouts: ExportClusterLayout[] = [];
    let clusterY = cursorY;

    clusterItems.forEach((cl, cIdx) => {
      const cTextMaxW = clusterW - cardPadX * 2;
      const cLines = wrapTextByPxWidth(cl.title, cTextMaxW, 12, true, 4);
      const cMeta = getExportStatusMeta(cl);

      const subtopics: ExportSubtopicLayout[] = (cl.subtopics ?? [])
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 4)
        .map((sub) => ({
          lines: wrapTextByPxWidth(`سطح ۳: زیرموضوع · ${sub}`, cTextMaxW - 8, 10.5, false, 2),
        }));

      const totalSubLines = subtopics.reduce((sum, st) => sum + st.lines.length, 0);
      const subBlockH =
        subtopics.length > 0
          ? 16 + totalSubLines * subtopicLineH + Math.max(0, subtopics.length - 1) * 6
          : 0;

      // Top padding (12) + badge row (22) + gap (14) + title lines + subtopics + bottom padding (14)
      const cH = Math.max(76, 52 + cLines.length * clusterLineH + subBlockH + 12);

      clusterLayouts.push({
        id: cl.id,
        clipId: `clip-cl-${pIdx}-${cIdx}`,
        lines: cLines,
        subtopics,
        badge: cMeta.label,
        badgeBg: cMeta.exportBg,
        badgeText: cMeta.exportText,
        badgeW: cMeta.badgeW,
        x: clusterX,
        y: clusterY,
        w: clusterW,
        h: cH,
      });

      clusterY += cH + clusterGap;
    });

    const clustersBlockH =
      clusterLayouts.length > 0 ? clusterY - cursorY - clusterGap : pH;
    const groupH = Math.max(pH, clustersBlockH);
    const pY = cursorY + (groupH - pH) / 2;

    if (clusterLayouts.length > 0 && clustersBlockH < groupH) {
      const offset = (groupH - clustersBlockH) / 2;
      clusterLayouts.forEach((cl) => {
        cl.y += offset;
      });
    }

    laidOutPillars.push({
      id: folder.id,
      clipId: `clip-pl-${pIdx}`,
      titleLines: pLines,
      badge: pMeta.label,
      badgeBg: pMeta.exportBg,
      badgeText: pMeta.exportText,
      badgeW: pMeta.badgeW,
      x: pillarX,
      y: pY,
      w: pillarW,
      h: pH,
      clusters: clusterLayouts,
    });

    cursorY += groupH + groupGap;
  });

  const rootTitleLines = wrapTextByPxWidth(projectName, rootW - 36, 15.5, true, 2);
  const rootH = Math.max(134, 96 + rootTitleLines.length * 24);
  const contentBottomY =
    laidOutPillars.length > 0 ? cursorY - groupGap : padY + headerH + rootH;
  const totalH = Math.max(padY * 2 + headerH + rootH + footerH, contentBottomY + footerH + padY);
  const rootY =
    padY + headerH + Math.max(0, (contentBottomY - (padY + headerH) - rootH) / 2);

  // Build per-card <clipPath> definitions
  const clipDefs: string[] = [
    `<clipPath id="clip-root"><rect x="${rootX + 10}" y="${rootY + 8}" width="${rootW - 20}" height="${rootH - 16}" rx="10" /></clipPath>`,
  ];
  laidOutPillars.forEach((p) => {
    clipDefs.push(
      `<clipPath id="${p.clipId}"><rect x="${p.x + 10}" y="${p.y + 8}" width="${p.w - 20}" height="${p.h - 16}" rx="8" /></clipPath>`
    );
    p.clusters.forEach((cl) => {
      clipDefs.push(
        `<clipPath id="${cl.clipId}"><rect x="${cl.x + 10}" y="${cl.y + 8}" width="${cl.w - 20}" height="${cl.h - 16}" rx="8" /></clipPath>`
      );
    });
  });

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${totalH}" viewBox="0 0 ${svgW} ${totalH}" direction="ltr">`
  );

  parts.push(`
    <defs>
      <marker id="exp-arrow-primary" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M 0 1 L 9 5 L 0 9 z" fill="#059669" />
      </marker>
      <marker id="exp-arrow-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 9 5 L 0 9 z" fill="#0F766E" />
      </marker>
      <filter id="card-shadow" x="-4%" y="-6%" width="108%" height="116%">
        <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#10231C" flood-opacity="0.05" />
      </filter>
      ${clipDefs.join('\n      ')}
    </defs>
    <rect width="100%" height="100%" fill="#F2F7F5" />
    <rect x="${padX - 18}" y="${padY - 18}" width="${svgW - (padX - 18) * 2}" height="${totalH - (padY - 18) * 2}" rx="22" fill="#F8FBFA" stroke="#E2ECE8" stroke-width="1.2" />

    <!-- Header Row -->
    <text x="${svgW - padX}" y="${padY + 14}" text-anchor="end" font-family="${FONT_STACK}" font-size="16" font-weight="700" fill="#10231C">${escapeXml(isolateRtl(`نقشه درخت موضوعی و لینک‌سازی داخلی — ${projectName}`))}</text>
    <text x="${padX}" y="${padY + 14}" text-anchor="start" font-family="${FONT_STACK}" font-size="12" font-weight="600" fill="#526A61">${escapeXml(projectDomain)}</text>
    <line x1="${padX}" y1="${padY + 30}" x2="${svgW - padX}" y2="${padY + 30}" stroke="#E2ECE8" stroke-width="1" />
  `);

  // 1. Draw outer-edge-to-outer-edge connector curves FIRST (strictly behind cards, never crossing text)
  parts.push('<g id="edges">');
  laidOutPillars.forEach((p) => {
    const rStartX = rootX; // outer left edge of Root card
    const rStartY = rootY + rootH / 2;
    const pEndX = p.x + p.w + 4; // outer right edge of Pillar card (offset for marker tip)
    const pEndY = p.y + p.h / 2;
    const midX = (rStartX + pEndX) / 2;
    parts.push(
      `<path d="M ${rStartX} ${rStartY} C ${midX} ${rStartY}, ${midX} ${pEndY}, ${pEndX} ${pEndY}" fill="none" stroke="#059669" stroke-width="2" marker-end="url(#exp-arrow-primary)" />`
    );

    p.clusters.forEach((cl) => {
      const pcStartX = p.x; // outer left edge of Pillar card
      const pcStartY = p.y + p.h / 2 - 5;
      const pcEndX = cl.x + cl.w; // outer right edge of Cluster card
      const pcEndY = cl.y + cl.h / 2 - 5;
      const pcMid = (pcStartX + pcEndX) / 2;
      parts.push(
        `<path d="M ${pcStartX} ${pcStartY} C ${pcMid} ${pcStartY}, ${pcMid} ${pcEndY}, ${pcEndX} ${pcEndY}" fill="none" stroke="#9EC4B6" stroke-width="1.6" />`
      );

      // Return internal link dashed arrow from Cluster outer right edge -> Pillar outer left edge
      const ilStartX = cl.x + cl.w;
      const ilStartY = cl.y + cl.h / 2 + 8;
      const ilEndX = p.x - 4;
      const ilEndY = p.y + p.h / 2 + 10;
      parts.push(
        `<path d="M ${ilStartX} ${ilStartY} C ${pcMid} ${ilStartY + 10}, ${pcMid} ${ilEndY + 10}, ${ilEndX} ${ilEndY}" fill="none" stroke="#0F766E" stroke-width="1.35" stroke-dasharray="5 4" marker-end="url(#exp-arrow-teal)" />`
      );
    });
  });
  parts.push('</g>');

  // 2. Root Card (Rightmost column)
  const rootTitleStartY = rootY + 56;
  const rootTitleSvg = rootTitleLines
    .map(
      (line, idx) =>
        `<text x="${rootX + rootW - 18}" y="${rootTitleStartY + idx * 24}" text-anchor="end" font-family="${FONT_STACK}" font-size="15.5" font-weight="700" fill="#FFFFFF">${escapeXml(isolateRtl(line))}</text>`
    )
    .join('\n');
  const rootMetaY = rootTitleStartY + rootTitleLines.length * 24 + 4;

  parts.push(`
    <g filter="url(#card-shadow)">
      <rect x="${rootX}" y="${rootY}" width="${rootW}" height="${rootH}" rx="16" fill="#059669" />
      <g clip-path="url(#clip-root)">
        <rect x="${rootX + rootW - 118}" y="${rootY + 14}" width="100" height="22" rx="6" fill="rgba(255,255,255,0.16)" />
        <text x="${rootX + rootW - 68}" y="${rootY + 29}" text-anchor="middle" font-family="${FONT_STACK}" font-size="10.5" font-weight="700" fill="#ECFDF5">${escapeXml(isolateRtl('سایت مرجع (ریشه)'))}</text>
        ${rootTitleSvg}
        <text x="${rootX + rootW - 18}" y="${rootMetaY}" text-anchor="end" font-family="${FONT_STACK}" font-size="11.5" font-weight="500" fill="#ECFDF5">${escapeXml(projectDomain)}</text>
        <text x="${rootX + rootW - 18}" y="${rootMetaY + 21}" text-anchor="end" font-family="${FONT_STACK}" font-size="11" font-weight="600" fill="#D1FAE5">${escapeXml(isolateRtl(`${toPersianDigits(folders.length)} پیلار • ${toPersianDigits(totalClusters)} کلاستر`))}</text>
      </g>
    </g>
  `);

  // 3. Pillars & Clusters Cards
  laidOutPillars.forEach((p) => {
    const pTitleStartY = p.y + 56;
    const pTitleSvg = p.titleLines
      .map(
        (line, idx) =>
          `<text x="${p.x + p.w - cardPadX}" y="${pTitleStartY + idx * pillarLineH}" text-anchor="end" font-family="${FONT_STACK}" font-size="13" font-weight="700" fill="#10231C">${escapeXml(isolateRtl(line))}</text>`
      )
      .join('\n');

    parts.push(`
      <g filter="url(#card-shadow)">
        <rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="14" fill="#FFFFFF" stroke="#059669" stroke-width="1.8" />
        <g clip-path="url(#${p.clipId})">
          <rect x="${p.x + p.w - cardPadX - 84}" y="${p.y + 13}" width="84" height="21" rx="6" fill="#ECFDF5" />
          <text x="${p.x + p.w - cardPadX - 42}" y="${p.y + 27}" text-anchor="middle" font-family="${FONT_STACK}" font-size="10" font-weight="700" fill="#059669">${escapeXml(isolateRtl('سطح ۱: پیلار'))}</text>

          <rect x="${p.x + cardPadX}" y="${p.y + 13}" width="${p.badgeW}" height="21" rx="6" fill="${p.badgeBg}" />
          <text x="${p.x + cardPadX + p.badgeW / 2}" y="${p.y + 27}" text-anchor="middle" font-family="${FONT_STACK}" font-size="10" font-weight="700" fill="${p.badgeText}">${escapeXml(isolateRtl(p.badge))}</text>

          ${pTitleSvg}
        </g>
      </g>
    `);

    p.clusters.forEach((cl) => {
      const cTitleStartY = cl.y + 52;
      const cTitleSvg = cl.lines
        .map(
          (line, idx) =>
            `<text x="${cl.x + cl.w - cardPadX}" y="${cTitleStartY + idx * clusterLineH}" text-anchor="end" font-family="${FONT_STACK}" font-size="12" font-weight="600" fill="#10231C">${escapeXml(isolateRtl(line))}</text>`
        )
        .join('\n');

      let subY = cTitleStartY + cl.lines.length * clusterLineH + 6;
      const subParts: string[] = [];
      if (cl.subtopics.length > 0) {
        subParts.push(
          `<line x1="${cl.x + cardPadX}" y1="${subY - 12}" x2="${cl.x + cl.w - cardPadX}" y2="${subY - 12}" stroke="#E2ECE8" stroke-width="1" />`
        );
        cl.subtopics.forEach((st) => {
          st.lines.forEach((line, lIdx) => {
            subParts.push(
              `<text x="${cl.x + cl.w - cardPadX - 4}" y="${subY + lIdx * subtopicLineH}" text-anchor="end" font-family="${FONT_STACK}" font-size="10.5" font-weight="500" fill="#526A61">${escapeXml(isolateRtl(line))}</text>`
            );
          });
          subY += st.lines.length * subtopicLineH + 6;
        });
      }

      parts.push(`
        <g filter="url(#card-shadow)">
          <rect x="${cl.x}" y="${cl.y}" width="${cl.w}" height="${cl.h}" rx="12" fill="#FFFFFF" stroke="#E2ECE8" stroke-width="1.3" />
          <g clip-path="url(#${cl.clipId})">
            <rect x="${cl.x + cl.w - cardPadX - 88}" y="${cl.y + 12}" width="88" height="20" rx="6" fill="#D1FAE5" />
            <text x="${cl.x + cl.w - cardPadX - 44}" y="${cl.y + 25.5}" text-anchor="middle" font-family="${FONT_STACK}" font-size="9.5" font-weight="700" fill="#065F46">${escapeXml(isolateRtl('سطح ۲: کلاستر'))}</text>

            <rect x="${cl.x + cardPadX}" y="${cl.y + 12}" width="${cl.badgeW}" height="20" rx="6" fill="${cl.badgeBg}" />
            <text x="${cl.x + cardPadX + cl.badgeW / 2}" y="${cl.y + 25.5}" text-anchor="middle" font-family="${FONT_STACK}" font-size="9.5" font-weight="700" fill="${cl.badgeText}">${escapeXml(isolateRtl(cl.badge))}</text>

            ${cTitleSvg}
            ${subParts.join('\n')}
          </g>
        </g>
      `);
    });
  });

  // 4. Clean Legend Footer inside Safe Padding
  const legendY = totalH - padY + 6;
  parts.push(`
    <line x1="${padX}" y1="${legendY - 22}" x2="${svgW - padX}" y2="${legendY - 22}" stroke="#E2ECE8" stroke-width="1" />
    <line x1="${svgW - padX - 28}" y1="${legendY - 4}" x2="${svgW - padX}" y2="${legendY - 4}" stroke="#059669" stroke-width="2" />
    <text x="${svgW - padX - 36}" y="${legendY}" text-anchor="end" font-family="${FONT_STACK}" font-size="11" font-weight="600" fill="#526A61">${escapeXml(isolateRtl('سلسله‌مراتب موضوعی (ریشه ← پیلار ← کلاستر)'))}</text>

    <line x1="${svgW - padX - 308}" y1="${legendY - 4}" x2="${svgW - padX - 280}" y2="${legendY - 4}" stroke="#0F766E" stroke-width="1.5" stroke-dasharray="5 4" />
    <text x="${svgW - padX - 316}" y="${legendY}" text-anchor="end" font-family="${FONT_STACK}" font-size="11" font-weight="600" fill="#526A61">${escapeXml(isolateRtl('لینک داخلی کلاستر به پیلار'))}</text>

    <text x="${padX}" y="${legendY}" text-anchor="start" font-family="${FONT_STACK}" font-size="11" font-weight="600" fill="#059669">GeoSEOx Topic Tree</text>
  `);

  parts.push('</svg>');
  return { svgText: parts.join('\n'), width: svgW, height: totalH };
}

export function renderSvgToPngBlob(
  svgText: string,
  width: number,
  height: number,
  scale = 2
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new window.Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(width * scale);
          canvas.height = Math.round(height * scale);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(url);
            resolve(null);
            return;
          }
          ctx.fillStyle = '#F2F7F5';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob((blob) => {
            URL.revokeObjectURL(url);
            resolve(blob);
          }, 'image/png');
        } catch {
          URL.revokeObjectURL(url);
          resolve(null);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    } catch {
      resolve(null);
    }
  });
}
