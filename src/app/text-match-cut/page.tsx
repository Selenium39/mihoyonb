import TextMatchCutTool from '@/app/zh/text-match-cut/TextMatchCutTool'
import { ToolAdWrapper } from '@/components/ToolAdWrapper'

/**
 * 英文页（/text-match-cut）：与 /zh/text-match-cut 共用 TextMatchCutTool，
 * 仅切换 locale；文案来自同目录 copy.ts。
 */
export default function EnTextMatchCutPage() {
  return (
    <ToolAdWrapper locale="en">
      <TextMatchCutTool locale="en" />
    </ToolAdWrapper>
  )
}
