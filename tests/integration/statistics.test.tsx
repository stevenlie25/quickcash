// @vitest-environment jsdom

import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App'
import { db } from '../../src/database/db'
import { transactionRepository } from '../../src/database/repositories/transactionRepository'
import StatisticsPage from '../../src/features/statistics/StatisticsPage'
import type { Transaction } from '../../src/types/transaction'
import { formatRupiah } from '../../src/utils/currency'

const input = { amountReceived: 300000, changeGiven: 26000, handedBy: 'Papa' }

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 25, 12))
  await db.open()
})

afterEach(async () => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
  window.history.replaceState({}, '', '/')
  await db.delete()
})

function renderStatistics() {
  return render(<StatisticsPage />, { reactStrictMode: true })
}

function expectMetric(label: string, value: string) {
  const term = screen.getByText(label, { selector: 'dt' })
  expect(term.parentElement?.querySelector('dd')?.textContent).toBe(value)
}

function selectPeriod(value: string) {
  fireEvent.change(screen.getByLabelText('Periode statistik'), { target: { value } })
}

function apply() {
  fireEvent.submit(screen.getByRole('form', { name: 'Filter statistik' }))
}

function chart() {
  return screen.getByRole('img', { name: /Grafik batang penjualan tercatat/ })
}

describe('Statistik khusus masa magang', () => {
  it('menampilkan tepat empat indikator nol dan empat pilihan periode', async () => {
    renderStatistics()
    await waitFor(() => expectMetric('Jumlah transaksi', '0'))
    for (const label of ['Penjualan tercatat', 'Total pembayaran', 'Total kembalian']) {
      expectMetric(label, formatRupiah(0))
    }
    expect(document.querySelectorAll('dt')).toHaveLength(4)
    expect(screen.queryByText('Rata-rata transaksi')).toBeNull()
    expect(screen.queryByText('Transaksi terbesar')).toBeNull()
    expect(screen.queryByText('Transaksi terkecil')).toBeNull()
    expect(within(screen.getByLabelText('Periode statistik')).getAllByRole('option')
      .map((item) => item.textContent)).toEqual([
      'Desember 2026', 'Januari 2027', 'Februari 2027', 'Selama magang',
    ])
    expect(screen.getByText('Belum ada transaksi selesai pada periode ini.')).toBeTruthy()
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('menampilkan indikator, grafik satu hari, serta tabel nilai yang sama pada 25 Desember', async () => {
    await transactionRepository.create(input)
    await transactionRepository.create({ amountReceived: 250000, changeGiven: 15000, handedBy: 'Mama' })
    renderStatistics()
    await waitFor(() => expectMetric('Jumlah transaksi', '2'))
    expectMetric('Penjualan tercatat', formatRupiah(509000))
    expectMetric('Total pembayaran', formatRupiah(550000))
    expectMetric('Total kembalian', formatRupiah(41000))
    expect(chart().querySelectorAll('rect')).toHaveLength(1)
    fireEvent.click(screen.getByText('Lihat data grafik'))
    const table = screen.getByRole('table', { name: 'Data penjualan per periode grafik' })
    const rows = within(table).getAllByRole('row')
    expect(rows).toHaveLength(2)
    expect(rows[1].textContent).toContain('25 Desember 2026')
    expect(rows[1].textContent).toContain(formatRupiah(509000))
  })

  it('memilih tanggal grafik lewat dropdown atau batang, termasuk hari yang sudah lewat tanpa catatan', async () => {
    await transactionRepository.create(input)
    vi.setSystemTime(new Date(2026, 11, 26, 12))
    renderStatistics()
    await waitFor(() => expectMetric('Jumlah transaksi', '1'))
    const selection = screen.getByLabelText('Periode grafik') as HTMLSelectElement
    fireEvent.change(selection, { target: { value: new Date(2026, 11, 26).getTime() } })
    expect(screen.getByRole('status').textContent).toContain(formatRupiah(0))
    expect(screen.getByRole('status').textContent).toContain('0 transaksi')
    fireEvent.click(chart().querySelectorAll('rect')[0])
    expect(selection.value).toBe(String(new Date(2026, 11, 25).getTime()))
    expect(screen.getByRole('status').textContent).toContain(formatRupiah(274000))
  })

  it('menerapkan periode setelah Terapkan dan menandai Januari mendatang tanpa query atau nol palsu', async () => {
    await transactionRepository.create(input)
    const read = vi.spyOn(transactionRepository, 'getByDateRange')
    renderStatistics()
    await waitFor(() => expectMetric('Jumlah transaksi', '1'))
    const initialReads = read.mock.calls.length
    selectPeriod('january')
    expectMetric('Jumlah transaksi', '1')
    apply()
    await screen.findByText('Periode belum dimulai.')
    expect(read).toHaveBeenCalledTimes(initialReads)
    expect(screen.queryByText('Penjualan tercatat', { selector: 'dt' })).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    await waitFor(() => expectMetric('Jumlah transaksi', '1'))
    expect((screen.getByLabelText('Periode statistik') as HTMLSelectElement).value).toBe('december')
  })

  it('memilih Januari secara bawaan dan hanya menggambar sampai 10 Januari', async () => {
    vi.setSystemTime(new Date(2027, 0, 9, 12))
    await transactionRepository.create(input)
    vi.setSystemTime(new Date(2027, 0, 10, 12))
    renderStatistics()
    await waitFor(() => expectMetric('Jumlah transaksi', '1'))
    expect((screen.getByLabelText('Periode statistik') as HTMLSelectElement).value).toBe('january')
    expect(chart().querySelectorAll('rect')).toHaveLength(10)
    const options = within(screen.getByLabelText('Periode grafik')).getAllByRole('option')
    expect(options.at(-1)?.textContent).toBe('10 Januari 2027')
    expect(options.some((item) => item.textContent === '11 Januari 2027')).toBe(false)
  })

  it('mempertahankan rekap akhir 43 tanggal serta seluruh record di luar magang', async () => {
    for (const date of [
      new Date(2026, 11, 24, 23, 59, 59, 999),
      new Date(2026, 11, 25),
      new Date(2027, 0, 31, 12),
      new Date(2027, 1, 5, 23, 59, 59, 999),
      new Date(2027, 1, 6),
    ]) {
      vi.setSystemTime(date)
      await transactionRepository.create(input)
    }
    vi.setSystemTime(new Date(2027, 1, 10, 12))
    renderStatistics()
    await waitFor(() => expectMetric('Jumlah transaksi', '3'))
    expect((screen.getByLabelText('Periode statistik') as HTMLSelectElement).value).toBe('all')
    expect(chart().querySelectorAll('rect')).toHaveLength(43)
    expect(await db.transactions.count()).toBe(5)
    const finalDates = within(screen.getByLabelText('Periode grafik')).getAllByRole('option')
    expect(finalDates.at(-1)?.textContent).toBe('5 Februari 2027')

    selectPeriod('february')
    apply()
    await waitFor(() => {
      expectMetric('Jumlah transaksi', '1')
      expect(chart().querySelectorAll('rect')).toHaveLength(5)
    })
    selectPeriod('january')
    apply()
    await waitFor(() => expect(chart().querySelectorAll('rect')).toHaveLength(31))
    selectPeriod('december')
    apply()
    await waitFor(() => expect(chart().querySelectorAll('rect')).toHaveLength(7))
    expect(await db.transactions.count()).toBe(5)
  })

  it('mengikuti simpan, edit, dan pembatalan secara reaktif', async () => {
    renderStatistics()
    await waitFor(() => expectMetric('Jumlah transaksi', '0'))
    let saved!: Transaction
    await act(async () => { saved = await transactionRepository.create(input) })
    await waitFor(() => expectMetric('Penjualan tercatat', formatRupiah(274000)))
    await act(async () => {
      await transactionRepository.update(saved.id, { amountReceived: 500000, changeGiven: 20000, handedBy: 'Isma' })
    })
    await waitFor(() => expectMetric('Penjualan tercatat', formatRupiah(480000)))
    expectMetric('Total pembayaran', formatRupiah(500000))
    expect(screen.getByRole('status').textContent).toContain(formatRupiah(480000))
    await act(async () => { await transactionRepository.cancel(saved.id) })
    await waitFor(() => expectMetric('Jumlah transaksi', '0'))
    expectMetric('Penjualan tercatat', formatRupiah(0))
    expect(screen.queryByRole('img')).toBeNull()
    expect(await db.transactions.count()).toBe(1)
  })

  it('membedakan gagal baca dari nol dan dapat mencoba kembali', async () => {
    await transactionRepository.create(input)
    const originalRead = transactionRepository.getByDateRange
    const read = vi.spyOn(transactionRepository, 'getByDateRange').mockRejectedValue(new Error('Gagal baca'))
    renderStatistics()
    expect((await screen.findByRole('alert')).textContent)
      .toBe('Statistik belum dapat dibaca. Silakan coba lagi.')
    expect(screen.queryByText('Penjualan tercatat', { selector: 'dt' })).toBeNull()
    read.mockImplementation(originalRead)
    fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' }))
    await waitFor(() => expectMetric('Jumlah transaksi', '1'))
  })

  it('menolak nominal rusak tanpa menampilkan statistik', async () => {
    const saved = await transactionRepository.create(input)
    await db.transactions.put({ ...saved, transactionAmount: 1 })
    renderStatistics()
    expect((await screen.findByRole('alert')).textContent).toBe('Ada nominal transaksi yang tidak valid.')
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('menangani overflow dan pulih setelah pembatalan', async () => {
    const large = { amountReceived: Number.MAX_SAFE_INTEGER, changeGiven: 0, handedBy: 'Papa' }
    const first = await transactionRepository.create(large)
    await transactionRepository.create(large)
    renderStatistics()
    expect((await screen.findByRole('alert')).textContent)
      .toBe('Total periode melebihi batas nominal yang dapat dihitung dengan tepat.')
    await act(async () => { await transactionRepository.cancel(first.id) })
    await waitFor(() => expectMetric('Jumlah transaksi', '1'))
    expectMetric('Penjualan tercatat', formatRupiah(Number.MAX_SAFE_INTEGER))
  })

  it('menyembunyikan indikator lama selama menunggu query bulan lain', async () => {
    await transactionRepository.create(input)
    vi.setSystemTime(new Date(2027, 1, 10, 12))
    const read = vi.spyOn(transactionRepository, 'getByDateRange')
    renderStatistics()
    await waitFor(() => expectMetric('Jumlah transaksi', '1'))
    let resolveRead!: (rows: Transaction[]) => void
    read.mockReturnValue(new Promise((resolve) => { resolveRead = resolve }))
    selectPeriod('january')
    apply()
    expect(screen.getByRole('status').textContent).toBe('Memuat statistik...')
    expect(screen.queryByText('Penjualan tercatat', { selector: 'dt' })).toBeNull()
    await waitFor(() => expect(read).toHaveBeenLastCalledWith(
      new Date(2027, 0, 1).getTime(), new Date(2027, 1, 1).getTime(),
    ))
    await act(async () => resolveRead([]))
    await waitFor(() => expectMetric('Jumlah transaksi', '0'))
  })

  it('menambah satu tanggal grafik ketika hari berganti', async () => {
    await transactionRepository.create(input)
    renderStatistics()
    await waitFor(() => expectMetric('Jumlah transaksi', '1'))
    expect(chart().querySelectorAll('rect')).toHaveLength(1)
    vi.setSystemTime(new Date(2026, 11, 26, 0, 0, 1))
    act(() => window.dispatchEvent(new Event('focus')))
    await waitFor(() => expect(chart().querySelectorAll('rect')).toHaveLength(2))
    expectMetric('Jumlah transaksi', '1')
  })

  it('mengaktifkan bulan mendatang ketika kalender memasuki bulan tersebut', async () => {
    vi.setSystemTime(new Date(2027, 0, 1, 0))
    await transactionRepository.create(input)
    vi.setSystemTime(new Date(2026, 11, 31, 12))
    renderStatistics()
    await waitFor(() => expectMetric('Jumlah transaksi', '0'))
    selectPeriod('january')
    apply()
    await screen.findByText('Periode belum dimulai.')
    vi.setSystemTime(new Date(2027, 0, 1, 0, 0, 1))
    act(() => window.dispatchEvent(new Event('focus')))
    await waitFor(() => expectMetric('Jumlah transaksi', '1'))
    expect(chart().querySelectorAll('rect')).toHaveLength(1)
  })

  it('menampilkan masa magang belum dimulai tanpa membaca database', async () => {
    vi.setSystemTime(new Date(2026, 11, 24, 12))
    const read = vi.spyOn(transactionRepository, 'getByDateRange')
    renderStatistics()
    await screen.findByText('Periode belum dimulai.')
    expect(read).not.toHaveBeenCalled()
    expect(screen.queryByText('Penjualan tercatat', { selector: 'dt' })).toBeNull()
  })

  it('dapat dibuka melalui route Statistik aplikasi', async () => {
    window.history.replaceState({}, '', '/#/statistik')
    render(<App />)
    await screen.findByRole('heading', { name: 'Statistik', level: 1 })
    await waitFor(() => expectMetric('Jumlah transaksi', '0'))
    expect(screen.getByRole('link', { name: 'Statistik' }).getAttribute('aria-current')).toBe('page')
  })
})