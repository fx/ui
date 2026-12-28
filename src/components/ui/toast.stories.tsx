import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect } from 'react'
import { Button } from './button'
import { Toaster, toast } from './toast'

const meta = {
  title: 'Complex/Toast',
  component: Toaster,
  parameters: {
    docs: {
      description: {
        component:
          'Mount one `Toaster` and call `toast()` from anywhere. Empty space around the toasts lets the pointer through while they fit the screen; a taller stack scrolls and takes the pointer.',
      },
    },
  },
} satisfies Meta<typeof Toaster>

export default meta
type Story = StoryObj<typeof Toaster>

export const Default: Story = {
  render: (args) => (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => toast('Saved')}>
          Title only
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast({
              title: 'Plant removed',
              description: 'The fern is no longer in the greenhouse.',
              action: { label: 'Undo', onClick: () => toast('Plant restored') },
            })
          }
        >
          With an action
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            const id = toast({ title: 'Uploading…', timeout: 0 })
            setTimeout(() => toast({ id, title: 'Uploaded' }), 1500)
          }}
        >
          Replaced in place
        </Button>
        <Button variant="outline" onClick={() => toast.close()}>
          Close all
        </Button>
      </div>
      <Toaster {...args} />
    </>
  ),
}

export const LongText: Story = {
  render: (args) => (
    <>
      <Button
        variant="outline"
        onClick={() => toast({ title: 'Export failed', description: 'plants-'.repeat(30) })}
      >
        Show toast
      </Button>
      <Toaster {...args} />
    </>
  ),
}

function OpenToasts() {
  useEffect(() => {
    toast({ id: 'saved', title: 'Saved', timeout: 0 })
    toast({
      id: 'removed',
      title: 'Plant removed',
      description: 'The fern is no longer in the greenhouse.',
      timeout: 0,
      action: { label: 'Undo', onClick: () => {} },
    })
    return () => toast.close()
  }, [])
  return null
}

export const Open: Story = {
  render: (args) => (
    <div className="min-h-64">
      <OpenToasts />
      <Toaster {...args} />
    </div>
  ),
}
