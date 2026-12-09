'use client'

import { useEffect, useRef, useState } from 'react'
import { ImagePlus, AlertCircle, Info } from 'lucide-react'
import {
  ACCEPTED_IMAGE_INPUT,
  MAX_IMAGE_FILE_SIZE,
  isSupportedImageFile,
} from '@/lib/image-tools'

export interface BatchDropzoneCopy {
  idleTitle: string
  idleHint: string
  pasteHint: string
  gifNote: string
  errorInvalidType: (name: string) => string
  errorTooLarge: (name: string) => string
}

interface BatchImageDropzoneProps {
  copy: BatchDropzoneCopy
  onFilesAccepted: (files: File[]) => void
  compact?: boolean
  hasGif?: boolean
}

export function BatchImageDropzone({
  copy,
  onFilesAccepted,
  compact = false,
  hasGif = false,
}: BatchImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [errors, setErrors] = useState<string[]>([])

  const processIncomingFiles = (incoming: FileList | File[]) => {
    const fileArray = Array.from(incoming)
    if (fileArray.length === 0) return

    const valid: File[] = []
    const nextErrors: string[] = []

    for (const file of fileArray) {
      if (!isSupportedImageFile(file)) {
        nextErrors.push(copy.errorInvalidType(file.name || 'file'))
        continue
      }
      if (file.size > MAX_IMAGE_FILE_SIZE) {
        nextErrors.push(copy.errorTooLarge(file.name || 'file'))
        continue
      }
      valid.push(file)
    }

    setErrors(nextErrors)
    if (valid.length > 0) {
      onFilesAccepted(valid)
    }
  }

  // 全局粘贴支持（Ctrl+V / Cmd+V 粘贴剪贴板图片）
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }
      const items = e.clipboardData?.items
      if (!items) return

      const pastedFiles: File[] = []
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i]
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile()
          if (f) pastedFiles.push(f)
        }
      }
      if (pastedFiles.length > 0) {
        e.preventDefault()
        processIncomingFiles(pastedFiles)
      }
    }

    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  })

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragOver(true)
        }}
        onDragLeave={(e) => {
          e.preventDefault()
          setIsDragOver(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragOver(false)
          if (e.dataTransfer.files?.length) {
            processIncomingFiles(e.dataTransfer.files)
          }
        }}
        className={`relative rounded-xl border-2 border-dashed transition-colors cursor-pointer text-center ${
          compact ? 'px-4 py-5' : 'px-6 py-10'
        } ${
          isDragOver
            ? 'border-primary bg-primary/5'
            : 'border-muted-foreground/25 hover:border-primary/60 hover:bg-muted/30'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_IMAGE_INPUT}
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              processIncomingFiles(e.target.files)
            }
            e.target.value = ''
          }}
        />
        <div className="flex flex-col items-center justify-center gap-2">
          <div className="rounded-full bg-primary/10 p-3 text-primary">
            <ImagePlus size={compact ? 20 : 26} />
          </div>
          <p className="text-sm sm:text-base font-medium text-foreground">
            {copy.idleTitle}
          </p>
          <p className="text-xs text-muted-foreground max-w-md">
            {copy.idleHint}
          </p>
          <p className="text-[11px] text-muted-foreground/80">
            {copy.pasteHint}
          </p>
        </div>
      </div>

      {hasGif && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          <Info size={14} className="mt-0.5 flex-shrink-0" />
          <span>{copy.gifNote}</span>
        </div>
      )}

      {errors.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-xs text-destructive space-y-1"
        >
          {errors.map((err, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
              <span>{err}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
