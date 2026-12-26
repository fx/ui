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
   * Gives the field a new control with this value, checks it and moves the focus there. Length limits
   * are not checked for this value, as for a default value.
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
   * a new action, so keep state that has to last in the component around the form dialog.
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
  if (field.type === 'custom') return !isSameValue(value, initial)
  // Base UI marks its own controls, but does not know what an action has set.
  const given = element.querySelector('[data-slot=form-dialog-field-given]')
  return given ? given.getAttribute('data-changed') === 'true' : element.hasAttribute('data-dirty')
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
  /** Of a `custom` field, the current value. Any other control starts with it. */
  value: unknown
  onValueChange: (value: unknown) => void
}

/**
 * Keeps an error at the lower edge of the dialog while the end of a tall field is below it, also over
 * the 3px of padding there.
 */
const atLowerEdge = 'sticky -bottom-[3px] z-10 bg-background'

/** A field with its label, description and error. */
function FormDialogField({
  field,
  value,
  onValueChange,
  onValueDrop,
  onFocusCapture,
}: FormDialogFieldProps & {
  /** Takes back a value, unless there is another one by now. */
  onValueDrop: (value: unknown) => void
  onFocusCapture: React.FocusEventHandler
}) {
  const { type, name, label, description, required, disabled = false, errorAction } = field
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const [innerError, setInnerError] = React.useState('')
  const controlRef = React.useRef<HTMLElement>(null)
  const actionsRef = React.useRef<Field.Root.Actions>(null)
  /** How often an action has set the value. */
  const [given, setGiven] = React.useState(0)
  const [drawn, setDrawn] = React.useState(0)
  // What an action sets is only for this field, not for a later one with its name. An action can also
  // set a value when the field is gone.
  const live = React.useRef<{ value?: unknown }>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the field goes or is disabled
  React.useLayoutEffect(() => {
    if (!disabled) live.current = {}
    return () => {
      if (live.current && 'value' in live.current) onValueDrop(live.current.value)
      live.current = null
    }
  }, [disabled])
  // The new control has its id only in the next render.
  React.useLayoutEffect(() => setDrawn(given), [given])
  React.useLayoutEffect(() => {
    if (drawn === 0) return
    actionsRef.current?.validate()
    // The action, which had the focus, goes away with the error.
    controlRef.current?.focus()
  }, [drawn])
  const control = (
    <FieldControl
      // A new one starts with the value of an action, also when the action has changed the field in
      // the same step, and has nothing half typed.
      key={given}
      controlRef={controlRef}
      checkAtStart={given > 0}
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
      className="text-sm leading-5 font-medium select-none wrap-anywhere data-disabled:opacity-50"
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
          className="text-xs text-muted-foreground wrap-anywhere"
        >
          <OutsideForm>{description}</OutsideForm>
        </Field.Description>
      )}
      <Field.Validity>
        {(checked) => (
          <Field.Error
            id={`${id}-error`}
            data-slot="form-dialog-field-error"
            className={cn('text-xs text-destructive wrap-anywhere', !errorAction && atLowerEdge)}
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
                                // cleared select is `null` too, but differs from the start or had an
                                // action.
                                checked.value ?? (dirty || given > 0 ? null : checked.initialValue),
                              ),
                        onValueChange: (value) => {
                          if (!live.current) return
                          live.current = { value }
                          onValueChange(value)
                          setGiven((count) => count + 1)
                        },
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
      actionsRef={actionsRef}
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
      className={cn('relative min-w-0', type === 'checkbox' ? 'flex gap-2' : 'grid gap-1.5')}
    >
      {type === 'checkbox' ? (
        <>
          <span className="flex h-5 items-center">{control}</span>
          <div className="grid min-w-0 gap-1">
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
      {(errorAction || given > 0) && <ReturnedErrorReset name={name} changes={given} />}
      {given > 0 && (
        <Field.Validity>
          {(checked) => (
            <span
              hidden
              data-slot="form-dialog-field-given"
              data-changed={
                !isSameValue(
                  checkedValue(field, checked.value),
                  // As the control has read it
                  checkedValue(field, checked.initialValue),
                )
              }
            />
          )}
        </Field.Validity>
      )}
    </Field.Root>
  )
}

/**
 * Clears the error of the submission at a field when `changes` changes. Base UI does this only for a
 * control with another value, so this is one. It is disabled, which keeps it out of the form, and
 * draws nothing.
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
  /** Of what takes the focus. */
  controlRef: React.RefObject<HTMLElement | null>
  /** Whether a `custom` field checks its control at the start. */
  checkAtStart: boolean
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
  controlRef,
  checkAtStart,
}: FieldControlProps) {
  const { required = false, placeholder } = field
  switch (field.type) {
    case 'textarea':
      return (
        <Field.Control
          ref={controlRef}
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
          ref={controlRef}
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
    case 'select': {
      const empty = { value: null, label: placeholder ?? 'None' }
      // The empty item takes back a choice.
      const items = required ? field.options : [empty, ...field.options]
      return (
        <Select items={items} defaultValue={(value as string) || null} required={required}>
          <SelectTrigger ref={controlRef as React.RefObject<HTMLButtonElement | null>}>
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
    case 'multiselect':
      return (
        <MultiselectControl
          field={field}
          value={value as readonly string[]}
          controlRef={controlRef}
        />
      )
    case 'checkbox':
      return <Checkbox ref={controlRef} defaultChecked={value as boolean} required={required} />
    case 'custom':
      return (
        <CustomControl
          id={id}
          field={field}
          value={value}
          onValueChange={onValueChange}
          innerError={innerError}
          onInnerError={onInnerError}
          controlRef={controlRef}
          checkAtStart={checkAtStart}
        />
      )
    case 'datetime':
      return (
        <Input
          ref={controlRef}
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
          ref={controlRef}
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

function MultiselectControl({
  field: { options, placeholder, required = false, disabled = false },
  value,
  controlRef,
}: {
  field: Extract<FormField, { type: 'multiselect' }>
  value: readonly string[]
  controlRef: FieldControlProps['controlRef']
}) {
  // Options can get new labels while the form is open.
  const labelOf = (chosen: string) => options.find((option) => option.value === chosen)?.label
  const [defaultValue] = React.useState(() =>
    value.map((chosen): ResourceOption => ({ value: chosen, label: labelOf(chosen) ?? chosen })),
  )
  return (
    <Combobox
      multiple
      items={options}
      defaultValue={defaultValue}
      isItemEqualToValue={(a, b) => a.value === b.value}
      required={required}
    >
      <ComboboxInput
        ref={controlRef as React.RefObject<HTMLInputElement | null>}
        placeholder={placeholder}
        disabled={disabled}
      >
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
  controlRef,
  checkAtStart,
}: FieldControlProps & { field: Extract<FormField, { type: 'custom' }> }) {
  const { render, description, required = false, disabled = false } = field
  // Makes every change one of the hidden input too, which clears its error.
  const [changes, setChanges] = React.useState(0)
  const inner = React.useRef<Field.Root.Actions>(null)
  React.useLayoutEffect(() => {
    if (checkAtStart) inner.current?.validate()
  }, [checkAtStart])
  return (
    <>
      <Field.Control
        ref={controlRef}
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
                onValueChange: (next) => {
                  setChanges((count) => count + 1)
                  onValueChange(next)
                },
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
