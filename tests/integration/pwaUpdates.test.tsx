// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPwaClient, pwaClient, type PwaState } from '../../src/pwa/pwaClient'
import { blockAppUpdate, isUpdateBlocked, useUpdateBlocker } from '../../src/pwa/updateBlockers'
import { useCashierForm } from '../../src/features/cashier/hooks/useCashierForm'
import { useTransactionActions } from '../../src/features/transactions/hooks/useTransactionActions'
import { useBackupRestore } from '../../src/features/settings/hooks/useBackupRestore'
import { PwaNotice } from '../../src/pwa/PwaNotice'
import { makeBackup, makeTransaction } from '../fixtures/backup'

function fixture(options: { waiting?: boolean; ready?: boolean; version?: string; fail?: boolean } = {}) {
  const active = Object.assign(new EventTarget(), { postMessage: vi.fn(), state: 'activated' })
  const waiting = Object.assign(new EventTarget(), { postMessage: vi.fn(), state: 'installed' })
  const registration = Object.assign(new EventTarget(), {
    active, waiting: options.waiting ? waiting : null, installing: null,
    update: vi.fn(async () => {}),
  })
  const container = Object.assign(new EventTarget(), {
    register: vi.fn(async () => {
      if (options.fail) throw new Error('offline')
      return registration
    }),
  })
  const reload = vi.fn()
  const client = createPwaClient({
    production: true, version: 'v1', base: '/quickcash/',
    getContainer: () => container as unknown as ServiceWorkerContainer, reload,
    readStatus: async () => ({ version: options.version ?? 'v1', ready: options.ready ?? true }),
  })
  return { client, container, registration, waiting, reload }
}
const disposers: (() => void)[] = []
afterEach(() => { cleanup(); disposers.splice(0).forEach((dispose) => dispose()); vi.restoreAllMocks(); vi.useRealTimers() })
function setup(options: Parameters<typeof fixture>[0] = {}) {
  const result = fixture(options)
  disposers.push(result.client.dispose)
  return result
}

describe('PWA lifecycle and user-controlled updates', () => {
  it('does not register a worker in development', async () => {
    const getContainer = vi.fn()
    const client = createPwaClient({ production: false, version: 'v1', base: '/', getContainer, reload: vi.fn() })
    await client.start()
    expect(getContainer).not.toHaveBeenCalled()
    expect(client.getSnapshot().status).toBe('development')
  })
  it('reports unsupported browsers without attempting registration', async () => {
    const client = createPwaClient({ production: true, version: 'v1', base: '/', getContainer: () => undefined, reload: vi.fn() })
    await client.start()
    expect(client.getSnapshot().status).toBe('unsupported')
  })
  it('uses the correct subpath and confirms offline readiness with the worker', async () => {
    const { client, container } = setup()
    await client.start()
    expect(container.register).toHaveBeenCalledWith('/quickcash/sw.js', { scope: '/quickcash/', updateViaCache: 'none' })
    expect(client.getSnapshot()).toMatchObject({ status: 'ready', notice: true, updateAvailable: false })
    client.dismiss()
    expect(client.getSnapshot().notice).toBe(false)
  })
  it('does not report ready when assets are missing', async () => {
    const { client } = setup({ ready: false })
    await client.start()
    expect(client.getSnapshot()).toMatchObject({ status: 'error', notice: false })
  })
  it('repairs an evicted cache on reconnection before reporting offline readiness', async () => {
    const { client, container } = setup()
    const readStatus = vi.fn().mockResolvedValueOnce({ version: 'v1', ready: false }).mockResolvedValue({ version: 'v1', ready: true })
    const app = createPwaClient({ production: true, version: 'v1', base: '/', getContainer: () => container as unknown as ServiceWorkerContainer, reload: vi.fn(), readStatus })
    disposers.push(app.dispose)
    await app.start()
    expect(readStatus).toHaveBeenLastCalledWith(expect.any(EventTarget), true)
    expect(app.getSnapshot().status).toBe('ready')
    expect(client.getSnapshot().status).toBe('installing')
  })
  it('reports an initial registration failure and allows another attempt', async () => {
    const { client, container } = setup({ fail: true })
    await client.start()
    await client.start()
    expect(client.getSnapshot().status).toBe('error')
    expect(container.register).toHaveBeenCalledTimes(2)
  })
  it('registers only once during concurrent start calls', async () => {
    const { client, container } = setup()
    await Promise.all([client.start(), client.start()])
    expect(container.register).toHaveBeenCalledOnce()
  })
  it('never activates a waiting worker until the user requests it', async () => {
    const { client, waiting, reload, container } = setup({ waiting: true })
    await client.start()
    expect(waiting.postMessage).not.toHaveBeenCalled()
    expect(client.getSnapshot().updateAvailable).toBe(true)
    client.update()
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    expect(reload).not.toHaveBeenCalled()
    container.dispatchEvent(new Event('controllerchange'))
    expect(reload).toHaveBeenCalledOnce()
  })
  it('blocks an update while transaction input or a restore preview remains open', async () => {
    const { client, waiting } = setup({ waiting: true })
    await client.start()
    const unblock = blockAppUpdate()
    disposers.push(unblock)
    client.update()
    expect(waiting.postMessage).not.toHaveBeenCalled()
    unblock()
    client.update()
    expect(waiting.postMessage).toHaveBeenCalledOnce()
  })
  it('does not reload an old tab when another tab updates the worker', async () => {
    const { client, container, reload } = setup({ version: 'v2' })
    await client.start()
    container.dispatchEvent(new Event('controllerchange'))
    expect(reload).not.toHaveBeenCalled()
    client.update()
    expect(reload).toHaveBeenCalledOnce()
  })
  it('rechecks unsaved input if the user starts editing during activation', async () => {
    const { client, container, reload } = setup({ waiting: true })
    await client.start()
    client.update()
    const unblock = blockAppUpdate()
    disposers.push(unblock)
    container.dispatchEvent(new Event('controllerchange'))
    expect(reload).not.toHaveBeenCalled()
    expect(client.getSnapshot().updating).toBe(false)
  })
  it('cancels the reload request after an activation timeout', async () => {
    vi.useFakeTimers()
    const { client, container, reload } = setup({ waiting: true })
    await client.start()
    client.update()
    vi.advanceTimersByTime(15000)
    expect(client.getSnapshot()).toMatchObject({ updating: false, updateError: true })
    container.dispatchEvent(new Event('controllerchange'))
    expect(reload).not.toHaveBeenCalled()
  })
  it('removes update listeners on disposal', async () => {
    const { client, container, reload } = setup({ waiting: true })
    await client.start()
    client.update()
    client.dispose()
    container.dispatchEvent(new Event('controllerchange'))
    expect(reload).not.toHaveBeenCalled()
  })
})

