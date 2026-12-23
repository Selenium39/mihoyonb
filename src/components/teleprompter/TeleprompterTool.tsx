'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  FileText,
  FlipHorizontal,
  Gauge,
  Maximize2,
  Mic,
  Minus,
  Monitor,
  Moon,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Video,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { trackToolUse } from '@/lib/analytics'
import type { Locale } from '@/lib/i18n'
import { getTeleprompterCopy } from '@/app/(en)/teleprompter/copy'
import {
  DEFAULT_SETTINGS,
  FONT_SIZE_MAX,
  FONT_SIZE_MIN,
  FONT_SIZE_STEP,
  LINE_HEIGHT_MAX,
  LINE_HEIGHT_MIN,
  LINE_HEIGHT_STEP,
  SPEED_MAX,
  SPEED_MIN,
  clampFontSize,
  clampLineHeight,
  clampSpeedLevel,
  getScriptStats,
  loadSavedScript,
  loadSavedSettings,
  saveScriptDraft,
  saveSettings,
  type TeleprompterSettings,
} from '@/lib/teleprompter'
import { TeleprompterOverlay } from './TeleprompterOverlay'

const FEATURE_ICONS = [Gauge, FlipHorizontal, ShieldCheck, Smartphone]
const SCENARIO_ICONS = [Video, Monitor, Mic, Sparkles]

export interface TeleprompterToolProps {
  locale: Locale
}

