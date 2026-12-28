// The fields of a `FormDialog`: their types, controls and values.
import { Field } from '@base-ui/react/field'
import { Form } from '@base-ui/react/form'
import * as React from 'react'
import { flushSync } from 'react-dom'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { ResourceOption } from './resource'

/** What a `custom` field gives to its control. Pass on all of it that the control supports. */
interface FormControl {
  /** The element with this id gets the focus when the field has an error. */
  id: string
  value: unknown
  onValueChange: (value: unknown) => void
  disabled: boolean
  required: boolean
  invalid: boolean
  'aria-labelledby': string
  /** Names the description and the error. With several inputs, give it to each of them. */
  'aria-describedby': string | undefined
}

/** What a field gives to its `errorAction`. */
interface FormFieldError {
  message: string
  /** The current value, in the type that the field submits. */
  value: unknown
  /**
   * Sets the value of the field, checks it and moves the focus there. Does nothing if the field is
   * gone or disabled by then.
   */
  onValueChange: (value: unknown) => void
}

interface FormFieldBase {
  /** Unique in the form. */
  name: string
  label: string
  description?: React.ReactNode
  required?: boolean
  /** Submits its default value. */
  disabled?: boolean
  placeholder?: string
  /**
   * A button or a link beside the error of the field. It can open a dialog. Put inputs into that
   * dialog, not beside the error, where they would belong to the form. Every new error can start with
   * a new action, so keep state that has to last in the component around the form dialog. The action
   * goes away with its error, so at the first key typed.
   */
  errorAction?: (error: FormFieldError) => React.ReactNode
}

/** Describes one field of a form. The limits work as on the native controls. */
type FormField = FormFieldBase &
  (
    | {
        type?: 'text' | 'email' | 'url' | 'password' | 'date'
        minLength?: number
        maxLength?: number
        pattern?: string
        min?: string
        max?: string
      }
    | {
        /**
         * The value is a local time without a zone, such as `2026-03-14T09:30`. A text with a zone,
         * as from `toISOString()`, is not a value here: the control stays empty.
         */
        type: 'datetime'
        /** Such as `2026-01-01T00:00`. */
        min?: string
        max?: string
        /** In seconds, default 60. Less than that shows the seconds. */
        step?: number | 'any'
      }
    | { type: 'textarea'; rows?: number; minLength?: number; maxLength?: number }
    | { type: 'number'; min?: number; max?: number; step?: number | 'any' }
    | { type: 'select'; options: readonly ResourceOption[] }
    | { type: 'multiselect'; options: readonly ResourceOption[] }
    | { type: 'checkbox' }
    | { type: 'custom'; render: (control: FormControl) => React.ReactNode }
  )

type OptionValue<Field> = Field extends { options: readonly ResourceOption<infer Value>[] }
  ? Value
  : string

/** `Empty`, unless the form cannot be submitted without a value. A disabled field is not checked. */
type Unfilled<Field, Empty> = Field extends { required: true; disabled?: false } ? never : Empty

type FormValue<Field extends FormField> = Field extends { type: 'checkbox' }
  ? boolean
  : Field extends { type: 'number' }
    ? number | Unfilled<Field, null>
    : Field extends { type: 'select' }
      ? OptionValue<Field> | Unfilled<Field, ''>
      : Field extends { type: 'multiselect' }
        ? OptionValue<Field>[]
        : Field extends { type: 'custom' }
          ? unknown
          : string

/** The values of a form by field name, from the types and options of its fields. */
type FormValues<Fields extends readonly FormField[]> = {
  [Field in Fields[number] as Field['name']]: FormValue<Field>
}

/** The values a form can start with: also no value in a required field. */
type FormDefaultValues<Fields extends readonly FormField[]> = {
  [Field in Fields[number] as Field['name']]?:
    | FormValue<Field>
    | (Field extends { type: 'number' } ? null : Field extends { type: 'select' } ? '' : never)
}

/** Own properties only, for a field called `constructor`. */
function ownValue(record: Readonly<Record<string, unknown>> | undefined, name: string): unknown {
  return record && Object.hasOwn(record, name) ? record[name] : undefined
}

/** The value a field starts with. */
function initialValue({ type, name }: FormField, defaults: Record<string, unknown> | undefined) {
  const value = ownValue(defaults, name)
  if (type === 'custom') return value
  return value ?? (type === 'checkbox' ? false : type === 'multiselect' ? [] : emptyValue(type))
}

