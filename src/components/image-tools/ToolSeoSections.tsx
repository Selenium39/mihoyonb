import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

export interface ToolSeoCopy {
  stepsTitle: string
  steps: ReadonlyArray<{ title: string; description: string }>
  featuresTitle: string
  features: ReadonlyArray<{ title: string; description: string }>
  faqsTitle: string
  faqs: ReadonlyArray<{ question: string; answer: string }>
}

interface ToolSeoSectionsProps {
  seo: ToolSeoCopy
  featureIcons: ReadonlyArray<LucideIcon>
}

export function ToolSeoSections({ seo, featureIcons }: ToolSeoSectionsProps) {
  return (
    <div className="mt-14 space-y-12">
      {/* 使用步骤 */}
      <section>
        <h2 className="text-2xl font-bold text-foreground mb-6 text-center">
          {seo.stepsTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {seo.steps.map((step, index) => (
            <Card key={step.title}>
              <CardContent className="p-5 space-y-2">
                <div className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                  {index + 1}
                </div>
                <h3 className="text-sm font-semibold text-foreground">{step.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {step.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 功能特性 */}
      <section>
        <h2 className="text-2xl font-bold text-foreground mb-6 text-center">
          {seo.featuresTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {seo.features.map((feature, index) => {
            const Icon = featureIcons[index] ?? featureIcons[0]
            return (
              <Card key={feature.title}>
                <CardContent className="p-5 space-y-2">
                  <Icon size={22} className="text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">{feature.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>

      {/* 常见问题 */}
      <section>
        <h2 className="text-2xl font-bold text-foreground mb-6 text-center">
          {seo.faqsTitle}
        </h2>
        <div className="max-w-3xl mx-auto space-y-3">
          {seo.faqs.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-lg border bg-card px-5 py-4"
            >
              <summary className="flex items-center justify-between cursor-pointer list-none text-sm font-medium text-foreground">
                <span>{faq.question}</span>
                <span className="text-muted-foreground transition-transform group-open:rotate-45 ml-4 flex-shrink-0">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
