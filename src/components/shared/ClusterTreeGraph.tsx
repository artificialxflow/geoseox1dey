'use client';

import { useMemo, useRef, useState } from 'react';
import { Download, FileCode2, Loader2 } from 'lucide-react';
import type { TopicFolder, TopicItem } from '@/types';
import { formatNumber } from '@/utils/format';

interface ClusterTreeGraphProps {
  projectName: string;
  projectDomain: string;
  folders: TopicFolder[];
  onSelectNode: (folder: TopicFolder, item: TopicItem) => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

function truncateText(text: string, maxLen: number): string {
  const clean = text.trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

export function ClusterTreeGraph({
  projectName,
  projectDomain,
  folders,
  onSelectNode,
  onNotify,
}: ClusterTreeGraphProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [exportingPng, setExportingPng] = useState(false);

  // Compute structured RTL horizontal tree geometry (Right -> Left: Root -> Pillar -> Clusters)
  const layout = useMemo(() => {
    const svgWidth = 1080;
    const topMargin = 48;
    const bottomMargin = 48;
    const rowGap = 28;
    const clusterHeight = 54;
    const clusterGap = 14;

    const rootWidth = 176;
    const rootHeight = 76;
    const rootX = svgWidth - rootWidth - 28;

    const pillarWidth = 250;
    const pillarHeight = 68;
    const pillarX = rootX - pillarWidth - 78;

    const clusterWidth = 340;
    const clusterX = 36;

    let currentY = topMargin;
    const rows: Array<{
      folder: TopicFolder;
      pillarItem: TopicItem | null;
      pillarY: number;
      clusters: Array<{
        item: TopicItem;
        y: number;
      }>;
      blockHeight: number;
    }> = [];

    folders.forEach((folder) => {
      const pillarItem = folder.items.find((i) => i.type === 'pillar') ?? folder.items[0] ?? null;
      const clusterItems = folder.items.filter((i) => i.id !== pillarItem?.id);
      const count = Math.max(1, clusterItems.length);
      const clustersTotalH = count * clusterHeight + (count - 1) * clusterGap;
      const blockHeight = Math.max(pillarHeight, clustersTotalH);

      const pillarY = currentY + (blockHeight - pillarHeight) / 2;
      const clusterStartY = currentY + (blockHeight - clustersTotalH) / 2;

      const clusters = clusterItems.map((item, idx) => ({
        item,
        y: clusterStartY + idx * (clusterHeight + clusterGap),
      }));

      rows.push({
        folder,
        pillarItem,
        pillarY,
        clusters,
        blockHeight,
      });

      currentY += blockHeight + rowGap;
    });

    const totalHeight = Math.max(360, currentY - rowGap + bottomMargin);
    const rootY = Math.max(topMargin, (totalHeight - rootHeight) / 2);

    return {
      svgWidth,
      totalHeight,
      rootX,
      rootY,
      rootWidth,
      rootHeight,
      pillarX,
      pillarWidth,
      pillarHeight,
      clusterX,
      clusterWidth,
      clusterHeight,
      rows,
    };
  }, [folders]);

  const getSerializedSvg = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return null;
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(layout.svgWidth));
    clone.setAttribute('height', String(layout.totalHeight));
    return new XMLSerializer().serializeToString(clone);
  };

