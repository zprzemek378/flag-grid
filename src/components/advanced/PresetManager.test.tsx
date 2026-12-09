import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { PRESET_FORMAT } from '@/constants/presets'
import { STORAGE_KEYS } from '@/storage/localStorage'
import { renderWithProviders, tr } from '@/test/render'

import { PresetManager } from './PresetManager'

function seed(presets: object[]) {
  localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(presets))
}

function renderManager(selected = ['PL', 'DE']) {
  const onApply = vi.fn()

  renderWithProviders(<PresetManager selectedCountries={selected} onApply={onApply} />)

  return { onApply }
}

function mockClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn(writeText) },
  })

  return navigator.clipboard.writeText as ReturnType<typeof vi.fn>
}

describe('PresetManager', () => {
  it('says when there are no presets', () => {
    renderManager()

    expect(screen.getByText(tr('presets.empty'))).toBeInTheDocument()
  })

  it('saves the selection under a name', async () => {
    renderManager()

    const save = screen.getByRole('button', { name: tr('presets.save') })

    expect(save).toBeDisabled()

    await userEvent.type(screen.getByPlaceholderText(tr('presets.namePlaceholder')), 'Moje')
    await userEvent.click(save)

    expect(screen.getByRole('button', { name: /Moje/ })).toHaveTextContent('Moje2')
    expect(screen.getByPlaceholderText(tr('presets.namePlaceholder'))).toHaveValue('')
  })

  it('offers to overwrite when the name is taken', async () => {
    seed([{ id: 'a', name: 'Moje', countries: ['PL'] }])
    renderManager()

    await userEvent.type(screen.getByPlaceholderText(tr('presets.namePlaceholder')), 'moje')

    expect(screen.getByRole('button', { name: tr('presets.overwrite') })).toBeEnabled()
  })

  it('applies, updates and deletes a preset', async () => {
    seed([{ id: 'a', name: 'Bałkany', countries: ['RS', 'HR'] }])

    const { onApply } = renderManager(['PL'])

    await userEvent.click(screen.getByRole('button', { name: /Bałkany/ }))
    expect(onApply).toHaveBeenCalledWith(['RS', 'HR'])

    await userEvent.click(screen.getByRole('button', { name: tr('presets.updateFromSelection') }))
    expect(screen.getByRole('button', { name: /Bałkany/ })).toHaveTextContent('Bałkany1')

    await userEvent.click(screen.getByRole('button', { name: tr('presets.delete') }))
    expect(screen.queryByRole('button', { name: /Bałkany/ })).toBeNull()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.presets) ?? '[]')).toEqual([])
  })

  it('lists automatic presets in their own group, newest first, below the own ones', () => {
    seed([
      { id: 'r1', name: 'Do powtórki A', countries: ['PL'], createdAt: '2026-01-01', review: { source: 'x' } },
      { id: 'own', name: 'Własny', countries: ['PL'] },
      { id: 'r2', name: 'Do powtórki B', countries: ['PL'], createdAt: '2026-02-01', review: { source: 'x' } },
    ])
    renderManager()

    const groupTitle = screen.getByText(tr('presets.reviewGroup'))
    const group = groupTitle.parentElement!
    const reviewNames = within(group)
      .getAllByRole('button', { name: /Do powtórki/ })
      .map((button) => button.textContent)

    expect(reviewNames).toEqual(['Do powtórki B1', 'Do powtórki A1'])
    expect(within(group).queryByRole('button', { name: /Własny/ })).toBeNull()
    // The own preset comes before the group in the document.
    expect(
      screen
        .getByRole('button', { name: /Własny/ })
        .compareDocumentPosition(groupTitle) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('has no automatic group without automatic presets', () => {
    seed([{ id: 'own', name: 'Własny', countries: ['PL'] }])
    renderManager()

    expect(screen.queryByText(tr('presets.reviewGroup'))).toBeNull()
  })

  it('exports a preset as JSON and copies it', async () => {
    seed([{ id: 'a', name: 'Bałkany', countries: ['RS', 'HR'] }])
    renderManager()

    const writeText = mockClipboard(async () => {})

    await userEvent.click(screen.getByRole('button', { name: tr('presets.export') }))

    const dialog = screen.getByRole('dialog', { name: tr('presets.exportTitle') })
    const json = JSON.parse((within(dialog).getByRole('textbox') as HTMLTextAreaElement).value)

    expect(json).toMatchObject({ format: PRESET_FORMAT, name: 'Bałkany', countries: ['HR', 'RS'] })

    fireEvent.click(within(dialog).getByRole('button', { name: tr('presets.copy') }))

    expect(await within(dialog).findByText(tr('presets.copied'))).toBeInTheDocument()
    expect(writeText).toHaveBeenCalledOnce()
  })

  it('explains when copying fails', async () => {
    renderManager()
    mockClipboard(async () => {
      throw new Error('denied')
    })

    await userEvent.click(screen.getByRole('button', { name: tr('presets.exportSelection') }))
    fireEvent.click(screen.getByRole('button', { name: tr('presets.copy') }))

    expect(await screen.findByText(tr('presets.copyFailed'))).toBeInTheDocument()
  })

  it('exports the current selection', async () => {
    renderManager(['SE', 'NO'])

    await userEvent.click(screen.getByRole('button', { name: tr('presets.exportSelection') }))

    const json = JSON.parse(
      (within(screen.getByRole('dialog')).getByRole('textbox') as HTMLTextAreaElement).value,
    )

    expect(json).toMatchObject({ name: tr('presets.currentSelection'), countries: ['NO', 'SE'] })
  })

  it('imports a preset, applies it and reports skipped codes', async () => {
    const { onApply } = renderManager()

    await userEvent.click(screen.getByRole('button', { name: tr('presets.import') }))

    const dialog = screen.getByRole('dialog', { name: tr('presets.importTitle') })
    const importButton = within(dialog).getByRole('button', { name: tr('presets.import') })

    expect(importButton).toBeDisabled()

    fireEvent.change(within(dialog).getByRole('textbox'), {
      target: {
        value: JSON.stringify({ format: PRESET_FORMAT, name: 'Z pliku', countries: ['pl', 'XX'] }),
      },
    })
    await userEvent.click(importButton)

    expect(onApply).toHaveBeenCalledWith(['PL'])
    expect(
      within(dialog).getByText(
        `${tr('presets.importSuccess', { count: 1 })} ${tr('presets.importSkipped', { codes: 'XX' })}`,
      ),
    ).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: /Z pliku/ })).toBeInTheDocument()
  })

  it('names an import without a name', async () => {
    renderManager()

    await userEvent.click(screen.getByRole('button', { name: tr('presets.import') }))
    fireEvent.change(within(screen.getByRole('dialog')).getByRole('textbox'), {
      target: { value: JSON.stringify({ format: PRESET_FORMAT, countries: ['PL'] }) },
    })
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: tr('presets.import') }))
    await userEvent.click(screen.getByRole('button', { name: tr('modal.close') }))

    expect(screen.getByRole('button', { name: new RegExp(tr('presets.importedName')) })).toBeInTheDocument()
  })

  it.each([
    ['not json', 'presets.error.invalid-json'],
    ['{"countries":["PL"]}', 'presets.error.wrong-format'],
    [`{"format":"${PRESET_FORMAT}","countries":[]}`, 'presets.error.no-countries'],
  ] as const)('reports a bad import: %s', async (text, message) => {
    const { onApply } = renderManager()

    await userEvent.click(screen.getByRole('button', { name: tr('presets.import') }))
    fireEvent.change(within(screen.getByRole('dialog')).getByRole('textbox'), { target: { value: text } })
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: tr('presets.import') }))

    expect(screen.getByText(tr(message))).toBeInTheDocument()
    expect(onApply).not.toHaveBeenCalled()
  })

  describe('renaming', () => {
    async function startRename(name: RegExp) {
      const row = screen.getByRole('button', { name }).parentElement!

      await userEvent.click(within(row).getByRole('button', { name: tr('presets.rename') }))

      return screen.getByRole('textbox', { name: tr('presets.renameLabel') })
    }

    it('renames inline and saves with Enter', async () => {
      seed([{ id: 'a', name: 'Bałkany', countries: ['RS', 'HR'] }])
      renderManager()

      const field = await startRename(/Bałkany/)

      expect(field).toHaveValue('Bałkany')
      expect(field).toHaveFocus()

      await userEvent.clear(field)
      await userEvent.type(field, 'Jugosławia{Enter}')

      expect(screen.queryByRole('textbox', { name: tr('presets.renameLabel') })).toBeNull()
      expect(screen.getByRole('button', { name: /Jugosławia/ })).toHaveTextContent('Jugosławia2')
      expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.presets) ?? '[]')[0]).toMatchObject({
        id: 'a',
        name: 'Jugosławia',
        countries: ['RS', 'HR'],
      })
    })

    it('saves with the button too', async () => {
      seed([{ id: 'a', name: 'Bałkany', countries: ['RS'] }])
      renderManager()

      const field = await startRename(/Bałkany/)

      await userEvent.type(field, ' Zachodnie')
      await userEvent.click(screen.getByRole('button', { name: tr('presets.renameSave') }))

      expect(screen.getByRole('button', { name: /Bałkany Zachodnie/ })).toBeInTheDocument()
    })

    it('cancels with Escape or the cancel button, keeping the old name', async () => {
      seed([{ id: 'a', name: 'Bałkany', countries: ['RS'] }])
      renderManager()

      let field = await startRename(/Bałkany/)

      await userEvent.type(field, 'xyz{Escape}')

      expect(screen.getByRole('button', { name: /^Bałkany/ })).toHaveTextContent('Bałkany1')

      field = await startRename(/Bałkany/)
      await userEvent.type(field, 'xyz')
      await userEvent.click(screen.getByRole('button', { name: tr('presets.renameCancel') }))

      expect(screen.getByRole('button', { name: /^Bałkany/ })).toHaveTextContent('Bałkany1')
    })

    it('explains a taken or empty name and keeps editing', async () => {
      seed([
        { id: 'a', name: 'Bałkany', countries: ['RS'] },
        { id: 'b', name: 'Nordic', countries: ['NO'] },
      ])
      renderManager()

      const field = await startRename(/Bałkany/)

      await userEvent.clear(field)
      await userEvent.type(field, 'nordic{Enter}')

      expect(screen.getByRole('alert')).toHaveTextContent(tr('presets.renameTaken'))
      expect(field).toHaveAttribute('aria-invalid', 'true')

      await userEvent.clear(field)

      // Typing clears the message.
      expect(screen.queryByRole('alert')).toBeNull()

      await userEvent.type(field, '{Enter}')

      expect(screen.getByRole('alert')).toHaveTextContent(tr('presets.renameEmpty'))
    })

    it('renames an automatic preset without moving it out of its group', async () => {
      seed([
        { id: 'r', name: 'Do powtórki A', countries: ['PL'], createdAt: '2026-01-01', review: { source: 'x' } },
      ])
      renderManager()

      const field = await startRename(/Do powtórki A/)

      await userEvent.clear(field)
      await userEvent.type(field, 'Słabe kraje{Enter}')

      const group = screen.getByText(tr('presets.reviewGroup')).parentElement!

      expect(within(group).getByRole('button', { name: /Słabe kraje/ })).toBeInTheDocument()
    })
  })
})

