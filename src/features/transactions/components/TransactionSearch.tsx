import { useRef } from 'react'
import { Search } from 'lucide-react'

interface TransactionSearchProps {
  value: string
  onValueChange: (value: string) => void
}

export default function TransactionSearch({
  value,
  onValueChange,
}: TransactionSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  function clearSearch() {
    onValueChange('')
    inputRef.current?.focus()
  }

  return (
    <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
      <label
        htmlFor="transaction-search"
        className="block text-sm font-semibold text-slate-700"
      >
        Cari transaksi
      </label>

      <div className="mt-2 flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
          />

          <input
            ref={inputRef}
            id="transaction-search"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={value}
            onChange={(event) => onValueChange(event.currentTarget.value)}
            placeholder="Nama, ID, nominal, catatan"
            aria-describedby="transaction-search-hint"
            className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-10 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-green-700 focus:ring-2 focus:ring-green-100 [&::-webkit-search-cancel-button]:appearance-none"
          />
        </div>

        <button
          type="button"
          onClick={clearSearch}
          disabled={value.length === 0}
          className="min-h-11 shrink-0 rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Hapus
        </button>
      </div>

      <p
        id="transaction-search-hint"
        className="mt-2 text-xs leading-5 text-slate-500"
      >
        Nominal dapat ditulis 300000 atau Rp300.000.
      </p>
    </div>
  )
}