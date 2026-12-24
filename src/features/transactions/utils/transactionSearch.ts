import type { Transaction } from '../../../types/transaction'

function normalizeAmountQuery(query: string): string | null {
  const amountPattern =
    /^(?:rp\s*)?(?:\d+|\d{1,3}(?:\.\d{3})+)$/

  if (!amountPattern.test(query)) {
    return null
  }

  return query
    .replace(/^rp\s*/, '')
    .replaceAll('.', '')
    .replace(/^0+(?=\d)/, '')
}

export function matchesTransactionSearch(
  transaction: Transaction,
  query: string,
): boolean {
  const searchTerm = query.trim().toLowerCase()

  if (searchTerm === '') {
    return true
  }

  const textFields = [
    transaction.id,
    transaction.handedBy ?? '',
    transaction.notes ?? '',
  ]

  const matchesText = textFields.some((value) =>
    value.toLowerCase().includes(searchTerm),
  )

  if (matchesText) {
    return true
  }

  const amountQuery = normalizeAmountQuery(searchTerm)

  if (amountQuery === null) {
    return false
  }

  const amounts = [
    transaction.amountReceived,
    transaction.changeGiven,
    transaction.transactionAmount,
  ]

  return amounts.some((amount) => String(amount) === amountQuery)
}