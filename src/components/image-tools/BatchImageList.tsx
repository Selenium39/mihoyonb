'use client'

import { Download, FileArchive, Loader2, Trash2, X, AlertCircle, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  formatBytes,
  getFormatLabel,
  type OutputMime,
  type ProcessedImageResult,
} from '@/lib/image-tools'

export interface BatchImageItem {
  id: string
  file: File
  previewUrl: string
  srcWidth: number
  srcHeight: number
  isGif: boolean
  status: 'processing' | 'done' | 'error'
  result?: ProcessedImageResult
  error?: string
}

export interface BatchListCopy {
  listTitle: (count: number) => string
  totalSummary: (
    origSize: string,
    outSize: string,
    savingsText: string | null
  ) => string
  downloadZip: (count: number) => string
  zipping: string
  clearAll: string
  processing: string
  downloadSingle: string
  removeItem: string
  gifBadge: string
  savedLabel: (pct: string) => string
  largerLabel: (pct: string) => string
  unchangedLabel: string
  outputFormatBadge: (mime: OutputMime) => string
}

interface BatchImageListProps {
  items: BatchImageItem[]
  copy: BatchListCopy
  showSavings?: boolean
  isZipping: boolean
  onDownloadOne: (item: BatchImageItem) => void
  onDownloadZip: () => void
  onRemoveOne: (id: string) => void
  onClearAll: () => void
}

function computeSavingsPct(origBytes: number, outBytes: number): number {
  if (origBytes <= 0) return 0
  return ((origBytes - outBytes) / origBytes) * 100
}

export function BatchImageList({
  items,
  copy,
  showSavings = false,
  isZipping,
  onDownloadOne,
  onDownloadZip,
  onRemoveOne,
  onClearAll,
}: BatchImageListProps) {
  if (items.length === 0) return null

  const doneItems = items.filter((item) => item.status === 'done' && item.result)
  const totalOrig = doneItems.reduce((sum, item) => sum + item.file.size, 0)
  const totalOut = doneItems.reduce((sum, item) => sum + (item.result?.size ?? 0), 0)

  let overallSavingsText: string | null = null
  if (showSavings && doneItems.length > 0 && totalOrig > 0) {
    const pct = computeSavingsPct(totalOrig, totalOut)
    if (pct > 0.05) {
      overallSavingsText = copy.savedLabel(pct.toFixed(1))
    } else if (pct < -0.05) {
      overallSavingsText = copy.largerLabel(Math.abs(pct).toFixed(1))
    } else {
      overallSavingsText = copy.unchangedLabel
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">{copy.listTitle(items.length)}</CardTitle>
            {doneItems.length > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                {copy.totalSummary(
                  formatBytes(totalOrig),
                  formatBytes(totalOut),
                  overallSavingsText
                )}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              size="sm"
              disabled={doneItems.length === 0 || isZipping}
              onClick={onDownloadZip}
            >
              {isZipping ? (
                <>
                  <Loader2 size={14} className="mr-1.5 animate-spin" />
                  {copy.zipping}
                </>
              ) : (
                <>
                  <FileArchive size={14} className="mr-1.5" />
                  {copy.downloadZip(doneItems.length)}
                </>
              )}
            </Button>
            <Button size="sm" variant="outline" onClick={onClearAll}>
              <Trash2 size={14} className="mr-1.5" />
              {copy.clearAll}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-2.5">
        {items.map((item) => {
          const res = item.result
          const savingsPct =
            showSavings && res ? computeSavingsPct(item.file.size, res.size) : null

          return (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border bg-card p-3"
            >
              {/* 缩略图 + 文件信息 */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="h-14 w-14 flex-shrink-0 rounded-md border bg-muted/30 overflow-hidden flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-sm font-medium text-foreground truncate">
                      {item.file.name}
                    </span>
                    {item.isGif && (
                      <span className="flex-shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                        {copy.gifBadge}
                      </span>
                    )}
                    {res && (
                      <span className="flex-shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {copy.outputFormatBadge(res.mime) || getFormatLabel(res.mime)}
                      </span>
                    )}
                  </div>

                  {item.status === 'processing' && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Loader2 size={12} className="animate-spin" />
                      <span>{copy.processing}</span>
                    </div>
                  )}

                  {item.status === 'error' && (
                    <div className="flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle size={12} />
                      <span>{item.error}</span>
                    </div>
                  )}

                  {item.status === 'done' && res && (
                    <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
                      <span>{formatBytes(item.file.size)}</span>
                      <ArrowRight size={12} className="text-muted-foreground/60" />
                      <span className="font-medium text-foreground">
                        {formatBytes(res.size)}
                      </span>

                      {savingsPct !== null && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            savingsPct > 0.05
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : savingsPct < -0.05
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {savingsPct > 0.05
                            ? copy.savedLabel(savingsPct.toFixed(1))
                            : savingsPct < -0.05
                              ? copy.largerLabel(Math.abs(savingsPct).toFixed(1))
                              : copy.unchangedLabel}
                        </span>
                      )}

                      <span className="text-[11px] text-muted-foreground/80">
                        {item.srcWidth}×{item.srcHeight}
                        {res.width !== item.srcWidth || res.height !== item.srcHeight
                          ? ` → ${res.width}×${res.height}`
                          : ''}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* 单项操作 */}
              <div className="flex items-center justify-end gap-1.5 flex-shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={item.status !== 'done' || !res}
                  onClick={() => onDownloadOne(item)}
                >
                  <Download size={14} className="mr-1.5" />
                  {copy.downloadSingle}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                  title={copy.removeItem}
                  aria-label={copy.removeItem}
                  onClick={() => onRemoveOne(item.id)}
                >
                  <X size={15} />
                </Button>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
