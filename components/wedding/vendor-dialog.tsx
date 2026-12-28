'use client'

import { addVendorPaymentAction, createVendorAction, updateVendorAction } from '@/app/actions/wedding'
import { VENDOR_CATEGORIES } from '@/lib/constants'
import { FormDialog } from '@/components/form-dialog'
import { NativeSelect } from '@/components/native-select'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'

export type VendorValue = {
  id: string
  name: string
  category: string
  contact: string | null
  budgetAmount: number | null
  contractAmount: number | null
  notes: string | null
  contractPath: string | null
}

export function VendorDialog({
  trigger,
  vendor,
}: {
  trigger: React.ReactElement
  vendor?: VendorValue
}) {
  const isEdit = Boolean(vendor)
  return (
    <FormDialog
      trigger={trigger}
      title={isEdit ? 'Editar fornecedor' : 'Novo fornecedor'}
      description="Guarde contato, valores combinados e o contrato assinado."
      action={isEdit ? updateVendorAction : createVendorAction}
      submitLabel={isEdit ? 'Salvar alterações' : 'Adicionar fornecedor'}
    >
      {isEdit && <input type="hidden" name="id" value={vendor?.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="vendor-name">Nome</FieldLabel>
          <Input
            id="vendor-name"
            name="name"
            required
            maxLength={100}
            defaultValue={vendor?.name ?? ''}
            placeholder="Ex.: Villa Jardim"
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="vendor-category">Categoria</FieldLabel>
          <NativeSelect
            id="vendor-category"
            name="category"
            defaultValue={vendor?.category ?? 'Outros'}
          >
            {VENDOR_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="vendor-contact">Contato</FieldLabel>
        <Input
          id="vendor-contact"
          name="contact"
          maxLength={160}
          defaultValue={vendor?.contact ?? ''}
          placeholder="Telefone, e-mail ou @ no Instagram"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="vendor-budget">Orçamento inicial (R$)</FieldLabel>
          <Input
            id="vendor-budget"
            name="budgetAmount"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            defaultValue={vendor?.budgetAmount ?? ''}
            placeholder="Opcional"
            className="h-10 rounded-xl bg-card px-3 tabular-nums"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="vendor-contract">Valor contratado (R$)</FieldLabel>
          <Input
            id="vendor-contract"
            name="contractAmount"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            defaultValue={vendor?.contractAmount ?? ''}
            placeholder="Opcional"
            className="h-10 rounded-xl bg-card px-3 tabular-nums"
          />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="vendor-file">Contrato (PDF ou imagem)</FieldLabel>
        <Input
          id="vendor-file"
          name="contract"
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="h-11 rounded-xl bg-card pt-2.5"
        />
        <FieldDescription>
          {vendor?.contractPath
            ? 'Enviar um novo arquivo substitui o contrato atual.'
            : 'Opcional, até 4 MB.'}
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="vendor-notes">Observações</FieldLabel>
        <Textarea
          id="vendor-notes"
          name="notes"
          rows={2}
          maxLength={600}
          defaultValue={vendor?.notes ?? ''}
          placeholder="O que ficou combinado?"
          className="rounded-xl bg-card px-3"
        />
      </Field>
    </FormDialog>
  )
}

export function VendorPaymentDialog({
  trigger,
  vendorId,
  today,
}: {
  trigger: React.ReactElement
  vendorId: string
  today: string
}) {
  return (
    <FormDialog
      trigger={trigger}
      title="Registrar pagamento"
      description="Anote um sinal ou uma parcela paga ao fornecedor."
      action={addVendorPaymentAction}
      submitLabel="Registrar pagamento"
    >
      <input type="hidden" name="vendorId" value={vendorId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={`pay-amount-${vendorId}`}>Valor (R$)</FieldLabel>
          <Input
            id={`pay-amount-${vendorId}`}
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            inputMode="decimal"
            required
            placeholder="0,00"
            className="h-10 rounded-xl bg-card px-3 tabular-nums"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`pay-date-${vendorId}`}>Data</FieldLabel>
          <Input
            id={`pay-date-${vendorId}`}
            name="date"
            type="date"
            required
            defaultValue={today}
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor={`pay-desc-${vendorId}`}>Descrição</FieldLabel>
        <Input
          id={`pay-desc-${vendorId}`}
          name="description"
          maxLength={160}
          placeholder="Ex.: Sinal de 30%, 2ª parcela"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>
    </FormDialog>
  )
}
