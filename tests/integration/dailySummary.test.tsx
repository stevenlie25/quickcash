// @vitest-environment jsdom

import 'fake-indexeddb/auto'
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../src/database/db'
import { transactionRepository } from '../../src/database/repositories/transactionRepository'
import CashierPage from '../../src/features/cashier/CashierPage'
import DailySummaryCard from '../../src/features/cashier/components/DailySummaryCard'
import { useDailySummary } from '../../src/features/cashier/hooks/useDailySummary'
import type { Transaction } from '../../src/types/transaction'
import { formatRupiah } from '../../src/utils/currency'
import { getLocalDayBounds } from '../../src/utils/date'

const input = { amountReceived: 300000, changeGiven: 26000, handedBy: 'Papa' }

beforeEach(async () => {
  // Gunakan jam tetap tanpa memalsukan timer IndexedDB atau live query.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 25, 12))
  await db.open()
})

afterEach(async () => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
  await db.delete()
})

function renderCashier() {
  return render(
    <MemoryRouter>
      <CashierPage />
    </MemoryRouter>,
    { reactStrictMode: true },
  )
}

function renderSummary() {
  return render(<DailySummaryCard />, { reactStrictMode: true })
}

function expectMetric(label: string, value: string) {
  const summary = screen.getByRole('region', { name: 'Ringkasan hari ini' })
  const term = within(summary).getByText(label, { selector: 'dt' })
  expect(term.parentElement?.querySelector('dd')?.textContent).toBe(value)
}

