import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  type ChangeEvent,
  type FocusEvent,
  type ReactNode,
  StrictMode,
  useEffect,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { FormDialog, type FormDialogProps } from '../form-dialog'
import type { FormField, FormFieldError } from '../form-fields'

const light = [
  { value: 'low', label: 'Shade lover' },
  { value: 'high', label: 'Full sun' },
]
const tags = [
  { value: 'pot', label: 'In a pot' },
  { value: 'new', label: 'New this year' },
]

type Props = Partial<FormDialogProps<readonly FormField[]>>

function setup(props: Props = {}) {
  const onSubmit = vi.fn<NonNullable<Props['onSubmit']>>()
  const element = (more: Props = {}) => (
    <StrictMode>
      <FormDialog
        title="New plant"
        fields={[{ name: 'name', label: 'Name', required: true }]}
        trigger={<Button>New</Button>}
        onSubmit={onSubmit}
        {...props}
        {...more}
      />
    </StrictMode>
  )
  const { rerender } = render(element())
  return { onSubmit, update: (more: Props) => rerender(element(more)) }
}

const button = (name: string) => screen.getByRole('button', { name })
const dialog = () => screen.queryByRole('dialog', { name: 'New plant' })
const textbox = (name: string) => screen.getByRole('textbox', { name })
const type = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } })
async function open() {
  fireEvent.click(button('New'))
  // The dialog takes the focus a moment later.
  const moved = () => expect(dialog()).toContainElement(document.activeElement as HTMLElement)
  if (dialog()) await waitFor(moved)
}
// Also lets a promise of onSubmit settle.
const click = (name: string) => act(async () => void fireEvent.click(button(name)))
const save = () => click('Save')
// Actions beside errors appear a moment after the errors.
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)))

function deferred<Value>() {
  let resolve: (value: Value) => void = () => {}
  const promise = new Promise<Value>((done) => {
    resolve = done
  })
  return { promise, resolve: (value: Value) => act(async () => resolve(value)) }
}

const everyField = [
  { name: 'name', label: 'Name', description: 'As on its sign' },
  { name: 'mail', label: 'Mail', type: 'email' },
  { name: 'planted', label: 'Planted', type: 'date', min: '2020-01-01' },
  { name: 'notes', label: 'Notes', type: 'textarea', rows: 4 },
  { name: 'height', label: 'Height', type: 'number', step: 'any' },
  { name: 'light', label: 'Light', type: 'select', options: light },
  { name: 'tags', label: 'Tags', type: 'multiselect', options: tags },
  { name: 'edible', label: 'Edible', type: 'checkbox' },
  {
    name: 'shade',
    label: 'Shade',
    type: 'custom',
    render: ({ value, onValueChange, disabled: _, required: __, invalid: ___, ...control }) => (
      <button type="button" {...control} onClick={() => onValueChange(Number(value ?? 0) + 1)}>
        {String(value)}
      </button>
    ),
  },
  { name: 'watered', label: 'Watered', type: 'datetime', min: '2020-01-01T00:00', step: 1 },
] as const satisfies readonly FormField[]

describe('FormDialog values', () => {
  it('gives every type of field a control, and empty values', async () => {
    const { onSubmit } = setup({ fields: everyField, submitLabel: 'Plant', cancelLabel: 'Not now' })
    await open()
    expect(textbox('Name')).toHaveAccessibleDescription('As on its sign')
    expect(textbox('Mail')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Planted')).toHaveAttribute('min', '2020-01-01')
    const watered = screen.getByLabelText('Watered')
    expect(watered).toHaveAttribute('type', 'datetime-local')
    expect(watered).toHaveAttribute('min', '2020-01-01T00:00')
    expect(watered).toHaveAttribute('step', '1')
    expect(textbox('Notes')).toHaveAttribute('rows', '4')
    expect(screen.getByRole('spinbutton', { name: 'Height' })).toHaveAttribute('step', 'any')
    expect(screen.getByRole('combobox', { name: 'Light' })).toHaveTextContent('None')
    expect(screen.getByRole('combobox', { name: 'Tags' })).toHaveValue('')
    expect(screen.getByRole('checkbox', { name: 'Edible' })).not.toBeChecked()
    expect(button('Not now')).toBeEnabled()
    await click('Plant')
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      name: '',
      mail: '',
      planted: '',
      notes: '',
      height: null,
      light: '',
      tags: [],
      edible: false,
      shade: undefined,
      watered: '',
    })
    expect(dialog()).not.toBeInTheDocument()
  })

  it('starts from the default values', async () => {
    const defaultValues = {
      name: 'Fern',
      mail: 'fern@example.com',
      planted: '2026-03-14',
      notes: 'By the pond',
      height: 0,
      light: 'high',
      tags: ['new', 'gone'],
      edible: true,
      shade: 3,
      watered: '2026-03-14T09:30',
    }
    const { onSubmit } = setup({ fields: everyField, defaultValues })
    await open()
    expect(screen.getByRole('combobox', { name: 'Light' })).toHaveTextContent('Full sun')
    const chips = [...document.querySelectorAll('[data-slot=combobox-chip]')]
    expect(chips.map((chip) => chip.textContent)).toEqual(['New this year', 'gone'])
    await save()
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(defaultValues)
  })

  it('submits what the user enters', async () => {
    const { onSubmit } = setup({ fields: everyField })
    await open()
    type(textbox('Name'), 'Moss')
    type(textbox('Notes'), 'Soft')
    type(screen.getByRole('spinbutton'), '2.5')
    type(screen.getByLabelText('Planted'), '2026-05-02')
    type(screen.getByLabelText('Watered'), '2026-05-03T18:05')
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(button('Shade'))
    fireEvent.click(button('Shade'))
    await save()
    expect(onSubmit.mock.lastCall?.[0]).toMatchObject({
      name: 'Moss',
      notes: 'Soft',
      height: 2.5,
      planted: '2026-05-02',
      watered: '2026-05-03T18:05',
      edible: true,
      shade: 2,
    })
  })

  it('keeps the value of a disabled field, and does not check it', async () => {
    const { onSubmit } = setup({
      fields: [
        { name: 'name', label: 'Name', disabled: true, required: true },
        { name: 'height', label: 'Height', type: 'number', disabled: true },
        { name: 'constructor', label: 'Maker' },
      ],
      defaultValues: { height: 4 },
    })
    await open()
    expect(textbox('Name')).toBeDisabled()
    await save()
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ name: '', height: 4, constructor: '' })
  })

  it('starts again from the defaults at every opening', async () => {
    const { update } = setup({ defaultValues: { name: 'Fern' } })
    await open()
    type(textbox('Name'), 'Moss')
    // New defaults leave an open form alone.
    update({ defaultValues: { name: 'Basil' } })
    expect(textbox('Name')).toHaveValue('Moss')
    await click('Cancel')
    expect(dialog()).not.toBeInTheDocument()
    await open()
    expect(textbox('Name')).toHaveValue('Basil')
  })
})

