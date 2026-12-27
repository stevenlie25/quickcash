// @vitest-environment jsdom

import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../src/database/db'
import { transactionRepository } from '../../src/database/repositories/transactionRepository'
import CashierPage from '../../src/features/cashier/CashierPage'
import TransactionHistoryPage from '../../src/features/transactions/TransactionHistoryPage'
import { formatRupiah } from '../../src/utils/currency'

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 26, 12))
  await db.open()
})

afterEach(async () => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
  await db.delete()
})

async function seed() {
  for (const date of [
    new Date(2026, 11, 24, 12), new Date(2026, 11, 25, 12),
    new Date(2026, 11, 26, 12), new Date(2027, 1, 5, 23, 59, 59, 999),
    new Date(2027, 1, 6),
  ]) {
    vi.setSystemTime(date)
    await transactionRepository.create({ amountReceived: 300000, changeGiven: 26000, handedBy: 'Papa' })
  }
  vi.setSystemTime(new Date(2026, 11, 26, 12))
}

function renderHistory() {
  return render(<MemoryRouter><TransactionHistoryPage /></MemoryRouter>, { reactStrictMode: true })
}

async function openFilters() {
  await screen.findByRole('heading', { name: formatRupiah(274000) })
  fireEvent.click(screen.getByText('Filter transaksi'))
}

function selectPeriod(value: string) {
  fireEvent.change(screen.getByLabelText('Periode'), { target: { value } })
}

