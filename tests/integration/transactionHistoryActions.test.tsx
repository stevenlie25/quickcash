// @vitest-environment jsdom

import 'fake-indexeddb/auto'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../src/database/db'
import {
  transactionRepository,
  TransactionNotEditableError,
} from '../../src/database/repositories/transactionRepository'
import TransactionHistoryPage from '../../src/features/transactions/TransactionHistoryPage'
import type { Transaction } from '../../src/types/transaction'
import { formatRupiah } from '../../src/utils/currency'

let original: Transaction

beforeEach(async () => {
  await db.open()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 25, 12))
  original = await transactionRepository.create({
    amountReceived: 300000,
    changeGiven: 26000,
    handedBy: 'Papa',
    notes: 'Catatan awal',
  })
  vi.setSystemTime(new Date(2026, 11, 25, 12, 1))
})

afterEach(async () => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
  await db.delete()
})

function renderHistory() {
  return render(
    <MemoryRouter>
      <TransactionHistoryPage />
    </MemoryRouter>,
    { reactStrictMode: true },
  )
}

async function openDetails() {
  fireEvent.click(await screen.findByText('Detail transaksi'))
}

async function openEdit() {
  await openDetails()
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
  return screen.getByRole('form', { name: 'Edit transaksi' })
}

function changePayment(form: HTMLElement, amount: string) {
  const input = within(form).getByLabelText('Uang yang dibayarkan')
  fireEvent.focus(input)
  fireEvent.change(input, { target: { value: amount } })
}

