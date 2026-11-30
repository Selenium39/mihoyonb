import { AudioEditorTool } from '@/components/audio/AudioEditorTool'
import { ToolAdWrapper } from '@/components/ToolAdWrapper'

export default function ZhRemoveSilencePage() {
  return (
    <ToolAdWrapper locale="zh">
      <AudioEditorTool mode="remove_silence" locale="zh" />
    </ToolAdWrapper>
  )
}