function emptyValue(type: FormField['type']) {
  return type === 'number' ? null : ''
}

/** The value of a field as Base UI gives it, in the type that `FormValue` promises. */
function submittedValue({ type }: FormField, value: unknown): unknown {
  if (value === '' || value === null || value === undefined) return emptyValue(type)
  return type === 'number' ? Number(value) : value
}

/** Lists count as the same if their items are. */
function isSameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
    // Spread, as `every` skips the empty slots of a list.
    return [...a].every((item, index) => Object.is(item, b[index]))
  }
  return Object.is(a, b) || (isMissing(a) && isMissing(b))
}

/** Whether the element of a field holds something else than at first, which may be half typed. */
function isChangedField(
  field: FormField,
  element: Element | undefined,
  value: unknown,
  initial: unknown,
): boolean {
  if (field.disabled || !element) return false
  // An odd email address is a value, which can have been there at first.
  if (findHalfTyped(element).some((input) => input.value === '')) return true
  // Base UI marks its own controls. That of a `custom` field only counts the changes.
  return field.type === 'custom' ? !isSameValue(value, initial) : element.hasAttribute('data-dirty')
}

/** The value of a field as Base UI checks it, which is a list of options for a `multiselect`. */
function checkedValue(field: FormField, value: unknown): unknown {
  return Array.isArray(value)
    ? value.map((chosen: ResourceOption) => chosen.value)
    : submittedValue(field, value)
}

function messageOf(text: string) {
  return text || 'Enter a valid value'
}

/** What stands beside the control of a field, and can have inputs of its own. */
const besideControl = '[data-slot=form-dialog-field-description]'

/** The inputs of the control of a field that hold what cannot be a value, such as half a date. */
function findHalfTyped(root: Element | null): HTMLInputElement[] {
  const ownForm = root?.closest('form')
  return [...(root?.querySelectorAll('input') ?? [])].filter(
    (input) =>
      // An input can belong to another form through its `form` attribute.
      input.form === ownForm &&
      input.willValidate &&
      input.validity.badInput &&
      !input.closest(besideControl),
  )
}

/**
 * Keeps the Base UI controls in here apart from the field and the form around them, which would take
 * their values and errors for those of the field. Both are only contexts here and draw no element.
 */
function OutsideForm({ children }: { children: React.ReactNode }) {
  return (
    <Form render={({ children }) => <>{children}</>}>
      <Field.Root render={({ children }) => <>{children}</>}>{children}</Field.Root>
    </Form>
  )
}

interface FormDialogFieldProps {
  field: FormField
  /** Of a `custom` field, the current value. */
  value: unknown
  onValueChange: (value: unknown) => void
}

/**
 * Keeps an error at the lower edge of the dialog while the end of a tall field is below it, also over
 * the 3px of padding there.
 */
const atLowerEdge = 'sticky -bottom-[3px] z-10 bg-popover'

/** Sets the value of an input or a textarea as if the user had typed it. */
function enterValue(element: HTMLInputElement | HTMLTextAreaElement, value: unknown) {
  // WebKit keeps half a date when the empty value, which it has already, is set.
  if ('valueAsNumber' in element && element.validity.badInput && element.value === '') {
    element.valueAsNumber = 0
  }
  // React puts a setter of its own on the element, and would then ignore the event.
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value')?.set?.call(
    element,
    value ?? '',
  )
  element.dispatchEvent(new Event('input', { bubbles: true }))
}