describe('ringkasan harian dan database', () => {
  it('menampilkan nol setelah database kosong berhasil dibaca', async () => {
    renderSummary()

    await waitFor(() => expectMetric('Transaksi', '0'))
    expectMetric('Penjualan tercatat', formatRupiah(0))
    expectMetric('Total pembayaran', formatRupiah(0))
    expectMetric('Total kembalian', formatRupiah(0))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('menampilkan loading tanpa angka nol sebelum data selesai dibaca', async () => {
    const saved = await transactionRepository.create(input)
    let resolveRead!: (transactions: Transaction[]) => void
    vi.spyOn(transactionRepository, 'getByDateRange')
      .mockReturnValue(new Promise((resolve) => {
        resolveRead = resolve
      }))
    renderSummary()

    expect(screen.getByRole('status').textContent)
      .toBe('Memuat ringkasan hari ini...')
    expect(screen.queryByText('Penjualan tercatat')).toBeNull()
    expect(screen.getByRole('region', { name: 'Ringkasan hari ini' })
      .getAttribute('aria-busy')).toBe('true')

    await act(async () => resolveRead([saved]))

    await waitFor(() => expectMetric('Transaksi', '1'))
    expectMetric('Penjualan tercatat', formatRupiah(274000))
  })

  it('memperbarui ringkasan setelah simpan melalui formulir Kasir', async () => {
    renderCashier()
    await waitFor(() => expectMetric('Transaksi', '0'))

    fireEvent.click(screen.getByRole('button', { name: '300 rb' }))
    fireEvent.change(screen.getByLabelText('Uang pembayaran (harga asli)'), { target: { value: '280000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Isma' }))
    fireEvent.click(screen.getByRole('button', { name: 'Simpan transaksi' }))

    await screen.findByText('Transaksi berhasil disimpan di perangkat ini.')
    await waitFor(() => expectMetric('Transaksi', '1'))
    expectMetric('Penjualan tercatat', formatRupiah(280000))
    expectMetric('Total pembayaran', formatRupiah(300000))
    expectMetric('Total kembalian', formatRupiah(20000))
    expect(await db.transactions.count()).toBe(1)
  })

  it('mengikuti edit dan pembatalan tanpa reload atau penghapusan record', async () => {
    const original = await transactionRepository.create(input)
    renderSummary()
    await waitFor(() => expectMetric('Penjualan tercatat', formatRupiah(274000)))

    await act(async () => {
      await transactionRepository.update(original.id, {
        amountReceived: 500000,
        changeGiven: 20000,
        handedBy: 'Mama',
      })
    })

    await waitFor(() => expectMetric('Penjualan tercatat', formatRupiah(480000)))
    expectMetric('Transaksi', '1')
    expectMetric('Total pembayaran', formatRupiah(500000))
    expectMetric('Total kembalian', formatRupiah(20000))

    await act(async () => {
      await transactionRepository.cancel(original.id)
    })

    await waitFor(() => expectMetric('Transaksi', '0'))
    expectMetric('Penjualan tercatat', formatRupiah(0))
    expectMetric('Total pembayaran', formatRupiah(0))
    expectMetric('Total kembalian', formatRupiah(0))
    expect(await db.transactions.count()).toBe(1)
    expect(await transactionRepository.getById(original.id)).toMatchObject({
      status: 'cancelled',
    })
  })

  it('tidak memasukkan transaksi kemarin meskipun diedit hari ini', async () => {
    vi.setSystemTime(new Date(2026, 11, 24, 23, 59))
    const yesterday = await transactionRepository.create(input)
    vi.setSystemTime(new Date(2026, 11, 25, 12))
    await transactionRepository.update(yesterday.id, {
      amountReceived: 500000,
      changeGiven: 0,
      handedBy: 'Stev',
    })

    renderSummary()

    await waitFor(() => expectMetric('Transaksi', '0'))
    expectMetric('Penjualan tercatat', formatRupiah(0))
  })

  it('menampilkan kegagalan baca alih-alih nol dan dapat mencoba kembali', async () => {
    const originalRead = transactionRepository.getByDateRange
    const read = vi.spyOn(transactionRepository, 'getByDateRange')
      .mockRejectedValue(new Error('Simulasi gagal baca'))
    await transactionRepository.create(input)
    renderCashier()

    expect((await screen.findByRole('alert')).textContent)
      .toBe('Ringkasan hari ini belum dapat dibaca. Silakan coba lagi.')
    const summary = screen.getByRole('region', { name: 'Ringkasan hari ini' })
    expect(within(summary).queryByText('Penjualan tercatat')).toBeNull()
    expect(screen.getByRole('button', { name: 'Simpan transaksi' }).matches(':disabled'))
      .toBe(false)

    read.mockImplementation(originalRead)
    fireEvent.click(within(summary).getByRole('button', { name: 'Coba lagi' }))

    await waitFor(() => expectMetric('Penjualan tercatat', formatRupiah(274000)))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('tidak menambah ringkasan ketika penyimpanan formulir gagal', async () => {
    vi.spyOn(transactionRepository, 'create').mockRejectedValueOnce(new Error('Gagal simpan'))
    renderCashier()
    await waitFor(() => expectMetric('Transaksi', '0'))

    fireEvent.change(screen.getByLabelText('Uang pembayaran (harga asli)'), { target: { value: '100000' } })
    fireEvent.click(screen.getByRole('button', { name: '100 rb' }))
    fireEvent.click(screen.getByRole('button', { name: 'Uang pas' }))
    fireEvent.click(screen.getByRole('button', { name: 'Stev' }))
    fireEvent.click(screen.getByRole('button', { name: 'Simpan transaksi' }))

    await screen.findByRole('alert')
    expectMetric('Transaksi', '0')
    expectMetric('Penjualan tercatat', formatRupiah(0))
    expect(await db.transactions.count()).toBe(0)
    expect((screen.getByLabelText('Uang yang dibayarkan') as HTMLInputElement).value)
      .toBe('100.000')
  })

  it('menampilkan kesalahan bila nominal tersimpan tidak konsisten', async () => {
    const original = await transactionRepository.create(input)
    await db.transactions.put({ ...original, transactionAmount: 123 })
    renderSummary()

    expect((await screen.findByRole('alert')).textContent)
      .toBe('Ada nominal transaksi yang tidak valid.')
    expect(screen.queryByText('Penjualan tercatat')).toBeNull()
  })

  it('menangani total di luar batas aman dan pulih setelah transaksi dibatalkan', async () => {
    const large = {
      amountReceived: Number.MAX_SAFE_INTEGER,
      changeGiven: Number.MAX_SAFE_INTEGER - 1,
      handedBy: 'Papa',
    }
    const first = await transactionRepository.create(large)
    await transactionRepository.create(large)
    renderSummary()

    expect((await screen.findByRole('alert')).textContent)
      .toBe('Total harian melebihi batas nominal yang dapat dihitung dengan tepat.')
    expect(await db.transactions.count()).toBe(2)

    await act(async () => {
      await transactionRepository.cancel(first.id)
    })

    await waitFor(() => expectMetric('Transaksi', '1'))
    expectMetric('Penjualan tercatat', formatRupiah(1))
    expectMetric('Total pembayaran', formatRupiah(Number.MAX_SAFE_INTEGER))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('tidak menampilkan total lama ketika menunggu query tanggal baru', async () => {
    const saved = await transactionRepository.create(input)
    const repository = {
      getByDateRange: vi.fn<typeof transactionRepository.getByDateRange>()
        .mockResolvedValue([saved]),
    }
    const { result } = renderHook(() => useDailySummary(repository))
    await waitFor(() => {
      expect(result.current.result).toMatchObject({
        status: 'ready',
        summary: { transactionCount: 1, totalSales: 274000 },
      })
    })

    let resolveNext!: (transactions: Transaction[]) => void
    repository.getByDateRange.mockReturnValue(new Promise((resolve) => {
      resolveNext = resolve
    }))
    vi.setSystemTime(new Date(2026, 11, 26, 0, 0, 1))

    act(() => window.dispatchEvent(new Event('focus')))

    expect(result.current.result).toBeUndefined()
    const nextDay = getLocalDayBounds(new Date())
    await waitFor(() => {
      expect(repository.getByDateRange).toHaveBeenLastCalledWith(nextDay.start, nextDay.end)
    })

    await act(async () => resolveNext([]))

    await waitFor(() => {
      expect(result.current.result).toMatchObject({
        status: 'ready',
        summary: { transactionCount: 0, totalSales: 0 },
      })
    })
  })
})
