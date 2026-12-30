import { useEffect, useId, useRef, type ReactNode } from 'react'

interface Props { title: string; busy: boolean; onCancel: () => void; children: ReactNode }

export default function BottomSheet({ title, busy, onCancel, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current!
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    previous?.blur()
    // Native dialog provides top-layer placement and makes the rest of the page inert.
    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.setAttribute('open', '') // DOM-only test environments / older browsers.
    dialog.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true })
    return () => {
      if (typeof dialog.close === 'function') dialog.close()
      document.body.style.overflow = overflow
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={titleId} aria-modal="true" aria-busy={busy}
      onCancel={(event) => { event.preventDefault(); if (!busy) onCancel() }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || busy) return
        const box = event.currentTarget.getBoundingClientRect()
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onCancel()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') { event.preventDefault(); if (!busy) onCancel(); return }
        if (event.key !== 'Tab') return
        const items = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [tabindex="0"]')]
        const first = items[0], last = items.at(-1)
        if (!first) { event.preventDefault(); return }
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }}
      className="fixed inset-x-0 top-auto bottom-0 m-0 mx-auto max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-0 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-black/40">
      <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <h2 id={titleId} className="mb-4 text-xl font-bold">{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
