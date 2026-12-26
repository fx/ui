import {
  act,
  cleanup,
  configure,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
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

// The default of a second can be too short on a busy machine.
configure({ asyncUtilTimeout: 3000 })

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
// The dialog scrolls to an error a moment later, and draws its action.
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
  ])('has nothing half typed in %s control after an action set no value', async (_, Control) => {
    const errorAction = ({ onValueChange }: FormFieldError) => (
      <Button onClick={() => onValueChange(null)}>No spot</Button>
    )
    const { onSubmit } = setup({ fields: [spot(Control, { errorAction })] })
    await open()
    stubBadInput('Not complete')
    await save()
    fireEvent.click(await screen.findByRole('button', { name: 'No spot' }))
    await waitFor(() => expect(fieldErrors()).toHaveLength(0))
    expect(textbox('Spot')).toBeValid()
    expect(textbox('Spot')).toHaveAccessibleDescription('Row and place')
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
  const errors = vi.spyOn(console, 'error')
  beforeEach(() => void errors.mockClear())
  // No warnings of React or Base UI
  afterEach(() => expect(errors).not.toHaveBeenCalled())

  const custom = (Control: 'input' | typeof Input): Partial<FormField> => ({
    type: 'custom',
    render: ({ id, value, onValueChange, ...control }) => (
      <Control
        id={id}
        type="url"
        aria-label="A"
        aria-describedby={control['aria-describedby']}
        value={String(value ?? '')}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onValueChange(event.target.value)}
      />
    ),
  })
  interface Kind {
    field: Partial<FormField>
    /** Makes `bad` an error of the browser. */
    limits: Partial<FormField>
    bad: unknown
    good: unknown
    other: unknown
    empty: unknown
  }
  const required = { required: true }
  const pattern = { pattern: '[A-Z].*' }
  const after = { min: '2026-01-01' }
  const kinds: Record<string, Kind> = {
    text: { field: {}, limits: pattern, bad: 'fern', good: 'Fern', other: 'Moss', empty: '' },
    password: {
      field: { type: 'password' },
      limits: pattern,
      bad: 'fern',
      good: 'Fern',
      other: 'Moss',
      empty: '',
    },
    email: {
      field: { type: 'email' },
      limits: {},
      bad: 'fern',
      good: 'fern@example.com',
      other: 'a@example.com',
      empty: '',
    },
    url: { field: { type: 'url' }, limits: {}, bad: 'fern', good: 'a:7', other: 'a:8', empty: '' },
    date: {
      field: { type: 'date' },
      limits: after,
      bad: '2020-01-01',
      good: '2026-03-14',
      other: '2026-03-15',
      empty: '',
    },
    datetime: {
      field: { type: 'datetime' },
      limits: { min: '2026-01-01T00:00' },
      bad: '2020-01-01T00:00',
      good: '2026-03-14T09:30',
      other: '2026-03-14T09:31',
      empty: '',
    },
    textarea: {
      field: { type: 'textarea' },
      limits: required,
      bad: '',
      good: 'By the pond',
      other: 'By the shed',
      empty: '',
    },
    number: {
      field: { type: 'number' },
      limits: { max: 200 },
      bad: 300,
      good: 4,
      other: 0,
      empty: null,
    },
    select: {
      field: { type: 'select', options: light },
      limits: required,
      bad: '',
      good: 'low',
      other: 'high',
      empty: '',
    },
    multiselect: {
      field: { type: 'multiselect', options: tags },
      limits: required,
      bad: [],
      good: ['pot', 'new'],
      other: ['new'],
      empty: [],
    },
    checkbox: {
      field: { type: 'checkbox' },
      limits: required,
      bad: false,
      good: true,
      other: false,
      empty: false,
    },
    custom: {
      field: custom('input'),
      limits: required,
      bad: undefined,
      good: 'a:7',
      other: 'a:8',
      empty: undefined,
    },
    'custom, with a Base UI control': {
      field: custom(Input),
      limits: {},
      bad: 'fern',
      good: 'a:7',
      other: 'a:8',
      empty: undefined,
    },
  }
  // Not the hidden inputs
  const control = () =>
    screen
      .getAllByLabelText(/^A( \*)?$/)
      .find((element) => !element.closest('[aria-hidden]')) as HTMLElement

  describe.each(Object.entries(kinds))('of a field: %s', (_, { field, limits, bad, good }) => {
    it.each([
      ['of the browser', limits, bad, false],
      ['that is returned', {}, good, true],
    ])('stands beside an error %s', async (_, more, value, returned) => {
      const errorAction = vi.fn((_: FormFieldError) => <Button>Help</Button>)
      setup({
        onSubmit: () => ({ a: 'Wrong' }),
        fields: [{ name: 'a', label: 'A', errorAction, ...field, ...more } as FormField],
        ...(value !== undefined && { defaultValues: { a: value as string } }),
      })
      await open()
      expect(errorAction).not.toHaveBeenCalled()
      await save()
      const help = await screen.findByRole('button', { name: 'Help' })
      const error = document.querySelector('[data-slot=form-dialog-field-error]')
      expect(error).toHaveTextContent(returned ? /^Wrong$/ : /\w/)
      expect(error?.parentElement).toContainElement(help)
      // Only the message describes the control.
      expect(control()).toHaveAccessibleDescription(error?.textContent as string)
      expect(errorAction).toHaveBeenLastCalledWith({
        message: error?.textContent,
        value,
        onValueChange: expect.any(Function),
      })
    })
  })

  const fix = () => screen.findByRole('button', { name: 'Fix' })
  /** `dialog()` also finds nothing while a question is in front of the dialog. */
  const closed = () =>
    waitFor(() => expect(document.querySelector('[data-slot=form-dialog]')).toBeNull())
  const noFix = () =>
    waitFor(() => expect(screen.queryByRole('button', { name: 'Fix' })).not.toBeInTheDocument())

  describe.each(Object.entries(kinds))('that sets a field: %s', (_, kind) => {
    /** Presses an action that sets `next`, after the first submission was refused. */
    async function set(
      more: object,
      before: unknown,
      next: unknown,
      returned: boolean,
      props: Props = {},
    ) {
      const onSubmit = vi.fn<NonNullable<Props['onSubmit']>>()
      if (returned) onSubmit.mockResolvedValueOnce({ a: 'Wrong' })
      const errorAction = ({ onValueChange }: FormFieldError) => (
        <Button onClick={() => onValueChange(next)}>Fix</Button>
      )
      setup({
        onSubmit,
        fields: [{ name: 'a', label: 'A', errorAction, ...kind.field, ...more } as FormField],
        ...(before !== undefined && { defaultValues: { a: before as string } }),
        ...props,
      })
      await open()
      await save()
      const action = await fix()
      if (!props.onSubmit) expect(onSubmit).toHaveBeenCalledTimes(Number(returned))
      onSubmit.mockClear()
      act(() => action.focus())
      fireEvent.click(action)
      expect(control()).toHaveFocus()
      return onSubmit
    }

    it.each<[string, unknown, unknown, boolean]>([
      ['another value after an error of the browser', kind.bad, kind.good, false],
      ['another value after a returned error', kind.good, kind.other, true],
      ['the same value after a returned error', kind.good, kind.good, true],
      ['no value after a returned error', kind.good, kind.empty, true],
      ['no value again after a returned error', kind.empty, kind.empty, true],
    ])('to %s', async (_, before, next, returned) => {
      const onSubmit = await set(returned ? {} : kind.limits, before, next, returned)
      await noFix()
      expect(control()).toBeValid()
      expect(control()).not.toHaveAccessibleDescription()
      expect(onSubmit).not.toHaveBeenCalled()
      await save()
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ a: next })
    })

    it.each([
      ['asks before it drops the value', kind.other, true],
      ['has nothing to lose with the first value', kind.good, false],
    ])('and %s', async (_, next, asks) => {
      await set({}, kind.good, next, true, { confirmDiscard: true })
      await noFix()
      await click('Cancel')
      if (asks) expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
      else await closed()
    })

    it.each([
      ['another value', kind.other],
      ['no value', kind.empty],
    ])('and gets %s with the next error', async (_, next) => {
      const errorAction = vi.fn(({ onValueChange }: FormFieldError) => (
        <Button onClick={() => onValueChange(next)}>Fix</Button>
      ))
      await set({ errorAction }, kind.good, next, true, { onSubmit: () => ({ a: 'Wrong' }) })
      await noFix()
      errorAction.mockClear()
      await save()
      await fix()
      expect(errorAction).toHaveBeenLastCalledWith({
        message: 'Wrong',
        value: next,
        onValueChange: expect.any(Function),
      })
    })

    it.each<[string, unknown, boolean]>([
      ['the same value after an error of the browser', kind.bad, false],
      ['a value that is not allowed after a returned error', kind.good, true],
    ])('to %s', async (_, before, returned) => {
      const onSubmit = await set(kind.limits, before, kind.bad, returned)
      await waitFor(() => {
        expect(control()).toHaveAccessibleDescription(/\w/)
        expect(control()).not.toHaveAccessibleDescription(/Wrong/)
      })
      expect(await fix()).toBeInTheDocument()
      await save()
      expect(onSubmit).not.toHaveBeenCalled()
      expect(control()).toHaveFocus()
    })
  })

  describe.each<[string, (setField: () => void, setValue: () => void) => void]>([
    [
      'before',
      (setField, setValue) => {
        setField()
        setValue()
      },
    ],
    [
      'after',
      (setField, setValue) => {
        setValue()
        setField()
      },
    ],
    [
      'after, in a timer,',
      (setField, setValue) =>
        void setTimeout(() => {
          setValue()
          setField()
        }),
    ],
  ])('that changes the field %s it sets the value', (_, run) => {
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
      ['a text to a custom field', pattern, custom('input'), 'fern', 'a:7'],
    ])('%s', async (_, first, later, before, next) => {
      const onSubmit = vi.fn()
      function Plants() {
        const [more, setMore] = useState(first)
        const errorAction = ({ onValueChange }: FormFieldError) => (
          <Button
            onClick={() =>
              run(
                () => setMore(later),
                () => onValueChange(next),
              )
            }
          >
            Fix
          </Button>
        )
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
      fireEvent.click(await fix())
      await noFix()
      expect(control()).not.toHaveAccessibleDescription()
      expect(control()).toHaveFocus()
      expect(onSubmit).not.toHaveBeenCalled()
      await save()
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ a: next })
    })
  })

  describe('that sets a value and does more', () => {
    interface Page {
      set: (value: unknown) => void
      setFields: (fields: FormField[]) => void
      setOpen: (open: boolean) => void
    }
    const plain: FormField = { name: 'a', label: 'A' }
    const other: FormField = { name: 'b', label: 'B' }
    /** Presses the action, after the first submission was refused at the field `a`. */
    async function press(handle: (page: Page) => void, first = plain) {
      const onSubmit = vi.fn<NonNullable<Props['onSubmit']>>().mockResolvedValueOnce({ a: 'Wrong' })
      function Plants() {
        const [open, setOpen] = useState(false)
        const errorAction = ({ onValueChange: set }: FormFieldError) => (
          <Button onClick={() => handle({ set, setFields, setOpen })}>Fix</Button>
        )
        const [fields, setFields] = useState<FormField[]>(() => [{ ...first, errorAction }, other])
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
      const action = await fix()
      onSubmit.mockClear()
      await act(async () => void fireEvent.click(action))
      return onSubmit
    }

    it.each<[string, (page: Page) => void, object]>([
      [
        'sets another one',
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
    ])('%s', async (_, handle, values) => {
      const onSubmit = await press(handle)
      await noFix()
      expect(textbox('A')).toHaveFocus()
      expect(textbox('A')).not.toHaveAccessibleDescription()
      await save()
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(values)
    })

    it('submits the form', async () => {
      const onSubmit = await press(({ set }) => {
        set('Moss')
        ;(textbox('A') as HTMLInputElement).form?.requestSubmit()
      })
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ a: 'Moss', b: 'Pond' })
      await waitFor(() => expect(dialog()).not.toBeInTheDocument())
    })

    it.each<[string, FormField[], object]>([
      ['removes the field', [other], { b: 'Pond' }],
      // It submits its default value.
      ['disables the field', [{ ...plain, disabled: true }, other], { a: 'Fern', b: 'Pond' }],
      // Another field, with a value of its own
      ['renames the field', [{ ...plain, name: 'c' }, other], { c: '', b: 'Pond' }],
    ])('%s', async (_, fields, values) => {
      const onSubmit = await press(({ set, setFields }) => {
        set('Moss')
        setFields(fields)
      })
      await noFix()
      await save()
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(values)
    })

    const shade = { ...plain, ...custom('input') } as FormField
    it.each<[string, FormField[], FormField[], FormField?]>([
      ['is enabled again', [{ ...plain, disabled: true }, other], [plain, other]],
      ['is there again', [other], [plain, other]],
      ['is there again as a custom one', [other], [shade, other]],
      ['has its old name again', [{ ...plain, name: 'c' }, other], [plain, other]],
      [
        'is enabled again, if it is custom',
        [{ ...shade, disabled: true }, other],
        [shade, other],
        shade,
      ],
      ['is there again, if it is custom', [other], [shade, other], shade],
    ])('starts from the default value when the field %s', async (_, without, again, first) => {
      for (const steps of ['in the same step', 'in a later step', 'before a late value']) {
        let page = {} as Page
        const late = steps === 'before a late value'
        const onSubmit = await press((given) => {
          page = given
          if (!late) given.set('Moss')
          if (steps === 'in the same step') given.setFields(without)
        }, first)
        if (steps !== 'in the same step') act(() => page.setFields(without))
        if (late) act(() => page.set('Moss'))
        act(() => page.setFields(again))
        expect(control()).toHaveValue('Fern')
        await save()
        expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ a: 'Fern', b: 'Pond' })
        cleanup()
      }
    })

    it('closes the dialog, and sets a value even later', async () => {
      let later = () => {}
      const onSubmit = await press(({ set, setOpen }) => {
        set('Moss')
        setOpen(false)
        later = () => set('Rose')
      })
      await waitFor(() => expect(dialog()).not.toBeInTheDocument())
      act(() => later())
      await open()
      act(() => later())
      expect(textbox('A')).toHaveValue('Fern')
      await save()
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ a: 'Fern', b: 'Pond' })
    })

    it('sets a value later, when the error is gone', async () => {
      let later = () => {}
      const onSubmit = await press(({ set }) => {
        later = () => set('Rose')
      })
      type(textbox('A'), 'Moss')
      act(() => later())
      expect(textbox('A')).toHaveValue('Rose')
      await save()
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ a: 'Rose', b: 'Pond' })
    })
  })

  it.each<[string, Partial<FormField>, string, string]>([
    ['line breaks', { type: 'textarea' }, 'North\r\nSouth', 'North\nSouth'],
    ['spaces around an address', { type: 'email' }, ' fern@example.com ', 'fern@example.com'],
  ])('has nothing to lose with a first value that the control reads without %s', async (_, field, start, read) => {
    const errorAction = ({ onValueChange }: FormFieldError) => (
      <Button onClick={() => onValueChange(read)}>Fix</Button>
    )
    setup({
      confirmDiscard: true,
      defaultValues: { a: start },
      onSubmit: () => ({ a: 'Wrong' }),
      fields: [{ name: 'a', label: 'A', errorAction, ...field } as FormField],
    })
    await open()
    await save()
    fireEvent.click(await fix())
    await noFix()
    await click('Cancel')
    await closed()
  })

  it('counts with what the user types before the question about changes', async () => {
    setup({
      confirmDiscard: true,
      defaultValues: { a: 'Fern' },
      onSubmit: () => ({ a: 'Wrong' }),
      fields: [
        {
          name: 'a',
          label: 'A',
          errorAction: ({ onValueChange }) => (
            <Button onClick={() => onValueChange('Fern')}>Fix</Button>
          ),
        },
      ],
    })
    await open()
    type(textbox('A'), 'Moss')
    await save()
    fireEvent.click(await fix())
    await noFix()
    type(textbox('A'), 'Rose')
    await click('Cancel')
    await click('Keep editing')
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    type(textbox('A'), 'Fern')
    await click('Cancel')
    await closed()
  })

  it('leaves the errors of the other fields as they are when it sets a value', async () => {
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
    const action = await fix()
    type(textbox('B'), 'Moss')
    fireEvent.click(action)
    await noFix()
    expect(textbox('A')).not.toHaveAccessibleDescription()
    expect(textbox('B')).not.toHaveAccessibleDescription()
    expect(textbox('C')).toHaveAccessibleDescription('Full')
  })

  it('takes further input after it has set a value', async () => {
    const onSubmit = vi.fn(({ a }) => (a.length === 0 ? { a: 'Wrong' } : undefined))
    setup({
      onSubmit,
      fields: [
        {
          name: 'a',
          label: 'A',
          type: 'multiselect',
          options: tags,
          errorAction: ({ onValueChange }) => (
            <Button onClick={() => onValueChange(['pot'])}>Fix</Button>
          ),
        },
      ],
    })
    await open()
    await save()
    fireEvent.click(await fix())
    await userEvent.click(control())
    await userEvent.click(await screen.findByRole('option', { name: 'New this year' }))
    await userEvent.keyboard('{Escape}')
    await save()
    expect(onSubmit).toHaveBeenLastCalledWith({ a: ['pot', 'new'] })
  })

  describe('gets the value of a field that a submission reveals', () => {
    const typed = (value: string) => async () => type(control(), value)
    const pick = (option: string) => async () => {
      await userEvent.click(control())
      await userEvent.click(await screen.findByRole('option', { name: option }))
    }
    const toggle = async () => userEvent.click(control())
    const removeAll = async () => {
      for (const chip of screen.getAllByRole('button', { name: /^Remove/ })) {
        await userEvent.click(chip)
      }
    }
    interface Revealed {
      field: Partial<FormField>
      start: unknown
      empty: unknown
      change: () => Promise<void>
      changed: unknown
      clear: () => Promise<void>
    }
    const text = (field: Partial<FormField>, start: string, changed: string): Revealed => ({
      field,
      start,
      empty: '',
      change: typed(changed),
      changed,
      clear: typed(''),
    })
    const revealed: Record<string, Revealed> = {
      text: text({}, 'North', 'South'),
      textarea: text({ type: 'textarea' }, 'North', 'South'),
      date: text({ type: 'date' }, '2026-03-14', '2026-04-01'),
      datetime: text({ type: 'datetime' }, '2026-03-14T09:30', '2026-04-01T10:00'),
      number: { ...text({ type: 'number' }, '', '7'), start: 4, empty: null, changed: 7 },
      select: {
        field: { type: 'select', options: light },
        start: 'low',
        empty: '',
        change: pick('Full sun'),
        changed: 'high',
        clear: pick('None'),
      },
      multiselect: {
        field: { type: 'multiselect', options: tags },
        start: ['pot'],
        empty: [],
        change: async () => {
          await pick('New this year')()
          // The list stays open for more.
          await userEvent.keyboard('{Escape}')
        },
        changed: ['pot', 'new'],
        clear: removeAll,
      },
      checkbox: {
        field: { type: 'checkbox' },
        start: true,
        empty: false,
        change: toggle,
        changed: false,
        clear: toggle,
      },
    }

    it.each(Object.entries(revealed))('%s', async (_, kind) => {
      const { field, start, empty, change, changed, clear } = kind
      const errorAction = vi.fn((_: FormFieldError) => <Button>Help</Button>)
      const onSubmit = vi.fn((_: Record<string, unknown>) => ({ a: 'Wrong' }))
      function Plants({ defaults }: { defaults: Record<string, unknown> }) {
        const [shown, setShown] = useState(false)
        return (
          <FormDialog
            title="New plant"
            trigger={<Button>New</Button>}
            fields={shown ? [{ name: 'a', label: 'A', errorAction, ...field } as FormField] : []}
            defaultValues={defaults}
            onSubmit={(values) => {
              setShown(true)
              return onSubmit(values)
            }}
          />
        )
      }
      const expectValue = async (value: unknown) => {
        await screen.findByRole('button', { name: 'Help' })
        expect(errorAction).toHaveBeenLastCalledWith({
          message: 'Wrong',
          value,
          onValueChange: expect.any(Function),
        })
      }

      const { unmount } = render(<Plants defaults={{}} />)
      await open()
      await save()
      await expectValue(empty)
      unmount()

      for (const [act, value] of [
        [change, changed],
        [clear, empty],
      ] as const) {
        const { unmount } = render(<Plants defaults={{ a: start }} />)
        await open()
        await save()
        await expectValue(start)
        await act()
        await settle()
        errorAction.mockClear()
        await save()
        // The same as what the field submits
        expect(onSubmit).toHaveBeenLastCalledWith({ a: value })
        await expectValue(value)
        unmount()
      }
    })

    it('also after a change that leaves an error of the browser', async () => {
      const errorAction = vi.fn((_: FormFieldError) => <Button>Help</Button>)
      function Plants() {
        const [shown, setShown] = useState(false)
        return (
          <FormDialog
            title="New plant"
            trigger={<Button>New</Button>}
            fields={
              shown ? [{ name: 'a', label: 'A', required: true, ...pattern, errorAction }] : []
            }
            defaultValues={{ a: 'North' } as object}
            onSubmit={() => {
              setShown(true)
              return { a: 'Wrong' }
            }}
          />
        )
      }
      render(<Plants />)
      await open()
      await save()
      await screen.findByRole('button', { name: 'Help' })
      for (const value of ['south', '']) {
        type(control(), value)
        await settle()
        expect(button('Help')).toBeInTheDocument()
        expect(errorAction).toHaveBeenLastCalledWith({
          message: expect.any(String),
          value,
          onValueChange: expect.any(Function),
        })
      }
    })
  })

  it('goes away with the error, and comes back with the next one', async () => {
    setup({
      onSubmit: ({ name }) => (name === 'Moss' ? { name: 'Taken' } : undefined),
      fields: [
        {
          name: 'name',
          label: 'Name',
          required: true,
          errorAction: ({ message, value }) => <a href="/plants">{`${message} ${value}.`}</a>,
        },
      ],
    })
    await open()
    await save()
    const link = await screen.findByRole('link', { name: /\w \.$/ })
    expect(link).toHaveAttribute('href', '/plants')
    type(textbox('Name'), 'Moss')
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    await save()
    expect(await screen.findByRole('link', { name: 'Taken Moss.' })).toBeInTheDocument()
    type(textbox('Name'), 'Fern')
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    await save()
    expect(dialog()).not.toBeInTheDocument()
  })

  it('keeps the focus', async () => {
    const help = vi.fn()
    setup({
      onSubmit: () => ({ name: 'Taken' }),
      fields: [
        { name: 'name', label: 'Name', errorAction: () => <Button onClick={help}>Help</Button> },
      ],
    })
    await open()
    await save()
    await userEvent.click(await screen.findByRole('button', { name: 'Help' }))
    expect(help).toHaveBeenCalledOnce()
    expect(button('Help')).toHaveFocus()
  })

  describe('that opens a dialog', () => {
    const added = () => screen.queryByRole('dialog', { name: 'New bed' })
    /** Its input has the name of the field. */
    function BedDialog({ onAdd }: { onAdd: (bed: string) => void }) {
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
              <Input name="bed" aria-label="New name" required />
              <Button type="submit">Add</Button>
            </form>
          </DialogContent>
        </Dialog>
      )
    }
    it('sets the field from there', async () => {
      const onSubmit = vi.fn(({ bed }) => (bed === 'North' ? { bed: 'Full' } : undefined))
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
      fireEvent.click(await screen.findByRole('button', { name: 'New bed' }))
      type(textbox('New name'), 'South')
      await click('Add')
      await waitFor(() => expect(added()).not.toBeInTheDocument())
      expect(textbox('Bed')).toHaveValue('South')
      await waitFor(() => expect(textbox('Bed')).toHaveFocus())
      expect(onSubmit).toHaveBeenCalledOnce()
      await save()
      expect(onSubmit).toHaveBeenLastCalledWith({ bed: 'South' })
    })

    const formDialog = (onAdd: (bed: string) => void) => (
      <FormDialog
        title="New bed"
        submitLabel="Add"
        fields={[{ name: 'bed', label: 'New name' }]}
        trigger={<Button>New bed</Button>}
        onSubmit={({ bed }) => onAdd(bed)}
      />
    )
    it.each([
      ['a plain form', false],
      ['a form dialog', true],
    ])('changes nothing in the form around it: %s', async (_, inFormDialog) => {
      const onAdd = vi.fn()
      setup({
        confirmDiscard: true,
        fields: [
          {
            name: 'bed',
            label: 'Bed',
            required: true,
            errorAction: () => (inFormDialog ? formDialog(onAdd) : <BedDialog onAdd={onAdd} />),
          },
        ],
      })
      await open()
      await save()
      for (const end of ['{Escape}', '{Enter}']) {
        await userEvent.click(await screen.findByRole('button', { name: 'New bed' }))
        await userEvent.type(textbox('New name'), `South${end}`)
        await waitFor(() => expect(added()).not.toBeInTheDocument())
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
        expect(dialog()).toBeInTheDocument()
      }
      expect(onAdd).toHaveBeenCalledExactlyOnceWith('South')
      // There is nothing to lose.
      await userEvent.keyboard('{Escape}')
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      await waitFor(() => expect(dialog()).not.toBeInTheDocument())
    })

    const bedField = {
      select: { type: 'select', options: [] },
      multiselect: { type: 'multiselect', options: [] },
      'custom, with a Base UI control': {
        type: 'custom',
        render: ({ id, value, onValueChange }) => (
          <Input
            id={id}
            aria-label="Bed"
            type="url"
            value={String(value ?? '')}
            onValueChange={(next) => onValueChange(next)}
          />
        ),
      },
    } satisfies Record<string, Partial<FormField>>

    describe.each(Object.entries(bedField))('at a field: %s', (type, field) => {
      it.each([
        ['with a plain form', false, false],
        ['with a plain form, for a returned error', false, true],
        ['that is a form dialog', true, false],
        ['that is a form dialog, for a returned error', true, true],
      ])('%s', async (_, inFormDialog, returned) => {
        const onSubmit = vi.fn(() => (returned ? { bed: 'Full' } : undefined))
        let water = () => {}
        function Beds() {
          const [beds, setBeds] = useState<string[]>([])
          const [watered, setWatered] = useState(0)
          water = () => setWatered(watered + 1)
          const add = (bed: string) => setBeds([...beds, bed])
          return (
            <FormDialog
              title="New plant"
              description={`Watered ${watered} times`}
              trigger={<Button>New</Button>}
              fields={[
                {
                  name: 'bed',
                  label: 'Bed',
                  required: !returned && 'options' in field,
                  ...field,
                  ...('options' in field && {
                    options: beds.map((bed) => ({ value: bed, label: bed })),
                  }),
                  errorAction: () => (inFormDialog ? formDialog(add) : <BedDialog onAdd={add} />),
                } as FormField,
              ]}
              {...(!('options' in field) && {
                defaultValues: { bed: returned ? 'a:7' : 'seven' },
              })}
              onSubmit={onSubmit}
            >
              <p>{`Beds: ${beds.join(' ')}`}</p>
            </FormDialog>
          )
        }
        render(<Beds />)
        await open()
        await save()
        fireEvent.click(await screen.findByRole('button', { name: 'New bed' }))
        const input = textbox('New name')
        expect(input).not.toHaveAttribute('aria-invalid', 'true')
        fireEvent.change(input, { target: { value: 'South' } })
        // The page around renders again while the dialog is open.
        act(() => water())
        await settle()
        expect(screen.getByText('Watered 1 times')).toBeInTheDocument()
        expect(textbox('New name')).toBe(input)
        expect(input).toHaveValue('South')
        await click('Add')
        await waitFor(() => expect(added()).not.toBeInTheDocument())
        expect(screen.getByText('Beds: South')).toBeInTheDocument()
        // The form is neither submitted nor checked, so the error and its action are still there.
        expect(onSubmit).toHaveBeenCalledTimes(Number(returned))
        expect(button('New bed')).toBeInTheDocument()
        if (type !== 'select') return
        await userEvent.click(screen.getByRole('combobox', { name: /Bed/ }))
        await userEvent.click(await screen.findByRole('option', { name: 'South' }))
        await waitFor(() =>
          expect(screen.queryByRole('button', { name: 'New bed' })).not.toBeInTheDocument(),
        )
        await save()
        expect(onSubmit).toHaveBeenLastCalledWith({ bed: 'South' })
      })
    })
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

describe('FormDialog with an input in a description', () => {
  const description = <Input required name="name" aria-label="Search" data-testid="search" />

  it('keeps it apart from the field and the form', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const onSubmit = vi.fn().mockResolvedValueOnce({ name: 'Taken' })
    const { update } = setup({ onSubmit, fields: [{ name: 'name', label: 'Name', description }] })
    await open()
    const search = screen.getByTestId('search')
    const note = document.querySelector('[data-slot=form-dialog-field-description]') as Element
    expect([...note.children]).toEqual([search])
    expect(search).toHaveAccessibleName('Search')
    const name = textbox('Name')
    expect(name).toHaveAttribute('aria-describedby', note.id)
    type(name, 'Moss')
    await save()
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ name: 'Moss' })
    expect(name).toBeInvalid()
    expect(name).toHaveFocus()
    expect(search).not.toHaveAttribute('aria-invalid')
    // Leaves the error of the field alone.
    type(search, 'fern')
    expect(name).toHaveAccessibleDescription(/Taken/)
    // Keeps what it holds when the field is drawn again.
    update({ fields: [{ name: 'name', label: 'New name', description }] })
    expect(screen.getByTestId('search')).toBe(search)
    expect(search).toHaveValue('fern')
    await save()
    expect(onSubmit).toHaveBeenLastCalledWith({ name: 'Moss' })
    expect(dialog()).not.toBeInTheDocument()
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
    error.mockRestore()
    warn.mockRestore()
  })

  it('draws nothing around a text', async () => {
    setup({ fields: [{ name: 'name', label: 'Name', description: 'As on its sign' }] })
    await open()
    const note = document.querySelector('[data-slot=form-dialog-field-description]') as Element
    expect(note.outerHTML).toBe(
      `<p id="${note.id}" data-slot="form-dialog-field-description" class="text-xs text-muted-foreground wrap-anywhere" data-focused="">As on its sign</p>`,
    )
    expect(textbox('Name')).toHaveAttribute('aria-describedby', note.id)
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

describe('FormDialog that confirms to discard', () => {
  const question = () => screen.queryByRole('alertdialog', { name: 'Discard your changes?' })
  const pressEscape = () =>
    act(async () => void fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' }))
  const defaultValues = { name: 'Fern' }
  /** Closes the dialog where nothing asks, and keeps editing otherwise. */
  async function asks() {
    await click('Cancel')
    if (!question()) return false
    await click('Keep editing')
    expect(question()).not.toBeInTheDocument()
    expect(dialog()).toBeInTheDocument()
    return true
  }

  it.each([
    ['Escape', pressEscape],
    ['Cancel', () => click('Cancel')],
    ['the close button', () => click('Close')],
  ])('asks after a change, and not without one: %s', async (_, close) => {
    const onOpenChange = vi.fn()
    setup({ confirmDiscard: true, onOpenChange, defaultValues })
    await open()
    await close()
    expect(question()).not.toBeInTheDocument()
    expect(dialog()).not.toBeInTheDocument()
    expect(onOpenChange).toHaveBeenLastCalledWith(false)

    onOpenChange.mockClear()
    await open()
    type(textbox('Name'), 'Moss')
    act(() => textbox('Name').focus())
    await close()
    expect(question()).toBeInTheDocument()
    await waitFor(() => expect(button('Keep editing')).toHaveFocus())
    await click('Keep editing')
    expect(question()).not.toBeInTheDocument()
    expect(textbox('Name')).toHaveValue('Moss')
    await waitFor(() => expect(textbox('Name')).toHaveFocus())

    await close()
    await waitFor(() => expect(button('Keep editing')).toHaveFocus())
    await pressEscape()
    expect(question()).not.toBeInTheDocument()
    await waitFor(() => expect(textbox('Name')).toHaveFocus())
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)

    await close()
    await click('Discard')
    expect(onOpenChange).toHaveBeenCalledTimes(2)
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(question()).not.toBeInTheDocument()
    expect(dialog()).not.toBeInTheDocument()
    await waitFor(() => expect(button('New')).toHaveFocus())

    await open()
    expect(question()).not.toBeInTheDocument()
    expect(textbox('Name')).toHaveValue('Fern')
    await close()
    expect(dialog()).not.toBeInTheDocument()
  })

  it('does not ask by default', async () => {
    setup()
    await open()
    type(textbox('Name'), 'Moss')
    await pressEscape()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(dialog()).not.toBeInTheDocument()
  })

  it('takes other texts', async () => {
    setup({
      confirmDiscard: {
        title: 'Throw the plant away?',
        description: 'It was never saved.',
        confirmLabel: 'Throw away',
        cancelLabel: 'Go on',
      },
    })
    await open()
    type(textbox('Name'), 'Moss')
    await pressEscape()
    const other = screen.getByRole('alertdialog', { name: 'Throw the plant away?' })
    expect(other).toHaveAccessibleDescription('It was never saved.')
    await click('Go on')
    await pressEscape()
    await click('Throw away')
    expect(dialog()).not.toBeInTheDocument()
  })

  it('keeps the default of a text that is not given', async () => {
    setup({ confirmDiscard: { confirmLabel: 'Throw away' } })
    await open()
    type(textbox('Name'), 'Moss')
    await pressEscape()
    expect(question()).toContainElement(button('Throw away'))
    expect(question()).toContainElement(button('Keep editing'))
  })

  it('ignores a press outside', async () => {
    setup({ confirmDiscard: true })
    await open()
    type(textbox('Name'), 'Moss')
    const outside = document.querySelector('[data-slot=dialog-overlay]') as HTMLElement
    fireEvent.pointerDown(outside)
    fireEvent.click(outside)
    expect(question()).not.toBeInTheDocument()
    expect(dialog()).toBeInTheDocument()
  })

  const input = (label: string) => (value: string) => async () =>
    type(screen.getByLabelText(label), value)
  const pick = (control: () => HTMLElement, name: string) => async () => {
    await userEvent.click(control())
    await userEvent.click(await screen.findByRole('option', { name }))
    if (control().getAttribute('aria-expanded') === 'true') await userEvent.keyboard('{Escape}')
  }
  const lightOf = (name: string) =>
    pick(() => screen.getByRole('combobox', { name: 'Light' }), name)
  const tagsOf = (name: string) => pick(() => screen.getByRole('combobox', { name: 'Tags' }), name)
  const check = async () => void fireEvent.click(screen.getByRole('checkbox'))

  it.each<[string, unknown, () => Promise<void>, () => Promise<void>]>([
    ['name', 'Fern', input('Name')('Moss'), input('Name')('Fern')],
    ['name', undefined, input('Name')('Moss'), input('Name')('')],
    ['mail', undefined, input('Mail')('a@example.com'), input('Mail')('')],
    ['planted', '2026-03-14', input('Planted')(''), input('Planted')('2026-03-14')],
    ['watered', undefined, input('Watered')('2026-03-14T09:30'), input('Watered')('')],
    ['notes', 'Soft', input('Notes')('Soft '), input('Notes')('Soft')],
    ['height', 4, input('Height')('5'), input('Height')('4')],
    ['height', null, input('Height')('0'), input('Height')('')],
    ['light', 'low', lightOf('Full sun'), lightOf('Shade lover')],
    ['light', undefined, lightOf('Full sun'), lightOf('None')],
    ['tags', ['pot'], tagsOf('New this year'), tagsOf('New this year')],
    ['tags', undefined, tagsOf('In a pot'), tagsOf('In a pot')],
    ['edible', true, check, check],
    ['edible', undefined, check, check],
  ])('sees a change of %s from %o, and that it is taken back', async (name, value, change, back) => {
    setup({
      confirmDiscard: true,
      fields: everyField,
      ...(value !== undefined && { defaultValues: { [name]: value as string } }),
    })
    await open()
    await change()
    expect(await asks()).toBe(true)
    await back()
    expect(await asks()).toBe(false)
  })

  it.each<[unknown, unknown, unknown]>([
    [1, 2, 1],
    [undefined, 'Shed', ''],
    [['pot', 'new'], ['pot'], ['pot', 'new']],
    [['pot'], ['new'], ['pot']],
    [undefined, [undefined], []],
    [Array(1), ['pot'], [undefined]],
    [['pot'], Array(1), ['pot']],
    ['', 0, null],
  ])('compares the value of a custom field: %o, %o, %o', async (initial, changed, same) => {
    const spot: FormField = {
      name: 'spot',
      label: 'Spot',
      type: 'custom',
      render: ({ onValueChange }) => (
        <>
          <Button onClick={() => onValueChange(changed)}>Change</Button>
          <Button onClick={() => onValueChange(same)}>Back</Button>
        </>
      ),
    }
    setup({
      confirmDiscard: true,
      fields: [spot],
      ...(initial !== undefined && { defaultValues: { spot: initial as string } }),
    })
    await open()
    await click('Change')
    expect(await asks()).toBe(true)
    await click('Back')
    expect(await asks()).toBe(false)
  })

  it.each<[string, FormField]>([
    ['date', { name: 'a', label: 'A', type: 'date' }],
    [
      'custom',
      {
        name: 'a',
        label: 'A',
        type: 'custom',
        render: ({ id }) => <input id={id} type="date" aria-label="A" />,
      },
    ],
  ])('sees a half-typed value: %s', async (_, field) => {
    const { update } = setup({ confirmDiscard: true, fields: [field] })
    await open()
    const control = document.querySelector('input[type=date]') as HTMLInputElement
    // jsdom has no half-typed values.
    Object.defineProperty(control, 'validity', { value: { badInput: true } })
    expect(await asks()).toBe(true)
    update({ fields: [{ ...field, disabled: true }] })
    expect(await asks()).toBe(false)
  })

  it.each<[string, FormField]>([
    [
      'half typed in a description',
      { name: 'name', label: 'Name', description: <input type="date" data-testid="odd" /> },
    ],
    [
      'a default that the browser calls bad',
      {
        name: 'name',
        label: 'Name',
        type: 'custom',
        render: ({ value }) => (
          <input type="email" data-testid="odd" defaultValue={String(value)} />
        ),
      },
    ],
  ])('leaves out an input that is no change: %s', async (_, field) => {
    setup({ confirmDiscard: true, fields: [field], defaultValues })
    await open()
    Object.defineProperty(screen.getByTestId('odd'), 'validity', { value: { badInput: true } })
    expect(await asks()).toBe(false)
  })

  it.each<[string, FormField, () => Promise<void>, () => void]>([
    [
      'text',
      { name: 'a', label: 'A' },
      input('A')('Moss'),
      () => expect(screen.getByLabelText('A')).toHaveValue('Moss'),
    ],
    [
      'date',
      { name: 'a', label: 'A', type: 'date' },
      input('A')('2026-03-14'),
      () => expect(screen.getByLabelText('A')).toHaveValue('2026-03-14'),
    ],
    [
      'select',
      { name: 'a', label: 'A', type: 'select', options: light },
      pick(() => screen.getByRole('combobox', { name: 'A' }), 'Full sun'),
      () => expect(screen.getByRole('combobox', { name: 'A' })).toHaveTextContent('Full sun'),
    ],
    [
      'multiselect',
      { name: 'a', label: 'A', type: 'multiselect', options: tags },
      pick(() => screen.getByRole('combobox', { name: 'A' }), 'In a pot'),
      () => expect(screen.getByText('In a pot')).toBeInTheDocument(),
    ],
    [
      'checkbox',
      { name: 'a', label: 'A', type: 'checkbox' },
      check,
      () => expect(screen.getByRole('checkbox', { name: 'A' })).toBeChecked(),
    ],
  ])('keeps a change in mind while its field changes: %s', async (_, field, change, isKept) => {
    const others = { text: 'Moss', date: '2026-03-14', select: 'high', multiselect: ['pot'] }
    const type = (field.type ?? 'text') as keyof typeof others
    const value = others[type] ?? true
    const onSubmit = () => ({ a: 'Taken' })
    const { update } = setup({ confirmDiscard: true, fields: [field], onSubmit })
    await open()
    await change()
    // The new default is the very value that the user has entered.
    update({ defaultValues: { a: value as string } })
    isKept()
    expect(await asks()).toBe(true)
    update({
      fields: [
        { name: 'b', label: 'B' },
        { ...field, description: 'New' },
      ],
    })
    expect(await asks()).toBe(true)
    await save()
    isKept()
    expect(await asks()).toBe(true)
  })

  it.each<[string, Partial<FormField>, () => Promise<void>]>([
    ['text', {}, input('Name')('Moss')],
    ['checkbox', { type: 'checkbox' }, check],
    [
      'select',
      { type: 'select', options: light },
      pick(() => screen.getByRole('combobox', { name: 'Name' }), 'Full sun'),
    ],
  ])('tells an input in a description from its field: %s', async (_, more, change) => {
    const description = <Input data-testid="search" />
    const field = { name: 'name', label: 'Name', description, ...more } as FormField
    setup({ confirmDiscard: true, fields: [field], onSubmit: () => ({ name: 'Taken' }) })
    await open()
    await change()
    type(screen.getByTestId('search'), 'fern')
    type(screen.getByTestId('search'), '')
    expect(await asks()).toBe(true)
    await click('Cancel')
    await click('Discard')
    await open()
    type(screen.getByTestId('search'), 'fern')
    expect(await asks()).toBe(false)
  })

  it('compares with the defaults at the opening', async () => {
    const fields = [everyField[0], everyField[8]]
    const { update } = setup({ confirmDiscard: true, fields, defaultValues: { shade: 1 } })
    await open()
    update({ defaultValues: { name: 'Moss', shade: 2 } })
    fireEvent.click(button('Shade'))
    expect(await asks()).toBe(true)
    update({ defaultValues: { name: 'Moss', shade: 2 }, fields: [fields[0] as FormField] })
    type(textbox('Name'), 'Moss')
    expect(await asks()).toBe(true)
    type(textbox('Name'), '')
    expect(await asks()).toBe(false)
  })

  it('leaves out fields that are disabled or gone', async () => {
    const bed = { name: 'bed', label: 'Bed' }
    const shade = everyField[8]
    const { update } = setup({ confirmDiscard: true, fields: [bed, shade] })
    await open()
    type(textbox('Bed'), 'North')
    expect(await asks()).toBe(true)
    update({ fields: [{ ...bed, disabled: true }, shade] })
    fireEvent.click(button('Shade'))
    expect(await asks()).toBe(true)
    update({ fields: [bed, { ...shade, disabled: true }] })
    type(textbox('Bed'), 'North')
    expect(await asks()).toBe(true)
    update({ fields: [{ ...shade, disabled: true }] })
    expect(await asks()).toBe(false)
  })

  it('does not ask after a submission, or while one is pending', async () => {
    const { promise, resolve } = deferred<void>()
    setup({ confirmDiscard: true, onSubmit: () => promise })
    await open()
    type(textbox('Name'), 'Moss')
    await save()
    await pressEscape()
    expect(question()).not.toBeInTheDocument()
    expect(dialog()).toBeInTheDocument()
    await resolve()
    expect(question()).not.toBeInTheDocument()
    expect(dialog()).not.toBeInTheDocument()
  })

  it('asks after a failed submission', async () => {
    const onSubmit = vi.fn().mockResolvedValueOnce({ name: 'Taken' }).mockRejectedValueOnce('')
    setup({ confirmDiscard: true, onSubmit })
    await open()
    type(textbox('Name'), 'Moss')
    await save()
    expect(await asks()).toBe(true)
    expect(textbox('Name')).toHaveAccessibleDescription('Taken')
    await save()
    expect(await asks()).toBe(true)
  })

  it('keeps the question while a submission that began behind it is pending', async () => {
    const { promise, resolve } = deferred<void>()
    setup({ confirmDiscard: true, onSubmit: () => promise })
    await open()
    type(textbox('Name'), 'Moss')
    await click('Cancel')
    await act(async () => document.querySelector('form')?.requestSubmit())
    expect(button('Discard')).toBeDisabled()
    await resolve()
    expect(question()).not.toBeInTheDocument()
    expect(dialog()).not.toBeInTheDocument()
  })

  it('closes with its question when the parent closes it', async () => {
    const onOpenChange = vi.fn()
    const { update } = setup({ confirmDiscard: true, onOpenChange, open: true })
    type(textbox('Name'), 'Moss')
    update({ open: false })
    expect(dialog()).not.toBeInTheDocument()
    update({ open: true })
    type(textbox('Name'), 'Moss')
    await pressEscape()
    expect(question()).toBeInTheDocument()
    update({ open: false })
    expect(question()).not.toBeInTheDocument()
    expect(dialog()).not.toBeInTheDocument()
    update({ open: true })
    expect(question()).not.toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('closes only its question when the parent keeps it open', async () => {
    const onOpenChange = vi.fn()
    setup({ confirmDiscard: true, onOpenChange, open: true })
    type(textbox('Name'), 'Moss')
    await pressEscape()
    await click('Discard')
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(question()).not.toBeInTheDocument()
    expect(dialog()).toBeInTheDocument()
    expect(textbox('Name')).toHaveValue('Moss')
  })

  it('drops the question when the option is switched off', async () => {
    const { update } = setup({ confirmDiscard: true })
    await open()
    type(textbox('Name'), 'Moss')
    act(() => textbox('Name').focus())
    await pressEscape()
    expect(question()).toBeInTheDocument()
    update({ confirmDiscard: false })
    expect(question()).not.toBeInTheDocument()
    await waitFor(() => expect(textbox('Name')).toHaveFocus())
    update({ confirmDiscard: true })
    expect(question()).not.toBeInTheDocument()
    expect(await asks()).toBe(true)
  })

  it('asks only for itself inside another form', async () => {
    const onOpenChange = vi.fn()
    setup({
      confirmDiscard: true,
      onOpenChange,
      children: (
        <FormDialog
          confirmDiscard
          title="New bed"
          cancelLabel="No bed"
          fields={[{ name: 'bed', label: 'Bed' }]}
          trigger={<Button>Add a bed</Button>}
          onSubmit={() => {}}
        />
      ),
    })
    await open()
    await click('Add a bed')
    type(textbox('Bed'), 'South')
    await click('No bed')
    expect(screen.getAllByRole('alertdialog')).toHaveLength(1)
    await click('Discard')
    expect(screen.queryByRole('dialog', { name: 'New bed' })).not.toBeInTheDocument()
    expect(dialog()).toBeInTheDocument()
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)
    // Nothing has changed in this one.
    expect(await asks()).toBe(false)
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