describe('FormDialog fields that change while it is open', () => {
  it('knows a chosen option by its value', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const fields = (label: string): FormField[] => [
      { name: 'tags', label: 'Tags', type: 'multiselect', options: [{ value: 'pot', label }] },
    ]
    const defaultValues = { tags: ['pot'] }
    const { onSubmit, update } = setup({ fields: fields('In a pot'), defaultValues })
    await open()
    update({ fields: fields('Potted') })
    expect(document.querySelector('[data-slot=combobox-chip]')).toHaveTextContent('Potted')
    await userEvent.click(screen.getByRole('combobox'))
    expect(await screen.findByRole('option')).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(screen.getByRole('option'))
    expect(document.querySelector('[data-slot=combobox-chip]')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('option'))
    await userEvent.keyboard('{Escape}')
    await save()
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(defaultValues)
    expect(error.mock.calls.filter(([text]) => /default/.test(String(text)))).toEqual([])
    error.mockRestore()
  })

  it('shows and submits the defaults of fields that were edited before they were disabled', async () => {
    const fields = (disabled: boolean): FormField[] => [
      { name: 'name', label: 'Name', disabled },
      { name: 'light', label: 'Light', type: 'select', options: light, disabled },
      { name: 'edible', label: 'Edible', type: 'checkbox', disabled },
    ]
    const defaultValues = { name: 'Fern', light: 'low', edible: true }
    const { onSubmit, update } = setup({ fields: fields(false), defaultValues })
    const select = () => screen.getByRole('combobox', { name: 'Light' })
    await open()
    type(textbox('Name'), 'Moss')
    fireEvent.click(screen.getByRole('checkbox'))
    await userEvent.click(select())
    await userEvent.click(await screen.findByRole('option', { name: 'Full sun' }))
    expect(select()).toHaveTextContent('Full sun')
    expect(screen.getByRole('checkbox')).not.toBeChecked()

    update({ fields: fields(true) })
    expect(textbox('Name')).toHaveValue('Fern')
    expect(select()).toHaveTextContent('Shade lover')
    expect(screen.getByRole('checkbox')).toBeChecked()
    await save()
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(defaultValues)
  })

  it('submits the default of a custom field that was edited before it was disabled', async () => {
    const shade = everyField[8]
    const { onSubmit, update } = setup({ fields: [shade], defaultValues: { shade: 3 } })
    await open()
    fireEvent.click(button('Shade'))
    expect(button('Shade')).toHaveTextContent('4')
    update({ fields: [{ ...shade, disabled: true }] })
    expect(button('Shade')).toHaveTextContent('3')
    await save()
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ shade: 3 })
  })

  it.each<[string, FormField[]]>([
    ['disabled', [{ name: 'name', label: 'Name', disabled: true }]],
    ['removed', []],
  ])('shows the error of a field that was %s meanwhile', async (_, fields) => {
    const { promise, resolve } = deferred<{ name: string }>()
    const { update } = setup({ onSubmit: () => promise, defaultValues: { name: 'Fern' } })
    await open()
    await save()
    update({ fields })
    await resolve({ name: 'Taken' })
    expect(screen.getByRole('alert')).toHaveTextContent('Taken')
    // Back at its field
    update({})
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(textbox('Name')).toHaveAccessibleDescription('Taken')
  })
})

