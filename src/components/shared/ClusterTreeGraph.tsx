'use client';

import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  Download,
  FileImage,
  FolderTree,
  Globe2,
  Link2,
  Sparkles,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import type { TopicFolder, TopicItem, ToastMessage } from '@/types';
import { toPersianDigits } from '@/utils/format';
import { buildTopicTreeExportSvg, renderSvgToPngBlob } from '@/utils/topicTreeSvg';

interface ClusterTreeGraphProps {
  projectName: string;
  projectDomain: string;
  folders: TopicFolder[];
  onSelectNode?: (folder: TopicFolder, item: TopicItem) => void;
  onNotify?: (text: string, tone?: ToastMessage['tone']) => void;
}

interface ConnectorEdge {
  id: string;
  kind: 'root-pillar' | 'pillar-cluster' | 'internal-link';
  d: string;
}

function getItemStatusMeta(item?: TopicItem): {
  label: string;
  tone: 'ready' | 'approved' | 'review';
  pillClass: string;
  exportBg: string;
  exportText: string;
} {
  if (!item) {
    return {
      label: 'نیاز به بازبینی',
      tone: 'review',
      pillClass: 'bg-warning-soft text-on-warning-soft border-warning/30',
      exportBg: '#FEF3C7',
      exportText: '#92400E',
    };
  }
  if (item.status === 'published') {
    return {
      label: 'آماده',
      tone: 'ready',
      pillClass: 'bg-primary-tint text-on-primary-soft border-primary/30',
      exportBg: '#D1FAE5',
      exportText: '#065F46',
    };
  }
  if (item.promptPack?.approved) {
    return {
      label: 'تأییدشده',
      tone: 'approved',
      pillClass: 'bg-primary-soft text-primary border-primary/30',
      exportBg: '#ECFDF5',
      exportText: '#059669',
    };
  }
  return {
    label: 'نیاز به بازبینی',
    tone: 'review',
    pillClass: 'bg-warning-soft text-on-warning-soft border-warning/30',
    exportBg: '#FEF3C7',
    exportText: '#92400E',
  };
}

