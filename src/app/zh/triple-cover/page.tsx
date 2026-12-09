import TripleCoverTool from './TripleCoverTool'
import { ToolAdWrapper } from '@/components/ToolAdWrapper'

/**
 * 中文页（/zh/triple-cover）：与 /triple-cover 共用 TripleCoverTool 组件。
 */
export default function ZhTripleCoverPage() {
  return (
    <ToolAdWrapper locale="zh">
      <TripleCoverTool locale="zh" />
    </ToolAdWrapper>
  )
}
