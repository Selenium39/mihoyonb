import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ResolvedNavTool } from '@/config/navigation'

interface ToolCardProps {
  tool: ResolvedNavTool
  ctaLabel: string
}

/** 全站复用的工具卡片（首页与分类落地页共用） */
export function ToolCard({ tool, ctaLabel }: ToolCardProps) {
  const Icon = tool.icon
  return (
    <Link
      href={tool.href}
      className="block h-full rounded-xl group/card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Card className="h-full hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-3 text-base">
            <div
              className={`w-9 h-9 ${tool.chipClass} rounded-lg flex items-center justify-center flex-shrink-0`}
            >
              <Icon className={`w-4 h-4 ${tool.iconClass}`} />
            </div>
            <span>{tool.name}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground leading-relaxed">{tool.description}</p>
          <span className="inline-flex items-center gap-1 mt-3 text-sm font-medium text-primary group-hover/card:underline">
            {ctaLabel}
            <ArrowRight className="w-4 h-4" />
          </span>
        </CardContent>
      </Card>
    </Link>
  )
}