describe('FormDialog errors', () => {
  it.each<[FormField, () => HTMLElement]>([
    [{ name: 'a', label: 'A' }, () => textbox('A')],
    [{ name: 'a', label: 'A', type: 'date' }, () => screen.getByLabelText(/^A/)],
    [{ name: 'a', label: 'A', type: 'datetime' }, () => screen.getByLabelText(/^A/)],
    [{ name: 'a', label: 'A', type: 'textarea' }, () => textbox('A')],
    [{ name: 'a', label: 'A', type: 'number' }, () => screen.getByRole('spinbutton')],
    [{ name: 'a', label: 'A', type: 'select', options: light }, () => screen.getByRole('combobox')],
    [
      { name: 'a', label: 'A', type: 'multiselect', options: light },
      () => screen.getByRole('combobox'),
    ],
    [{ name: 'a', label: 'A', type: 'checkbox' }, () => screen.getByRole('checkbox')],
    [
      {
        name: 'a',
        label: 'A',
        type: 'custom',
        render: ({ id, invalid, 'aria-describedby': description }) => (
          <input id={id} aria-label="A" aria-invalid={invalid} aria-describedby={description} />
        ),
      },
      () => textbox('A'),
    ],
  ])('needs a value in a required field: %o', async (field, control) => {
    const { onSubmit } = setup({
      fields: [
        { name: 'first', label: 'First' },
        { ...field, required: true },
      ],
    })
    await open()
    // For the eye only: the control itself is marked as required.
    expect(
      screen.getByText('A', { selector: 'label, div' }).querySelector('[aria-hidden]'),
    ).toHaveTextContent('*')
    await save()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(control()).toHaveFocus()
    expect(control()).toBeInvalid()
    expect(control()).toHaveAccessibleDescription(/\w/)
  })

  it('shows returned errors at their fields, and takes the next try', async () => {
    const onSubmit = vi
      .fn<NonNullable<Props['onSubmit']>>()
      .mockResolvedValueOnce({ height: 'Too tall', shade: 'Too dark', name: undefined })
    setup({ fields: everyField, onSubmit })
    await open()
    await save()
    const height = screen.getByRole('spinbutton')
    expect(height).toHaveAccessibleDescription('Too tall')
    expect(height).toHaveFocus()
    expect(button('Shade')).toHaveAccessibleDescription('Too dark')
    expect(textbox('Name')).toBeValid()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    fireEvent.click(button('Shade'))
    expect(button('Shade')).not.toHaveAccessibleDescription()
    expect(height).toHaveAccessibleDescription('Too tall')

    // Without a change of the height
    await save()
    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(dialog()).not.toBeInTheDocument()
  })

  it('shows other errors above the actions', async () => {
    const onSubmit = vi.fn(async () => ({ name: 'Taken', bed: 'The bed is full', height: 'Fixed' }))
    setup({
      onSubmit,
      fields: [
        { name: 'name', label: 'Name' },
        { name: 'height', label: 'Height', disabled: true },
      ],
    })
    await open()
    await save()
    expect(textbox('Name')).toHaveAccessibleDescription('Taken')
    expect(screen.getByRole('alert')).toHaveTextContent('The bed is fullFixed')
  })

  it.each<[() => Promise<void>, string]>([
    [() => Promise.reject(new Error('The garden is closed')), 'The garden is closed'],
    [() => Promise.reject('no'), 'Something went wrong'],
    [
      () => {
        throw new Error('')
      },
      'Something went wrong',
    ],
  ])('stays open when onSubmit fails', async (fail, message) => {
    const onSubmit = vi.fn<() => Promise<void>>().mockImplementationOnce(fail)
    setup({ onSubmit, defaultValues: { name: 'Fern' } })
    await open()
    await save()
    expect(screen.getByRole('alert')).toHaveTextContent(message)
    expect(textbox('Name')).toHaveValue('Fern')
    await save()
    expect(dialog()).not.toBeInTheDocument()
    await open()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('closes on an object without errors', async () => {
    setup({ onSubmit: () => ({ name: undefined }), defaultValues: { name: 'Fern' } })
    await open()
    await save()
    expect(dialog()).not.toBeInTheDocument()
  })
})

describe('FormDialog controls that stop the submission in a custom field', () => {
  const fieldErrors = () => document.querySelectorAll('[data-slot=form-dialog-field-error]')
  const spot = (Control: 'input' | typeof Input, more: Partial<FormField> = {}) =>
    ({
      name: 'spot',
      label: 'Spot',
      type: 'custom',
      description: 'Row and place',
      render: ({ id, value, onValueChange, disabled, invalid, ...control }) => (
        <div>
          <button type="button" id={id}>
            Pick
          </button>
          <Control
            aria-label="Spot"
            type="url"
            value={String(value ?? '')}
            onChange={(event: ChangeEvent<HTMLInputElement>) => onValueChange(event.target.value)}
            disabled={disabled}
            aria-invalid={invalid}
            aria-describedby={control['aria-describedby']}
          />
        </div>
      ),
      ...more,
    }) as FormField
  /** jsdom has no half-typed values. */
  const stubBadInput = (message: string, name = 'Spot') => {
    let badInput = true
    const own = (key: string, get: () => unknown) =>
      Object.defineProperty(textbox(name), key, { configurable: true, get })
    own('validity', () => ({ badInput, valid: !badInput }))
    own('validationMessage', () => (badInput ? message : ''))
    return () => {
      badInput = false
    }
  }

  it.each([
    ['a plain', 'input' as const, 'Not complete', 'Not complete'],
    ['a plain, without a text,', 'input' as const, '', 'Enter a valid value'],
    ['a Base UI', Input, 'Not complete', 'Not complete'],
  ])('shows the message of %s control with a half-typed value', async (_, Control, text, shown) => {
    const { onSubmit } = setup({ fields: [spot(Control)] })
    await open()
    const complete = stubBadInput(text)
    await save()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(textbox('Spot')).toHaveFocus()
    expect(textbox('Spot')).toBeInvalid()
    expect(textbox('Spot')).toHaveAccessibleDescription(`Row and place ${shown}`)
    expect(fieldErrors()).toHaveLength(1)
    complete()
    type(textbox('Spot'), 'a:7')
    expect(textbox('Spot')).toBeValid()
    expect(textbox('Spot')).toHaveAccessibleDescription('Row and place')
    await save()
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ spot: 'a:7' })
  })

  it('marks and describes the half-typed one of two inputs', async () => {
    const field: FormField = {
      name: 'bed',
      label: 'Bed',
      type: 'custom',
      description: 'From row to row',
      render: ({ id, invalid, 'aria-describedby': describedBy }) => (
        <div>
          <input id={id} aria-label="From" aria-invalid={invalid} aria-describedby={describedBy} />
          <input aria-label="To" aria-invalid={invalid} aria-describedby={describedBy} />
        </div>
      ),
    }
    const { onSubmit } = setup({ fields: [field] })
    await open()
    stubBadInput('Not complete', 'To')
    await save()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(textbox('To')).toHaveFocus()
    expect(textbox('To')).toHaveAttribute('aria-invalid', 'true')
    expect(textbox('To')).toHaveAccessibleDescription('From row to row Not complete')
  })

  it('takes the next submission when nothing is left of a half-typed value', async () => {
    const { onSubmit } = setup({ fields: [spot('input')] })
    await open()
    const clear = stubBadInput('Not complete')
    await save()
    expect(onSubmit).not.toHaveBeenCalled()
    clear()
    await save()
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it.each([
    ['a plain', 'input' as const],
    ['a Base UI', Input],
  ])('empties %s control when an action sets no value', async (_, Control) => {
    const errorAction = ({ onValueChange }: FormFieldError) => (
      <Button onClick={() => onValueChange(null)}>No spot</Button>
    )
    const { onSubmit } = setup({ fields: [spot(Control, { errorAction })] })
    await open()
    const clear = stubBadInput('Not complete')
    const input = textbox('Spot')
    const value = Object.getOwnPropertyDescriptor(input, 'value')
    Object.defineProperty(input, 'value', {
      ...value,
      set(next) {
        clear()
        value?.set?.call(input, next)
      },
    })
    await save()
    await settle()
    await click('No spot')
    expect(input).toBeValid()
    expect(input).toHaveAccessibleDescription('Row and place')
    expect(fieldErrors()).toHaveLength(0)
    await save()
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ spot: null })
  })

  it('leaves out a disabled field', async () => {
    const { onSubmit } = setup({ fields: [spot('input', { disabled: true })] })
    await open()
    stubBadInput('Not complete')
    await save()
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('shows any other message of a Base UI control too', async () => {
    const { onSubmit } = setup({ fields: [spot(Input)] })
    await open()
    type(textbox('Spot'), 'seven')
    await save()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(textbox('Spot')).toHaveFocus()
    expect(textbox('Spot')).toBeInvalid()
    expect(textbox('Spot')).toHaveAccessibleDescription(/^Row and place \w/)
    expect(fieldErrors()).toHaveLength(1)
    type(textbox('Spot'), 'a:7')
    expect(textbox('Spot')).toBeValid()
    expect(textbox('Spot')).toHaveAccessibleDescription('Row and place')
    await save()
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ spot: 'a:7' })
  })

  it('leaves out an input in the description', async () => {
    const description = <input aria-label="Length" />
    const { onSubmit } = setup({ fields: [spot('input', { description })] })
    await open()
    stubBadInput('Not complete', 'Length')
    await save()
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('leaves out an input that belongs to another form', async () => {
    const field: FormField = {
      name: 'spot',
      label: 'Spot',
      type: 'custom',
      render: ({ id }) => <input id={id} aria-label="Spot" form="search" />,
    }
    render(<form id="search" />)
    const { onSubmit } = setup({ fields: [field] })
    await open()
    expect(textbox('Spot')).toHaveProperty('form.id', 'search')
    stubBadInput('Not complete')
    await save()
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  describe('takes back the message of a Base UI control', () => {
    const next: Record<string, ReactNode> = {
      'a plain input': <input aria-label="Spot" type="url" defaultValue="seven" />,
      'a valid one': <Input key="next" aria-label="Spot" />,
      'the same one with other limits': <Input aria-label="Spot" type="text" />,
      nothing: null,
    }
    /** The control changes with the fields, or on its own. */
    function Swap({ own, to }: { own: boolean; to: ReactNode }) {
      const [swapped, setSwapped] = useState(false)
      const url = <Input aria-label="Spot" type="url" defaultValue="seven" />
      const spotField = (render: () => ReactNode): FormField => ({
        name: 'spot',
        label: 'Spot',
        type: 'custom',
        render: ({ invalid }) => (
          <div data-testid="spot" data-refused={invalid}>
            {render()}
          </div>
        ),
      })
      return (
        <FormDialog
          title="New plant"
          trigger={<Button>New</Button>}
          fields={[
            spotField(() => (own ? <OwnSwap from={url} to={to} /> : swapped ? to : url)),
            {
              name: 'swap',
              label: 'Swap',
              type: 'custom',
              render: () => (
                <button type="button" onClick={() => setSwapped(true)}>
                  Other control
                </button>
              ),
            },
            { name: 'name', label: 'Name', required: true },
          ]}
          onSubmit={() => {}}
        />
      )
    }
    function OwnSwap({ from, to }: { from: ReactNode; to: ReactNode }) {
      const [swapped, setSwapped] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setSwapped(true)}>
            Own control
          </button>
          {swapped ? to : from}
        </>
      )
    }
    const errorOfSpot = () =>
      screen
        .getByTestId('spot')
        .closest('[data-slot=form-dialog-field]')
        ?.querySelector('[data-slot=form-dialog-field-error]')
    const refused = () => screen.getByTestId('spot').getAttribute('data-refused')

    it.each(Object.keys(next))('replaced by %s', async (name) => {
      render(<Swap own={false} to={next[name]} />)
      await open()
      await save()
      expect(errorOfSpot()).toHaveTextContent(/\w/)
      expect(refused()).toBe('true')
      fireEvent.click(button('Other control'))
      expect(errorOfSpot()).toBeNull()
      expect(refused()).toBe('false')
      if (name !== 'nothing') expect(textbox('Spot')).not.toHaveAttribute('aria-invalid')
      await save()
      expect(dialog()).toBeInTheDocument()
      expect(errorOfSpot()).toBeNull()
      expect(refused()).toBe('false')
    })

    it('that goes away without a change of the fields, with the next submission', async () => {
      render(<Swap own to={null} />)
      await open()
      await save()
      expect(errorOfSpot()).toHaveTextContent(/\w/)
      fireEvent.click(button('Own control'))
      await save()
      expect(dialog()).toBeInTheDocument()
      expect(errorOfSpot()).toBeNull()
      expect(refused()).toBe('false')
    })
  })

  it('keeps the message while the control is still invalid', async () => {
    const { onSubmit } = setup({ fields: [spot(Input), { name: 'name', label: 'Name' }] })
    await open()
    type(textbox('Spot'), 'seven')
    await save()
    type(textbox('Spot'), 'eight')
    await save()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(textbox('Spot')).toBeInvalid()
    expect(fieldErrors()).toHaveLength(1)
  })

  it('does not check the other limits of a plain control', async () => {
    const { onSubmit } = setup({ fields: [spot('input')] })
    await open()
    type(textbox('Spot'), 'seven')
    await save()
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ spot: 'seven' })
  })
})