/** A field with its label, description and error. */
function FormDialogField({
  field,
  value,
  onValueChange,
  onFocusCapture,
}: FormDialogFieldProps & { onFocusCapture: React.FocusEventHandler }) {
  const { type, name, label, description, required, disabled = false, errorAction } = field
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const [innerError, setInnerError] = React.useState('')
  const actions = React.useRef<Field.Root.Actions>(null)
  const setterRef: FieldControlProps['setterRef'] = React.useRef(null)
  /** What an action has set last. */
  const [given, setGiven] = React.useState<{ value?: unknown; count: number }>({ count: 0 })
  const [applied, setApplied] = React.useState(given)
  const findControl = () =>
    root.current?.querySelector<HTMLElement>(`[aria-labelledby~="${id}-label"]`)
  // After the render, because an action can also change the field, such as its options. If it takes
  // the field away, this never runs.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when an action sets a value
  React.useLayoutEffect(() => {
    if (given.count === 0 || disabled) return
    const element = findControl()
    if (setterRef.current) setterRef.current(given.value)
    else if (element) enterValue(element as HTMLInputElement, given.value)
    setApplied(given)
  }, [given])
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the control has the value
  React.useLayoutEffect(() => {
    if (applied.count === 0) return
    actions.current?.validate()
    // The action, which had the focus, goes away with the error.
    findControl()?.focus()
  }, [applied])
  const control = (
    <FieldControl
      setterRef={setterRef}
      id={id}
      field={field}
      value={value}
      onValueChange={onValueChange}
      innerError={innerError}
      onInnerError={setInnerError}
    />
  )
  // A native label would click the button of a select, which opens it.
  const native = type !== 'select' && type !== 'custom'
  const heading = (
    <Field.Label
      id={`${id}-label`}
      nativeLabel={native}
      {...(!native && { render: <div /> })}
      data-slot="form-dialog-label"
      className="text-ui font-medium select-none wrap-anywhere data-disabled:opacity-50"
    >
      {label}
      {required && (
        <span aria-hidden="true" className="text-muted-foreground">
          {' '}
          *
        </span>
      )}
    </Field.Label>
  )
  const notes = (
    <>
      {description != null && (
        <Field.Description
          id={`${id}-description`}
          data-slot="form-dialog-field-description"
          className="text-ui-sm text-muted-foreground wrap-anywhere"
        >
          <OutsideForm>{description}</OutsideForm>
        </Field.Description>
      )}
      <Field.Validity>
        {(checked) => (
          <Field.Error
            id={`${id}-error`}
            data-slot="form-dialog-field-error"
            className={cn('text-ui-sm text-destructive wrap-anywhere', !errorAction && atLowerEdge)}
            {...(innerError && { match: true, children: innerError })}
            {...(errorAction && {
              render: ({ children, ...props }, { dirty, transitionStatus }) => (
                <div
                  data-slot="form-dialog-field-error-row"
                  className={cn('flex flex-wrap items-center gap-x-2 gap-y-1', atLowerEdge)}
                >
                  {/* Only the message describes the control. */}
                  <div {...props}>{children}</div>
                  {transitionStatus !== 'ending' && (
                    <ErrorAction>
                      {errorAction({
                        message: String(children),
                        value:
                          type === 'custom'
                            ? value
                            : checkedValue(
                                field,
                                // A field that is new since the submission is not checked yet. A
                                // cleared select is `null` too, but differs from the start.
                                checked.value ?? (dirty ? null : checked.initialValue),
                              ),
                        onValueChange: (value) =>
                          setGiven(({ count }) => ({ value, count: count + 1 })),
                      })}
                    </ErrorAction>
                  )}
                </div>
              ),
            })}
          />
        )}
      </Field.Validity>
    </>
  )
  return (
    <Field.Root
      ref={root}
      actionsRef={actions}
      name={name}
      disabled={disabled}
      {...(type === 'custom' && {
        validate: () => {
          const [halfTyped] = findHalfTyped(root.current)
          return halfTyped ? messageOf(halfTyped.validationMessage) : null
        },
      })}
      onFocusCapture={onFocusCapture}
      data-slot="form-dialog-field"
      // Holds the hidden inputs in place.
      className={cn('relative min-w-0', type === 'checkbox' ? 'flex gap-2' : 'grid gap-1')}
    >
      {type === 'checkbox' ? (
        <>
          <span className="flex h-[1.125rem] items-center">{control}</span>
          <div className="grid min-w-0 gap-0.5">
            {heading}
            {notes}
          </div>
        </>
      ) : (
        <>
          {heading}
          {control}
          {notes}
        </>
      )}
      {/* The action can be gone by then. */}
      {(errorAction || given.count > 0) && <ReturnedErrorReset name={name} changes={given.count} />}
    </Field.Root>
  )
}

/**
 * Clears the error of the submission at a field when `changes` changes. Base UI only does this for a
 * control with another value, and an action can set the value that is already there. So this is a
 * control with another value. It is disabled, which keeps it out of the form, and draws nothing.
 */
function ReturnedErrorReset({ name, changes }: { name: string; changes: number }) {
  return (
    <Field.Root name={name} disabled render={({ children }) => <>{children}</>}>
      <Field.Control value={changes} render={() => <></>} />
    </Field.Root>
  )
}

/**
 * Draws an action a moment later than its error: WebKit crashes when a form gets new controls while
 * Enter submits it.
 */
