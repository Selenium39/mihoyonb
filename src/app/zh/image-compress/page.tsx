import { ImageCompressTool } from '@/components/image-tools/ImageCompressTool'
import { ToolAdWrapper } from '@/components/ToolAdWrapper'

export default function ZhImageCompressPage() {
  return (
    <ToolAdWrapper locale="zh">
      <ImageCompressTool locale="zh" />
    </ToolAdWrapper>
  )
}
