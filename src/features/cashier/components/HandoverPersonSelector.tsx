import {
  CASH_HANDOVER_PEOPLE,
  type CashHandoverPerson,
} from '../constants'

interface HandoverPersonSelectorProps {
  value: CashHandoverPerson | null
  onValueChange: (value: CashHandoverPerson) => void
}

export default function HandoverPersonSelector({
  value,
  onValueChange,
}: HandoverPersonSelectorProps) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5">
      <fieldset>
        <legend className="mb-3 text-sm font-semibold text-slate-700">
          Yang menyerahkan uang
        </legend>

        <div className="grid grid-cols-4 gap-2">
          {CASH_HANDOVER_PEOPLE.map((person) => (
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
      </fieldset>
    </div>
  )
}