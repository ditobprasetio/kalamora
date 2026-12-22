import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { BrandLoader } from '../../components/BrandLoader'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { SlotEditor } from '../../components/SlotEditor'
import { GridLines } from '../../components/Technical'
import type { Slot, Template } from '../../data/types'
import { overlapPairs } from '../../lib/slots'
import { wait } from '../../lib/wait'
import { useAppStore } from '../../store/useAppStore'

const MAX_IMAGE_BYTES = 8 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']

function defaultSlots(): Slot[] {
  return [
    { id: 's1', x: 5, y: 8, w: 42, h: 84 },
    { id: 's2', x: 53, y: 8, w: 42, h: 84 },
  ]
}

function readImageFile(file: File): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the file.'))
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : ''
      if (!dataUrl) {
        reject(new Error('Could not read the file.'))
        return
      }
      const image = new Image()
      image.onload = () => {
        if (!image.naturalWidth || !image.naturalHeight) {
          reject(new Error('The image has no usable dimensions.'))
          return
        }
        resolve({
          dataUrl,
          width: image.naturalWidth,
          height: image.naturalHeight,
        })
      }
      image.onerror = () => reject(new Error('That file is not a valid image.'))
      image.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}

export function AdminTemplateEditorPage() {
  const { id } = useParams()
  const templates = useAppStore((state) => state.templates)
  const template = id ? templates.find((item) => item.id === id) : undefined

  if (id && !template) {
    return (
      <div className="relative isolate flex flex-col items-start gap-4 overflow-hidden border-2 border-ink bg-surface-raised p-6 sm:p-8">
        <GridLines className="text-border-subtle" />
        <div className="relative flex flex-col items-start gap-3">
          <h1 className="text-2xl font-semibold">This template doesn’t exist.</h1>
          <p className="max-w-md text-sm text-ink-muted">
            It may have been deleted. Existing gallery photos keep their template
            snapshot.
          </p>
          <Link to="/admin/templates" className="btn btn-secondary">
            <Icon name="back" className="size-5" />
            Back to templates
          </Link>
        </div>
      </div>
    )
  }

  return <TemplateForm key={template?.id ?? 'new'} template={template} />
}

