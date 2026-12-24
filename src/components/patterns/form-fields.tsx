// The fields of a `FormDialog`: their types, controls and values.
import { Field } from '@base-ui/react/field'
import * as React from 'react'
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
  'aria-describedby': string | undefined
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

interface FormDialogFieldProps {
  field: FormField
  /** Of a `custom` field, the current value. */
  value: unknown
  onValueChange: (value: unknown) => void
}

/** A field with its label, description and error. */
function FormDialogField({ field, value, onValueChange }: FormDialogFieldProps) {
  const { type, name, label, description, required, disabled = false } = field
  const id = React.useId()
  const control = <FieldControl id={id} field={field} value={value} onValueChange={onValueChange} />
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
          {description}
        </Field.Description>
      )}
      <Field.Error
        id={`${id}-error`}
        data-slot="form-dialog-field-error"
        className="text-xs text-destructive wrap-anywhere"
      />
    </>
  )
  return (
    <Field.Root
      name={name}
      disabled={disabled}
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
    </Field.Root>
  )
}

function FieldControl({ id, field, value, onValueChange }: FormDialogFieldProps & { id: string }) {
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
    case 'select': {
      const empty = { value: null, label: placeholder ?? 'None' }
      // The empty item takes back a choice.
      const items = required ? field.options : [empty, ...field.options]
      return (
        <Select items={items} defaultValue={(value as string) || null} required={required}>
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
    case 'multiselect':
      return <MultiselectControl field={field} value={value as readonly string[]} />
    case 'checkbox':
      return <Checkbox defaultChecked={value as boolean} required={required} />
    case 'custom':
      return <CustomControl id={id} field={field} value={value} onValueChange={onValueChange} />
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

function MultiselectControl({
  field: { options, placeholder, required = false, disabled = false },
  value,
}: {
  field: Extract<FormField, { type: 'multiselect' }>
  value: readonly string[]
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
 * `required` check and the errors, and hands on the focus.
 */
function CustomControl({
  id,
  field,
  value,
  onValueChange,
}: FormDialogFieldProps & { id: string; field: Extract<FormField, { type: 'custom' }> }) {
  const { render, description, required = false, disabled = false } = field
  // Makes every change one of the hidden input too, which clears its error.
  const [changes, setChanges] = React.useState(0)
  return (
    <>
      <Field.Control
        value={isMissing(value) ? '' : `value ${changes}`}
        required={required}
        onFocus={(event) => {
          const root = event.currentTarget.getRootNode() as Document | ShadowRoot
          root.getElementById(id)?.focus()
        }}
        aria-hidden="true"
        tabIndex={-1}
        autoComplete="off"
        className="sr-only"
      />
      <Field.Validity>
        {({ validity }) => {
          const invalid = validity.valid === false && !disabled
          const describedBy = [description != null && `${id}-description`, invalid && `${id}-error`]
          return (
            // Keeps a Base UI control in here apart from the hidden input.
            <Field.Root disabled={disabled}>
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
            </Field.Root>
          )
        }}
      </Field.Validity>
    </>
  )
}

export { FormDialogField, initialValue, ownValue, submittedValue }
export type { FormControl, FormDefaultValues, FormField, FormValue, FormValues }
