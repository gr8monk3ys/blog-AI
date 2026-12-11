import { cn } from '../../lib/cn'

/**
 * The typeset wordmark (DESIGN.md → Proposal: The Proofing Desk): "Blog AI" in
 * Schibsted Grotesk with a proofreader's caret, in the correction pencil,
 * under the space. Live text, so it scales with `font-size` on `className`
 * and links that wrap it are named "Blog AI".
 */
export function Wordmark({ className }: { className?: string }): React.ReactElement {
  return (
    <span className={cn('wordmark', className)}>
      Blog
      <span data-caret="">{' '}</span>
      AI
    </span>
  )
}

export default Wordmark