function ErrorAction({ children }: { children: React.ReactNode }) {
  const [over, setOver] = React.useState(false)
  React.useLayoutEffect(() => {
    // At once, so that the form can scroll to all of the error.
    const timer = setTimeout(() => flushSync(() => setOver(true)))
    return () => clearTimeout(timer)
  }, [])
  return (
    over && (
      // A dialog in here can have controls.
      <OutsideForm>
        <div className="flex flex-wrap items-center gap-1">{children}</div>
      </OutsideForm>
    )
  )
}

interface FieldControlProps extends FormDialogFieldProps {
  id: string
  /** Gets the function that sets the value, unless the control is an input or a textarea. */
  setterRef: React.RefObject<((value: unknown) => void) | null>
  /** Of a Base UI control in a `custom` field, or `''`. */
  innerError: string
  onInnerError: (message: string) => void
}

function FieldControl({
  id,
  field,
  value,
  onValueChange,
  innerError,
  onInnerError,
  setterRef,
}: FieldControlProps) {
  const { required = false, placeholder } = field
  switch (field.type) {
    case 'textarea':
      return (
        <Field.Control
          defaultValue={value as string}
          required={required}
          placeholder={placeholder}
          render={
            <Textarea
              rows={field.rows}
              minLength={field.minLength}
              maxLength={field.maxLength}
              // The height follows the text, unless there is a number of rows.
              className={cn(field.rows !== undefined && '[field-sizing:fixed]')}
            />
          }
        />
      )
    case 'number':
      return (
        <Input
          type="number"
          inputMode="decimal"
          defaultValue={(value as number | null) ?? ''}
          required={required}
          placeholder={placeholder}
          min={field.min}
          max={field.max}
          step={field.step}
        />
      )
    case 'select':
      return <SelectControl field={field} value={value as string} setterRef={setterRef} />
    case 'multiselect':
      return (
        <MultiselectControl
          field={field}
          value={value as readonly string[]}
          setterRef={setterRef}
        />
      )
    case 'checkbox':
      return <CheckboxControl value={value as boolean} required={required} setterRef={setterRef} />
    case 'custom':
      return (
        <CustomControl
          id={id}
          field={field}
          value={value}
          onValueChange={onValueChange}
          innerError={innerError}
          onInnerError={onInnerError}
          setterRef={setterRef}
        />
      )
    case 'datetime':
      return (
        <Input
          type="datetime-local"
          defaultValue={value as string}
          required={required}
          placeholder={placeholder}
          min={field.min}
          max={field.max}
          step={field.step}
          className="scheme-light dark:scheme-dark"
        />
      )
    default:
      return (
        <Input
          type={field.type ?? 'text'}
          defaultValue={value as string}
          required={required}
          placeholder={placeholder}
          minLength={field.minLength}
          maxLength={field.maxLength}
          pattern={field.pattern}
          min={field.min}
          max={field.max}
          className={cn(field.type === 'date' && 'scheme-light dark:scheme-dark')}
        />
      )
  }
}

