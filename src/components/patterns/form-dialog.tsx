import { Form } from '@base-ui/react/form'
import { CircleAlert } from 'lucide-react'
import * as React from 'react'
import { flushSync } from 'react-dom'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import {
  type FormDefaultValues,
  FormDialogField,
  type FormField,
  type FormValues,
  initialValue,
  isChangedField,
  ownValue,
  submittedValue,
} from './form-fields'

/** Messages by field name. */
type FormErrors<Name extends string = string> = { readonly [Key in Name]?: string | undefined }

// biome-ignore lint/suspicious/noConfusingVoidType: a function without a return value fits too
type FormResult<Fields extends readonly FormField[]> = void | FormErrors<Fields[number]['name']>

/** The texts of the question before changed values are dropped. */
interface FormDiscardLabels {
  /** Default "Discard your changes?". */
  title?: React.ReactNode
  description?: React.ReactNode
  /** Default "Discard". */
  confirmLabel?: string
  /** Default "Keep editing". */
  cancelLabel?: string
}

interface FormDialogProps<Fields extends readonly FormField[]> {
  title: React.ReactNode
  description?: React.ReactNode
  fields: Fields
  /** The values at each opening. */
  defaultValues?: FormDefaultValues<NoInfer<Fields>>
  /** Return messages by field name, or throw, to keep the dialog open with the error. */
  onSubmit: (
    values: FormValues<NoInfer<Fields>>,
  ) => FormResult<NoInfer<Fields>> | Promise<FormResult<NoInfer<Fields>>>
  /** Default "Save". */
  submitLabel?: string
  /** Default "Cancel". */
  cancelLabel?: string
  /** The button that opens the dialog. */
  trigger?: React.ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /**
   * Asks before Escape, "Cancel" or the close button drops values that the user has changed. Give an
   * object for other texts.
   */
  confirmDiscard?: boolean | FormDiscardLabels
  /** Shown below the fields. */
  children?: React.ReactNode
}

interface Outcome {
  /** By field name, as returned, also for names that no field has. */
  errors: Record<string, string>
  /** Of what was thrown. */
  message?: string
}

const noErrors: Outcome = { errors: {} }

function readErrors(result: FormErrors | undefined): Record<string, string> {
  return Object.fromEntries(
    Object.entries(result ?? {}).filter((entry): entry is [string, string] => Boolean(entry[1])),
  )
}

/** What no field shows. The fields can change after the submission. */
function generalMessages(fields: readonly FormField[], { errors, message }: Outcome): string[] {
  if (message) return [message]
  const names = new Set(fields.filter(({ disabled }) => !disabled).map(({ name }) => name))
  return Object.entries(errors).flatMap(([name, text]) => (names.has(name) ? [] : [text]))
}

/**
 * A form in a dialog. It closes when `onSubmit` succeeds, and stays open while that is pending. A
 * press outside does not close it, so that no input is lost. Escape and "Cancel" drop the input; with
 * `confirmDiscard` they ask first.
 */
