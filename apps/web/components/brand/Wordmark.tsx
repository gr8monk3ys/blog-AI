import { cn } from '../../lib/cn'

/**
 * The typeset wordmark (DESIGN.md → Proposal: The Proofing Desk): "Blog AI" in
 * Schibsted Grotesk with a proofreader's caret, in the correction pencil,
 * under the space. Live text, so it scales with `font-size` on `className`.
 * The caret span splits the words visually, so the accessible name comes from
 * a screen-reader-only "Blog AI" and the visible letters are hidden from it.
 */
export function Wordmark({ className }: { className?: string }): React.ReactElement {
  return (
    <span className={cn('wordmark', className)}>
      <span className="sr-only">Blog AI</span>
      <span aria-hidden="true">
        Blog
        <span data-caret="">{' '}</span>
        AI
      </span>
    </span>
  )
}

export default Wordmark