function SelectControl({
  field: { options, placeholder, required = false },
  value,
  setterRef,
}: Pick<FieldControlProps, 'setterRef'> & {
  field: Extract<FormField, { type: 'select' }>
  /** At the start, as for the other controls here. */
  value: string
}) {
  const [chosen, setChosen] = React.useState(value || null)
  React.useImperativeHandle(setterRef, () => (next) => setChosen((next as string) || null))
  const empty = { value: null, label: placeholder ?? 'None' }
  // The empty item takes back a choice.
  const items = required ? options : [empty, ...options]
  return (
    <Select
      items={items}
      value={chosen}
      onValueChange={(next) => setChosen(next as string | null)}
      required={required}
    >
      <SelectTrigger>
        <SelectValue placeholder={placeholder ?? 'Select...'} />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function CheckboxControl({
  value,
  required,
  setterRef,
}: Pick<FieldControlProps, 'setterRef'> & { value: boolean; required: boolean }) {
  const [checked, setChecked] = React.useState(value)
  React.useImperativeHandle(setterRef, () => (next) => setChecked(next as boolean))
  return <Checkbox checked={checked} onCheckedChange={setChecked} required={required} />
}

function MultiselectControl({
  field: { options, placeholder, required = false, disabled = false },
  value,
  setterRef,
}: Pick<FieldControlProps, 'setterRef'> & {
  field: Extract<FormField, { type: 'multiselect' }>
  value: readonly string[]
}) {
  // Options can get new labels while the form is open.
  const labelOf = (chosen: string) => options.find((option) => option.value === chosen)?.label
  const optionsOf = (values: readonly string[]) =>
    values.map((chosen): ResourceOption => ({ value: chosen, label: labelOf(chosen) ?? chosen }))
  const [chosen, setChosen] = React.useState(() => optionsOf(value))
  React.useImperativeHandle(
    setterRef,
    () => (next) => setChosen(optionsOf(next as readonly string[])),
  )
  return (
    <Combobox
      multiple
      items={options}
      value={chosen}
      onValueChange={setChosen}
      isItemEqualToValue={(a, b) => a.value === b.value}
      required={required}
    >
      <ComboboxInput placeholder={placeholder} disabled={disabled}>
        <ComboboxChips>
          {(option) => {
            const { value: chosen, label } = option as ResourceOption
            return <ComboboxChip key={chosen}>{labelOf(chosen) ?? label}</ComboboxChip>
          }}
        </ComboboxChips>
      </ComboboxInput>
      <ComboboxContent>
        <ComboboxEmpty />
        <ComboboxList>
          {(option: ResourceOption) => (
            <ComboboxItem key={option.value} value={option}>
              {option.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function isMissing(value: unknown): boolean {
  return value == null || value === '' || (Array.isArray(value) && value.length === 0)
}

/**
 * Base UI only knows its own controls. A hidden input stands in for any other one: it carries the
 * `required` check, the check for half-typed values and the errors, and hands on the focus.
 */
function CustomControl({
  id,
  field,
  value,
  onValueChange,
  innerError,
  onInnerError,
  setterRef,
}: FieldControlProps & { field: Extract<FormField, { type: 'custom' }> }) {
  const { render, description, required = false, disabled = false } = field
  // Makes every change one of the hidden input too, which clears its error.
  const [changes, setChanges] = React.useState(0)
  const inner = React.useRef<Field.Root.Actions>(null)
  const change = (next: unknown) => {
    setChanges((count) => count + 1)
    onValueChange(next)
  }
  React.useImperativeHandle(setterRef, () => change)
  return (
    <>
      <Field.Control
        value={isMissing(value) ? '' : `value ${changes}`}
        required={required}
        onFocus={(event) => {
          const root = event.currentTarget.getRootNode() as Document | ShadowRoot
          const [halfTyped] = findHalfTyped(event.currentTarget.parentElement)
          ;(halfTyped ?? root.getElementById(id))?.focus()
        }}
        aria-hidden="true"
        tabIndex={-1}
        autoComplete="off"
        className="sr-only"
      />
      <Field.Validity>
        {({ validity }) => {
          const ownError = validity.valid === false
          const invalid = (ownError || innerError !== '') && !disabled
          const describedBy = [description != null && `${id}-description`, invalid && `${id}-error`]
          return (
            // Keeps a Base UI control in here apart from the hidden input.
            <Field.Root disabled={disabled} actionsRef={inner}>
              {render({
                id,
                value,
                onValueChange: change,
                disabled,
                required,
                invalid,
                'aria-labelledby': `${id}-label`,
                'aria-describedby': describedBy.filter(Boolean).join(' ') || undefined,
              })}
              <Field.Validity>
                {({ validity, error }) => (
                  <InnerError
                    // The error of the field itself goes first.
                    message={
                      validity.valid === false && !ownError && !disabled ? messageOf(error) : ''
                    }
                    onChange={onInnerError}
                  />
                )}
              </Field.Validity>
              {innerError && <InnerCheck field={inner} />}
            </Field.Root>
          )
        }}
      </Field.Validity>
    </>
  )
}

/** Hands the error of a control in a `custom` field to that field, which shows it. */
function InnerError({
  message,
  onChange,
}: {
  message: string
  onChange: (message: string) => void
}) {
  React.useLayoutEffect(() => {
    onChange(message)
    return () => onChange('')
  }, [message, onChange])
  return null
}

/**
 * Checks the control in a `custom` field again after every render while its error is there. Base UI
 * keeps the error of a control that is gone or was replaced.
 */
function InnerCheck({ field }: { field: React.RefObject<Field.Root.Actions | null> }) {
  React.useLayoutEffect(() => field.current?.validate())
  return null
}

export { FormDialogField, initialValue, isChangedField, ownValue, submittedValue }
export type { FormControl, FormDefaultValues, FormField, FormFieldError, FormValue, FormValues }
