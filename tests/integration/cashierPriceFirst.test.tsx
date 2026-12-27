// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import CashierPage from '../../src/features/cashier/CashierPage'
import { useCashierForm } from '../../src/features/cashier/hooks/useCashierForm'
import { db } from '../../src/database/db'
import { makeTransaction } from '../fixtures/backup'
import { isUpdateBlocked } from '../../src/pwa/updateBlockers'

beforeEach(async () => { await db.open() })
afterEach(async () => { cleanup(); vi.restoreAllMocks(); await db.delete() })

it('orders fields, appends 000 only to price, focuses its end, and saves notes without changing legacy records', async () => {
  const legacy = makeTransaction({ notes: 'legacy note' })
  await db.transactions.put(legacy)
  render(<CashierPage />)
  const labels = [...document.querySelectorAll('legend,label')].map(node => node.textContent)
  expect(labels.indexOf('Yang menyerahkan uang')).toBeLessThan(labels.indexOf('Uang pembayaran (harga asli)'))
  expect(screen.getAllByRole('button', { name: 'Tambahkan tiga nol' })).toHaveLength(1)
  expect(screen.queryByRole('button', { name: '+5 rb' })).toBeNull()
  const price = screen.getByLabelText('Uang pembayaran (harga asli)') as HTMLInputElement
  fireEvent.click(screen.getByRole('button', { name: 'Isma' }))
  fireEvent.change(price, { target: { value: '274' } })
  fireEvent.click(screen.getByRole('button', { name: 'Tambahkan tiga nol' }))
  expect(document.activeElement).toBe(price)
  await waitFor(() => expect(price.selectionStart).toBe(price.value.length))
  expect(price.value).toBe('274000')
  fireEvent.click(screen.getByRole('button', { name: '300 rb' }))
  expect(screen.getByRole('region', { name: 'Kembalian' }).textContent).toMatch(/26.000/)
  fireEvent.change(screen.getByLabelText('Catatan (opsional)'), { target: { value: '  pembelian khusus  ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Simpan transaksi' }))
  await screen.findByText('Transaksi berhasil disimpan di perangkat ini.')
  const records = await db.transactions.toArray()
  expect(records).toHaveLength(2)
  expect(await db.transactions.get(legacy.id)).toEqual(legacy)
  expect(records.find(record => record.id !== legacy.id)).toMatchObject({ transactionAmount: 274000, amountReceived: 300000, changeGiven: 26000, handedBy: 'Isma', notes: 'pembelian khusus' })
  expect(price.value).toBe('')
  expect((screen.getByLabelText('Catatan (opsional)') as HTMLTextAreaElement).value).toBe('')
})

it('shows shortage, prevents saving, and leaves received cash unchanged after price changes', async () => {
  render(<CashierPage />)
  const price = screen.getByLabelText('Uang pembayaran (harga asli)')
  fireEvent.change(price, { target: { value: '274000' } })
  fireEvent.click(screen.getByRole('button', { name: 'Uang pas' }))
  fireEvent.change(price, { target: { value: '300000' } })
  expect((screen.getByLabelText('Uang yang dibayarkan') as HTMLInputElement).value).toBe('274.000')
  expect(screen.getByRole('region', { name: 'Uang masih kurang' }).textContent).toMatch(/26.000/)
  fireEvent.click(screen.getByRole('button', { name: 'Simpan transaksi' }))
  expect(await db.transactions.count()).toBe(0)
  expect(screen.getByRole('alert').textContent).toMatch(/masih kurang/)
})

it('retains notes on failure, locks notes during save and blocks PWA updates for notes-only drafts', async () => {
  let reject!: (error: Error) => void
  const create = vi.fn().mockImplementation(() => new Promise((_, fail) => { reject = fail }))
  const { result } = renderHook(() => useCashierForm({ create }))
  act(() => result.current.updateNotes('jangan hilang'))
  expect(isUpdateBlocked()).toBe(true)
  act(() => { result.current.updatePrice(274000); result.current.updatePayment(300000); result.current.updateHandedBy('Papa') })
  let saving: Promise<unknown>
  act(() => { saving = result.current.saveTransaction() })
  act(() => { result.current.updateNotes('changed'); result.current.appendZeros(); result.current.resetForm() })
  expect(result.current.notes).toBe('jangan hilang')
  await act(async () => { reject(new Error('simulated')); await saving })
  expect(result.current.transactionAmount).toBe(274000)
  expect(result.current.notes).toBe('jangan hilang')
  expect(result.current.saveFeedback?.type).toBe('error')
})

it('keeps amounts intact on shortcut overflow and applies repeated shortcuts only to their own field', () => {
  const { result } = renderHook(() => useCashierForm())
  act(() => result.current.appendZeros())
  expect(result.current.transactionAmount).toBeNull()
  act(() => result.current.updatePrice(0))
  act(() => result.current.appendZeros())
  expect(result.current.transactionAmount).toBe(0)
  act(() => { result.current.updatePrice(3); result.current.updatePayment(300000) })
  act(() => result.current.appendZeros())
  act(() => result.current.appendZeros())
  expect(result.current.transactionAmount).toBe(3000000)
  expect(result.current.amountReceived).toBe(300000)
  act(() => result.current.updatePrice(Number.MAX_SAFE_INTEGER))
  act(() => result.current.appendZeros())
  expect(result.current.transactionAmount).toBe(Number.MAX_SAFE_INTEGER)
  expect(result.current.errors.transactionAmount).toMatch(/terlalu besar/)
  act(() => result.current.updatePayment(Number.MAX_SAFE_INTEGER))
  act(() => result.current.increasePayment())
  expect(result.current.amountReceived).toBe(Number.MAX_SAFE_INTEGER)
  expect(result.current.errors.amountReceived).toMatch(/terlalu besar/)
  act(() => result.current.resetForm())
  act(() => result.current.increasePayment())
  act(() => result.current.increasePayment())
  expect(result.current.amountReceived).toBe(100000)
  expect(result.current.transactionAmount).toBeNull()
})

it('does not invent an exact payment without a price and preserves amounts when changing the person', () => {
  const { result } = renderHook(() => useCashierForm())
  act(() => result.current.payExact())
  expect(result.current.amountReceived).toBeNull()
  act(() => { result.current.updatePrice(274000); result.current.updatePayment(300000); result.current.updateHandedBy('Papa') })
  act(() => result.current.updateHandedBy('Mama'))
  expect(result.current.transactionAmount).toBe(274000)
  expect(result.current.amountReceived).toBe(300000)
  expect(result.current.changeGiven).toBe(26000)
})