describe('FormDialog actions beside an error', () => {
  const action = vi.fn<(error: FormFieldError) => void>()
  /** Refuses the first submission. The action sets the value `next`. */
  async function refuse(field: FormField, next?: unknown, defaultValue?: unknown) {
    action.mockClear()
    const onSubmit = vi.fn<NonNullable<Props['onSubmit']>>().mockResolvedValueOnce({ a: 'Wrong' })
    const errorAction = (error: FormFieldError) => {
      action(error)
      return <Button onClick={() => error.onValueChange(next)}>Fix</Button>
    }
    setup({
      onSubmit,
      fields: [{ ...field, errorAction }],
      ...(defaultValue !== undefined && { defaultValues: { a: defaultValue as string } }),
    })
    await open()
    await save()
    await settle()
    return onSubmit
  }
  const custom: FormField = {
    name: 'a',
    label: 'A',
    type: 'custom',
    render: ({ id, value, onValueChange, ...control }) => (
      <input
        id={id}
        aria-label="A"
        aria-describedby={control['aria-describedby']}
        value={String(value ?? '')}
        onChange={(event) => onValueChange(event.target.value)}
      />
    ),
  }
  // Not the hidden inputs
  const control = () =>
    screen
      .getAllByLabelText(/^A( \*)?$/)
      .find((element) => !element.closest('[aria-hidden]')) as HTMLElement

  const baseCustom = {
    ...custom,
    render: ({ id, value, onValueChange, ...control }) => (
      <Input
        id={id}
        type="url"
        aria-label="A"
        aria-describedby={control['aria-describedby']}
        value={String(value ?? '')}
        onValueChange={(next) => onValueChange(next)}
      />
    ),
  } as FormField
  interface Kind {
    field?: Partial<FormField>
    /** Makes `bad` an error of the browser. */
    limits: Partial<FormField>
    empty: unknown
    bad: unknown
    good: unknown
    other: unknown
  }
  const required = { required: true }
  const pattern = { pattern: '[A-Z].*' }
  const kinds: Record<string, Kind> = {
    text: { limits: pattern, empty: '', bad: 'fern', good: 'Fern', other: 'Moss' },
    password: { limits: pattern, empty: '', bad: 'fern', good: 'Fern', other: 'Moss' },
    email: { limits: {}, empty: '', bad: 'fern', good: 'fern@example.com', other: 'a@example.com' },
    url: { limits: {}, empty: '', bad: 'fern', good: 'a:7', other: 'a:8' },
    date: {
      limits: { min: '2026-01-01' },
      empty: '',
      bad: '2020-01-01',
      good: '2026-03-14',
      other: '2026-03-15',
    },
    datetime: {
      limits: { min: '2026-01-01T00:00' },
      empty: '',
      bad: '2020-01-01T00:00',
      good: '2026-03-14T09:30',
      other: '2026-03-14T09:31',
    },
    textarea: { limits: required, empty: '', bad: '', good: 'By the pond', other: 'By the shed' },
    number: { limits: { max: 200 }, empty: null, bad: 300, good: 4, other: 0 },
    select: {
      field: { options: light },
      limits: required,
      empty: '',
      bad: '',
      good: 'low',
      other: 'high',
    },
    multiselect: {
      field: { options: tags },
      limits: required,
      empty: [],
      bad: [],
      good: ['pot'],
      other: ['pot', 'new'],
    },
    checkbox: { limits: required, empty: false, bad: false, good: true, other: false },
    custom: {
      field: custom,
      limits: required,
      empty: undefined,
      bad: undefined,
      good: 'Pond',
      other: 'Shed',
    },
    'custom, of Base UI': {
      field: baseCustom,
      limits: {},
      empty: undefined,
      bad: 'fern',
      good: 'a:7',
      other: 'a:8',
    },
  }

  describe.each(Object.entries(kinds))('sets the value of a field: %s', (type, kind) => {
    async function fix(limits: object, before: unknown, next: unknown, returned: boolean) {
      const field = { name: 'a', label: 'A', type, ...kind.field, ...limits } as FormField
      const onSubmit = await refuse(field, next, before)
      expect(onSubmit).toHaveBeenCalledTimes(Number(returned))
      if (returned) expect(control()).toHaveAccessibleDescription('Wrong')
      else onSubmit.mockReset()
      expect(action).toHaveBeenLastCalledWith({
        message: returned ? 'Wrong' : expect.stringMatching(/\w/),
        value: before,
        onValueChange: expect.any(Function),
      })
      act(() => button('Fix').focus())
      await click('Fix')
      expect(control()).toHaveFocus()
      onSubmit.mockClear()
      return onSubmit
    }

    it.each<[string, unknown, unknown, boolean]>([
      ['another after an error of the browser', kind.bad, kind.good, false],
      ['another after a returned error', kind.good, kind.other, true],
      ['the same after a returned error', kind.good, kind.good, true],
      ['the same empty one after a returned error', kind.empty, kind.empty, true],
    ])('to %s', async (_, before, next, returned) => {
      const onSubmit = await fix(returned ? {} : kind.limits, before, next, returned)
      expect(control()).toBeValid()
      expect(control()).not.toHaveAccessibleDescription()
      expect(screen.queryByRole('button', { name: 'Fix' })).not.toBeInTheDocument()
      expect(onSubmit).not.toHaveBeenCalled()
      await save()
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ a: next })
    })

    it.each<[string, unknown, boolean]>([
      ['the same after an error of the browser', kind.bad, false],
      ['one that is not allowed after a returned error', kind.good, true],
    ])('to %s', async (_, before, returned) => {
      const onSubmit = await fix(kind.limits, before, kind.bad, returned)
      expect(control()).toHaveAccessibleDescription(/\w/)
      expect(control()).not.toHaveAccessibleDescription('Wrong')
      expect(button('Fix')).toBeInTheDocument()
      await save()
      expect(onSubmit).not.toHaveBeenCalled()
    })
  })

  describe.each([
    ['before', (steps: () => void) => steps()],
    ['after', (steps: () => void) => steps()],
    ['after, in a timer,', (steps: () => void) => void setTimeout(steps)],
  ])('changes the field %s it sets the value', (order, run) => {
    it.each<[string, Partial<FormField>, Partial<FormField>, unknown, unknown]>([
      ['the pattern', { pattern: '[a-z]+' }, { pattern: '[A-Z]+' }, 'Fern', 'FERN'],
      ['the limit', { type: 'number', max: 200 }, { type: 'number', max: 400 }, 300, 300],
      [
        'the options',
        { type: 'select', required: true, options: light },
        { type: 'select', required: true, options: [...light, { value: 'none', label: 'Dark' }] },
        '',
        'none',
      ],
      ['what is required', { required: true }, { required: false }, '', ''],
      ['a number to a text', { type: 'number', max: 200 }, {}, 300, 'Unknown'],
      ['a text to a number', pattern, { type: 'number' }, 'fern', 4],
      ['a text to a select', pattern, { type: 'select', options: light }, 'fern', 'low'],
      ['a select to a text', { type: 'select', required: true, options: light }, {}, '', 'Fern'],
      ['a text to a multiselect', pattern, { type: 'multiselect', options: tags }, 'fern', ['pot']],
      ['a text to a checkbox', pattern, { type: 'checkbox' }, 'fern', true],
      ['a text to a custom field', pattern, custom, 'fern', 'Pond'],
    ])('%s', async (_, first, later, before, next) => {
      const onSubmit = vi.fn()
      function Plants() {
        const [more, setMore] = useState(first)
        const errorAction = ({ onValueChange }: FormFieldError) => {
          const steps = [() => setMore(later), () => onValueChange(next)]
          if (order !== 'before') steps.reverse()
          return <Button onClick={() => run(() => void steps.map((step) => step()))}>Fix</Button>
        }
        return (
          <FormDialog
            title="New plant"
            fields={[{ name: 'a', label: 'A', errorAction, ...more } as FormField]}
            defaultValues={{ a: before as string }}
            trigger={<Button>New</Button>}
            onSubmit={onSubmit}
          />
        )
      }
      render(<Plants />)
      await open()
      await save()
      await settle()
      await click('Fix')
      await settle()
      expect(control()).not.toHaveAccessibleDescription()
      expect(control()).toHaveFocus()
      expect(onSubmit).not.toHaveBeenCalled()
      await save()
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ a: next })
    })
  })

  describe('in a handler that does more', () => {
    const errors = vi.spyOn(console, 'error')
    beforeEach(() => void errors.mockClear())
    afterEach(() => expect(errors).not.toHaveBeenCalled())

    interface Page {
      set: (value: unknown) => void
      setFields: (fields: FormField[]) => void
      setOpen: (open: boolean) => void
    }
    const plain: FormField = { name: 'a', label: 'A' }
    const other: FormField = { name: 'b', label: 'B' }
    /** The first submission is refused at the field `a`. */
    async function refuseWith(handle: (page: Page) => void) {
      const onSubmit = vi.fn<NonNullable<Props['onSubmit']>>().mockResolvedValueOnce({ a: 'Wrong' })
      function Plants() {
        const [open, setOpen] = useState(false)
        const errorAction = ({ onValueChange: set }: FormFieldError) => (
          <Button onClick={() => handle({ set, setFields, setOpen })}>Fix</Button>
        )
        const [fields, setFields] = useState<FormField[]>(() => [{ ...plain, errorAction }, other])
        return (
          <FormDialog
            title="New plant"
            fields={fields}
            defaultValues={{ a: 'Fern', b: 'Pond' }}
            trigger={<Button>New</Button>}
            open={open}
            onOpenChange={setOpen}
            onSubmit={onSubmit}
          />
        )
      }
      render(
        <StrictMode>
          <Plants />
        </StrictMode>,
      )
      await open()
      await save()
      await settle()
      onSubmit.mockClear()
      return onSubmit
    }

    it.each<[string, (page: Page) => void, object]>([
      [
        'sets two values',
        ({ set }) => {
          set('Moss')
          set('Rose')
        },
        { a: 'Rose', b: 'Pond' },
      ],
      [
        'removes itself',
        ({ set, setFields }) => {
          set('Fern')
          setFields([plain, other])
        },
        { a: 'Fern', b: 'Pond' },
      ],
      [
        'moves the field',
        ({ set, setFields }) => {
          set('Moss')
          setFields([other, plain])
        },
        { a: 'Moss', b: 'Pond' },
      ],
      [
        'submits the form',
        ({ set }) => {
          set('Moss')
          ;(textbox('A') as HTMLInputElement).form?.requestSubmit()
        },
        { a: 'Moss', b: 'Pond' },
      ],
    ])('%s', async (_, handle, values) => {
      const onSubmit = await refuseWith(handle)
      await click('Fix')
      await settle()
      if (dialog()) {
        expect(textbox('A')).toHaveFocus()
        expect(textbox('A')).not.toHaveAccessibleDescription()
        expect(within(dialog() as HTMLElement).queryByText('Wrong')).not.toBeInTheDocument()
        await save()
      }
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(values)
    })

    it.each<[string, FormField[], object]>([
      ['removes the field', [other], { b: 'Pond' }],
      // It submits its default value.
      ['disables the field', [{ ...plain, disabled: true }, other], { a: 'Fern', b: 'Pond' }],
      // Another field, with a value of its own
      ['renames the field', [{ ...plain, name: 'c' }, other], { c: '', b: 'Pond' }],
    ])('%s', async (_, fields, values) => {
      const onSubmit = await refuseWith(({ set, setFields }) => {
        set('Moss')
        setFields(fields)
      })
      await click('Fix')
      await settle()
      await save()
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(values)
    })

    it('closes the dialog, and sets a value even later', async () => {
      let later = () => {}
      const onSubmit = await refuseWith(({ set, setOpen }) => {
        set('Moss')
        setOpen(false)
        later = () => set('Rose')
      })
      await click('Fix')
      await settle()
      expect(dialog()).not.toBeInTheDocument()
      act(() => later())
      await open()
      act(() => later())
      expect(textbox('A')).toHaveValue('Fern')
      await save()
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ a: 'Fern', b: 'Pond' })
    })

    it('sets a value later, when the error is gone', async () => {
      let later = () => {}
      const onSubmit = await refuseWith(({ set }) => {
        later = () => set('Rose')
      })
      await click('Fix')
      type(textbox('A'), 'Moss')
      act(() => later())
      expect(textbox('A')).toHaveValue('Rose')
      await save()
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ a: 'Rose', b: 'Pond' })
    })
  })

  it('leaves the errors of the other fields as they are', async () => {
    setup({
      onSubmit: () => ({ a: 'Wrong', b: 'Taken', c: 'Full' }),
      fields: [
        {
          name: 'a',
          label: 'A',
          errorAction: ({ value, onValueChange }) => (
            <Button onClick={() => onValueChange(value)}>Fix</Button>
          ),
        },
        { name: 'b', label: 'B' },
        { name: 'c', label: 'C' },
      ],
    })
    await open()
    await save()
    await settle()
    type(textbox('B'), 'Moss')
    await click('Fix')
    expect(textbox('A')).not.toHaveAccessibleDescription()
    expect(textbox('B')).not.toHaveAccessibleDescription()
    expect(textbox('C')).toHaveAccessibleDescription('Full')
  })

  it('takes further input after the action', async () => {
    const onSubmit = await refuse(
      { name: 'a', label: 'A', type: 'multiselect', options: tags },
      ['pot'],
      [],
    )
    await click('Fix')
    await userEvent.click(control())
    await userEvent.click(await screen.findByRole('option', { name: 'New this year' }))
    await userEvent.keyboard('{Escape}')
    await save()
    expect(onSubmit).toHaveBeenLastCalledWith({ a: ['pot', 'new'] })
  })

  it('is there only while the field shows an error', async () => {
    const onSubmit = await refuse({ name: 'a', label: 'A', required: true }, 'Fern')
    // A message of the browser
    expect(onSubmit).not.toHaveBeenCalled()
    expect(action.mock.lastCall?.[0].message).toBe(
      document.querySelector('[data-slot=form-dialog-field-error]')?.textContent,
    )
    expect(textbox('A')).toHaveAccessibleDescription(action.mock.lastCall?.[0].message)
    type(textbox('A'), 'Moss')
    expect(screen.queryByRole('button', { name: 'Fix' })).not.toBeInTheDocument()
    await save()
    expect(textbox('A')).toHaveAccessibleDescription('Wrong')
    await settle()
    await click('Fix')
    await save()
    expect(onSubmit).toHaveBeenLastCalledWith({ a: 'Fern' })
  })

  it('can be a form dialog itself', async () => {
    const onSubmit = vi.fn<NonNullable<Props['onSubmit']>>().mockResolvedValueOnce({ bed: 'Full' })
    const addBed = vi.fn<NonNullable<Props['onSubmit']>>().mockResolvedValueOnce({ name: 'Taken' })
    setup({
      onSubmit,
      defaultValues: { bed: 'North' },
      fields: [
        {
          name: 'bed',
          label: 'Bed',
          errorAction: ({ onValueChange }) => (
            <FormDialog
              title="New bed"
              submitLabel="Add"
              fields={[{ name: 'name', label: 'Name' }]}
              trigger={<Button>New bed</Button>}
              onSubmit={async (values) => {
                const errors = await addBed(values)
                if (errors) return errors
                onValueChange(values.name)
                return undefined
              }}
            />
          ),
        },
      ],
    })
    await open()
    await save()
    await settle()
    await click('New bed')
    type(textbox('Name'), 'South')
    await click('Add')
    // The errors of the two forms do not touch each other.
    expect(textbox('Name')).toHaveAccessibleDescription('Taken')
    await click('Add')
    await settle()
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog', { name: 'New bed' })).not.toBeInTheDocument()
    expect(textbox('Bed')).toHaveValue('South')
    expect(textbox('Bed')).toHaveFocus()
    await save()
    expect(onSubmit).toHaveBeenLastCalledWith({ bed: 'South' })
  })

  describe('with an input that has the name of the field', () => {
    const errors = vi.spyOn(console, 'error')
    beforeEach(() => void errors.mockClear())

    function Rename({ onRename }: { onRename: (name: string) => void }) {
      const [draft, setDraft] = useState('')
      return (
        <>
          <Input
            name="name"
            aria-label="Other name"
            required
            value={draft}
            onValueChange={setDraft}
          />
          <Button onClick={() => onRename(draft)}>Rename</Button>
        </>
      )
    }
    function RenameDialog({ onRename }: { onRename: (name: string) => void }) {
      return (
        <Dialog>
          <DialogTrigger render={<Button>Other name</Button>} />
          <DialogContent>
            <DialogTitle>Other name</DialogTitle>
            <form
              onSubmit={(event) => {
                event.preventDefault()
                onRename(String(new FormData(event.currentTarget).get('name')))
              }}
            >
              <Input name="name" aria-label="Other name" required />
              <Button type="submit">Rename</Button>
            </form>
          </DialogContent>
        </Dialog>
      )
    }
    async function refuseName(Action: typeof Rename) {
      const onSubmit = vi
        .fn<NonNullable<Props['onSubmit']>>()
        .mockResolvedValueOnce({ name: 'Taken' })
      setup({
        onSubmit,
        defaultValues: { name: 'Fern' },
        fields: [
          {
            name: 'name',
            label: 'Name',
            errorAction: ({ onValueChange }) => <Action onRename={onValueChange} />,
          },
        ],
      })
      await open()
      await save()
      await settle()
      return onSubmit
    }

    it.each([
      ['beside the error', Rename],
      ['in a dialog', RenameDialog],
    ])('keeps what is typed %s', async (_, Action) => {
      const onSubmit = await refuseName(Action)
      if (Action === RenameDialog) await click('Other name')
      const input = textbox('Other name')
      expect(input).not.toHaveAttribute('aria-invalid', 'true')
      type(input, 'Moss')
      await settle()
      expect(textbox('Other name')).toBe(input)
      expect(input).toHaveValue('Moss')
      expect(document.querySelector('[data-slot=form-dialog-field-error]')).toHaveTextContent(
        /^Taken$/,
      )
      await click('Rename')
      await settle()
      expect(dialog()).toBeInTheDocument()
      expect(onSubmit).toHaveBeenCalledOnce()
      expect(textbox('Name')).toHaveValue('Moss')
      expect(textbox('Name')).toHaveFocus()
      await save()
      expect(onSubmit).toHaveBeenLastCalledWith({ name: 'Moss' })
      // No warnings of React or Base UI either.
      expect(errors).not.toHaveBeenCalled()
    })

    it('does not submit the form with Enter in an input', async () => {
      const keys = vi.fn()
      const press = vi.fn()
      const onSubmit = await refuseName(({ onRename }) => (
        <div>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: a handler of the action */}
          <div onKeyDown={(event) => keys(event.key, event.defaultPrevented)}>
            <Rename onRename={onRename} />
          </div>
          <input type="button" value="Look up" onClick={press} />
        </div>
      ))
      const input = textbox('Other name')
      await userEvent.type(input, 'Moss{Enter}')
      await settle()
      expect(keys).toHaveBeenLastCalledWith('Enter', false)
      expect(onSubmit).toHaveBeenCalledOnce()
      expect(textbox('Other name')).toBe(input)
      expect(input).toHaveValue('Moss')
      // Enter that chooses from an input method
      expect(fireEvent.keyDown(input, { key: 'Enter', isComposing: true })).toBe(true)

      act(() => button('Look up').focus())
      await userEvent.keyboard('{Enter}')
      expect(press).toHaveBeenCalledOnce()
      act(() => button('Rename').focus())
      await userEvent.keyboard('{Enter}')
      expect(textbox('Name')).toHaveValue('Moss')
      expect(onSubmit).toHaveBeenCalledOnce()
      await userEvent.keyboard('{Enter}')
      expect(onSubmit).toHaveBeenCalledTimes(2)
    })

    it('submits a form in a dialog with Enter', async () => {
      const onSubmit = await refuseName(RenameDialog)
      await click('Other name')
      await userEvent.type(textbox('Other name'), 'Moss{Enter}')
      expect(textbox('Name')).toHaveValue('Moss')
      expect(onSubmit).toHaveBeenCalledOnce()
    })

    it('is not checked with the form', async () => {
      const onSubmit = await refuseName(Rename)
      expect(document.querySelectorAll('form')).toHaveLength(1)
      await save()
      expect(onSubmit).toHaveBeenCalledTimes(2)
      expect(onSubmit).toHaveBeenLastCalledWith({ name: 'Fern' })
      expect(dialog()).not.toBeInTheDocument()
    })

    it('is not checked when the field itself stops the submission', async () => {
      setup({
        fields: [
          {
            name: 'name',
            label: 'Name',
            type: 'custom',
            required: true,
            render: ({ id }) => <input id={id} aria-label="Name" />,
            errorAction: () => <Rename onRename={() => {}} />,
          },
        ],
      })
      await open()
      await save()
      await settle()
      await save()
      expect(textbox('Other name')).not.toHaveAttribute('aria-invalid', 'true')
      expect(textbox('Name')).toHaveFocus()
    })
  })

  it('leaves the focus alone when it does something else', async () => {
    const help = vi.fn()
    setup({
      onSubmit: () => ({ name: 'Taken' }),
      defaultValues: { name: 'Fern' },
      fields: [
        { name: 'name', label: 'Name', errorAction: () => <Button onClick={help}>Help</Button> },
      ],
    })
    await open()
    await save()
    await settle()
    act(() => button('Help').focus())
    await click('Help')
    expect(help).toHaveBeenCalledOnce()
    expect(button('Help')).toHaveFocus()
  })
})

