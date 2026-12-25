import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormDialog, type FormDialogProps } from '../form-dialog'
import type { FormField } from '../form-fields'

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
] as const satisfies readonly FormField[]

describe('FormDialog values', () => {
  it('gives every type of field a control, and empty values', async () => {
    const { onSubmit } = setup({ fields: everyField, submitLabel: 'Plant', cancelLabel: 'Not now' })
    await open()
    expect(textbox('Name')).toHaveAccessibleDescription('As on its sign')
    expect(textbox('Mail')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Planted')).toHaveAttribute('min', '2020-01-01')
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
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(button('Shade'))
    fireEvent.click(button('Shade'))
    await save()
    expect(onSubmit.mock.lastCall?.[0]).toMatchObject({
      name: 'Moss',
      notes: 'Soft',
      height: 2.5,
      planted: '2026-05-02',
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
