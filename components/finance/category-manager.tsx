'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Plus, X } from 'lucide-react'
import { createCategoryAction, deleteCategoryAction } from '@/app/actions/finance'
import { GOAL_COLORS } from '@/lib/constants'
import { FormDialog } from '@/components/form-dialog'
import { NativeSelect } from '@/components/native-select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldLabel } from '@/components/ui/field'

type Category = { id: string; name: string; kind: string; color: string | null }

export function CategoryManager({ categories }: { categories: Category[] }) {
  const [pending, startTransition] = useTransition()
  const [removingId, setRemovingId] = useState<string | null>(null)

  const income = categories.filter((c) => c.kind === 'income')
  const expense = categories.filter((c) => c.kind === 'expense')

  function remove(category: Category) {
    setRemovingId(category.id)
    startTransition(async () => {
      const formData = new FormData()
      formData.set('id', category.id)
      const res = await deleteCategoryAction(null, formData)
      setRemovingId(null)
      if (res.ok) toast.success(res.message ?? 'Removida.')
      else toast.error(res.error ?? 'Não foi possível remover.')
    })
  }

  function Group({ title, items }: { title: string; items: Category[] }) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
          {title}
        </p>
        <ul className="flex flex-wrap gap-2">
          {items.map((category) => (
            <li
              key={category.id}
              className="flex items-center gap-1.5 rounded-full border border-border/80 bg-secondary/50 py-1 pr-1 pl-3 text-sm"
            >
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ backgroundColor: category.color ?? 'var(--muted-foreground)' }}
              />
              {category.name}
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Remover categoria ${category.name}`}
                onClick={() => remove(category)}
                disabled={pending && removingId === category.id}
                className="rounded-full text-muted-foreground hover:text-destructive"
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Group title="Entradas" items={income} />
        <Group title="Saídas" items={expense} />
      </div>

      <FormDialog
        trigger={
          <Button variant="outline" size="sm" className="w-fit rounded-xl">
            <Plus data-icon="inline-start" aria-hidden="true" />
            Nova categoria
          </Button>
        }
        title="Nova categoria"
        description="Crie uma categoria personalizada para os lançamentos de vocês."
        action={createCategoryAction}
        submitLabel="Criar categoria"
      >
        <Field>
          <FieldLabel htmlFor="cat-name">Nome</FieldLabel>
          <Input
            id="cat-name"
            name="name"
            required
            maxLength={40}
            placeholder="Ex.: Pets, Igreja, Investimentos"
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="cat-kind">Tipo</FieldLabel>
            <NativeSelect id="cat-kind" name="kind" defaultValue="expense">
              <option value="expense">Saída</option>
              <option value="income">Entrada</option>
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="cat-color">Cor</FieldLabel>
            <NativeSelect id="cat-color" name="color" defaultValue={GOAL_COLORS[0]}>
              {GOAL_COLORS.map((color) => (
                <option key={color} value={color}>
                  {color}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>
      </FormDialog>
    </div>
  )
}
