import { AudioEditorTool } from '@/components/audio/AudioEditorTool'
import { ToolAdWrapper } from '@/components/ToolAdWrapper'

export default function EnAudioTrimmerPage() {
  return (
    <ToolAdWrapper locale="en">
      <AudioEditorTool mode="audio_trimmer" locale="en" />
    </ToolAdWrapper>
  )
}
