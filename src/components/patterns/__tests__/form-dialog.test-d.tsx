import { assertType, describe, expectTypeOf, it } from 'vitest'
import {
  FormDialog,
  type FormDiscardLabels,
  type FormErrors,
  type FormField,
  type FormFieldError,
  type FormValues,
} from '@/index'

const light = [
  { value: 'low', label: 'Low' },
  { value: 'high', label: 'High' },
] as const

describe('FormDialog', () => {
  it('gives onSubmit the values of its fields', () => {
    assertType(
      <FormDialog
        title="Plant"
        fields={[
          { name: 'name', label: 'Name' },
          { name: 'planted', label: 'Planted', type: 'date' },
          { name: 'watered', label: 'Watered', type: 'datetime', step: 1 },
          { name: 'notes', label: 'Notes', type: 'textarea' },
          { name: 'height', label: 'Height', type: 'number' },
          { name: 'depth', label: 'Depth', type: 'number', required: true },
          { name: 'light', label: 'Light', type: 'select', options: light },
          { name: 'bed', label: 'Bed', type: 'select', required: true, options: light },
          {
            name: 'tags',
            label: 'Tags',
            type: 'multiselect',
            options: [{ value: 'pot', label: 'Pot' }],
          },
          { name: 'edible', label: 'Edible', type: 'checkbox' },
          { name: 'spot', label: 'Spot', type: 'custom', render: ({ id }) => id },
        ]}
        defaultValues={{
          name: 'Fern',
          watered: '2026-03-14T09:30',
          light: 'low',
          tags: ['pot'],
          height: null,
        }}
        onSubmit={(values) => {
          expectTypeOf(values).toEqualTypeOf<{
            name: string
            planted: string
            watered: string
            notes: string
            height: number | null
            depth: number
            light: 'low' | 'high' | ''
            bed: 'low' | 'high'
            tags: 'pot'[]
            edible: boolean
            spot: unknown
          }>()
        }}
      />,
    )
  })

  it('allows an empty value where a required field can be disabled', () => {
    const height = { name: 'height', label: 'Height', type: 'number', required: true } as const
    const bed = {
      name: 'bed',
      label: 'Bed',
      type: 'select',
      required: true,
      options: light,
    } as const
    type Disabled<Value extends boolean> = FormValues<
      [typeof height & { disabled: Value }, typeof bed & { disabled: Value }]
    >
    type Full = { height: number; bed: 'low' | 'high' }
    type Empty = { height: number | null; bed: 'low' | 'high' | '' }
    expectTypeOf<FormValues<[typeof height, typeof bed]>>().toEqualTypeOf<Full>()
    expectTypeOf<Disabled<false>>().toEqualTypeOf<Full>()
    expectTypeOf<Disabled<true>>().toEqualTypeOf<Empty>()
    expectTypeOf<Disabled<boolean>>().toEqualTypeOf<Empty>()
  })

  it('can start without a value in a required field', () => {
    assertType(
      <FormDialog
        title="Plant"
        fields={[
          { name: 'height', label: 'Height', type: 'number', required: true },
          { name: 'light', label: 'Light', type: 'select', required: true, options: light },
          { name: 'name', label: 'Name', required: true },
        ]}
        defaultValues={{ height: null, light: '' }}
        onSubmit={(values) => {
          expectTypeOf(values).toEqualTypeOf<{
            height: number
            light: 'low' | 'high'
            name: string
          }>()
        }}
      />,
    )
    const props = { title: 'Plant', onSubmit: () => {} }
    const fields = [{ name: 'name', label: 'Name' }] as const
    // @ts-expect-error a text starts with ''
    assertType(<FormDialog {...props} fields={fields} defaultValues={{ name: null }} />)
  })

  it('rejects other default values', () => {
    const fields = [{ name: 'light', label: 'Light', type: 'select', options: light }] as const
    const props = { title: 'Plant', fields, onSubmit: () => {} }
    // @ts-expect-error not an option
    assertType(<FormDialog {...props} defaultValues={{ light: 'moon' }} />)
    // @ts-expect-error not a field
    assertType(<FormDialog {...props} defaultValues={{ bed: 'low' }} />)
  })

  it('takes only the limits of a date and time', () => {
    assertType<FormField>({ name: 'a', label: 'A', type: 'datetime', min: '2020-01-01T00:00' })
    // @ts-expect-error not a limit of this control
    assertType<FormField>({ name: 'a', label: 'A', type: 'datetime', maxLength: 5 })
    const fields = [{ name: 'watered', label: 'Watered', type: 'datetime' }] as const
    const props = { title: 'Plant', fields, onSubmit: () => {} }
    // @ts-expect-error a text, as for a date
    assertType(<FormDialog {...props} defaultValues={{ watered: new Date() }} />)
  })

  it('takes any of the texts of the question', () => {
    const props = { title: 'Plant', fields: [], onSubmit: () => {} }
    assertType(<FormDialog {...props} confirmDiscard />)
    assertType(<FormDialog {...props} confirmDiscard={Math.random() > 0.5} />)
    assertType(<FormDialog {...props} confirmDiscard={{ title: <b>Stop?</b> }} />)
    const labels: FormDiscardLabels = {
      title: 'Stop?',
      description: 'It was not saved.',
      confirmLabel: 'Stop',
      cancelLabel: 'Go on',
    }
    assertType(<FormDialog {...props} confirmDiscard={labels} />)
    // @ts-expect-error not a text of the question
    assertType(<FormDialog {...props} confirmDiscard={{ label: 'Stop' }} />)
  })

  it('takes an action beside the error of any field', () => {
    const errorAction = ({ message, value, onValueChange }: FormFieldError) => {
      expectTypeOf(value).toBeUnknown()
      return (
        <button type="button" onClick={() => onValueChange(null)}>
          {message}
        </button>
      )
    }
    assertType(
      <FormDialog
        title="Plant"
        fields={[
          { name: 'name', label: 'Name', errorAction },
          {
            name: 'height',
            label: 'Height',
            type: 'number',
            errorAction: (error) => {
              expectTypeOf(error).toEqualTypeOf<FormFieldError>()
              return null
            },
          },
          { name: 'spot', label: 'Spot', type: 'custom', render: ({ id }) => id, errorAction },
        ]}
        onSubmit={(values) => {
          expectTypeOf(values).toEqualTypeOf<{
            name: string
            height: number | null
            spot: unknown
          }>()
        }}
      />,
    )
  })

  it('takes errors for its own fields, sync or async', () => {
    const fields = [{ name: 'name', label: 'Name' }] as const
    assertType(<FormDialog title="" fields={fields} onSubmit={() => ({ name: 'Taken' })} />)
    assertType(
      <FormDialog
        title=""
        fields={fields}
        onSubmit={async ({ name }) => {
          if (name === 'Fern') return { name: 'Taken' }
          return undefined
        }}
      />,
    )
    // @ts-expect-error not a field
    assertType(<FormDialog title="" fields={fields} onSubmit={() => ({ bed: 'Full' })} />)
  })

  it('takes fields that are only known at run time', () => {
    const fields: FormField[] = []
    assertType(
      <FormDialog
        title=""
        fields={fields}
        defaultValues={{ name: 'Fern' }}
        onSubmit={(values): FormErrors => {
          assertType<FormValues<FormField[]>>(values)
          return { [String(values.name)]: 'Taken' }
        }}
      />,
    )
  })
})
