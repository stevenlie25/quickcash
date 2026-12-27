import {
  CASH_HANDOVER_PEOPLE,
  type CashHandoverPerson,
} from '../constants'

interface TransactionInput {
  amountReceived: unknown
  changeGiven: unknown
  handedBy: unknown
}

export interface TransactionErrors {
  transactionAmount?: string
  amountReceived?: string
  changeGiven?: string
  handedBy?: string
}

export interface ValidatedTransactionValues {
  amountReceived: number
  changeGiven: number
  handedBy: CashHandoverPerson
  transactionAmount: number
}

type TransactionValidationResult =
  | {
      valid: true
      data: ValidatedTransactionValues
    }
  | {
      valid: false
      errors: TransactionErrors
    }

type AmountAdditionResult =
  | { success: true; value: number }
  | { success: false; error: string }

function isRupiahInteger(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 0
  )
}

function isHandoverPerson(
  value: unknown,
): value is CashHandoverPerson {
  return CASH_HANDOVER_PEOPLE.some((person) => person === value)
}

export function calculateTransactionAmount(
  amountReceived: unknown,
  changeGiven: unknown,
): number | null {
  if (
    !isRupiahInteger(amountReceived) ||
    !isRupiahInteger(changeGiven) ||
    amountReceived === 0 ||
    changeGiven >= amountReceived
  ) {
    return null
  }

  return amountReceived - changeGiven
}

export function addAmount(
  currentValue: number | null,
  increment: number,
): AmountAdditionResult {
  const baseValue = currentValue === null ? 0 : currentValue

  if (!isRupiahInteger(baseValue)) {
    return {
      success: false,
      error: 'Nominal awal tidak valid.',
    }
  }

  if (!isRupiahInteger(increment) || increment === 0) {
    return {
      success: false,
      error: 'Nominal tambahan harus berupa bilangan bulat positif.',
    }
  }

  if (increment > Number.MAX_SAFE_INTEGER - baseValue) {
    return {
      success: false,
      error: 'Penambahan ditolak karena nominal terlalu besar.',
    }
  }

  return {
    success: true,
    value: baseValue + increment,
  }
}

export function validateTransaction({
  amountReceived,
  changeGiven,
  handedBy,
}: TransactionInput): TransactionValidationResult {
  if (amountReceived == null || amountReceived === '') {
    return {
      valid: false,
      errors: { amountReceived: 'Uang dibayar wajib diisi.' },
    }
  }

  if (!isRupiahInteger(amountReceived) || amountReceived === 0) {
    return {
      valid: false,
      errors: {
        amountReceived:
          'Pembayaran harus berupa bilangan bulat positif dalam batas aman.',
      },
    }
  }

  if (changeGiven == null || changeGiven === '') {
    return {
      valid: false,
      errors: { changeGiven: 'Isi uang kembalian atau tekan Pas.' },
    }
  }

  if (!isRupiahInteger(changeGiven)) {
    return {
      valid: false,
      errors: {
        changeGiven:
          'Kembalian harus berupa bilangan bulat minimal nol dalam batas aman.',
      },
    }
  }

  const transactionAmount = calculateTransactionAmount(
    amountReceived,
    changeGiven,
  )

  if (transactionAmount === null) {
    return {
      valid: false,
      errors: {
        changeGiven: 'Kembalian harus lebih kecil dari uang dibayar.',
      },
    }
  }

  if (handedBy == null || handedBy === '') {
    return {
      valid: false,
      errors: { handedBy: 'Pilih yang menyerahkan uang.' },
    }
  }

  if (!isHandoverPerson(handedBy)) {
    return {
      valid: false,
      errors: { handedBy: 'Nama yang dipilih tidak dikenali.' },
    }
  }

  return {
    valid: true,
    data: {
      amountReceived,
      changeGiven,
      handedBy,
      transactionAmount,
    },
  }
}
