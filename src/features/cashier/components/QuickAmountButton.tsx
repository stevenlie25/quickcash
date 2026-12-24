import type { ReactNode } from 'react'

interface QuickAmountButtonProps {
  children: ReactNode
  onClick: () => void
  selected?: boolean
  accent?: boolean
}

export default function QuickAmountButton({
  children,
  onClick,
  selected,
  accent = false,
}: QuickAmountButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`min-h-11 w-full rounded-xl px-2 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 ${
        selected
          ? 'bg-green-700 text-white'
          : accent
            ? 'bg-green-50 text-green-800 hover:bg-green-100'
            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
      }`}
    >
      {children}
    </button>
  )
}