describe('Riwayat selama magang', () => {
  it('menampilkan enam pilihan nominal, menerapkan setiap rentang setelah Terapkan, dan mereset', async () => {
    const amounts = [99999, 100000, 250000, 500000, 1000000]
    for (const amount of amounts) {
      await transactionRepository.create({
        amountReceived: amount + 50000, changeGiven: 50000, handedBy: 'Papa',
      })
    }
    renderHistory()
    await screen.findByRole('heading', { name: formatRupiah(99999) })
    fireEvent.click(screen.getByText('Filter transaksi'))
    const nominal = screen.getByLabelText('Nominal transaksi') as HTMLSelectElement
    expect(nominal.value).toBe('all')
    expect(within(nominal).getAllByRole('option').map((option) => option.textContent))
      .toEqual(['Semua nominal', 'Di bawah Rp100 ribu', 'Rp100–250 ribu',
        'Rp250–500 ribu', 'Rp500 ribu–<1 juta', 'Rp1 juta ke atas'])

    for (const [index, value] of ['under-100k', '100k-250k', '250k-500k', '500k-1m', '1m-and-up'].entries()) {
      fireEvent.change(nominal, { target: { value } })
      if (index === 0) {
        for (const amount of amounts) {
          expect(screen.getByRole('heading', { name: formatRupiah(amount) })).toBeTruthy()
        }
        expect(screen.queryByText('Aktif')).toBeNull()
      } else {
        expect(screen.getByRole('heading', { name: formatRupiah(amounts[index - 1]) })).toBeTruthy()
      }
      fireEvent.click(screen.getByRole('button', { name: 'Terapkan' }))
      expect(screen.getByText('Aktif')).toBeTruthy()
      for (const amount of amounts) {
        expect(Boolean(screen.queryByRole('heading', { name: formatRupiah(amount) })))
          .toBe(amount === amounts[index])
      }
    }

    fireEvent.click(screen.getByRole('button', { name: 'Reset filter' }))
    expect(nominal.value).toBe('all')
    expect(screen.queryByText('Aktif')).toBeNull()
    for (const amount of amounts) {
      expect(screen.getByRole('heading', { name: formatRupiah(amount) })).toBeTruthy()
    }
    expect(await db.transactions.count()).toBe(5)
  })

  it('menghapus filter nominal dari hasil kosong melalui Hapus pencarian dan filter', async () => {
    await seed()
    renderHistory()
    await openFilters()
    fireEvent.change(screen.getByLabelText('Nominal transaksi'), { target: { value: '1m-and-up' } })
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan' }))
    expect(screen.getByText('Tidak ada transaksi yang cocok')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Hapus pencarian dan filter' }))
    expect((screen.getByLabelText('Nominal transaksi') as HTMLSelectElement).value).toBe('all')
    expect(screen.getAllByRole('heading', { name: formatRupiah(274000) })).toHaveLength(3)
    expect(await db.transactions.count()).toBe(5)
  })

  it('memperbarui hasil filter nominal saat harga asli diedit dan status dibatalkan', async () => {
    const original = await transactionRepository.create({
      amountReceived: 300000, changeGiven: 26000, handedBy: 'Papa',
    })
    renderHistory()
    await openFilters()
    fireEvent.change(screen.getByLabelText('Nominal transaksi'), { target: { value: '1m-and-up' } })
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'completed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan' }))
    expect(screen.getByText('Tidak ada transaksi yang cocok')).toBeTruthy()
    await act(async () => {
      await transactionRepository.update(original.id, {
        amountReceived: 1100000, changeGiven: 100000, handedBy: 'Papa',
      })
    })
    await screen.findByRole('heading', { name: formatRupiah(1000000) })
    await act(async () => { await transactionRepository.cancel(original.id) })
    await screen.findByText('Tidak ada transaksi yang cocok')
    expect(await db.transactions.count()).toBe(1)
  })

  it('membuka hari ini secara bawaan dengan empat pilihan periode sederhana', async () => {
    await seed()
    renderHistory()
    await openFilters()
    expect(screen.getAllByRole('heading', { name: formatRupiah(274000) })).toHaveLength(1)
    expect(screen.getByText(/26 Desember 2026/, { selector: 'p' })).toBeTruthy()
    const period = screen.getByLabelText('Periode') as HTMLSelectElement
    expect(period.value).toBe('today')
    expect(within(period).getAllByRole('option').map((item) => item.textContent))
      .toEqual(['Hari ini', 'Kemarin', 'Pilih tanggal', 'Selama magang'])
    expect(await db.transactions.count()).toBe(5)
  })

  it('menerapkan Kemarin hanya setelah Terapkan', async () => {
    await seed()
    renderHistory()
    await openFilters()
    selectPeriod('yesterday')
    expect(screen.getByText(/26 Desember 2026/, { selector: 'p' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan' }))
    await screen.findByText(/25 Desember 2026.*12:00:00/, { selector: 'p' })
    expect(screen.queryByText(/26 Desember 2026/, { selector: 'p' })).toBeNull()
  })

  it('membatasi input tanggal serta mempertahankan daftar jika tanggal tidak valid', async () => {
    await seed()
    renderHistory()
    await openFilters()
    selectPeriod('date')
    const date = screen.getByLabelText('Tanggal transaksi')
    expect(date.getAttribute('min')).toBe('2026-12-25')
    expect(date.getAttribute('max')).toBe('2027-02-05')
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan' }))
    expect(screen.getByRole('alert').textContent).toBe('Pilih tanggal yang valid.')
    fireEvent.change(date, { target: { value: '2027-02-06' } })
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan' }))
    expect(screen.getByRole('alert').textContent).toContain('masa magang')
    expect(screen.getByText(/26 Desember 2026/, { selector: 'p' })).toBeTruthy()
    fireEvent.change(date, { target: { value: '2027-02-05' } })
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan' }))
    await screen.findByText(/5 Februari 2027.*23:59:59/, { selector: 'p' })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(await db.transactions.count()).toBe(5)
  })

  it('tetap membuka catatan akhir magang dan tidak menghapus record di luar periode', async () => {
    await seed()
    vi.setSystemTime(new Date(2027, 1, 10, 12))
    renderHistory()
    await screen.findByText('Tidak ada transaksi yang cocok')
    fireEvent.click(screen.getByRole('button', { name: 'Hapus pencarian dan filter' }))
    await waitFor(() => {
      expect(screen.getAllByRole('heading', { name: formatRupiah(274000) })).toHaveLength(3)
    })
    expect(screen.queryByText(/24 Desember 2026.*12:00:00/, { selector: 'p' })).toBeNull()
    expect(screen.queryByText(/6 Februari 2027.*00:00:00/, { selector: 'p' })).toBeNull()
    expect(await db.transactions.count()).toBe(5)
  })

  it('memperbarui Hari ini saat tanggal berganti dan dapat meninjau Kemarin', async () => {
    await seed()
    renderHistory()
    await openFilters()
    vi.setSystemTime(new Date(2026, 11, 27, 0, 0, 1))
    act(() => window.dispatchEvent(new Event('focus')))
    await screen.findByText('Tidak ada transaksi yang cocok')
    selectPeriod('yesterday')
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan' }))
    await screen.findByText(/26 Desember 2026.*12:00:00/, { selector: 'p' })
  })

  it('tidak mengunci pencatatan Kasir setelah magang berakhir', async () => {
    vi.setSystemTime(new Date(2027, 1, 6, 12))
    render(<MemoryRouter><CashierPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Uang pembayaran (harga asli)'), { target: { value: '100000' } })
    fireEvent.click(screen.getByRole('button', { name: '100 rb' }))
    fireEvent.click(screen.getByRole('button', { name: 'Uang pas' }))
    fireEvent.click(screen.getByRole('button', { name: 'Stev' }))
    fireEvent.click(screen.getByRole('button', { name: 'Simpan transaksi' }))
    await screen.findByText('Transaksi berhasil disimpan di perangkat ini.')
    expect(await db.transactions.count()).toBe(1)
    expect((await transactionRepository.getAll())[0]).toMatchObject({
      amountReceived: 100000, changeGiven: 0, handedBy: 'Stev',
      createdAt: new Date(2027, 1, 6, 12).getTime(),
    })
  })
})
