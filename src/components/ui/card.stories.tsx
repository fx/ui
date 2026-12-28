import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from './card'

const meta: Meta<typeof Card> = {
  title: 'Container/Card',
  component: Card,
}

export default meta
type Story = StoryObj<typeof Card>

export const Default: Story = {
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Card Title</CardTitle>
        <CardDescription>Card description goes here.</CardDescription>
      </CardHeader>
      <CardContent>
        <p>Card content</p>
      </CardContent>
      <CardFooter>
        <p className="text-muted-foreground">Card footer</p>
      </CardFooter>
    </Card>
  ),
}

/** A title that is too long for the frame, or for the space beside an action, goes into the flow. */
export const Titles: Story = {
  render: () => (
    <div className="flex max-w-96 flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle>Fern</CardTitle>
        </CardHeader>
        <CardContent>Water it twice a week.</CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Fern</CardTitle>
          <CardAction>
            <Button variant="outline" size="xs">
              Move
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>In the north bed.</CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Fern</CardTitle>
          <CardDescription>In the north bed since March</CardDescription>
          <CardAction>
            <Button variant="outline" size="xs">
              Move
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>Water it twice a week.</CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            Every plant that has to come into the greenhouse before the first frost
          </CardTitle>
          <CardDescription>Most of them are in pots.</CardDescription>
          <CardAction>
            <Button variant="outline" size="xs">
              Move all
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>Start with the lemon tree.</CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>A title longer than the space beside it</CardTitle>
          <CardAction>
            <Button variant="outline" size="xs">
              Move
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>Start with the lemon tree.</CardContent>
      </Card>
      <Card>
        <CardContent>Without a title</CardContent>
      </Card>
    </div>
  ),
}

/** Cards in a card and on another surface, with other padding, and with a header that has a line. */
export const Surfaces: Story = {
  render: () => (
    <div className="flex max-w-96 flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle>Bed</CardTitle>
          <CardDescription>North of the shed</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Card>
            <CardTitle className="mx-3">Fern</CardTitle>
            <CardContent>Without a header</CardContent>
          </Card>
          <Card>
            <CardContent>
              <Card>
                <CardHeader>
                  <CardTitle>Moss</CardTitle>
                </CardHeader>
                <CardContent>Three levels deep</CardContent>
              </Card>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
      <div className="bg-muted p-4">
        <Card>
          <CardHeader>
            <CardTitle>On another surface</CardTitle>
          </CardHeader>
          <CardContent>Moss</CardContent>
        </Card>
      </div>
      <Card className="bg-muted py-6">
        <CardHeader>
          <CardTitle>Own background and padding</CardTitle>
        </CardHeader>
        <CardContent>Moss</CardContent>
      </Card>
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Cut at its edges</CardTitle>
        </CardHeader>
        <CardContent>Moss</CardContent>
      </Card>
      <Card>
        <CardHeader className="border-b">
          <CardTitle>With lines</CardTitle>
          <CardDescription>Below the header and above the footer</CardDescription>
        </CardHeader>
        <CardContent>Moss</CardContent>
        <CardFooter className="border-t">Watered today</CardFooter>
      </Card>
      <div dir="rtl">
        <Card>
          <CardHeader>
            <CardTitle>From the right</CardTitle>
            <CardAction>
              <Button variant="outline" size="xs">
                Move
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>Moss</CardContent>
        </Card>
      </div>
    </div>
  ),
}
