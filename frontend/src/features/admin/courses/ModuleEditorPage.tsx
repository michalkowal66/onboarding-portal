import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeftIcon, FileTextIcon, ImageIcon, PlusIcon, Trash2Icon, UploadIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useBlocker, useParams } from 'react-router'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { type Attachment, useDeleteAttachment, useModule, useUpdateModule, useUploadAttachment } from '@/api/courses'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Markdown } from '@/components/Markdown'
import { MarkdownCheatSheet } from '@/components/markdown/MarkdownCheatSheet'
import { MarkdownToolbar } from '@/components/markdown/MarkdownToolbar'
import { TextField } from '@/components/form/TextField'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { applyApiErrors } from '@/lib/forms'
import { type ModuleValues, moduleSchema } from '@/lib/schemas/courses'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { usePageTitle } from '@/hooks/use-page-title'

const MAX_FILE_BYTES = 10 * 1024 * 1024
const ACCEPTED_FILES = 'application/pdf,image/png,image/jpeg,image/gif,image/webp'

export function ModuleEditorPage() {
  const params = useParams()
  const courseId = Number(params.courseId)
  const moduleId = Number(params.moduleId)
  const module = useModule(moduleId)
  usePageTitle(module.data?.title)

  if (module.error instanceof ApiError && module.error.status === 404) return <NotFoundPage />

  return (
    <>
      <Link
        to={`/admin/kursy/${courseId}?zakladka=moduly`}
        className={buttonVariants({ variant: 'ghost', size: 'sm', className: '-ml-2 mb-2' })}
      >
        <ArrowLeftIcon />
        {module.data?.courseTitle ?? 'Kurs'}
      </Link>
      {module.data ? (
        <ModuleForm key={module.data.id} moduleId={moduleId} initial={module.data} attachments={module.data.attachments} />
      ) : (
        <Skeleton className="h-96 rounded-xl" />
      )}
    </>
  )
}

