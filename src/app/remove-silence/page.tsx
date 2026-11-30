import { AudioEditorTool } from '@/components/audio/AudioEditorTool'
import { ToolAdWrapper } from '@/components/ToolAdWrapper'

export default function EnRemoveSilencePage() {
  return (
    <ToolAdWrapper locale="en">
      <AudioEditorTool mode="remove_silence" locale="en" />
    </ToolAdWrapper>
  )
}
