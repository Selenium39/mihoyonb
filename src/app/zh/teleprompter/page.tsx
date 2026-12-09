import { TeleprompterTool } from '@/components/teleprompter/TeleprompterTool'
import { ToolAdWrapper } from '@/components/ToolAdWrapper'

export default function ZhTeleprompterPage() {
  return (
    <ToolAdWrapper locale="zh">
      <TeleprompterTool locale="zh" />
    </ToolAdWrapper>
  )
}
