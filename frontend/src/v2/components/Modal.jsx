import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

// Shared dialog: dimmed backdrop, Esc to close, body scroll lock, click-out.
export default function Modal({ eyebrow, title, badge, onClose, children, footer, size = 'lg' }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const width = size === 'sm' ? 'max-w-md' : size === 'xl' ? 'max-w-4xl' : 'max-w-2xl'

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex cursor-pointer items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm sm:p-8"
      onClick={onClose}
    >
      <div
        className={`v2-rise relative my-auto w-full cursor-auto ${width} rounded-card border border-hairline-strong bg-surface shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b-2 border-ink p-6">
          <div className="min-w-0">
            {eyebrow && (
              <div className="mb-1 font-mono text-[11px] uppercase tracking-[0.16em] text-faint">
                {eyebrow}
              </div>
            )}
            <h2 className="truncate font-serif text-3xl font-bold tracking-tight text-ink">
              {title}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {badge}
            <button
              onClick={onClose}
              title="Close (Esc)"
              className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink cursor-pointer"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-6">{children}</div>
        {footer && <div className="border-t border-hairline px-6 py-3 text-xs text-faint">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
