import type { LucideIcon } from 'lucide-react'

interface PagePlaceholderProps {
  title: string
  description: string
  icon: LucideIcon
}

export default function PagePlaceholder({
  title,
  description,
  icon: Icon,
}: PagePlaceholderProps) {
  return (
    <section aria-labelledby="page-title">
      <h1
        id="page-title"
        className="text-2xl font-bold tracking-tight text-slate-900"
      >
        {title}
      </h1>

      <p className="mt-2 text-sm leading-6 text-slate-500">
        {description}
      </p>

      <div className="mt-6 rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-green-50 text-green-700">
          <Icon size={30} aria-hidden="true" />
        </div>

        <h2 className="mt-5 text-lg font-semibold text-slate-900">
          Segera tersedia
        </h2>

        <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-500">
          Fitur ini belum tersedia.
        </p>
      </div>
    </section>
  )
}