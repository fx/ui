# Theming

## Design tokens

Colours, sizes, radius, fonts and animations are CSS variables. Override the colours, the control sizes and `--radius` in your own `:root` and `.dark` rules. [docs/tokens.md](https://github.com/fx/ui/blob/main/docs/tokens.md) lists every token with its values in each theme.

### Themes

There are two visual themes, and each has light and dark colours:

- `webtui`, the default: monochrome, with square corners and thin frames. Short titles stand in the top line of their frame, and what is highlighted or selected is an inverse bar.
- `flat`: filled panels with small corners and a blue accent. What is highlighted has a tone and a line around it, and what is selected a tone and a mark.

Set `data-fx-theme` on the `<html>` element to choose one:

```html
<html lang="en" data-fx-theme="flat">
```

The attribute works only there. Without it, or with any value but `flat`, the page has `webtui`. It is independent of light and dark, needs no script or provider, and is the same for the npm package and the [browser modules](https://github.com/fx/ui/blob/main/docs/browser-modules.md#themes). As a part of the HTML it is there before the first paint.

To switch at run time, change the attribute. Open dialogs and lists, the focus and what is typed stay as they are:

```ts
document.documentElement.dataset.fxTheme = 'flat'
delete document.documentElement.dataset.fxTheme // webtui again
```

The library stores no choice. If your page does, read it in a script in the `<head>`, like the one for the dark class [below](#light-and-dark), so that the page does not flash in the other theme:

```html
<script>
  try {
    const look = localStorage.getItem('look')
    if (look) document.documentElement.dataset.fxTheme = look
  } catch {} // Storage is blocked
</script>
```

Your own `:root` and `.dark` rules win over both themes. For values of one theme only, keep the selector as weak as those of the library, so that a `.dark` rule after it still wins:

```css
:root:where([data-fx-theme='flat']) { --primary: #6b21a8; }
.dark:where(:root[data-fx-theme='flat'], :root[data-fx-theme='flat'] *) { --primary: #d8b4fe; }
```

A bar behind something highlighted or selected is for texts, icons, badges and controls. Cards, alerts and other surfaces of their own belong outside it.

### Light and dark

The page switches between light and dark itself: the dark colours apply while the `dark` class is on the `<html>` element. Set `color-scheme` with it in your CSS entrypoint, so that scrollbars and native controls match:

```css
:root {
  color-scheme: light;
}
.dark {
  color-scheme: dark;
}
```

This script follows the system preference until the user makes a choice, and stores that choice if the browser allows it. Put it in the `<head>` of your HTML and not in your bundle, so that it runs before the first paint and the page does not flash in the wrong colours:

```html
<script>
  const systemDark = matchMedia('(prefers-color-scheme: dark)')

  let choice = 'system' // or 'light' or 'dark'
  try {
    choice = localStorage.getItem('mode') ?? choice
  } catch {} // Storage is blocked

  function applyMode() {
    const dark = choice === 'dark' || (choice !== 'light' && systemDark.matches)
    document.documentElement.classList.toggle('dark', dark)
  }

  function setMode(next) {
    choice = next
    applyMode()
    try {
      localStorage.setItem('mode', next)
    } catch {}
  }

  systemDark.addEventListener('change', applyMode)
  applyMode()
</script>
```

A button then calls `window.setMode('dark')`. The [browser stylesheet](https://github.com/fx/ui/blob/main/docs/browser-modules.md#colour-scheme) follows `color-scheme` instead of the class.

### Following a host theme

Colours of text and lines, and the bars of webtui, can come from the theme of the application around yours. The host sets a variable per role of the [tx theme](https://github.com/fx/tx/blob/main/docs/specs/theming/index.md); a role it leaves out keeps the value from this library. For example, a dark host, with the `dark` class on the root element:

```css
:root {
  --tx-content: #d4d4d4; /* text */
  --tx-muted: #9a9a9a; /* secondary text */
  --tx-chrome: #8a8a8a; /* borders */
  --tx-cursor: #d4d4d4; /* focus outline, and the bars of webtui */
  --tx-positive: #98c379; /* good states */
  --tx-caution: #e5c07b; /* states that need attention */
  --tx-danger: #e06c75; /* errors and destructive actions */
}
```

- Set them on the root element, or on the element that carries the `dark` class.
- Backgrounds do not follow the host, except the destructive fill, the thumb of a switch and, in the webtui theme, the bars behind highlighted and selected items. Add the `dark` class to the root element when the host theme is dark, and leave it off when it is light.
- Pick text colours that are readable on this library's surfaces, not only on the host's background. Status colours stand on surfaces of their own, such as `--success-surface`, which stay those of the theme.
- Give each variable one opaque CSS colour, or do not set it. An empty or invalid value does not fall back.
- Your own `:root` and `.dark` overrides still win.

### Right to left

The components follow `dir="rtl"` of the page. Submenus and the arrow keys follow the `DirectionProvider` of Base UI instead, so wrap your app in it too. Add `@base-ui/react` to your dependencies, in the version that this package uses:

```tsx
import { DirectionProvider } from '@base-ui/react/direction-provider'

<DirectionProvider direction="rtl">
  <App />
</DirectionProvider>
```

The browser modules do not have this provider.
