'use client'

import { createDocumentAction, updateDocumentAction } from '@/app/actions/documents'
import { DOCUMENT_CATEGORIES } from '@/lib/constants'
import { FormDialog } from '@/components/form-dialog'
import { NativeSelect } from '@/components/native-select'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'

export type DocumentValue = {
  id: string
  name: string
  category: string
  notes: string | null
  expiresAt: string | null
}

export function DocumentDialog({
  trigger,
  document,
}: {
  trigger: React.ReactElement
  document?: DocumentValue
}) {
  const isEdit = Boolean(document)
  return (
    <FormDialog
      trigger={trigger}
      title={isEdit ? 'Editar documento' : 'Guardar documento'}
      description="Contratos, documentos pessoais e comprovantes ficam protegidos no cofre privado de vocês."
      action={isEdit ? updateDocumentAction : createDocumentAction}
      submitLabel={isEdit ? 'Salvar alterações' : 'Guardar documento'}
    >
      {isEdit && <input type="hidden" name="id" value={document?.id} />}

      {!isEdit && (
        <Field>
          <FieldLabel htmlFor="doc-file">Arquivo</FieldLabel>
          <Input
            id="doc-file"
            name="file"
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            required
            className="h-11 rounded-xl bg-card pt-2.5"
          />
          <FieldDescription>PDF ou imagem com até 4 MB.</FieldDescription>
        </Field>
      )}

      <Field>
        <FieldLabel htmlFor="doc-name">Nome</FieldLabel>
        <Input
          id="doc-name"
          name="name"
          required
          maxLength={120}
          defaultValue={document?.name ?? ''}
          placeholder="Ex.: Contrato do espaço"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="doc-category">Categoria</FieldLabel>
          <NativeSelect
            id="doc-category"
            name="category"
            defaultValue={document?.category ?? DOCUMENT_CATEGORIES[0]}
          >
            {DOCUMENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="doc-expires">Validade</FieldLabel>
          <Input
            id="doc-expires"
            name="expiresAt"
            type="date"
            defaultValue={document?.expiresAt ?? ''}
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor="doc-notes">Observações</FieldLabel>
        <Textarea
          id="doc-notes"
          name="notes"
          rows={2}
          maxLength={500}
          defaultValue={document?.notes ?? ''}
          placeholder="Opcional"
          className="rounded-xl bg-card px-3"
        />
      </Field>
    </FormDialog>
  )
}