describe('FormDialog with another form in a dialog', () => {
  const add = vi.fn()
  beforeEach(() => void add.mockClear())

  /** A dialog with a form that is no `FormDialog`. */
  function BedDialog({ onAdd = add }: { onAdd?: (bed: string) => void }) {
    const [open, setOpen] = useState(false)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button>New bed</Button>} />
        <DialogContent>
          <DialogTitle>New bed</DialogTitle>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              onAdd(String(new FormData(event.currentTarget).get('bed')))
              setOpen(false)
            }}
          >
            <input name="bed" aria-label="New name" />
            <Button type="submit">Add</Button>
          </form>
        </DialogContent>
      </Dialog>
    )
  }
  async function addBed() {
    await click('New bed')
    type(textbox('New name'), 'South')
    await click('Add')
    await settle()
    expect(screen.queryByRole('dialog', { name: 'New bed' })).not.toBeInTheDocument()
  }

  it('takes a value from it in an action, and is only submitted by its own button', async () => {
    const onSubmit = vi.fn<NonNullable<Props['onSubmit']>>().mockResolvedValueOnce({ bed: 'Full' })
    setup({
      onSubmit,
      defaultValues: { bed: 'North' },
      fields: [
        {
          name: 'bed',
          label: 'Bed',
          errorAction: ({ onValueChange }) => <BedDialog onAdd={onValueChange} />,
        },
      ],
    })
    await open()
    await save()
    await settle()
    await addBed()
    expect(dialog()).toBeInTheDocument()
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(textbox('Bed')).toHaveValue('South')
    expect(textbox('Bed')).toHaveFocus()
    await save()
    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(onSubmit).toHaveBeenLastCalledWith({ bed: 'South' })
    expect(dialog()).not.toBeInTheDocument()
  })

  const name: FormField = { name: 'name', label: 'Name' }
  describe.each<[string, Props]>([
    ['the children', { fields: [name], children: <BedDialog /> }],
    ['a description', { fields: [{ ...name, description: <BedDialog /> }] }],
    [
      'a custom field',
      {
        fields: [name, { name: 'bed', label: 'Bed', type: 'custom', render: () => <BedDialog /> }],
      },
    ],
  ])('in %s', (_, props) => {
    it('is not submitted or checked by it', async () => {
      const { onSubmit } = setup({
        ...props,
        fields: [...(props.fields ?? []), { name: 'spot', label: 'Spot', required: true }],
        defaultValues: { name: 'Fern' },
      })
      await open()
      await addBed()
      expect(add).toHaveBeenCalledExactlyOnceWith('South')
      expect(onSubmit).not.toHaveBeenCalled()
      expect(dialog()).toBeInTheDocument()
      expect(textbox('Spot')).not.toHaveAttribute('aria-invalid', 'true')
      type(textbox('Spot'), 'Pond')
      await save()
      expect(onSubmit).toHaveBeenCalledOnce()
      expect(dialog()).not.toBeInTheDocument()
    })

    it('keeps its errors', async () => {
      const onSubmit = vi.fn(async () => ({ name: 'Taken' }))
      setup({ ...props, onSubmit })
      await open()
      await save()
      expect(textbox('Name')).toHaveAccessibleDescription(/Taken$/)
      await addBed()
      expect(textbox('Name')).toHaveAccessibleDescription(/Taken$/)
      expect(onSubmit).toHaveBeenCalledOnce()
    })
  })

  it('stays apart from the forms in a form dialog that it opens', async () => {
    const addGarden = vi.fn()
    const { onSubmit } = setup({
      defaultValues: { name: 'Fern' },
      children: (
        <FormDialog
          title="New garden"
          submitLabel="Create"
          fields={[{ name: 'garden', label: 'Garden' }]}
          trigger={<Button>New garden</Button>}
          onSubmit={addGarden}
        >
          <BedDialog />
        </FormDialog>
      ),
    })
    const garden = () => screen.queryByRole('dialog', { name: 'New garden' })
    await open()
    await click('New garden')
    await addBed()
    expect(add).toHaveBeenCalledExactlyOnceWith('South')
    expect(addGarden).not.toHaveBeenCalled()
    expect(garden()).toBeInTheDocument()
    await click('Create')
    expect(addGarden).toHaveBeenCalledOnce()
    expect(garden()).not.toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(dialog()).toBeInTheDocument()
    await save()
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(dialog()).not.toBeInTheDocument()
  })
})

