import TextMatchCutTool from './TextMatchCutTool'
import { ToolAdWrapper } from '@/components/ToolAdWrapper'

/**
 * 中文页（/zh/text-match-cut）：只做语言壳，工具实现统一在 TextMatchCutTool 里，
 * 与 /text-match-cut 共用同一份组件和交互逻辑。
 */
export default function ZhTextMatchCutPage() {
  return (
    <ToolAdWrapper locale="zh">
      <TextMatchCutTool locale="zh" />
    </ToolAdWrapper>
  )
}
