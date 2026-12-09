import { ImageCropTool } from '@/components/image-tools/ImageCropTool'
import { ToolAdWrapper } from '@/components/ToolAdWrapper'

export default function ZhImageCropPage() {
  return (
    <ToolAdWrapper locale="zh">
      <ImageCropTool locale="zh" />
    </ToolAdWrapper>
  )
}