describe('FormDialog errors out of sight', () => {
  // A control can keep its focus events to itself.
  const onFocus = (event: FocusEvent) => event.stopPropagation()
  const scrolled: [Element, Element | null, unknown][] = []
  beforeEach(() => {
    scrolled.length = 0
    // jsdom has none.
    Element.prototype.scrollIntoView = function (this: Element, options) {
      scrolled.push([this, document.activeElement, options])
    }
  })
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
  })
  /** The error comes first, so that the control with the focus is in view in the end. */
  function expectShown(name: string) {
    const [error, control] = scrolled.slice(-2)
    expect(error?.[0]).toHaveAttribute(
      'data-slot',
      expect.stringMatching(/^form-dialog-field-error(-row)?$/),
    )
    expect(error?.[0].parentElement).toHaveTextContent(new RegExp(`^${name}`))
    expect(control?.[0]).toBe(textbox(name))
    for (const [, focused, options] of [error, control].flatMap((call) => (call ? [call] : []))) {
      expect(focused).toBe(textbox(name))
      expect(options).toEqual({ block: 'nearest' })
    }
  }

  it.each([
    ['of the browser', {}],
    ['that is returned', { defaultValues: { name: 'Fern', bed: 'North' } }],
  ])('shows the first error %s and its control, after the focus has moved', async (_, props) => {
    const errorAction = () => <Button>Help</Button>
    setup({
      onSubmit: async () => ({ name: 'Taken', bed: 'Full' }),
      fields: [
        { name: 'spot', label: 'Spot' },
        { name: 'name', label: 'Name', required: true, errorAction },
        { name: 'bed', label: 'Bed', required: true },
      ],
      ...props,
    })
    await open()
    await settle()
    // Nothing to see yet
    expect(scrolled).toEqual([])
    await save()
    await settle()
    expectShown('Name')
    expect(scrolled.at(-2)?.[0]).toContainElement(button('Help'))

    scrolled.length = 0
    act(() => textbox('Bed').focus())
    act(() => textbox('Name').focus())
    await settle()
    expect(scrolled).toEqual([])
  })

  it('shows the error of a control in a custom field', async () => {
    setup({
      defaultValues: { spot: 'seven' },
      fields: [
        {
          name: 'spot',
          label: 'Spot',
          type: 'custom',
          render: ({ id, value }) => (
            <Input
              id={id}
              aria-label="Spot"
              type="url"
              defaultValue={String(value)}
              onFocus={onFocus}
            />
          ),
        },
      ],
    })
    await open()
    await save()
    await settle()
    expectShown('Spot')
  })

  it.each([
    ['a plain', 'input' as const, true],
    // Its own check fails, and it is the first control in the document.
    ['a Base UI', Input, false],
  ])('shows the error of %s control that is drawn elsewhere', async (_, Control, empty) => {
    function Elsewhere({ children }: { children: ReactNode }) {
      const [region, setRegion] = useState<Element | null>(null)
      useEffect(() => setRegion(document.querySelector('#region')), [])
      return region && createPortal(children, region)
    }
    setup({
      description: <span id="region" />,
      defaultValues: { name: 'Fern' },
      fields: [
        { name: 'name', label: 'Name', required: !empty, disabled: empty },
        {
          name: 'spot',
          label: 'Spot',
          type: 'custom',
          required: empty,
          render: ({ id }) => (
            <Elsewhere>
              <Control
                id={id}
                aria-label="Spot"
                type="url"
                defaultValue={empty ? '' : 'seven'}
                onFocus={onFocus}
              />
            </Elsewhere>
          ),
        },
      ],
    })
    await open()
    if (!empty) type(textbox('Name'), '')
    await save()
    await settle()
    expectShown('Spot')
  })

  it('does not scroll to an error that fades out during a new submission', async () => {
    const pending = deferred<undefined>()
    const onSubmit = vi
      .fn<NonNullable<Props['onSubmit']>>()
      .mockResolvedValueOnce({ name: 'Taken' })
      .mockReturnValueOnce(pending.promise)
    setup({ onSubmit, defaultValues: { name: 'Fern' } })
    await open()
    await save()
    await settle()
    expect(scrolled).not.toEqual([])
    scrolled.length = 0
    const error = document.querySelector('[data-slot=form-dialog-field-error]')
    // As with a transition in the styles of the page. jsdom has no animations.
    const fading = { finished: new Promise(() => {}) } as unknown as Animation
    Object.assign(error as Element, { getAnimations: () => [fading] })
    await save()
    await settle()
    expect(error).toBeInTheDocument()
    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(scrolled).toEqual([])
  })
})