function deferredMutation() {
  let resolve!: (transaction: Transaction) => void
  const promise = new Promise<Transaction>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

describe('edit transaksi dari Riwayat', () => {
  it('memuat nilai awal lalu menyimpan nominal, nama, dan catatan ke database', async () => {
    renderHistory()
    const form = await openEdit()

    expect((within(form).getByLabelText('Uang yang dibayarkan') as HTMLInputElement).value)
      .toBe('300.000')
    expect(within(form).getByRole('button', { name: 'Papa' })
      .getAttribute('aria-pressed')).toBe('true')
    expect((within(form).getByLabelText('Catatan (opsional)') as HTMLTextAreaElement).value)
      .toBe('Catatan awal')

    changePayment(form, '500000')
    const changeInput = within(form).getByLabelText('Uang pembayaran (harga asli)')
    fireEvent.focus(changeInput)
    fireEvent.change(changeInput, { target: { value: '480000' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Mama' }))
    fireEvent.change(within(form).getByLabelText('Catatan (opsional)'), {
      target: { value: '  Catatan baru  ' },
    })

    expect(within(form).getByText(/^Rp\s20\.000$/)).toBeTruthy()
    fireEvent.submit(form)

    await screen.findByText('Perubahan transaksi berhasil disimpan.')
    expect(screen.queryByRole('form', { name: 'Edit transaksi' })).toBeNull()
    expect(await transactionRepository.getById(original.id)).toEqual({
      ...original,
      amountReceived: 500000,
      changeGiven: 20000,
      transactionAmount: 480000,
      handedBy: 'Mama',
      notes: 'Catatan baru',
      updatedAt: original.createdAt + 60000,
    })
    await screen.findByRole('heading', { name: formatRupiah(480000) })
  })

  it('menampilkan kewajiban isi hanya saat menyimpan, termasuk nama pada data lama', async () => {
    await db.transactions.put({ ...original, handedBy: null })
    const update = vi.spyOn(transactionRepository, 'update')
    renderHistory()
    const form = await openEdit()

    changePayment(form, '')
    fireEvent.change(within(form).getByLabelText('Uang pembayaran (harga asli)'), {
      target: { value: '' },
    })
    expect(screen.queryByRole('alert')).toBeNull()

    fireEvent.submit(form)
    expect(screen.getByRole('alert').textContent).toBe('Uang pembayaran (harga asli) wajib diisi.')
    fireEvent.change(within(form).getByLabelText('Uang pembayaran (harga asli)'), { target: { value: '300000' } })
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.submit(form)
    expect(screen.getByRole('alert').textContent).toBe('Uang yang dibayarkan wajib diisi.')
    changePayment(form, '300000')
    fireEvent.click(within(form).getByRole('button', { name: 'Uang pas' }))
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.submit(form)
    expect(screen.getByRole('alert').textContent).toBe('Pilih yang menyerahkan uang.')

    fireEvent.click(within(form).getByRole('button', { name: 'Isma' }))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(update).not.toHaveBeenCalled()

    fireEvent.submit(form)
    await screen.findByText('Perubahan transaksi berhasil disimpan.')
    expect(await transactionRepository.getById(original.id)).toMatchObject({
      changeGiven: 0,
      handedBy: 'Isma',
      transactionAmount: 300000,
    })
  })

  it('membuang draft ketika Batal edit dan memuat ulang nilai tersimpan', async () => {
    const update = vi.spyOn(transactionRepository, 'update')
    renderHistory()
    const form = await openEdit()
    changePayment(form, '500000')

    fireEvent.click(within(form).getByRole('button', { name: 'Batal edit' }))

    expect(update).not.toHaveBeenCalled()
    expect(await transactionRepository.getById(original.id)).toEqual(original)
    const editButton = screen.getByRole('button', { name: 'Edit' })
    expect(document.activeElement).toBe(editButton)
    fireEvent.click(editButton)
    const reopened = screen.getByRole('form', { name: 'Edit transaksi' })
    expect((within(reopened).getByLabelText('Uang yang dibayarkan') as HTMLInputElement).value)
      .toBe('300.000')
  })

  it('mempertahankan draft saat gagal dan menyimpannya saat mencoba kembali', async () => {
    const update = vi.spyOn(transactionRepository, 'update')
      .mockRejectedValueOnce(new Error('Simulasi gagal simpan'))
    renderHistory()
    const form = await openEdit()
    changePayment(form, '500000')
    fireEvent.change(within(form).getByLabelText('Catatan (opsional)'), {
      target: { value: 'Draft jangan hilang' },
    })
    fireEvent.submit(form)

    expect((await screen.findByRole('alert')).textContent)
      .toBe('Perubahan belum tersimpan. Silakan coba lagi.')
    expect((within(form).getByLabelText('Uang yang dibayarkan') as HTMLInputElement).value)
      .toBe('500000')
    expect((within(form).getByLabelText('Catatan (opsional)') as HTMLTextAreaElement).value)
      .toBe('Draft jangan hilang')
    expect(await transactionRepository.getById(original.id)).toEqual(original)

    fireEvent.submit(form)
    await screen.findByText('Perubahan transaksi berhasil disimpan.')
    expect(update).toHaveBeenCalledTimes(2)
    expect(await transactionRepository.getById(original.id)).toMatchObject({
      amountReceived: 500000,
      transactionAmount: 274000,
      notes: 'Draft jangan hilang',
    })
  })

  it('mengunci form dan mengabaikan submit berulang selama penyimpanan', async () => {
    const persistUpdate = transactionRepository.update
    const pending = deferredMutation()
    const update = vi.spyOn(transactionRepository, 'update')
      .mockReturnValueOnce(pending.promise)
    renderHistory()
    const form = await openEdit()
    changePayment(form, '500000')

    fireEvent.submit(form)
    fireEvent.submit(form)
    fireEvent.submit(form)
    expect(update).toHaveBeenCalledTimes(1)
    expect(within(form).getByLabelText('Uang yang dibayarkan').matches(':disabled')).toBe(true)
    expect(within(form).getByRole('button', { name: 'Batal edit' }).matches(':disabled'))
      .toBe(true)

    // Pertahanan hook juga mengabaikan event buatan pada kontrol terkunci.
    changePayment(form, '100000')
    expect((within(form).getByLabelText('Uang yang dibayarkan') as HTMLInputElement).value)
      .toBe('500000')

    await act(async () => {
      pending.resolve(await persistUpdate(original.id, {
        amountReceived: 500000,
        changeGiven: 226000,
        handedBy: 'Papa',
        notes: 'Catatan awal',
      }))
    })

    await screen.findByText('Perubahan transaksi berhasil disimpan.')
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('menampilkan penolakan bila transaksi sudah dibatalkan oleh proses lain', async () => {
    vi.spyOn(transactionRepository, 'update')
      .mockRejectedValueOnce(new TransactionNotEditableError())
    renderHistory()
    const form = await openEdit()
    fireEvent.submit(form)

    expect((await screen.findByRole('alert')).textContent)
      .toBe('Transaksi yang dibatalkan tidak dapat diubah.')
    expect(screen.getByRole('form', { name: 'Edit transaksi' })).toBe(form)
  })
})

describe('pembatalan transaksi dari Riwayat', () => {
  it('memerlukan konfirmasi dan mempertahankan record setelah dibatalkan', async () => {
    const cancel = vi.spyOn(transactionRepository, 'cancel')
    renderHistory()
    await openDetails()
    fireEvent.click(screen.getByRole('button', { name: 'Batalkan' }))

    expect(screen.getByRole('group', { name: 'Batalkan transaksi?' })).toBeTruthy()
    expect(cancel).not.toHaveBeenCalled()
    const back = screen.getByRole('button', { name: 'Kembali' })
    expect(document.activeElement).toBe(back)
    fireEvent.click(back)
    expect(await transactionRepository.getById(original.id)).toEqual(original)

    fireEvent.click(screen.getByRole('button', { name: 'Batalkan' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ya, batalkan' }))

    await screen.findByText('Transaksi berhasil dibatalkan.')
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Batalkan' })).toBeNull()
    })
    expect(screen.getByText('Dibatalkan', { selector: 'span' })).toBeTruthy()
    expect(await transactionRepository.getById(original.id)).toEqual({
      ...original,
      status: 'cancelled',
      cancelledAt: original.createdAt + 60000,
      updatedAt: original.createdAt + 60000,
    })
    expect(await db.transactions.count()).toBe(1)
    expect(cancel).toHaveBeenCalledTimes(1)
  })

  it('mempertahankan konfirmasi saat gagal dan mengizinkan mencoba kembali', async () => {
    const cancel = vi.spyOn(transactionRepository, 'cancel')
      .mockRejectedValueOnce(new Error('Simulasi gagal batal'))
    renderHistory()
    await openDetails()
    fireEvent.click(screen.getByRole('button', { name: 'Batalkan' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ya, batalkan' }))

    expect((await screen.findByRole('alert')).textContent)
      .toBe('Transaksi belum dibatalkan. Silakan coba lagi.')
    expect(await transactionRepository.getById(original.id)).toEqual(original)
    fireEvent.click(screen.getByRole('button', { name: 'Ya, batalkan' }))

    await screen.findByText('Transaksi berhasil dibatalkan.')
    expect(cancel).toHaveBeenCalledTimes(2)
  })

  it('mengunci konfirmasi dan mengabaikan klik berulang selama pembatalan', async () => {
    const persistCancel = transactionRepository.cancel
    const pending = deferredMutation()
    const cancel = vi.spyOn(transactionRepository, 'cancel')
      .mockReturnValueOnce(pending.promise)
    renderHistory()
    await openDetails()
    fireEvent.click(screen.getByRole('button', { name: 'Batalkan' }))

    const confirm = screen.getByRole('button', { name: 'Ya, batalkan' })
    fireEvent.click(confirm)
    fireEvent.click(confirm)
    expect(cancel).toHaveBeenCalledTimes(1)
    expect(confirm.matches(':disabled')).toBe(true)
    expect(screen.getByRole('button', { name: 'Kembali' }).matches(':disabled'))
      .toBe(true)

    await act(async () => {
      pending.resolve(await persistCancel(original.id))
    })
    await screen.findByText('Transaksi berhasil dibatalkan.')
    expect(cancel).toHaveBeenCalledTimes(1)
  })

  it('menghilangkan kartu dari filter Selesai dan tetap menampilkan pesan sukses', async () => {
    renderHistory()
    await screen.findByText('Detail transaksi')
    fireEvent.click(screen.getByText('Filter transaksi'))
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'completed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan' }))

    await openDetails()
    fireEvent.click(screen.getByRole('button', { name: 'Batalkan' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ya, batalkan' }))

    await screen.findByText('Transaksi berhasil dibatalkan.')
    await screen.findByText('Tidak ada transaksi yang cocok')
    expect(await transactionRepository.getById(original.id)).toMatchObject({
      status: 'cancelled',
    })

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'cancelled' } })
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan' }))
    await screen.findByRole('heading', { name: formatRupiah(274000) })
    expect(screen.getByText('Dibatalkan', { selector: 'span' })).toBeTruthy()
  })
})
