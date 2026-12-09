import { AudioConvertTool } from '@/components/audio/AudioConvertTool'
import { ToolAdWrapper } from '@/components/ToolAdWrapper'

export default function ZhAudioConvertPage() {
  return (
    <ToolAdWrapper locale="zh">
      <AudioConvertTool locale="zh" />
    </ToolAdWrapper>
  )
}
