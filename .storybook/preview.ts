import type { Decorator, Preview } from '@storybook/react-vite'
import { createElement } from 'react'
import '../src/styles/globals.css'

/** What a page does itself: the theme and the mode are two independent switches on `<html>`. */
const withThemeAndMode: Decorator = (Story, { globals }) => {
  const root = document.documentElement
  const mode = globals.mode === 'dark' ? 'dark' : 'light'
  root.dataset.fxTheme = globals.theme
  root.classList.toggle('dark', mode === 'dark')
  root.style.colorScheme = mode
  return createElement(Story)
}

const toolbar = (title: string, icon: 'paintbrush' | 'contrast', items: string[]) => ({
  description: title,
  toolbar: { title, icon, items, dynamicTitle: true },
})

const preview: Preview = {
  decorators: [withThemeAndMode],
  globalTypes: {
    theme: toolbar('Theme', 'paintbrush', ['webtui', 'flat']),
    mode: toolbar('Mode', 'contrast', ['light', 'dark']),
  },
  initialGlobals: { theme: 'webtui', mode: 'light' },
  parameters: {
    // The page has the background of the theme.
    backgrounds: { disabled: true },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
}

export default preview
