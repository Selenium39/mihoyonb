import { AudioEditorTool } from '@/components/audio/AudioEditorTool'
import { ToolAdWrapper } from '@/components/ToolAdWrapper'

export default function ZhAudioTrimmerPage() {
  return (
    <ToolAdWrapper locale="zh">
      <AudioEditorTool mode="audio_trimmer" locale="zh" />
    </ToolAdWrapper>
  )
}