function ModuleForm({ moduleId, initial, attachments }: { moduleId: number; initial: ModuleValues & { order: number }; attachments: Attachment[] }) {
  const updateModule = useUpdateModule()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const form = useForm<ModuleValues>({
    resolver: zodResolver(moduleSchema),
    defaultValues: { title: initial.title, contentMarkdown: initial.contentMarkdown },
  })
  const content = useWatch({ control: form.control, name: 'contentMarkdown' })
  const contentField = form.register('contentMarkdown')
  const isDirty = form.formState.isDirty

  const blocker = useBlocker(({ currentLocation, nextLocation }) => isDirty && currentLocation.pathname !== nextLocation.pathname)

  const onSubmit = form.handleSubmit((values) =>
    updateModule.mutate(
      { id: moduleId, ...values },
      {
        onSuccess: (saved) => {
          form.reset({ title: saved.title, contentMarkdown: saved.contentMarkdown })
          toast.success('Zapisano moduł.')
        },
        onError: (error) => applyApiErrors(error, form.setError, ['title', 'contentMarkdown']),
      },
    ),
  )

  /** Wstawia odnośnik do załącznika w miejscu kursora. */
  const insertAttachment = (attachment: Attachment) => {
    const snippet = attachment.contentType.startsWith('image/')
      ? `![${attachment.fileName}](${attachment.url})`
      : `[📄 ${attachment.fileName}](${attachment.url})`
    const el = textareaRef.current
    const current = form.getValues('contentMarkdown')
    const start = el?.selectionStart ?? current.length
    const end = el?.selectionEnd ?? current.length
    const needsNewline = start > 0 && current[start - 1] !== '\n'
    const insert = `${needsNewline ? '\n\n' : ''}${snippet}\n`
    form.setValue('contentMarkdown', current.slice(0, start) + insert + current.slice(end), { shouldDirty: true })
    toast.info('Wstawiono odnośnik do treści. Pamiętaj o zapisaniu modułu.')
  }

  return (
    <>
      <PageHeader
        title={`Moduł ${initial.order}: ${initial.title}`}
        description={isDirty ? 'Masz niezapisane zmiany.' : 'Materiał w formacie Markdown – podgląd pokazuje, jak zobaczy go kursant.'}
        actions={
          <Button onClick={onSubmit} disabled={updateModule.isPending || !isDirty}>
            {updateModule.isPending ? 'Zapisywanie…' : 'Zapisz moduł'}
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <form onSubmit={onSubmit} noValidate className="min-w-0 space-y-4">
          <TextField control={form.control} name="title" label="Tytuł modułu" />
          <Tabs defaultValue="edit">
            <TabsList>
              <TabsTrigger value="edit">Edycja</TabsTrigger>
              <TabsTrigger value="preview">Podgląd</TabsTrigger>
            </TabsList>
            <TabsContent value="edit">
              <Field data-invalid={!!form.formState.errors.contentMarkdown}>
                <FieldLabel htmlFor="contentMarkdown" className="sr-only">
                  Treść modułu
                </FieldLabel>
                <MarkdownToolbar
                  textareaRef={textareaRef}
                  onChange={(value) => form.setValue('contentMarkdown', value, { shouldDirty: true })}
                />
                <Textarea
                  id="contentMarkdown"
                  className="min-h-[50svh] font-mono text-sm"
                  placeholder={'# Nagłówek\n\nTreść materiału. **Pogrubienie**, *kursywa*, listy:\n\n- punkt pierwszy\n- punkt drugi'}
                  {...contentField}
                  ref={(el) => {
                    contentField.ref(el)
                    textareaRef.current = el
                  }}
                />
                <MarkdownCheatSheet />
                <FieldError errors={[form.formState.errors.contentMarkdown]} />
              </Field>
            </TabsContent>
            <TabsContent value="preview">
              <div className="min-h-[50svh] rounded-xl border p-4 md:p-6">
                {content.trim() ? <Markdown content={content} /> : <p className="text-sm text-muted-foreground">Brak treści.</p>}
              </div>
            </TabsContent>
          </Tabs>
        </form>

        <AttachmentsPanel moduleId={moduleId} attachments={attachments} onInsert={insertAttachment} />
      </div>

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => !open && blocker.reset?.()}
        title="Opuścić stronę?"
        description="Masz niezapisane zmiany w module. Jeśli wyjdziesz, zostaną utracone."
        confirmLabel="Wyjdź bez zapisywania"
        onConfirm={() => blocker.proceed?.()}
      />
    </>
  )
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function AttachmentsPanel({ moduleId, attachments, onInsert }: { moduleId: number; attachments: Attachment[]; onInsert: (a: Attachment) => void }) {
  const upload = useUploadAttachment(moduleId)
  const deleteAttachment = useDeleteAttachment(moduleId)
  const inputRef = useRef<HTMLInputElement>(null)
  const [toDelete, setToDelete] = useState<Attachment>()

  const onFiles = (files: FileList | null) => {
    for (const file of Array.from(files ?? [])) {
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`Plik „${file.name}” jest za duży (maksymalnie 10 MB).`)
        continue
      }
      upload.mutate(file, {
        onSuccess: (a) => toast.success(`Przesłano „${a.fileName}”.`),
        onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Nie udało się przesłać pliku.'),
      })
    }
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle>Załączniki</CardTitle>
        <CardDescription>Obrazy (PNG, JPG, GIF, WebP) i PDF do 10 MB. Wstaw je do treści, aby kursant je zobaczył.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <input ref={inputRef} type="file" accept={ACCEPTED_FILES} multiple hidden onChange={(e) => onFiles(e.target.files)} />
        <Button variant="outline" className="w-full" disabled={upload.isPending} onClick={() => inputRef.current?.click()}>
          <UploadIcon />
          {upload.isPending ? 'Przesyłanie…' : 'Dodaj plik'}
        </Button>

        {attachments.length === 0 && <p className="text-center text-sm text-muted-foreground">Brak załączników.</p>}

        <ul className="space-y-2">
          {attachments.map((a) => (
            <li key={a.id} className="flex items-center gap-2 rounded-lg border p-2 text-sm">
              {a.contentType.startsWith('image/') ? (
                <img src={a.url} alt="" className="size-10 shrink-0 rounded object-cover" />
              ) : (
                <span className="flex size-10 shrink-0 items-center justify-center rounded bg-muted">
                  <FileTextIcon className="size-5 text-muted-foreground" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="block truncate font-medium hover:underline" title={a.fileName}>
                  {a.fileName}
                </a>
                <span className="text-xs text-muted-foreground">{formatSize(a.sizeBytes)}</span>
              </div>
              <Button variant="ghost" size="icon-sm" aria-label={`Wstaw do treści: ${a.fileName}`} title="Wstaw do treści" onClick={() => onInsert(a)}>
                {a.contentType.startsWith('image/') ? <ImageIcon /> : <PlusIcon />}
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label={`Usuń: ${a.fileName}`} title="Usuń" onClick={() => setToDelete(a)}>
                <Trash2Icon />
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(open) => !open && setToDelete(undefined)}
        title="Usunąć załącznik?"
        description={`Plik „${toDelete?.fileName}” zostanie usunięty. Usuń też odnośnik do niego z treści modułu.`}
        pending={deleteAttachment.isPending}
        onConfirm={() =>
          toDelete &&
          deleteAttachment.mutate(toDelete.id, {
            onSuccess: () => toast.success('Załącznik został usunięty.'),
            onSettled: () => setToDelete(undefined),
          })
        }
      />
    </Card>
  )
}