export function TeleprompterTool({ locale }: TeleprompterToolProps) {
  const copy = getTeleprompterCopy(locale)

  const [script, setScript] = useState<string>('')
  const [settings, setSettings] = useState<TeleprompterSettings>(DEFAULT_SETTINGS)
  const [hydrated, setHydrated] = useState<boolean>(false)
  const [draftSaved, setDraftSaved] = useState<boolean>(false)
  const [importError, setImportError] = useState<string | null>(null)
  const [isPrompting, setIsPrompting] = useState<boolean>(false)

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Restore saved draft & settings from localStorage on client mount
  useEffect(() => {
    const savedScript = loadSavedScript()
    const savedSettings = loadSavedSettings()
    if (savedScript) {
      setScript(savedScript)
      setDraftSaved(true)
    }
    setSettings(savedSettings)
    setHydrated(true)
  }, [])

  // Auto-save script draft to localStorage after hydration
  useEffect(() => {
    if (!hydrated) return
    const ok = saveScriptDraft(script)
    setDraftSaved(ok && script.length > 0)
  }, [script, hydrated])

  // Persist settings to localStorage after hydration
  useEffect(() => {
    if (!hydrated) return
    saveSettings(settings)
  }, [settings, hydrated])

  const updateSettings = useCallback((patch: Partial<TeleprompterSettings>) => {
    setSettings((prev) => ({
      ...prev,
      ...patch,
    }))
  }, [])

  const stats = useMemo(() => getScriptStats(script), [script])
  const durationLabel = useMemo(
    () => copy.editor.formatDuration(stats.estimatedSeconds),
    [copy.editor, stats.estimatedSeconds]
  )

  const handleImportClick = () => {
    setImportError(null)
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const isTextLike =
      file.type === 'text/plain' ||
      file.type === '' ||
      file.name.toLowerCase().endsWith('.txt')

    if (!isTextLike) {
      setImportError(copy.editor.importError)
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScript(reader.result)
        setImportError(null)
        trackToolUse('teleprompter', 'import_txt', { chars: reader.result.length })
      } else {
        setImportError(copy.editor.importError)
      }
    }
    reader.onerror = () => {
      setImportError(copy.editor.importError)
    }
    reader.readAsText(file, 'utf-8')
  }

  const handleLoadSample = () => {
    setImportError(null)
    setScript(copy.editor.sampleScript)
  }

  const handleClear = () => {
    setImportError(null)
    setScript('')
  }

  const handleStartPrompting = () => {
    if (!script.trim()) return
    trackToolUse('teleprompter', 'start', {
      mirrored: settings.mirrored,
      theme: settings.theme,
      speedLevel: settings.speedLevel,
      chars: script.length,
    })
    setIsPrompting(true)
  }

  const handleExitPrompting = useCallback(() => {
    setIsPrompting(false)
  }, [])

  const speedDescriptor =
    copy.settings.speedDescriptors[settings.speedLevel - 1] ?? ''

  const previewText = useMemo(() => {
    const trimmed = script.trim()
    if (!trimmed) return copy.settings.previewEmpty
    return trimmed.slice(0, 260)
  }, [script, copy.settings.previewEmpty])

  return (
    <div className="bg-background min-h-screen">
      <div className="container mx-auto py-8 px-4">
        {/* Page Header */}
        <div className="mb-6 text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3 flex items-center justify-center gap-2.5">
            <Monitor className="h-8 w-8 text-blue-600 dark:text-blue-400 shrink-0" />
            {copy.hero.title}
          </h1>
          <p className="text-sm md:text-lg text-muted-foreground max-w-2xl mx-auto">
            {copy.hero.intro}
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            {copy.hero.privacyBadge}
          </p>
        </div>

        {/* Main Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
          {/* Left Column: Script Editor */}
          <div className="lg:col-span-8 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base md:text-lg">
                  <span className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    {copy.editor.cardTitle}
                  </span>
                  <span className="text-xs font-normal text-muted-foreground tabular-nums">
                    {copy.editor.stats(stats.chars, stats.words, durationLabel)}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Editor Action Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".txt,text/plain"
                      onChange={handleFileChange}
                      className="hidden"
                      aria-hidden="true"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleImportClick}
                      className="min-h-[38px] gap-1.5"
                    >
                      <Upload className="h-4 w-4" />
                      {copy.editor.importTxt}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleLoadSample}
                      className="min-h-[38px] gap-1.5"
                    >
                      <Sparkles className="h-4 w-4" />
                      {copy.editor.loadSample}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleClear}
                      disabled={!script}
                      className="min-h-[38px] gap-1.5 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                      {copy.editor.clear}
                    </Button>
                  </div>

                  {draftSaved && (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                      <Check className="h-3.5 w-3.5" />
                      {copy.editor.draftSaved}
                    </span>
                  )}
                </div>

                {importError && (
                  <p className="text-xs text-destructive" role="alert">
                    {importError}
                  </p>
                )}

                {/* Multiline Script Input */}
                <Textarea
                  value={script}
                  onChange={(e) => {
                    setScript(e.target.value)
                    if (importError) setImportError(null)
                  }}
                  placeholder={copy.editor.placeholder}
                  aria-label={copy.editor.ariaLabel}
                  data-testid="teleprompter-script-input"
                  className="min-h-[320px] md:min-h-[380px] resize-y text-base leading-7 font-normal"
                />

                {/* Primary Start CTA */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                  <Button
                    type="button"
                    size="lg"
                    onClick={handleStartPrompting}
                    disabled={!script.trim()}
                    data-testid="start-teleprompter-btn"
                    className="w-full sm:w-auto min-h-[48px] px-6 text-base font-semibold gap-2"
                  >
                    <Play className="h-5 w-5" />
                    {copy.editor.startButton}
                    <Maximize2 className="h-4 w-4 opacity-80" />
                  </Button>
                  {!script.trim() && (
                    <p className="text-xs text-muted-foreground">
                      {copy.editor.emptyNotice}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Settings & Live Mini Preview */}
          <div className="lg:col-span-4 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between text-base md:text-lg">
                  <span className="flex items-center gap-2">
                    <Sliders className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    {copy.settings.cardTitle}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSettings({ ...DEFAULT_SETTINGS })}
                    className="h-8 px-2 text-xs text-muted-foreground"
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1" />
                    {copy.settings.resetButton}
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Scroll Speed (1-10) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">
                      {copy.settings.speedLabel}
                    </Label>
                    <span className="text-xs font-semibold text-primary tabular-nums">
                      {copy.settings.speedLevelValue(settings.speedLevel, SPEED_MAX)} ·{' '}
                      {speedDescriptor}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={copy.prompter.slowerAria}
                      disabled={settings.speedLevel <= SPEED_MIN}
                      onClick={() =>
                        updateSettings({
                          speedLevel: clampSpeedLevel(settings.speedLevel - 1),
                        })
                      }
                      className="h-9 w-9 shrink-0"
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <Slider
                      aria-label={copy.settings.speedLabel}
                      min={SPEED_MIN}
                      max={SPEED_MAX}
                      step={1}
                      value={[settings.speedLevel]}
                      onValueChange={([val]) => {
                        if (typeof val === 'number') {
                          updateSettings({ speedLevel: clampSpeedLevel(val) })
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={copy.prompter.fasterAria}
                      disabled={settings.speedLevel >= SPEED_MAX}
                      onClick={() =>
                        updateSettings({
                          speedLevel: clampSpeedLevel(settings.speedLevel + 1),
                        })
                      }
                      className="h-9 w-9 shrink-0"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Font Size */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">
                      {copy.settings.fontSizeLabel}
                    </Label>
                    <span className="text-xs font-semibold tabular-nums">
                      {settings.fontSize}px
                    </span>
                  </div>
                  <Slider
                    aria-label={copy.settings.fontSizeLabel}
                    min={FONT_SIZE_MIN}
                    max={FONT_SIZE_MAX}
                    step={FONT_SIZE_STEP}
                    value={[settings.fontSize]}
                    onValueChange={([val]) => {
                      if (typeof val === 'number') {
                        updateSettings({ fontSize: clampFontSize(val) })
                      }
                    }}
                  />
                </div>

                {/* Line Height */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">
                      {copy.settings.lineHeightLabel}
                    </Label>
                    <span className="text-xs font-semibold tabular-nums">
                      {settings.lineHeight.toFixed(1)}×
                    </span>
                  </div>
                  <Slider
                    aria-label={copy.settings.lineHeightLabel}
                    min={LINE_HEIGHT_MIN}
                    max={LINE_HEIGHT_MAX}
                    step={LINE_HEIGHT_STEP}
                    value={[settings.lineHeight]}
                    onValueChange={([val]) => {
                      if (typeof val === 'number') {
                        updateSettings({ lineHeight: clampLineHeight(val) })
                      }
                    }}
                  />
                </div>

                {/* Mirror Mode Toggle */}
                <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <Label className="text-sm font-medium flex items-center gap-1.5">
                        <FlipHorizontal className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        {copy.settings.mirrorLabel}
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {copy.settings.mirrorHint}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant={settings.mirrored ? 'default' : 'outline'}
                    size="sm"
                    aria-pressed={settings.mirrored}
                    data-testid="setup-mirror-toggle"
                    onClick={() => updateSettings({ mirrored: !settings.mirrored })}
                    className="w-full min-h-[40px] gap-2"
                  >
                    <FlipHorizontal className="h-4 w-4" />
                    {settings.mirrored ? copy.settings.mirrorOn : copy.settings.mirrorOff}
                  </Button>
                </div>

                {/* Contrast Theme Selector */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">
                    {copy.settings.themeLabel}
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant={settings.theme === 'dark' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => updateSettings({ theme: 'dark' })}
                      className="min-h-[40px] gap-1.5 text-xs"
                    >
                      <Moon className="h-3.5 w-3.5" />
                      {copy.settings.themeDark}
                    </Button>
                    <Button
                      type="button"
                      variant={settings.theme === 'light' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => updateSettings({ theme: 'light' })}
                      className="min-h-[40px] gap-1.5 text-xs"
                    >
                      <Sun className="h-3.5 w-3.5" />
                      {copy.settings.themeLight}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Live Mini Preview */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-sm font-semibold">
                  <span>{copy.settings.previewTitle}</span>
                  {settings.mirrored && (
                    <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-900/60 dark:text-blue-200">
                      {copy.settings.previewMirroredBadge}
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className={`h-36 overflow-hidden rounded-md border p-4 transition-colors ${
                    settings.theme === 'dark'
                      ? 'bg-black text-white border-neutral-800'
                      : 'bg-white text-neutral-950 border-neutral-200'
                  }`}
                >
                  <div
                    className={`whitespace-pre-wrap break-words ${
                      script.trim() ? '' : 'opacity-50'
                    }`}
                    style={{
                      fontSize: `${Math.max(13, Math.round(settings.fontSize * 0.36))}px`,
                      lineHeight: settings.lineHeight,
                      transform: settings.mirrored ? 'scaleX(-1)' : undefined,
                    }}
                  >
                    {previewText}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* SEO Content Section */}
        <div className="mt-14 space-y-12 text-foreground">
          {/* Features */}
          <section>
            <h2 className="mb-6 text-center text-2xl font-bold">
              {copy.sections.features}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {copy.features.map((feature, index) => {
                const Icon = FEATURE_ICONS[index] ?? ShieldCheck
                return (
                  <Card key={feature.title}>
                    <CardContent className="p-5 text-center">
                      <Icon className="mx-auto mb-3 h-8 w-8 text-primary" />
                      <h3 className="mb-1.5 font-semibold">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </section>

          {/* How to Use Steps */}
          <section>
            <h2 className="mb-6 text-center text-2xl font-bold">
              {copy.sections.steps}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {copy.steps.map((item) => (
                <Card key={item.step}>
                  <CardContent className="p-5">
                    <span className="mb-2 inline-block rounded-md bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                      {item.step}
                    </span>
                    <h3 className="mb-1.5 font-semibold">{item.title}</h3>
                    <p className="text-sm leading-6 text-muted-foreground">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {/* Scenarios */}
          <section>
            <h2 className="mb-6 text-center text-2xl font-bold">
              {copy.sections.scenarios}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {copy.scenarios.map((scenario, index) => {
                const Icon = SCENARIO_ICONS[index] ?? Video
                return (
                  <Card key={scenario.title}>
                    <CardContent className="flex items-start gap-4 p-5">
                      <Icon className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
                      <div>
                        <h3 className="mb-1 font-semibold">{scenario.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {scenario.description}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </section>

          {/* FAQs */}
          <section>
            <h2 className="mb-6 text-center text-2xl font-bold">
              {copy.sections.faqs}
            </h2>
            <div className="mx-auto max-w-3xl space-y-4">
              {copy.faqs.map((item) => (
                <Card key={item.question}>
                  <CardContent className="p-5">
                    <h3 className="mb-2 font-semibold">{item.question}</h3>
                    <p className="text-sm leading-6 text-muted-foreground">
                      {item.answer}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Fullscreen / Full-Viewport Prompter Mode (Zero Ads) */}
      {isPrompting && (
        <TeleprompterOverlay
          script={script}
          settings={settings}
          copy={copy}
          onUpdateSettings={updateSettings}
          onExit={handleExitPrompting}
        />
      )}
    </div>
  )
}