export function ClusterTreeGraph({
  projectName,
  projectDomain,
  folders,
  onSelectNode,
  onNotify,
}: ClusterTreeGraphProps) {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pillarRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const clusterRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const [edges, setEdges] = useState<ConnectorEdge[]>([]);
  const [svgSize, setSvgSize] = useState<{ width: number; height: number }>({
    width: 960,
    height: 480,
  });
  const [exporting, setExporting] = useState<'svg' | 'png' | null>(null);
  const [zoom, setZoom] = useState<number>(1);

  const normalizedFolders = useMemo(
    () =>
      folders.map((folder) => {
        const pillarItem = folder.items.find((it) => it.type === 'pillar');
        const clusterItems = folder.items.filter((it) => it.id !== pillarItem?.id);
        return { folder, pillarItem, clusterItems };
      }),
    [folders]
  );

  const totalClusters = useMemo(
    () => normalizedFolders.reduce((acc, f) => acc + f.clusterItems.length, 0),
    [normalizedFolders]
  );

  const recomputeEdges = useCallback(() => {
    const container = canvasRef.current;
    const rootEl = rootRef.current;
    if (!container || !rootEl) return;

    const cRect = container.getBoundingClientRect();
    const safeZoom = zoom || 1;
    const width = Math.max(container.scrollWidth, container.offsetWidth, Math.ceil(cRect.width / safeZoom));
    const height = Math.max(container.scrollHeight, container.offsetHeight, Math.ceil(cRect.height / safeZoom));
    setSvgSize({ width, height });

    const relRect = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return {
        left: (r.left - cRect.left) / safeZoom,
        right: (r.right - cRect.left) / safeZoom,
        top: (r.top - cRect.top) / safeZoom,
        bottom: (r.bottom - cRect.top) / safeZoom,
        cy: (r.top - cRect.top + r.height / 2) / safeZoom,
      };
    };

    const rootBox = relRect(rootEl);
    const nextEdges: ConnectorEdge[] = [];

    normalizedFolders.forEach(({ folder, clusterItems }) => {
      const pillarEl = pillarRefs.current.get(folder.id);
      if (!pillarEl) return;
      const pBox = relRect(pillarEl);

      // In RTL: Root is on the RIGHT, Pillar in MIDDLE, Clusters on LEFT
      const startX = rootBox.left;
      const startY = rootBox.cy;
      const endX = pBox.right;
      const endY = pBox.cy;
      const midX = (startX + endX) / 2;

      nextEdges.push({
        id: `rp-${folder.id}`,
        kind: 'root-pillar',
        d: `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`,
      });

      clusterItems.forEach((cluster) => {
        const clusterEl = clusterRefs.current.get(cluster.id);
        if (!clusterEl) return;
        const clBox = relRect(clusterEl);

        const pcStartX = pBox.left;
        const pcStartY = pBox.cy - 4;
        const pcEndX = clBox.right;
        const pcEndY = clBox.cy - 4;
        const pcMidX = (pcStartX + pcEndX) / 2;

        nextEdges.push({
          id: `pc-${folder.id}-${cluster.id}`,
          kind: 'pillar-cluster',
          d: `M ${pcStartX} ${pcStartY} C ${pcMidX} ${pcStartY}, ${pcMidX} ${pcEndY}, ${pcEndX} ${pcEndY}`,
        });

        const ilStartX = clBox.right;
        const ilStartY = clBox.cy + 8;
        const ilEndX = pBox.left;
        const ilEndY = pBox.cy + 10;
        const ilMidX = (ilStartX + ilEndX) / 2;

        nextEdges.push({
          id: `il-${folder.id}-${cluster.id}`,
          kind: 'internal-link',
          d: `M ${ilStartX} ${ilStartY} C ${ilMidX} ${ilStartY + 12}, ${ilMidX} ${ilEndY + 12}, ${ilEndX} ${ilEndY}`,
        });
      });
    });

    setEdges(nextEdges);
  }, [normalizedFolders, zoom]);

  useLayoutEffect(() => {
    recomputeEdges();
    const container = canvasRef.current;
    if (!container) return;

    const ro = new ResizeObserver(() => {
      recomputeEdges();
    });
    ro.observe(container);
    window.addEventListener('resize', recomputeEdges);

    const raf = window.requestAnimationFrame(recomputeEdges);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', recomputeEdges);
      window.cancelAnimationFrame(raf);
    };
  }, [recomputeEdges]);

  const handleDownloadSvg = () => {
    setExporting('svg');
    try {
      const { svgText } = buildTopicTreeExportSvg(projectName, projectDomain, folders);
      const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `geoseox-topic-tree-${Date.now()}.svg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify?.('فایل برداری SVG نقشه درختی با موفقیت دانلود شد.', 'success');
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPng = async () => {
    setExporting('png');
    try {
      const { svgText, width, height } = buildTopicTreeExportSvg(
        projectName,
        projectDomain,
        folders
      );
      const pngBlob = await renderSvgToPngBlob(svgText, width, height, 2);
      if (pngBlob) {
        const pngUrl = URL.createObjectURL(pngBlob);
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `geoseox-topic-tree-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(pngUrl);
        onNotify?.('تصویر باکیفیت PNG نقشه درختی با موفقیت دانلود شد.', 'success');
      }
    } finally {
      setExporting(null);
    }
  };

  if (folders.length === 0) {
    return (
      <div className="bg-surface border border-border rounded-2xl p-8 text-center">
        <FolderTree className="w-8 h-8 text-primary mx-auto mb-2" />
        <p className="text-sm font-bold text-text-primary">
          هنوز پیلار یا کلاستری برای رسم درخت ثبت نشده است.
        </p>
        <p className="text-xs text-text-secondary mt-1">
          ابتدا یک پیلار جدید بسازید یا از دکمه «پیشنهاد پیلار هوشمند» استفاده کنید.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-surface border border-border rounded-2xl card-elevated overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-border bg-surface-subtle/60">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1.5 font-semibold text-text-primary">
            <span className="w-2.5 h-2.5 rounded-full bg-primary" />
            سایت و پیلار اصلی
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-0.5 bg-[#94B8AB]" />
            زیرمجموعه کلاستر
          </span>
          <span className="inline-flex items-center gap-1.5 text-geo-teal font-medium">
            <span className="w-5 border-t-2 border-dashed border-geo-teal" />
            لینک داخلی کلاستر ← پیلار
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Zoom controls */}
          <div className="inline-flex items-center gap-1 rounded-lg bg-surface border border-border p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
              aria-label="کوچک‌نمایی"
              className="p-1.5 rounded-md hover:bg-surface-subtle text-text-primary cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-bold text-text-secondary tabular-nums min-w-[42px] text-center">
              {toPersianDigits(Math.round(zoom * 100))}٪
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
              aria-label="بزرگ‌نمایی"
              className="p-1.5 rounded-md hover:bg-surface-subtle text-text-primary cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="بازنشانی بزرگ‌نمایی"
              title="بازنشانی"
              className="p-1.5 rounded-md hover:bg-surface-subtle text-text-secondary hover:text-text-primary cursor-pointer border-r border-border"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={exporting !== null}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold hover:bg-primary-hover transition-colors cursor-pointer disabled:opacity-60"
          >
            <FileImage className="w-3.5 h-3.5" />
            {exporting === 'png' ? 'در حال خروجی...' : 'دانلود PNG'}
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            disabled={exporting !== null}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border text-text-primary text-xs font-bold hover:bg-surface-subtle transition-colors cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            {exporting === 'svg' ? 'در حال خروجی...' : 'دانلود SVG'}
          </button>
        </div>
      </div>

      {/* Native HTML RTL Tree Cards + Dynamic SVG Connectors */}
      <div className="overflow-auto bg-canvas/85 p-4 sm:p-6">
        <div
          ref={canvasRef}
          dir="rtl"
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'top right',
          }}
          className="relative min-w-[880px] flex items-center gap-14 sm:gap-16 py-2 transition-transform duration-150"
        >
          {/* SVG Connectors Behind Cards */}
          <svg
            aria-hidden="true"
            width={svgSize.width}
            height={svgSize.height}
            viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
            className="pointer-events-none absolute inset-0 z-0 overflow-visible"
          >
            <defs>
              <marker
                id="tree-arrow-primary"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#059669" />
              </marker>
              <marker
                id="tree-arrow-teal"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#0F766E" />
              </marker>
            </defs>

            {edges.map((edge) => {
              if (edge.kind === 'root-pillar') {
                return (
                  <path
                    key={edge.id}
                    d={edge.d}
                    fill="none"
                    stroke="#059669"
                    strokeWidth={2}
                    markerEnd="url(#tree-arrow-primary)"
                  />
                );
              }
              if (edge.kind === 'pillar-cluster') {
                return (
                  <path
                    key={edge.id}
                    d={edge.d}
                    fill="none"
                    stroke="#9EC4B6"
                    strokeWidth={1.6}
                  />
                );
              }
              return (
                <path
                  key={edge.id}
                  d={edge.d}
                  fill="none"
                  stroke="#0F766E"
                  strokeWidth={1.25}
                  strokeDasharray="5 4"
                  markerEnd="url(#tree-arrow-teal)"
                />
              );
            })}
          </svg>

          {/* Column 1 (Right in RTL): Site Root */}
          <div className="relative z-10 w-[220px] shrink-0">
            <div
              ref={rootRef}
              className="rounded-2xl bg-primary text-on-primary p-4 card-elevated-lg border border-primary-hover/30"
            >
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-primary-tint mb-2">
                <Globe2 className="w-3.5 h-3.5" />
                سایت مرجع (ریشه)
              </div>
              <p className="text-base font-bold leading-snug break-words">{projectName}</p>
              <p className="text-xs text-primary-soft/90 mt-1 break-all" dir="ltr">
                {projectDomain}
              </p>
              <div className="mt-3 pt-2.5 border-t border-white/20 flex items-center justify-between text-[11px] text-primary-soft tabular-nums">
                <span>{toPersianDigits(folders.length)} پیلار</span>
                <span>{toPersianDigits(totalClusters)} کلاستر</span>
              </div>
            </div>
          </div>

          {/* Columns 2 & 3 (Middle & Left in RTL): Pillar rows aligned with Clusters */}
          <div className="relative z-10 flex-1 space-y-6">
            {normalizedFolders.map(({ folder, pillarItem, clusterItems }) => {
              const pStatus = getItemStatusMeta(pillarItem);
              const targetPillarItem = pillarItem ?? folder.items[0];
              return (
                <div key={folder.id} className="flex items-center gap-14 sm:gap-16">
                  {/* Pillar Card */}
                  <button
                    type="button"
                    ref={(el) => {
                      if (el) pillarRefs.current.set(folder.id, el);
                      else pillarRefs.current.delete(folder.id);
                    }}
                    onClick={() => targetPillarItem && onSelectNode?.(folder, targetPillarItem)}
                    className="w-[265px] shrink-0 text-right rounded-2xl bg-surface border-2 border-primary/80 p-3.5 card-elevated hover:border-primary hover:bg-primary-soft/20 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-soft text-primary text-[10.5px] font-bold whitespace-nowrap">
                        <FolderTree className="w-3 h-3 shrink-0" />
                        سطح ۱: پیلار
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${pStatus.pillClass}`}
                      >
                        {pStatus.tone === 'ready' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : pStatus.tone === 'approved' ? (
                          <Sparkles className="w-3 h-3" />
                        ) : (
                          <Clock3 className="w-3 h-3" />
                        )}
                        {pStatus.label}
                      </span>
                    </div>
                    <p className="text-[13.5px] font-bold text-text-primary leading-snug break-words group-hover:text-primary transition-colors">
                      {folder.title}
                    </p>
                    <p className="text-[11px] text-text-secondary mt-1.5 tabular-nums">
                      {toPersianDigits(clusterItems.length)} کلاستر متصل
                    </p>
                  </button>

                  {/* Cluster Cards */}
                  <div className="flex-1 space-y-2.5 min-w-[290px]">
                    {clusterItems.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-border-strong bg-surface/75 px-3.5 py-3 text-xs text-text-secondary">
                        هنوز کلاستری زیر این پیلار تعریف نشده است.
                      </div>
                    ) : (
                      clusterItems.map((cluster) => {
                        const cStatus = getItemStatusMeta(cluster);
                        return (
                          <button
                            key={cluster.id}
                            type="button"
                            ref={(el) => {
                              if (el) clusterRefs.current.set(cluster.id, el);
                              else clusterRefs.current.delete(cluster.id);
                            }}
                            onClick={() => onSelectNode?.(folder, cluster)}
                            className="w-full text-right rounded-xl bg-surface border border-border px-3.5 py-2.5 card-elevated hover:border-primary hover:bg-primary-soft/20 transition-all cursor-pointer group"
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-geo-teal whitespace-nowrap">
                                <span className="px-1.5 py-0.5 rounded bg-geo-teal-soft text-on-geo-teal-soft">
                                  سطح ۲: کلاستر
                                </span>
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-text-secondary">
                                  <Link2 className="w-3 h-3" />
                                  لینک ← پیلار
                                </span>
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${cStatus.pillClass}`}
                              >
                                {cStatus.label}
                              </span>
                            </div>
                            <p className="text-[12.5px] font-bold text-text-primary leading-relaxed break-words group-hover:text-primary transition-colors">
                              {cluster.title}
                            </p>
                            {cluster.subtopics && cluster.subtopics.length > 0 && (
                              <div className="mt-2 pt-1.5 border-t border-border/70 flex flex-col gap-1">
                                {cluster.subtopics.map((sub, sIdx) => (
                                  <div
                                    key={`${cluster.id}-sub-${sIdx}`}
                                    className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-canvas border border-border text-[10.5px] text-text-primary"
                                  >
                                    <span className="px-1.5 py-0.5 rounded bg-surface-subtle text-text-secondary text-[9.5px] font-bold shrink-0">
                                      سطح ۳: زیرموضوع
                                    </span>
                                    <span className="truncate">{sub}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer note */}
      <div className="px-4 py-2.5 border-t border-border bg-surface text-[11.5px] text-text-secondary flex flex-wrap items-center justify-between gap-2">
        <span>روی هر کارت پیلار یا کلاستر کلیک کنید تا پرامپت متن و تصویر همان مقاله باز شود.</span>
        <span className="tabular-nums font-bold text-text-primary">
          مجموع: {toPersianDigits(folders.length)} پیلار و {toPersianDigits(totalClusters)} کلاستر
        </span>
      </div>
    </div>
  );
}
