import QrDecodeTool from '@/app/zh/qr-decode/QrDecodeTool'
import { ToolAdWrapper } from '@/components/ToolAdWrapper'

export default function EnQrDecodePage() {
  return (
    <ToolAdWrapper locale="en">
      <QrDecodeTool locale="en" />
    </ToolAdWrapper>
  )
}