  const handleDownloadSvg = () => {
    const serialized = getSerializedSvg();
    if (!serialized) return;
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `geoseox-topic-map-${projectDomain || 'tree'}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('نقشه درخت موضوعی با فرمت SVG دانلود شد.', 'success');
  };

  const handleDownloadPng = () => {
    const serialized = getSerializedSvg();
    if (!serialized) return;
    setExportingPng(true);

    const img = new Image();
    const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      try {
        const scale = 2;
        const canvas = document.createElement('canvas');
        canvas.width = layout.svgWidth * scale;
        canvas.height = layout.totalHeight * scale;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0);
          const pngUrl = canvas.toDataURL('image/png');
          const link = document.createElement('a');
          link.href = pngUrl;
          link.download = `geoseox-topic-map-${projectDomain || 'tree'}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          onNotify('تصویر نقشه درخت موضوعی با فرمت PNG ذخیره شد.', 'success');
        }
      } finally {
        URL.revokeObjectURL(url);
        setExportingPng(false);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      setExportingPng(false);
      onNotify('تبدیل به PNG انجام نشد؛ فایل SVG را دانلود کنید.', 'warning');
    };

    img.src = url;
  };

  if (folders.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border-strong bg-canvas p-10 text-center text-[13px] text-text-secondary">
        هنوز پیلاری برای نمایش گراف درختی وجود ندارد.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-[12px] text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#4F46E5] inline-block" />
            <span>پیلار (صفحه اصلی موضوعی)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#0D9488] inline-block" />
            <span>کلاستر (مقاله زیرمجموعه)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 border-t-2 border-dashed border-[#0D9488] inline-block" />
            <span>فلش لینک داخلی به پیلار</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exportingPng}
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            {exportingPng ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>دانلود تصویر نقشه (PNG)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-text-primary text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileCode2 className="w-3.5 h-3.5 text-primary" />
            <span>دانلود SVG</span>
          </button>
        </div>
      </div>

      {/* Scroll-Safe SVG Viewport */}
      <div className="rounded-2xl border border-border bg-canvas p-3 sm:p-4 overflow-x-auto">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${layout.svgWidth} ${layout.totalHeight}`}
          className="w-full min-w-[780px] h-auto block select-none"
          role="img"
          aria-label={`نقشه گرافیکی درخت موضوعی ${projectName}`}
        >
          <defs>
            <marker
              id="arrow-hierarchy"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#4F46E5" />
            </marker>
            <marker
              id="arrow-internal-link"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0D9488" />
            </marker>
          </defs>

          {/* Subtle Background Canvas */}
          <rect
            x="0"
            y="0"
            width={layout.svgWidth}
            height={layout.totalHeight}
            rx="16"
            fill="#FFFFFF"
          />

          {/* Connector Lines: Root -> Pillars -> Clusters + Internal Link Back-Arrows */}
          {layout.rows.map((row) => {
            const rootMidX = layout.rootX;
            const rootMidY = layout.rootY + layout.rootHeight / 2;
            const pillarRightX = layout.pillarX + layout.pillarWidth;
            const pillarMidY = row.pillarY + layout.pillarHeight / 2;
            const ctrlRoot = (rootMidX + pillarRightX) / 2;

            return (
              <g key={`edges-${row.folder.id}`}>
                {/* Root -> Pillar hierarchy edge */}
                <path
                  d={`M ${rootMidX} ${rootMidY} C ${ctrlRoot} ${rootMidY}, ${ctrlRoot} ${pillarMidY}, ${pillarRightX + 4} ${pillarMidY}`}
                  fill="none"
                  stroke="#4F46E5"
                  strokeOpacity="0.45"
                  strokeWidth="2"
                  markerEnd="url(#arrow-hierarchy)"
                />

                {/* Pillar <-> Cluster edges */}
                {row.clusters.map((cl) => {
                  const pillarLeftX = layout.pillarX;
                  const clusterRightX = layout.clusterX + layout.clusterWidth;
                  const clusterMidY = cl.y + layout.clusterHeight / 2;
                  const ctrlX = (pillarLeftX + clusterRightX) / 2;

                  return (
                    <g key={`edge-${cl.item.id}`}>
                      {/* Hierarchy line from Pillar to Cluster */}
                      <path
                        d={`M ${pillarLeftX} ${pillarMidY - 5} C ${ctrlX} ${pillarMidY - 5}, ${ctrlX} ${clusterMidY - 5}, ${clusterRightX + 4} ${clusterMidY - 5}`}
                        fill="none"
                        stroke="#CBD5E1"
                        strokeWidth="1.75"
                      />
                      {/* Internal Link directional arrow from Cluster back to Pillar */}
                      <path
                        d={`M ${clusterRightX} ${clusterMidY + 6} C ${ctrlX} ${clusterMidY + 6}, ${ctrlX} ${pillarMidY + 6}, ${pillarLeftX - 5} ${pillarMidY + 6}`}
                        fill="none"
                        stroke="#0D9488"
                        strokeWidth="1.75"
                        strokeDasharray="5 4"
                        markerEnd="url(#arrow-internal-link)"
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Root Site Node */}
          <g>
            <rect
              x={layout.rootX}
              y={layout.rootY}
              width={layout.rootWidth}
              height={layout.rootHeight}
              rx="14"
              fill="#172033"
            />
            <text
              x={layout.rootX + layout.rootWidth - 16}
              y={layout.rootY + 32}
              textAnchor="end"
              fill="#FFFFFF"
              fontSize="14"
              fontWeight="700"
              fontFamily="Shabnam, Tahoma, sans-serif"
            >
              {truncateText(projectName, 20)}
            </text>
            <text
              x={layout.rootX + layout.rootWidth - 16}
              y={layout.rootY + 54}
              textAnchor="end"
              fill="#94A3B8"
              fontSize="11"
              fontFamily="Tahoma, sans-serif"
            >
              {truncateText(projectDomain, 22)}
            </text>
          </g>

          {/* Pillar & Cluster Nodes */}
          {layout.rows.map((row) => {
            const pillarApproved = row.pillarItem?.promptPack?.approved;
            return (
              <g key={`nodes-${row.folder.id}`}>
                {/* Pillar Node */}
                <g
                  className="cursor-pointer"
                  onClick={() => row.pillarItem && onSelectNode(row.folder, row.pillarItem)}
                >
                  <rect
                    x={layout.pillarX}
                    y={row.pillarY}
                    width={layout.pillarWidth}
                    height={layout.pillarHeight}
                    rx="14"
                    fill="#EEF2FF"
                    stroke="#4F46E5"
                    strokeWidth="1.5"
                  />
                  <text
                    x={layout.pillarX + layout.pillarWidth - 14}
                    y={row.pillarY + 24}
                    textAnchor="end"
                    fill="#4F46E5"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="Shabnam, Tahoma, sans-serif"
                  >
                    پیلار · {formatNumber(row.clusters.length)} کلاستر
                    {pillarApproved ? ' · تأییدشده' : ''}
                  </text>
                  <text
                    x={layout.pillarX + layout.pillarWidth - 14}
                    y={row.pillarY + 48}
                    textAnchor="end"
                    fill="#172033"
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="Shabnam, Tahoma, sans-serif"
                  >
                    {truncateText(row.folder.title, 28)}
                  </text>
                </g>

                {/* Cluster Nodes */}
                {row.clusters.length === 0 ? (
                  <g>
                    <rect
                      x={layout.clusterX}
                      y={row.pillarY + 7}
                      width={layout.clusterWidth}
                      height={layout.clusterHeight}
                      rx="12"
                      fill="#F5F7FB"
                      stroke="#D9E1EC"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={layout.clusterX + layout.clusterWidth - 14}
                      y={row.pillarY + 38}
                      textAnchor="end"
                      fill="#64748B"
                      fontSize="12"
                      fontFamily="Shabnam, Tahoma, sans-serif"
                    >
                      هنوز کلاستری برای این پیلار ثبت نشده است
                    </text>
                  </g>
                ) : (
                  row.clusters.map((cl) => {
                    const approved = Boolean(cl.item.promptPack?.approved);
                    return (
                      <g
                        key={cl.item.id}
                        className="cursor-pointer"
                        onClick={() => onSelectNode(row.folder, cl.item)}
                      >
                        <rect
                          x={layout.clusterX}
                          y={cl.y}
                          width={layout.clusterWidth}
                          height={layout.clusterHeight}
                          rx="12"
                          fill="#FFFFFF"
                          stroke={approved ? '#0D9488' : '#D9E1EC'}
                          strokeWidth={approved ? '1.6' : '1.2'}
                        />
                        <text
                          x={layout.clusterX + layout.clusterWidth - 14}
                          y={cl.y + 22}
                          textAnchor="end"
                          fill="#172033"
                          fontSize="12.5"
                          fontWeight="700"
                          fontFamily="Shabnam, Tahoma, sans-serif"
                        >
                          {truncateText(cl.item.title, 38)}
                        </text>
                        <text
                          x={layout.clusterX + layout.clusterWidth - 14}
                          y={cl.y + 41}
                          textAnchor="end"
                          fill={approved ? '#0D9488' : '#64748B'}
                          fontSize="10.5"
                          fontFamily="Shabnam, Tahoma, sans-serif"
                        >
                          {approved ? 'پرامپت و سئو تأییدشده' : 'کلیک برای ویرایش پرامپت و سئو'}
                          {cl.item.targetUrl ? ` · ${truncateText(cl.item.targetUrl, 24)}` : ''}
                        </text>
                      </g>
                    );
                  })
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-[12px] text-text-secondary">
        نکته: با کلیک روی هر پیلار یا کلاستر در نقشه نیز می‌توانید پرامپت و تنظیمات سئو آن را در پنل
        کناری ویرایش و تأیید کنید.
      </p>
    </div>
  );
}
