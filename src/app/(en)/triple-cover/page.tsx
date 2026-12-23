import TripleCoverTool from '@/app/zh/triple-cover/TripleCoverTool'
import { ToolAdWrapper } from '@/components/ToolAdWrapper'

/**
 * 英文页（/triple-cover）：与 /zh/triple-cover 共用 TripleCoverTool，仅切换 locale。
 */
export default function EnTripleCoverPage() {
  return (
    <ToolAdWrapper locale="en">
      <TripleCoverTool locale="en" />
    </ToolAdWrapper>
  )
}
