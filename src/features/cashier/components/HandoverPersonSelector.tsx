import {
  ACTIVE_HANDOVER_PEOPLE,
  type CashHandoverPerson,
} from '../../../types/transaction'

interface HandoverPersonSelectorProps {
  value: CashHandoverPerson | null
  onValueChange: (value: CashHandoverPerson) => void
  error?: string
  errorId?: string
}

export default function HandoverPersonSelector({
  value,
  onValueChange,
  error,
  errorId = 'handover-person-error',
}: HandoverPersonSelectorProps) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5">
      <fieldset
        aria-describedby={error ? errorId : undefined}
      >
        <legend className="mb-3 text-sm font-semibold text-slate-700">
          Yang menyerahkan uang
        </legend>

        <div className="grid grid-cols-4 gap-2">
          {ACTIVE_HANDOVER_PEOPLE.map((person) => (
            <button
              key={person}
              type="button"
              aria-pressed={value === person}
              onClick={() => onValueChange(person)}
              className={`min-h-11 rounded-xl px-2 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 ${
                value === person
                  ? 'bg-green-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {person}
            </button>
          ))}
        </div>

        {value === 'Abdul' && <p className="mt-3 text-sm text-slate-600">Nama tersimpan: <strong>Abdul</strong> (nama lama). Tetap dipertahankan sampai Anda memilih nama lain.</p>}

        {error && (
          <p
            id={errorId}
            role="alert"
            className="mt-3 text-sm text-red-600"
          >
            {error}
          </p>
        )}
      </fieldset>
    </div>
  )
}
