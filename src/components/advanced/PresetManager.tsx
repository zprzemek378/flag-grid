import { useMemo, useState, type FormEvent } from 'react'

import type { CountryPreset } from '@/constants/presets'
import { ALL_COUNTRY_CODES } from '@/constants/selectionTree'
import {
  buildPresetPayload,
  parsePresetPayload,
  serializePreset,
} from '@/helpers/presetTransfer'
import { splitPresets } from '@/helpers/reviewPreset'
import { usePresets, type RenameResult } from '@/hooks/usePresets'
import { useLanguage } from '@/i18n/useLanguage'

import { Button } from '../ui/Button'
import { ButtonVariant } from '../ui/buttonVariant'
import { Modal } from './Modal'
import styles from './PresetManager.module.scss'

type PresetManagerProps = {
  /** Currently selected country codes. */
  selectedCountries: string[]
  onApply: (codes: string[]) => void
}

type DialogState =
  | { kind: 'none' }
  | { kind: 'export'; json: string }
  | { kind: 'import' }

type RenameState = {
  id: string
  value: string
  error: Exclude<RenameResult, 'ok'> | null
}

const KNOWN_CODES: ReadonlySet<string> = new Set(ALL_COUNTRY_CODES)

/**
 * Named selections: save the current one, apply a saved one, and move them
 * between browsers as JSON. Presets are kept in localStorage.
 */