describe('FormDialog closing', () => {
  it('ignores a press outside, and closes with Escape', async () => {
    const onOpenChange = vi.fn()
    setup({ onOpenChange, description: 'For the garden', children: <p>One more thing</p> })
    await open()
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
    expect(dialog()).toHaveAttribute('data-slot', 'form-dialog')
    expect(dialog()).toHaveAccessibleDescription('For the garden')
    expect(within(dialog() as HTMLElement).getByText('One more thing')).toBeInTheDocument()
    const outside = document.querySelector('[data-slot=dialog-overlay]') as HTMLElement
    fireEvent.pointerDown(outside)
    fireEvent.click(outside)
    expect(dialog()).toBeInTheDocument()
    await act(async () => void fireEvent.keyDown(dialog() as HTMLElement, { key: 'Escape' }))
    expect(dialog()).not.toBeInTheDocument()
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    await waitFor(() => expect(button('New')).toHaveFocus())
  })

  it('stays open and takes no second try while it is pending', async () => {
    const { promise, resolve } = deferred<void>()
    const onSubmit = vi.fn(() => promise)
    setup({ onSubmit, defaultValues: { name: 'Fern' } })
    await open()
    expect(button('Close')).toBeInTheDocument()
    button('Save').focus()
    await save()
    expect(button('Save')).toHaveFocus()
    expect(button('Save')).toHaveAttribute('aria-disabled', 'true')
    expect(button('Save')).toHaveAttribute('aria-busy', 'true')
    expect(button('Cancel')).toBeDisabled()
    expect(textbox('Name')).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument()
    fireEvent.keyDown(dialog() as HTMLElement, { key: 'Escape' })
    // Not even a check, which would move the focus to the name.
    type(textbox('Name'), '')
    const form = document.querySelector('form') as HTMLFormElement
    expect(fireEvent.submit(form)).toBe(false)
    expect(button('Save')).toHaveFocus()
    expect(dialog()).toBeInTheDocument()
    await resolve()
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(dialog()).not.toBeInTheDocument()
  })

  it('ignores a late result after the parent has closed it', async () => {
    const first = deferred<{ name: string } | undefined>()
    const onSubmit = vi.fn(() => first.promise)
    const onOpenChange = vi.fn()
    const defaultValues = { name: 'Fern' }
    const { update } = setup({ onSubmit, onOpenChange, defaultValues, open: true })
    await save()
    update({ open: false })
    expect(dialog()).not.toBeInTheDocument()
    update({ open: true })
    expect(button('Save')).toHaveAttribute('aria-busy', 'false')
    await first.resolve({ name: 'Taken' })
    expect(textbox('Name')).toBeValid()
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('follows the parent', async () => {
    const onOpenChange = vi.fn()
    const { update } = setup({ open: false, onOpenChange, defaultValues: { name: 'Fern' } })
    await open()
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
    expect(dialog()).not.toBeInTheDocument()
    update({ open: true })
    await save()
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    // The parent has not closed it, so it can be used again.
    expect(button('Save')).toHaveAttribute('aria-busy', 'false')
    update({ open: false })
    expect(dialog()).not.toBeInTheDocument()
  })
})

it('does not submit a form around it', async () => {
  const outer = vi.fn()
  const inner = vi.fn()
  render(
    <form onSubmit={outer}>
      <FormDialog
        title="New plant"
        fields={[{ name: 'name', label: 'Name' }]}
        trigger={<Button>New</Button>}
        onSubmit={inner}
      />
    </form>,
  )
  await open()
  await save()
  expect(inner).toHaveBeenCalledOnce()
  expect(outer).not.toHaveBeenCalled()
})

it('keeps a Base UI control in a custom field to itself', async () => {
  const onSubmit = vi.fn()
  function Spot() {
    const [spots, setSpots] = useState(0)
    return (
      <FormDialog
        title="New plant"
        trigger={<Button>New</Button>}
        fields={[
          {
            name: 'spot',
            label: 'Spot',
            type: 'custom',
            required: true,
            render: ({ value, onValueChange, invalid, ...control }) => (
              <Input
                {...control}
                aria-invalid={invalid}
                value={(value as string | undefined) ?? ''}
                onValueChange={(next) => {
                  setSpots(spots + 1)
                  onValueChange(next)
                }}
              />
            ),
          },
        ]}
        onSubmit={onSubmit}
      />
    )
  }
  render(<Spot />)
  await open()
  await save()
  expect(textbox('Spot')).toHaveFocus()
  expect(textbox('Spot')).toBeInvalid()
  type(textbox('Spot'), '7')
  expect(textbox('Spot')).toBeValid()
  await save()
  expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ spot: '7' })
})
