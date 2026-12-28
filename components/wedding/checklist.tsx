'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { Check, Pencil, Plus } from 'lucide-react'
import {
  createTaskAction,
  deleteTaskAction,
  toggleTaskAction,
  updateTaskAction,
} from '@/app/actions/wedding'
import { WEDDING_TASK_CATEGORIES } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { FormDialog } from '@/components/form-dialog'
import { ConfirmDelete } from '@/components/confirm-delete'
import { NativeSelect } from '@/components/native-select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldLabel } from '@/components/ui/field'

export type TaskValue = {
  id: string
  title: string
  category: string
  dueDate: string | null
  done: boolean
  notes: string | null
}

export function TaskDialog({ trigger, task }: { trigger: React.ReactElement; task?: TaskValue }) {
  const isEdit = Boolean(task)
  return (
    <FormDialog
      trigger={trigger}
      title={isEdit ? 'Editar tarefa' : 'Nova tarefa'}
      description="Adicione um passo dos preparativos do casamento."
      action={isEdit ? updateTaskAction : createTaskAction}
      submitLabel={isEdit ? 'Salvar alterações' : 'Adicionar tarefa'}
    >
      {isEdit && <input type="hidden" name="id" value={task?.id} />}
      <Field>
        <FieldLabel htmlFor="task-title">Tarefa</FieldLabel>
        <Input
          id="task-title"
          name="title"
          required
          maxLength={140}
          defaultValue={task?.title ?? ''}
          placeholder="Ex.: Fechar contrato da fotografia"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="task-category">Etapa</FieldLabel>
          <NativeSelect id="task-category" name="category" defaultValue={task?.category ?? 'geral'}>
            {WEDDING_TASK_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category[0].toUpperCase() + category.slice(1)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="task-due">Prazo</FieldLabel>
          <Input
            id="task-due"
            name="dueDate"
            type="date"
            defaultValue={task?.dueDate ?? ''}
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="task-notes">Observações</FieldLabel>
        <Textarea
          id="task-notes"
          name="notes"
          rows={2}
          maxLength={500}
          defaultValue={task?.notes ?? ''}
          placeholder="Opcional"
          className="rounded-xl bg-card px-3"
        />
      </Field>
    </FormDialog>
  )
}

export function Checklist({ tasks, today }: { tasks: TaskValue[]; today: string }) {
  const [pending, startTransition] = useTransition()

  function toggle(task: TaskValue) {
    const formData = new FormData()
    formData.set('id', task.id)
    formData.set('done', task.done ? 'false' : 'true')
    startTransition(async () => {
      const res = await toggleTaskAction(formData)
      if (res.ok) toast.success(res.message ?? 'Atualizado.')
      else toast.error(res.error ?? 'Não foi possível atualizar.')
    })
  }

  const open = tasks.filter((t) => !t.done)
  const done = tasks.filter((t) => t.done)

  function Row({ task }: { task: TaskValue }) {
    const late = !task.done && task.dueDate && task.dueDate < today
    return (
      <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
        <button
          type="button"
          onClick={() => toggle(task)}
          disabled={pending}
          aria-label={task.done ? `Reabrir ${task.title}` : `Concluir ${task.title}`}
          aria-pressed={task.done}
          className={cn(
            'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors',
            task.done
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card hover:border-primary',
          )}
        >
          {task.done && <Check className="size-3" aria-hidden="true" />}
        </button>
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              'text-sm font-medium',
              task.done && 'text-muted-foreground line-through',
            )}
          >
            {task.title}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <span className="first-letter:uppercase">{task.category}</span>
            {task.dueDate && (
              <span className={cn(late && 'font-medium text-destructive')}>
                · {formatDate(task.dueDate)}
                {late ? ' (atrasada)' : ''}
              </span>
            )}
          </p>
          {task.notes && (
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{task.notes}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center">
          <TaskDialog
            task={task}
            trigger={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Editar ${task.title}`}
                className="rounded-lg text-muted-foreground"
              >
                <Pencil aria-hidden="true" />
              </Button>
            }
          />
          <ConfirmDelete
            id={task.id}
            action={deleteTaskAction}
            title="Excluir esta tarefa?"
            description={`"${task.title}" sairá do checklist.`}
          />
        </div>
      </li>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {open.length === 0 && tasks.length > 0
            ? 'Tudo pronto! Vocês concluíram todas as tarefas.'
            : `${open.length} em aberto · ${done.length} concluídas`}
        </p>
        <TaskDialog
          trigger={
            <Button size="sm" className="rounded-xl">
              <Plus data-icon="inline-start" aria-hidden="true" />
              Nova tarefa
            </Button>
          }
        />
      </div>

      {open.length > 0 && (
        <ul className="flex flex-col divide-y divide-border/70">
          {open.map((task) => (
            <Row key={task.id} task={task} />
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Concluídas
          </p>
          <ul className="flex flex-col divide-y divide-border/70 rounded-2xl bg-secondary/40 px-4">
            {done.map((task) => (
              <Row key={task.id} task={task} />
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
