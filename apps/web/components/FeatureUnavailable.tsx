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
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 mb-6">
        <Icon aria-hidden="true" className="w-8 h-8" />
      </div>
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-3">{title}</h1>
      <p role="status" className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">
        {message}
      </p>
    </main>
  )
}