export function PresetManager({ selectedCountries, onApply }: PresetManagerProps) {
  const { t } = useLanguage()
  const { presets, savePreset, updatePreset, renamePreset, deletePreset } = usePresets()

  const [name, setName] = useState('')
  const [dialog, setDialog] = useState<DialogState>({ kind: 'none' })
  const [importText, setImportText] = useState('')
  const [status, setStatus] = useState<{ text: string; isError: boolean } | null>(null)
  const [renaming, setRenaming] = useState<RenameState | null>(null)

  const groups = useMemo(() => splitPresets(presets), [presets])

  const existingName = useMemo(
    () =>
      presets.some((preset) => preset.name.toLowerCase() === name.trim().toLowerCase()),
    [presets, name],
  )

  const openExport = (presetName: string, countries: string[]) => {
    setStatus(null)
    setDialog({
      kind: 'export',
      json: serializePreset(buildPresetPayload(presetName, countries)),
    })
  }

  const closeDialog = () => {
    setDialog({ kind: 'none' })
    setStatus(null)
    setImportText('')
  }

  const copyJson = async (json: string) => {
    try {
      await navigator.clipboard.writeText(json)
      setStatus({ text: t('presets.copied'), isError: false })
    } catch {
      // Clipboard access can be denied; the JSON stays visible for manual copy.
      setStatus({ text: t('presets.copyFailed'), isError: true })
    }
  }

  const runImport = () => {
    const result = parsePresetPayload(importText, KNOWN_CODES)

    if (!result.ok) {
      setStatus({ text: t(`presets.error.${result.reason}`), isError: true })

      return
    }

    const presetName = result.name || t('presets.importedName')

    savePreset(presetName, result.countries)
    onApply(result.countries)

    const skipped = result.unknownCodes.length
      ? ` ${t('presets.importSkipped', { codes: result.unknownCodes.join(', ') })}`
      : ''

    setStatus({
      text: `${t('presets.importSuccess', { count: result.countries.length })}${skipped}`,
      isError: false,
    })
  }

  const submitRename = (event: FormEvent) => {
    event.preventDefault()

    if (!renaming) {
      return
    }

    const result = renamePreset(renaming.id, renaming.value)

    setRenaming(result === 'ok' ? null : { ...renaming, error: result })
  }

  const renderRenameForm = (preset: CountryPreset, state: RenameState) => (
    <form key={preset.id} className={styles.renameForm} onSubmit={submitRename}>
      <input
        className={styles.renameInput}
        type="text"
        value={state.value}
        aria-label={t('presets.renameLabel')}
        aria-invalid={state.error !== null}
        autoFocus
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => setRenaming({ ...state, value: event.target.value, error: null })}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            setRenaming(null)
          }
        }}
      />
      <Button
        small
        iconOnly
        type="submit"
        variant={ButtonVariant.Primary}
        title={t('presets.renameSave')}
        aria-label={t('presets.renameSave')}
      >
        <span aria-hidden="true">✓</span>
      </Button>
      <Button
        small
        iconOnly
        variant={ButtonVariant.Ghost}
        title={t('presets.renameCancel')}
        aria-label={t('presets.renameCancel')}
        onClick={() => setRenaming(null)}
      >
        <span aria-hidden="true">✕</span>
      </Button>
      {state.error ? (
        <span className={styles.renameError} role="alert">
          {t(state.error === 'taken' ? 'presets.renameTaken' : 'presets.renameEmpty')}
        </span>
      ) : null}
    </form>
  )

  const renderPreset = (preset: CountryPreset) => {
    if (renaming?.id === preset.id) {
      return renderRenameForm(preset, renaming)
    }

    return (
      <div
        key={preset.id}
        className={preset.review ? `${styles.preset} ${styles.reviewPreset}` : styles.preset}
      >
        <button
          type="button"
          className={styles.applyButton}
          onClick={() => onApply(preset.countries)}
          title={t('presets.apply')}
        >
          <span>{preset.name}</span>
          <span className={styles.presetCount}>{preset.countries.length}</span>
        </button>
        <Button
          small
          iconOnly
          variant={ButtonVariant.Ghost}
          title={t('presets.rename')}
          aria-label={t('presets.rename')}
          onClick={() => setRenaming({ id: preset.id, value: preset.name, error: null })}
        >
          <span aria-hidden="true">✎</span>
        </Button>
        <Button
          small
          iconOnly
          variant={ButtonVariant.Ghost}
          title={t('presets.updateFromSelection')}
          aria-label={t('presets.updateFromSelection')}
          onClick={() => updatePreset(preset.id, selectedCountries)}
        >
          <span aria-hidden="true">⭮</span>
        </Button>
        <Button
          small
          iconOnly
          variant={ButtonVariant.Ghost}
          title={t('presets.export')}
          aria-label={t('presets.export')}
          onClick={() => openExport(preset.name, preset.countries)}
        >
          <span aria-hidden="true">⇪</span>
        </Button>
        <Button
          small
          iconOnly
          variant={ButtonVariant.Ghost}
          title={t('presets.delete')}
          aria-label={t('presets.delete')}
          onClick={() => deletePreset(preset.id)}
        >
          <span aria-hidden="true">✕</span>
        </Button>
      </div>
    )
  }

  return (
    <div className={styles.manager}>
      <div className={styles.toolbar}>
        <span className={styles.label}>{t('presets.title')}</span>
        <input
          className={styles.input}
          type="text"
          value={name}
          placeholder={t('presets.namePlaceholder')}
          onChange={(event) => setName(event.target.value)}
        />
        <Button
          small
          variant={ButtonVariant.Primary}
          disabled={!name.trim()}
          onClick={() => {
            savePreset(name, selectedCountries)
            setName('')
          }}
        >
          {existingName ? t('presets.overwrite') : t('presets.save')}
        </Button>
        <span className={styles.spacer} />
        <Button
          small
          variant={ButtonVariant.Secondary}
          onClick={() => openExport(t('presets.currentSelection'), selectedCountries)}
        >
          {t('presets.exportSelection')}
        </Button>
        <Button
          small
          variant={ButtonVariant.Secondary}
          onClick={() => {
            setStatus(null)
            setImportText('')
            setDialog({ kind: 'import' })
          }}
        >
          {t('presets.import')}
        </Button>
      </div>

      {presets.length === 0 ? (
        <p className={styles.empty}>{t('presets.empty')}</p>
      ) : null}

      {groups.own.length > 0 ? (
        <div className={styles.list}>{groups.own.map((preset) => renderPreset(preset))}</div>
      ) : null}

      {groups.review.length > 0 ? (
        <div className={styles.reviewGroup}>
          <span className={styles.groupTitle}>{t('presets.reviewGroup')}</span>
          <div className={styles.list}>
            {groups.review.map((preset) => renderPreset(preset))}
          </div>
        </div>
      ) : null}

      {dialog.kind === 'export' ? (
        <Modal
          title={t('presets.exportTitle')}
          closeLabel={t('modal.close')}
          onClose={closeDialog}
        >
          <textarea className={styles.textarea} readOnly value={dialog.json} />
          <div className={styles.modalActions}>
            <Button
              small
              variant={ButtonVariant.Primary}
              onClick={() => void copyJson(dialog.json)}
            >
              {t('presets.copy')}
            </Button>
          </div>
          {status ? (
            <p className={status.isError ? `${styles.status} ${styles.error}` : styles.status}>
              {status.text}
            </p>
          ) : null}
        </Modal>
      ) : null}

      {dialog.kind === 'import' ? (
        <Modal
          title={t('presets.importTitle')}
          closeLabel={t('modal.close')}
          onClose={closeDialog}
        >
          <textarea
            className={styles.textarea}
            value={importText}
            placeholder={t('presets.importPlaceholder')}
            onChange={(event) => setImportText(event.target.value)}
          />
          <div className={styles.modalActions}>
            <Button
              small
              variant={ButtonVariant.Primary}
              disabled={!importText.trim()}
              onClick={runImport}
            >
              {t('presets.import')}
            </Button>
          </div>
          {status ? (
            <p className={status.isError ? `${styles.status} ${styles.error}` : styles.status}>
              {status.text}
            </p>
          ) : null}
        </Modal>
      ) : null}
    </div>
  )
}