describe('update blockers for transaction work', () => {
  it('supports multiple forms and StrictMode cleanup without leaving a stale lock', () => {
    const first = renderHook(({ blocked }) => useUpdateBlocker(blocked), { initialProps: { blocked: true }, wrapper: StrictMode })
    const second = renderHook(() => useUpdateBlocker(true))
    expect(isUpdateBlocked()).toBe(true)
    first.rerender({ blocked: false })
    expect(isUpdateBlocked()).toBe(true)
    second.unmount()
    expect(isUpdateBlocked()).toBe(false)
  })
  it('blocks cashier updates for input including explicit zero change, then unlocks on reset', () => {
    const { result } = renderHook(() => useCashierForm())
    expect(isUpdateBlocked()).toBe(false)
    act(() => result.current.updateChange(0))
    expect(isUpdateBlocked()).toBe(true)
    act(() => result.current.resetForm())
    expect(isUpdateBlocked()).toBe(false)
    act(() => result.current.updatePayment(300000))
    expect(isUpdateBlocked()).toBe(true)
  })
  it('locks updates while editing or confirming cancellation, then unlocks when closed', () => {
    const { result } = renderHook(() => useTransactionActions(makeTransaction()))
    act(() => result.current.startEdit())
    expect(isUpdateBlocked()).toBe(true)
    act(() => result.current.close())
    expect(isUpdateBlocked()).toBe(false)
    act(() => result.current.startCancel())
    expect(isUpdateBlocked()).toBe(true)
    act(() => result.current.close())
    expect(isUpdateBlocked()).toBe(false)
  })
  it('locks updates until a restore preview is cancelled', async () => {
    const repository = {
      exportBackup: vi.fn(), restoreBackup: vi.fn(),
      previewRestore: vi.fn().mockResolvedValue({ totalCount: 1, newCount: 1, duplicateCount: 0, conflictCount: 0, completedCount: 1, cancelledCount: 0, outsidePeriodCount: 0 }),
    }
    const { result } = renderHook(() => useBackupRestore(repository))
    await act(async () => result.current.selectFile(new File([JSON.stringify(makeBackup())], 'backup.json')))
    expect(result.current.preview).not.toBeNull()
    expect(isUpdateBlocked()).toBe(true)
    act(() => result.current.cancelPreview())
    expect(isUpdateBlocked()).toBe(false)
  })
})

describe('update notice', () => {
  function notice() {
    const state: PwaState = { status: 'ready', notice: false, updateAvailable: true, updating: false, updateError: false }
    vi.spyOn(pwaClient, 'getSnapshot').mockReturnValue(state)
    const update = vi.spyOn(pwaClient, 'update').mockImplementation(() => {})
    render(<PwaNotice />)
    return update
  }
  it('disables the update button while input is blocked, then allows a user update', () => {
    const release = blockAppUpdate()
    disposers.push(release)
    const update = notice()
    const button = screen.getByRole('button', { name: 'Perbarui sekarang' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    act(release)
    expect(button.disabled).toBe(false)
    fireEvent.click(button)
    expect(update).toHaveBeenCalledOnce()
  })
  it('allows deferring an update without reloading or activating the worker', () => {
    const update = notice()
    fireEvent.click(screen.getByRole('button', { name: 'Nanti' }))
    expect(screen.queryByRole('button', { name: 'Perbarui sekarang' })).toBeNull()
    expect(update).not.toHaveBeenCalled()
  })
})