function TemplateForm({ template }: { template?: Template }) {
  const saveTemplate = useAppStore((state) => state.saveTemplate)
  const deleteTemplate = useAppStore((state) => state.deleteTemplate)
  const showToast = useAppStore((state) => state.showToast)
  const navigate = useNavigate()

  const [name, setName] = useState(template?.name ?? '')
  const [image, setImage] = useState<string | undefined>(template?.image)
  const [width, setWidth] = useState(template?.width ?? 900)
  const [height, setHeight] = useState(template?.height ?? 1200)
  const [active, setActive] = useState(template?.active ?? true)
  const [slots, setSlots] = useState<Slot[]>(() =>
    template ? template.slots.map((slot) => ({ ...slot })) : defaultSlots(),
  )
  const [error, setError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [busyAction, setBusyAction] = useState<'save' | 'try' | null>(null)
  const [deleting, setDeleting] = useState(false)

  const pairs = overlapPairs(slots)
  const hasOverlap = pairs.length > 0

  const checks = [
    {
      label: 'Template name',
      detail: name.trim() ? 'Ready' : 'Required',
      ok: Boolean(name.trim()),
    },
    {
      label: 'Template image',
      detail: image ? `${width} × ${height} px` : 'PNG, JPEG, or WebP',
      ok: Boolean(image),
    },
    {
      label: 'Slot count',
      detail: `${slots.length.toString().padStart(2, '0')} of 06 used`,
      ok: slots.length >= 1 && slots.length <= 6,
    },
    {
      label: 'Slot overlap',
      detail: hasOverlap ? 'Fix overlap' : 'No overlap',
      ok: !hasOverlap,
    },
  ]

  const validate = (): boolean => {
    if (!name.trim()) {
      setError('Template name is required.')
      return false
    }
    if (!image) {
      setError('Upload a template image before saving.')
      return false
    }
    if (hasOverlap) {
      setError('Fix overlapping slots before saving.')
      return false
    }
    if (slots.length < 1 || slots.length > 6) {
      setError('Slot count must be between 1 and 6.')
      return false
    }
    return true
  }

  const persist = (imageUrl: string) =>
    saveTemplate({
      id: template?.id,
      name,
      image: imageUrl,
      width,
      height,
      active,
      slots,
    })

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busyAction || uploading) return
    setError('')
    if (!validate() || !image) return
    setBusyAction('save')
    await wait(450)
    persist(image)
    showToast('Template saved.')
    navigate('/admin/templates')
  }

  const handleTry = async () => {
    if (busyAction || uploading) return
    setError('')
    if (!validate() || !image) return
    setBusyAction('try')
    await wait(450)
    const saved = persist(image)
    navigate(`/photobooth/${saved.id}`)
  }

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || uploading) return
    setUploadError('')
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setUploadError('Choose a PNG, JPEG, or WebP image.')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setUploadError('The image must be 8 MB or smaller.')
      return
    }
    setUploading(true)
    try {
      const result = await readImageFile(file)
      setImage(result.dataUrl)
      setWidth(result.width)
      setHeight(result.height)
      showToast('Template image loaded.')
    } catch {
      setUploadError('That file could not be loaded as an image.')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async () => {
    if (!template || deleting) return
    setDeleting(true)
    await wait(450)
    deleteTemplate(template.id)
    setConfirmDelete(false)
    showToast('Template deleted.')
    navigate('/admin/templates')
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="relative isolate overflow-hidden border-b-2 border-ink pb-4">
        <GridLines className="text-border-subtle" />
        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to="/admin/templates"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink"
            >
              <Icon name="back" className="size-4" />
              Templates
            </Link>
            <h1 className="mt-1 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              {template ? 'Edit template' : 'New template'}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
              Set the name, template image, status, and slot positions. Use 1 to 6
              slots.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-1 border-l-2 border-ink pl-3 sm:items-end">
            <span className="mono-label text-ink-muted">
              {template ? 'Editing' : 'New draft'}
            </span>
            {template && (
              <span className="mono-data border border-border bg-surface px-2 py-1 text-xs text-ink-muted">
                {template.id}
              </span>
            )}
          </div>
        </div>
      </section>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {error && (
          <p
            role="alert"
            className="border-l-4 border-danger bg-surface-raised px-3 py-2 text-sm text-danger"
          >
            {error}
          </p>
        )}

        <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
            <section className="border-2 border-ink bg-surface">
              <div className="flex items-center justify-between gap-2 border-b-2 border-ink bg-surface-raised px-3 py-2">
                <h2 className="text-sm font-semibold">Template details</h2>
              </div>
              <div className="flex flex-col gap-4 p-3 sm:p-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="template-name" className="label">
                    Template name
                  </label>
                  <input
                    id="template-name"
                    name="name"
                    className="input"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Three Pauses"
                    aria-invalid={error === 'Template name is required.'}
                    maxLength={48}
                  />
                </div>

                <div className="flex flex-col gap-2 border-2 border-border-subtle bg-surface-raised p-3">
                  <label htmlFor="template-image" className="label">
                    Template image
                  </label>
                  <input
                    id="template-image"
                    name="template-image"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleUpload}
                    disabled={uploading}
                    aria-busy={uploading}
                    aria-describedby="template-image-help"
                    className="block min-h-11 w-full border-2 border-ink bg-surface px-2 py-2 text-sm text-ink file:mr-3 file:min-h-9 file:cursor-pointer file:border-2 file:border-ink file:bg-surface file:px-3 file:text-sm file:font-medium file:text-ink"
                  />
                  <p id="template-image-help" className="text-xs leading-5 text-ink-muted">
                    {image
                      ? `Current image: ${width} × ${height} px. Upload another file to replace it.`
                      : 'Upload a PNG, JPEG, or WebP image from this computer. It stays in this browser session.'}
                  </p>
                  {uploading && (
                    <BrandLoader layout="inline" label="Reading image" />
                  )}
                  {uploadError && (
                    <p role="alert" className="text-sm text-danger">
                      {uploadError}
                    </p>
                  )}
                  {image && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
                      <span className="mono-data border border-ink bg-surface px-2 py-1 text-xs text-ink">
                        {width} × {height} px
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                        <Icon name="check" className="size-4" />
                        Image loaded
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary min-h-11 px-3 text-xs sm:ml-auto"
                        onClick={() => {
                          setImage(undefined)
                          setWidth(900)
                          setHeight(1200)
                        }}
                      >
                        Remove image
                      </button>
                    </div>
                  )}
                </div>

                <label className="flex min-h-11 cursor-pointer items-start gap-3 border-2 border-ink bg-surface p-3 text-sm">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(event) => setActive(event.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="block font-medium">Active template</span>
                    <span className="mt-0.5 block text-xs leading-5 text-ink-muted">
                      Inactive templates are hidden from users, but admins can still
                      try them.
                    </span>
                  </span>
                </label>
              </div>
            </section>

            <section className="flex flex-col gap-2 border-2 border-ink bg-surface p-3 sm:flex-row sm:items-center">
              <button
                type="submit"
                disabled={busyAction !== null || uploading}
                aria-busy={busyAction === 'save'}
                className="btn btn-primary flex-1"
              >
                <Icon name="save" className="size-5" />
                {busyAction === 'save' ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                onClick={handleTry}
                disabled={hasOverlap || busyAction !== null || uploading}
                aria-busy={busyAction === 'try'}
                className="btn btn-secondary flex-1"
              >
                <Icon name="camera" className="size-5" />
                {busyAction === 'try' ? 'Preparing…' : 'Try template'}
              </button>
              <Link to="/admin/templates" className="btn btn-secondary flex-1">
                Cancel
              </Link>
              {template && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="btn btn-danger flex-1"
                >
                  <Icon name="delete" className="size-5" />
                  Delete template
                </button>
              )}
            </section>

            <section
              aria-labelledby="editor-checks-title"
              className="border-2 border-ink bg-surface"
            >
              <div className="flex items-center justify-between gap-2 border-b-2 border-ink bg-surface-raised px-3 py-2">
                <h2 id="editor-checks-title" className="text-sm font-semibold">
                  Readiness
                </h2>
              </div>
              <ul className="flex flex-col gap-2 p-3 sm:p-4">
                {checks.map((check) => (
                  <li
                    key={check.label}
                    className="flex items-center justify-between gap-3 border-b border-border-subtle pb-2 text-sm last:border-b-0 last:pb-0"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={`inline-flex size-5 shrink-0 items-center justify-center border-2 ${
                          check.ok
                            ? 'border-success text-success'
                            : 'border-border text-ink-muted'
                        }`}
                        aria-hidden="true"
                      >
                        {check.ok && <Icon name="check" className="size-3.5" />}
                      </span>
                      {check.label}
                    </span>
                    <span
                      className={`mono-data shrink-0 text-right text-xs ${
                        check.ok ? 'text-success' : 'text-ink-muted'
                      }`}
                    >
                      {check.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <SlotEditor
              image={image}
              width={width}
              height={height}
              slots={slots}
              onChange={setSlots}
            />
          </div>
        </div>

        {hasOverlap && (
          <p
            role="alert"
            className="border-l-4 border-danger bg-surface-raised px-3 py-2 text-sm text-danger"
          >
            Fix overlapping slots to save or try the template.
          </p>
        )}
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this template permanently?"
        confirmLabel="Delete template"
        loadingLabel="Deleting…"
        cancelLabel="Cancel"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      >
        <p>
          The template is removed from the admin and user lists and can’t be used
          for new sessions. Existing gallery photos stay safe with their snapshot
          name, slug, and dimensions.
        </p>
      </ConfirmDialog>
    </div>
  )
}