function FormDialog<const Fields extends readonly FormField[]>({
  title,
  description,
  fields,
  defaultValues,
  onSubmit,
  submitLabel = 'Save',
  cancelLabel = 'Cancel',
  trigger,
  open: controlledOpen,
  onOpenChange,
  confirmDiscard = false,
  children,
}: FormDialogProps<Fields>) {
  const [ownOpen, setOwnOpen] = React.useState(false)
  const open = controlledOpen ?? ownOpen
  const [pending, setPending] = React.useState(false)
  const [outcome, setOutcome] = React.useState(noErrors)
  const [asking, setAsking] = React.useState(false)
  const hasChanges = React.useRef<() => boolean>(null)
  const question = typeof confirmDiscard === 'object' ? confirmDiscard : {}

  // Every opening is a new form, also one while the last form is still fading out.
  const [opening, setOpening] = React.useState({ open, count: 0 })
  if (opening.open !== open) {
    setOpening({ open, count: opening.count + Number(open) })
    setAsking(false)
    if (open) {
      setPending(false)
      setOutcome(noErrors)
    }
  }

  // Without the option the question is gone, and must not come back with it.
  if (asking && !confirmDiscard) setAsking(false)

  // The submission that is under way. Closing the dialog from outside gives it up.
  const submission = React.useRef<object>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when `open` changes
  React.useLayoutEffect(
    () => () => {
      submission.current = null
    },
    [open],
  )

  function changeOpen(next: boolean) {
    setOwnOpen(next)
    onOpenChange?.(next)
  }

  async function submit(values: Record<string, unknown>) {
    const current = {}
    submission.current = current
    setPending(true)
    let next: Outcome
    try {
      next = { errors: readErrors((await onSubmit(values as FormValues<Fields>)) ?? undefined) }
    } catch (error) {
      const message = error instanceof Error && error.message
      next = { errors: {}, message: message || 'Something went wrong' }
    }
    if (submission.current !== current) return
    submission.current = null
    setPending(false)
    setOutcome(next)
    if (!next.message && Object.keys(next.errors).length === 0) changeOpen(false)
  }

  function handleSubmitCapture(event: React.FormEvent) {
    // React also passes on the event of a form in a dialog that this one opens.
    if (event.target !== event.currentTarget) return
    if (open && !submission.current) {
      // A field with an error from the last try would stop this one.
      flushSync(() => setOutcome(noErrors))
      return
    }
    // While a submission is pending or the dialog fades out, the form must not even check its fields.
    event.preventDefault()
    event.stopPropagation()
  }

  const messages = generalMessages(fields, outcome)

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (submission.current) return
        if (!next && confirmDiscard && hasChanges.current?.()) setAsking(true)
        else changeOpen(next)
      }}
      disablePointerDismissal
    >
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent
        data-slot="form-dialog"
        // Keeps a control that takes the focus clear of an error at the lower edge, which is taller
        // with an action. A low dialog keeps room for the control. The longer selector wins in any
        // order.
        className={cn(
          '[&>[data-slot=dialog-body]:has([data-slot=form-dialog-field-error])]:scroll-pb-[min(4rem,calc(100%-2.75rem))]',
          '[&>[data-slot=dialog-body]:has([data-slot=form-dialog-field-error-row]_[data-slot=form-dialog-field-error])]:scroll-pb-[min(8rem,calc(100%-2.75rem))]',
        )}
        showCloseButton={!pending}
        // The first field, also when the form is taller than the dialog.
        initialFocus
      >
        <DialogHeader data-slot="form-dialog-header" className="px-6 sm:pl-0">
          <DialogTitle data-slot="form-dialog-title" className="leading-6 wrap-anywhere">
            {title}
          </DialogTitle>
          {description != null && (
            <DialogDescription data-slot="form-dialog-description">{description}</DialogDescription>
          )}
        </DialogHeader>
        <FormDialogForm
          key={opening.count}
          fields={fields}
          defaultValues={defaultValues}
          errors={outcome.errors}
          hasChanges={hasChanges}
          onSubmitCapture={handleSubmitCapture}
          onSubmit={submit}
        >
          {children}
          {messages.length > 0 && <FormDialogError messages={messages} />}
          <DialogFooter data-slot="form-dialog-footer" className="gap-2">
            <DialogClose
              render={<Button data-slot="form-dialog-cancel" variant="outline" />}
              disabled={pending}
            >
              {cancelLabel}
            </DialogClose>
            <Button
              type="submit"
              data-slot="form-dialog-submit"
              // Keeps the focus while it is disabled.
              disabled={pending}
              focusableWhenDisabled
              aria-busy={pending}
              className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
            >
              {submitLabel}
            </Button>
          </DialogFooter>
        </FormDialogForm>
        {confirmDiscard && (
          <ConfirmDialog
            open={asking}
            onOpenChange={setAsking}
            title={question.title ?? 'Discard your changes?'}
            description={question.description}
            confirmLabel={question.confirmLabel ?? 'Discard'}
            cancelLabel={question.cancelLabel ?? 'Keep editing'}
            variant="destructive"
            pending={pending}
            onConfirm={() => {
              // The parent can keep the form open.
              setAsking(false)
              changeOpen(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

/**
 * Shows the error of the field with the focus. The control goes last, so that it is in view in the
 * end; the error of a tall field then stays at the lower edge.
 */
function revealError(focused: { field: Element; control: Element } | null) {
  // Not one that is fading out
  const error = focused?.field.querySelector(
    '[data-slot=form-dialog-field-error]:not([data-ending-style])',
  )
  if (!error) return
  // With its action
  const row = error.closest('[data-slot=form-dialog-field-error-row]') ?? error
  row.scrollIntoView?.({ block: 'nearest' })
  focused?.control.scrollIntoView?.({ block: 'nearest' })
}

interface FormDialogFormProps {
  fields: readonly FormField[]
  defaultValues: Readonly<Record<string, unknown>> | undefined
  errors: Record<string, string>
  /** Tells whether a field differs from its value at the opening. */
  hasChanges: React.RefObject<(() => boolean) | null>
  onSubmitCapture: (event: React.FormEvent) => void
  onSubmit: (values: Record<string, unknown>) => void
  children: React.ReactNode
}

function FormDialogForm({
  fields,
  defaultValues,
  errors,
  hasChanges,
  onSubmitCapture,
  onSubmit,
  children,
}: FormDialogFormProps) {
  // Later defaults must not replace what the user sees.
  const [defaults] = React.useState(defaultValues)
  /** Of the `custom` fields, and what an action has set in any field. */
  const [values, setValues] = React.useState<Record<string, unknown>>({})
  const currentValue = (field: FormField) =>
    initialValue(field, !field.disabled && Object.hasOwn(values, field.name) ? values : defaults)

  const root = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(hasChanges, () => () => {
    const elements = root.current?.querySelectorAll('[data-slot=form-dialog-field]')
    return fields.some((field, index) =>
      isChangedField(field, elements?.[index], currentValue(field), initialValue(field, defaults)),
    )
  })
  const focused = React.useRef<{ field: Element; control: Element }>(null)
  const [submissions, setSubmissions] = React.useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when a submission has failed
  React.useEffect(() => {
    // `Form` shows the errors and moves the focus in another render, right after this one. WebKit
    // scrolls to the focus even later, from a timer.
    queueMicrotask(() => setTimeout(() => revealError(focused.current)))
  }, [errors, submissions])

  return (
    <div ref={root} data-slot="form-dialog-form" className="min-w-0">
      <Form
        render={(props) => (
          <form
            {...props}
            onSubmit={(event) => {
              // React passes the event on to a form around the dialog, which would submit that one
              // too. In the same way, that of a form in a dialog that this one opens arrives here.
              event.stopPropagation()
              if (event.target !== event.currentTarget) return
              props.onSubmit?.(event)
              setSubmissions((count) => count + 1)
            }}
          />
        )}
        className="grid grid-cols-1 gap-4"
        errors={errors}
        onSubmitCapture={onSubmitCapture}
        onFormSubmit={(submitted: Record<string, unknown>) =>
          onSubmit(
            Object.fromEntries(
              fields.map((field) => [
                field.name,
                // Base UI leaves out disabled fields.
                field.type === 'custom' || field.disabled
                  ? currentValue(field)
                  : submittedValue(field, ownValue(submitted, field.name)),
              ]),
            ),
          )
        }
      >
        {fields.map((field) => (
          <FormDialogField
            // A new control when it is disabled, so that it shows the default value that it submits.
            key={`${field.name} ${field.type !== 'custom' && Boolean(field.disabled)}`}
            field={field}
            value={currentValue(field)}
            onValueChange={(value) => setValues((values) => ({ ...values, [field.name]: value }))}
            onValueDrop={(value) =>
              setValues((values) => {
                const { [field.name]: current, ...others } = values
                return Object.is(current, value) ? others : values
              })
            }
            // Also from a control that is drawn elsewhere, or that stops the event.
            onFocusCapture={(event) => {
              focused.current = { field: event.currentTarget, control: event.target }
            }}
          />
        ))}
        {children}
      </Form>
    </div>
  )
}

function FormDialogError({ messages }: { messages: readonly string[] }) {
  const ref = React.useRef<HTMLDivElement>(null)
  // The user may have submitted from a field far above.
  // In braces, because newer browsers return a promise, which is no cleanup function.
  React.useEffect(() => {
    ref.current?.scrollIntoView?.({ block: 'nearest' })
  }, [])
  return (
    <Alert ref={ref} data-slot="form-dialog-error" variant="destructive">
      <CircleAlert aria-hidden="true" />
      <AlertDescription className="min-w-0 wrap-anywhere">
        {[...new Set(messages)].map((message) => (
          <p key={message}>{message}</p>
        ))}
      </AlertDescription>
    </Alert>
  )
}

export { FormDialog }
export type { FormDialogProps, FormDiscardLabels, FormErrors }
