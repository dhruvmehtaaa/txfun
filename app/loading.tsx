export default function Loading() {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center">
      <div className="text-center">
        <div className="w-14 h-14 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-ink-faint font-mono text-sm uppercase tracking-wide">Loading board&hellip;</p>
      </div>
    </div>
  )
}
