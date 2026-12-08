import type { ComponentType, SVGProps } from 'react'

/**
 * Full-page notice for a feature this deployment can't serve yet, for
 * example image generation or the knowledge base when no OpenAI key is set.
 */
export default function FeatureUnavailable({
  title,
  message,
  Icon,
}: {
  title: string
  message: string
  Icon: ComponentType<SVGProps<SVGSVGElement>>
}) {
  return (
    <main id="main-content" tabIndex={-1} className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-muted text-muted-foreground mb-6">
        <Icon aria-hidden="true" className="w-8 h-8" />
      </div>
      <h1 className="text-2xl font-semibold text-foreground mb-3">{title}</h1>
      <p role="status" className="text-muted-foreground max-w-md mx-auto">
        {message}
      </p>
    </main>
  )
}
