import type { TopicFolder, TopicItem } from '@/types';
import { toPersianDigits } from '@/utils/format';

export interface TopicTreeExportResult {
  svgText: string;
  width: number;
  height: number;
}

function getExportStatusMeta(item?: TopicItem): {
  label: string;
  exportBg: string;
  exportText: string;
} {
  if (!item) {
    return { label: 'نیاز به بازبینی', exportBg: '#FEF3C7', exportText: '#92400E' };
  }
  if (item.status === 'published') {
    return { label: 'آماده', exportBg: '#D1FAE5', exportText: '#065F46' };
  }
  if (item.promptPack?.approved) {
    return { label: 'تأییدشده', exportBg: '#ECFDF5', exportText: '#059669' };
  }
  return { label: 'نیاز به بازبینی', exportBg: '#FEF3C7', exportText: '#92400E' };
}

function escapeXml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function wrapPersianLines(text: string, maxChars: number, maxLines = 3): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word.length > maxChars ? `${word.slice(0, maxChars - 1)}…` : word;
    }
  }
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    const clipped = lines.slice(0, maxLines);
    const last = clipped[maxLines - 1];
    clipped[maxLines - 1] =
      last.length >= maxChars ? `${last.slice(0, maxChars - 1)}…` : `${last}…`;
    return clipped;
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

  const svgW = 1280;
  const padX = 44;
  const padY = 44;
  const rootW = 240;
  const pillarW = 300;
  const clusterW = 370;

  const rootX = svgW - padX - rootW;
  const pillarX = rootX - 108 - pillarW;
  const clusterX = pillarX - 118 - clusterW;

  const clusterGap = 18;
  const groupGap = 32;
  const lineH = 22;

  interface ExportClusterLayout {
    id: string;
    lines: string[];
    subtopics: string[];
    badge: string;
    badgeBg: string;
    badgeText: string;
    x: number;
    y: number;
    w: number;
    h: number;
  }

  interface ExportPillarLayout {
    id: string;
    titleLines: string[];
    badge: string;
    badgeBg: string;
    badgeText: string;
    x: number;
    y: number;
    w: number;
    h: number;
    clusters: ExportClusterLayout[];
  }

  const laidOutPillars: ExportPillarLayout[] = [];
  let cursorY = padY + 46;

  normalizedFolders.forEach(({ folder, pillarItem, clusterItems }) => {
    const pLines = wrapPersianLines(folder.title, 28, 3);
    const pMeta = getExportStatusMeta(pillarItem);
    const pH = Math.max(82, 46 + pLines.length * lineH);

    const clusterLayouts: ExportClusterLayout[] = [];
    let clusterY = cursorY;

    clusterItems.forEach((cl) => {
      const cLines = wrapPersianLines(cl.title, 36, 3);
      const subtopics = (cl.subtopics ?? []).slice(0, 3).map((s) => {
        const trimmed = s.trim();
        return trimmed.length > 34 ? `${trimmed.slice(0, 33)}…` : trimmed;
      });
      const cMeta = getExportStatusMeta(cl);
      const subBlockH = subtopics.length > 0 ? 14 + subtopics.length * 20 : 0;
      const cH = Math.max(66, 38 + cLines.length * lineH + subBlockH);
      clusterLayouts.push({
        id: cl.id,
        lines: cLines,
        subtopics,
        badge: cMeta.label,
        badgeBg: cMeta.exportBg,
        badgeText: cMeta.exportText,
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
      titleLines: pLines,
      badge: pMeta.label,
      badgeBg: pMeta.exportBg,
      badgeText: pMeta.exportText,
      x: pillarX,
      y: pY,
      w: pillarW,
      h: pH,
      clusters: clusterLayouts,
    });

    cursorY += groupH + groupGap;
  });

  const totalH = Math.max(460, cursorY - groupGap + padY);
  const rootH = 124;
  const rootY = Math.max(padY + 46, (totalH - rootH) / 2);

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${totalH}" viewBox="0 0 ${svgW} ${totalH}" direction="rtl">`
  );
  parts.push(`
    <defs>
      <marker id="exp-arrow-primary" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1 L 8 5 L 0 9 z" fill="#059669" />
      </marker>
      <marker id="exp-arrow-teal" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 8 5 L 0 9 z" fill="#0F766E" />
      </marker>
    </defs>
    <rect width="100%" height="100%" fill="#F2F7F5" />
    <text x="${svgW - padX}" y="${padY + 12}" text-anchor="end" font-family="Shabnam, Tahoma, sans-serif" font-size="16" font-weight="700" fill="#10231C">${escapeXml(`نقشه درخت موضوعی و لینک‌سازی داخلی — ${projectName}`)}</text>
    <text x="${padX}" y="${padY + 12}" text-anchor="start" font-family="Shabnam, Tahoma, sans-serif" font-size="12" fill="#526A61">${escapeXml(projectDomain)}</text>
  `);

  laidOutPillars.forEach((p) => {
    const rStartX = rootX;
    const rStartY = rootY + rootH / 2;
    const pEndX = p.x + p.w;
    const pEndY = p.y + p.h / 2;
    const midX = (rStartX + pEndX) / 2;
    parts.push(
      `<path d="M ${rStartX} ${rStartY} C ${midX} ${rStartY}, ${midX} ${pEndY}, ${pEndX} ${pEndY}" fill="none" stroke="#059669" stroke-width="2" marker-end="url(#exp-arrow-primary)" />`
    );

    p.clusters.forEach((cl) => {
      const pcStartX = p.x;
      const pcStartY = p.y + p.h / 2 - 4;
      const pcEndX = cl.x + cl.w;
      const pcEndY = cl.y + cl.h / 2 - 4;
      const pcMid = (pcStartX + pcEndX) / 2;
      parts.push(
        `<path d="M ${pcStartX} ${pcStartY} C ${pcMid} ${pcStartY}, ${pcMid} ${pcEndY}, ${pcEndX} ${pcEndY}" fill="none" stroke="#9EC4B6" stroke-width="1.6" />`
      );

      const ilStartX = cl.x + cl.w;
      const ilStartY = cl.y + cl.h / 2 + 8;
      const ilEndX = p.x;
      const ilEndY = p.y + p.h / 2 + 10;
      parts.push(
        `<path d="M ${ilStartX} ${ilStartY} C ${pcMid} ${ilStartY + 12}, ${pcMid} ${ilEndY + 12}, ${ilEndX} ${ilEndY}" fill="none" stroke="#0F766E" stroke-width="1.3" stroke-dasharray="5 4" marker-end="url(#exp-arrow-teal)" />`
      );
    });
  });

  parts.push(`
    <g>
      <rect x="${rootX}" y="${rootY}" width="${rootW}" height="${rootH}" rx="16" fill="#059669" />
      <text x="${rootX + rootW - 18}" y="${rootY + 32}" text-anchor="end" font-family="Shabnam, Tahoma, sans-serif" font-size="11" font-weight="600" fill="#D1FAE5">سایت مرجع (ریشه)</text>
      <text x="${rootX + rootW - 18}" y="${rootY + 62}" text-anchor="end" font-family="Shabnam, Tahoma, sans-serif" font-size="16" font-weight="700" fill="#FFFFFF">${escapeXml(projectName)}</text>
      <text x="${rootX + rootW - 18}" y="${rootY + 86}" text-anchor="end" font-family="Shabnam, Tahoma, sans-serif" font-size="11.5" fill="#ECFDF5">${escapeXml(projectDomain)}</text>
      <text x="${rootX + rootW - 18}" y="${rootY + 108}" text-anchor="end" font-family="Shabnam, Tahoma, sans-serif" font-size="11" fill="#D1FAE5">${escapeXml(`${toPersianDigits(folders.length)} پیلار • ${toPersianDigits(totalClusters)} کلاستر`)}</text>
    </g>
  `);

  laidOutPillars.forEach((p) => {
    const pTspans = p.titleLines
      .map(
        (line, idx) =>
          `<tspan x="${p.x + p.w - 16}" dy="${idx === 0 ? 0 : lineH}">${escapeXml(line)}</tspan>`
      )
      .join('');

    parts.push(`
      <g>
        <rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="14" fill="#FFFFFF" stroke="#059669" stroke-width="1.8" />
        <rect x="${p.x + p.w - 94}" y="${p.y + 12}" width="80" height="20" rx="6" fill="#ECFDF5" />
        <text x="${p.x + p.w - 54}" y="${p.y + 26}" text-anchor="middle" font-family="Shabnam, Tahoma, sans-serif" font-size="10" font-weight="700" fill="#059669">سطح ۱: پیلار</text>
        <rect x="${p.x + 14}" y="${p.y + 12}" width="88" height="20" rx="6" fill="${p.badgeBg}" />
        <text x="${p.x + 58}" y="${p.y + 26}" text-anchor="middle" font-family="Shabnam, Tahoma, sans-serif" font-size="10" font-weight="700" fill="${p.badgeText}">${escapeXml(p.badge)}</text>
        <text x="${p.x + p.w - 16}" y="${p.y + 52}" text-anchor="end" font-family="Shabnam, Tahoma, sans-serif" font-size="13" font-weight="700" fill="#10231C">${pTspans}</text>
      </g>
    `);

    p.clusters.forEach((cl) => {
      const cTspans = cl.lines
        .map(
          (line, idx) =>
            `<tspan x="${cl.x + cl.w - 14}" dy="${idx === 0 ? 0 : lineH}">${escapeXml(line)}</tspan>`
        )
        .join('');
      const subStartY = cl.y + 45 + cl.lines.length * lineH;
      const subRowsSvg = cl.subtopics
        .map(
          (sub, sIdx) =>
            `<text x="${cl.x + cl.w - 14}" y="${subStartY + sIdx * 20}" text-anchor="end" font-family="Shabnam, Tahoma, sans-serif" font-size="10" font-weight="500" fill="#526A61">${escapeXml(`سطح ۳: زیرموضوع · ${sub}`)}</text>`
        )
        .join('');

      parts.push(`
        <g>
          <rect x="${cl.x}" y="${cl.y}" width="${cl.w}" height="${cl.h}" rx="12" fill="#FFFFFF" stroke="#E2ECE8" stroke-width="1.2" />
          <rect x="${cl.x + 12}" y="${cl.y + 10}" width="86" height="19" rx="5" fill="${cl.badgeBg}" />
          <text x="${cl.x + 55}" y="${cl.y + 23}" text-anchor="middle" font-family="Shabnam, Tahoma, sans-serif" font-size="9.5" font-weight="700" fill="${cl.badgeText}">${escapeXml(cl.badge)}</text>
          <rect x="${cl.x + cl.w - 98}" y="${cl.y + 10}" width="84" height="19" rx="5" fill="#D1FAE5" />
          <text x="${cl.x + cl.w - 56}" y="${cl.y + 23}" text-anchor="middle" font-family="Shabnam, Tahoma, sans-serif" font-size="9.5" font-weight="700" fill="#065F46">سطح ۲: کلاستر</text>
          <text x="${cl.x + cl.w - 14}" y="${cl.y + 46}" text-anchor="end" font-family="Shabnam, Tahoma, sans-serif" font-size="12" font-weight="500" fill="#10231C">${cTspans}</text>
          ${subRowsSvg}
        </g>
      `);
    });
  });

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
          canvas.width = width * scale;
          canvas.height = height * scale;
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
