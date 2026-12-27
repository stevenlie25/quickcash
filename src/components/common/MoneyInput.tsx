import { useRef, useState } from 'react'

interface MoneyInputProps {
  id: string
  label: string
  value: number | null
  onValueChange: (value: number | null) => void
  error?: string
  onAppendZeros?: () => void
  disabled?: boolean
}

const numberFormatter = new Intl.NumberFormat('id-ID')

export default function MoneyInput({
  id,
  label,
  value,
  onValueChange,
  error,
  disabled = false,
  onAppendZeros,
}: MoneyInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isFocused, setIsFocused] = useState(false)
  const [inputError, setInputError] = useState<string | null>(null)

  const message = error || inputError
  const displayValue =
    value === null
      ? ''
      : isFocused
        ? String(value)
        : numberFormatter.format(value)

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold text-slate-700"
      >
        {label}
      </label>

      <div className="flex items-start gap-2">
      <div className="relative min-w-0 flex-1">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-sm font-semibold text-slate-500"
        >
          Rp
        </span>

        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          value={displayValue}
          placeholder="Belum diisi"
          aria-invalid={Boolean(message)}
          aria-describedby={`${id}-hint${message ? ` ${id}-error` : ''}`}
          onFocus={() => {
            setIsFocused(true)
            setInputError(null)
          }}
          onBlur={() => {
            setIsFocused(false)
            setInputError(null)
          }}
          onChange={(event) => {
            const rawValue = event.currentTarget.value

            if (rawValue === '') {
              setInputError(null)
              onValueChange(null)
              return
            }

            if (!/^[0-9]+$/.test(rawValue)) {
              setInputError('Gunakan angka tanpa titik, koma, atau tanda minus.')
              return
            }

            const amount = Number(rawValue)

            if (!Number.isSafeInteger(amount)) {
              setInputError('Nominal terlalu besar.')
              return
            }

            setInputError(null)
            onValueChange(amount)
          }}
          className={`min-h-14 w-full min-w-0 rounded-2xl border bg-white py-3 pr-4 pl-12 text-right text-2xl font-semibold tabular-nums outline-none placeholder:text-base placeholder:font-normal placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60 ${
            message
              ? 'border-red-500 focus:ring-2 focus:ring-red-100'
              : 'border-slate-200 focus:border-green-700 focus:ring-2 focus:ring-green-100'
          }`}
        />
      </div>
      {onAppendZeros && <button type="button" disabled={disabled} aria-label="Tambahkan tiga nol"
        onPointerDown={(event) => event.preventDefault()}
        onClick={() => {
          onAppendZeros()
          inputRef.current?.focus()
          requestAnimationFrame(() => {
            const input = inputRef.current
            if (input) input.setSelectionRange(input.value.length, input.value.length)
          })
        }}
        className="min-h-14 shrink-0 rounded-2xl bg-green-50 px-4 text-base font-bold text-green-800 focus-visible:outline-2 focus-visible:outline-green-700 disabled:opacity-50">000</button>}
      </div>

      <p id={`${id}-hint`} className="mt-2 text-xs text-slate-500">
        Ketik angka tanpa titik atau koma.
      </p>

      {message && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-2 text-sm text-red-600"
        >
          {message}
        </p>
      )}
    </div>
  )
}