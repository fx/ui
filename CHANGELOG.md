# Changelog

## [3.0.2](https://github.com/fx/ui/compare/ui-v3.0.1...ui-v3.0.2) (2026-12-28)


### Documentation

* add a review rule for input nobody writes ([#101](https://github.com/fx/ui/issues/101)) ([b33f039](https://github.com/fx/ui/commit/b33f039b69e2892291e9f163fd50a58b4d0ee556))
* move the user guide into a manual ([#102](https://github.com/fx/ui/issues/102)) ([fc38589](https://github.com/fx/ui/commit/fc38589285ced85a298d12b1938039a7bfb31159))

## [3.0.1](https://github.com/fx/ui/compare/ui-v3.0.0...ui-v3.0.1) (2026-12-28)


### Bug Fixes

* **chart:** keep theme colours of texts with Recharts 3.11 ([#99](https://github.com/fx/ui/issues/99)) ([8d192fb](https://github.com/fx/ui/commit/8d192fb7ba9a5c3c5c7f08f6210e2f2f60f2e069))

## [3.0.0](https://github.com/fx/ui/compare/ui-v2.6.0...ui-v3.0.0) (2026-12-28)


### ⚠ BREAKING CHANGES

* every component has a new look. Controls are 28px high (40px for touch), text is 13px, `PageSection` is a panel, lists open at the start edge of their trigger, and dialogs and fields take their colours from `--popover` and `--field` instead of `--background`. For filled panels and a blue accent, set `data-fx-theme="flat"` on the root element. No export, prop or token is removed. See "Migrating to 3.0" in the README.

### Features

* add the webtui and flat themes ([286d71c](https://github.com/fx/ui/commit/286d71c1344afa4a6fcf5a2968ca6e5923cb07e0))


### Refactoring

* **tokens:** prepare palettes for the webtui and flat themes ([#96](https://github.com/fx/ui/issues/96)) ([1227f94](https://github.com/fx/ui/commit/1227f94966edb9e8883581298414d8e0d3125c83))


### Documentation

* document the current UI contracts by feature ([#95](https://github.com/fx/ui/issues/95)) ([62c8d1e](https://github.com/fx/ui/commit/62c8d1ea9b100231048591110b85fd581eb39766))
* specify webtui and flat themes with independent colour modes ([#94](https://github.com/fx/ui/issues/94)) ([97568c5](https://github.com/fx/ui/commit/97568c534a31c4a44175cc52a6551133d5f78d42))

## [2.6.0](https://github.com/fx/ui/compare/ui-v2.5.0...ui-v2.6.0) (2026-12-27)


### Features

* add a block for preformatted text ([#93](https://github.com/fx/ui/issues/93)) ([cef8646](https://github.com/fx/ui/commit/cef8646f9291172844b9be271b305c3acc6b8e4a))
* **resource-list:** cut or wrap long text and keep columns to content ([#91](https://github.com/fx/ui/issues/91)) ([b33d7fa](https://github.com/fx/ui/commit/b33d7fa2d6e1d3b9b09f513446f005f707183775))

## [2.5.0](https://github.com/fx/ui/compare/ui-v2.4.2...ui-v2.5.0) (2026-12-26)


### Features

* **timeline:** focus linked comments and reopen their folded replies ([#89](https://github.com/fx/ui/issues/89)) ([25091ac](https://github.com/fx/ui/commit/25091ac5eb0a5fbf570a100dfe3fdb2f88cb4df5))

## [2.4.2](https://github.com/fx/ui/compare/ui-v2.4.1...ui-v2.4.2) (2026-12-26)


### Bug Fixes

* keep commands clear of the copy button ([#87](https://github.com/fx/ui/issues/87)) ([f541d10](https://github.com/fx/ui/commit/f541d1074e28cf6861b0bd0aaab89bed1c947a9f))

## [2.4.1](https://github.com/fx/ui/compare/ui-v2.4.0...ui-v2.4.1) (2026-12-26)


### Bug Fixes

* show focus and highlighted options in forced colours ([#84](https://github.com/fx/ui/issues/84)) ([d059b66](https://github.com/fx/ui/commit/d059b66f4d244592dba62315584f18e30173b1a9))


### Documentation

* scroll to linked comments in web faces ([#86](https://github.com/fx/ui/issues/86)) ([35d6d1a](https://github.com/fx/ui/commit/35d6d1a24287cae73c9a4475da79cbcfdc9a313b))

## [2.4.0](https://github.com/fx/ui/compare/ui-v2.3.0...ui-v2.4.0) (2026-12-26)


### Features

* **page:** link the areas of an app above the breadcrumbs ([#83](https://github.com/fx/ui/issues/83)) ([1df700e](https://github.com/fx/ui/commit/1df700ecb5658ad2c1f94d9d9875faa5d809fcb7))


### Bug Fixes

* **resource-list:** keep the column headers when loading fails ([#81](https://github.com/fx/ui/issues/81)) ([e1d3c7f](https://github.com/fx/ui/commit/e1d3c7f4e510aca5f5156e5dcd5c6ca1d0aff443))

## [2.3.0](https://github.com/fx/ui/compare/ui-v2.2.0...ui-v2.3.0) (2026-12-26)


### Features

* **form-dialog:** let an error action set the value of its field ([#76](https://github.com/fx/ui/issues/76)) ([641c301](https://github.com/fx/ui/commit/641c3013980bf64655a5093157e52e6da7b22d33))
* **markdown:** tell a link pattern what stands beside its match ([#78](https://github.com/fx/ui/issues/78)) ([ffa988a](https://github.com/fx/ui/commit/ffa988afacc9088eb2c42cc7a78baca6513b5e16))
* **resource-tree:** indent every level and dim outdated items ([#77](https://github.com/fx/ui/issues/77)) ([b3129e3](https://github.com/fx/ui/commit/b3129e3d3c196729d979e62f2d629bd73955a2dc))
* **timeline:** link to comments and fold the middle of long lists ([#79](https://github.com/fx/ui/issues/79)) ([e6efc39](https://github.com/fx/ui/commit/e6efc390126a35ffa131a7c43224386af9fe9d07))


### Bug Fixes

* **board:** hide a moved card when its new lane goes away ([#75](https://github.com/fx/ui/issues/75)) ([95b03f0](https://github.com/fx/ui/commit/95b03f090ffc9b6677e7ce3a9b1b6394e6e917b6))

## [2.2.0](https://github.com/fx/ui/compare/ui-v2.1.0...ui-v2.2.0) (2026-12-26)


### Features

* add a tree of items that fold ([#74](https://github.com/fx/ui/issues/74)) ([dfeb438](https://github.com/fx/ui/commit/dfeb4381092dbd0641d789f7c653823f7bb28091))
* **board:** add totals, lane footers and lanes without cards ([#68](https://github.com/fx/ui/issues/68)) ([6c8e214](https://github.com/fx/ui/commit/6c8e214f1f1db5a1d1f4339c83f969e93ea255d3))
* offer filters for one value and filters with a search ([#73](https://github.com/fx/ui/issues/73)) ([79b7f0e](https://github.com/fx/ui/commit/79b7f0e7c03d7a5380593e3a9a81bda8d796243d))
* say what caused a change of a resource view ([#69](https://github.com/fx/ui/issues/69)) ([47726fc](https://github.com/fx/ui/commit/47726fce05090e51cba5922d0d74e3c69c9393cc))
* show and announce outdated items while others load ([#70](https://github.com/fx/ui/issues/70)) ([bbd8f3a](https://github.com/fx/ui/commit/bbd8f3aa5a7aaa946aa937f74fcd50591c1a2380))


### Tests

* match the default theme that tx publishes now ([#71](https://github.com/fx/ui/issues/71)) ([7ee171b](https://github.com/fx/ui/commit/7ee171b6fbab691e062f411adf1ab29ff4e0bb26))

## [2.1.0](https://github.com/fx/ui/compare/ui-v2.0.0...ui-v2.1.0) (2026-12-26)


### Features

* add a date and time field to the form dialog ([#60](https://github.com/fx/ui/issues/60)) ([5b84d73](https://github.com/fx/ui/commit/5b84d73f5ac4875bbbab74b7fe6211edb96d16ca))
* add an action beside the error of a form field ([#67](https://github.com/fx/ui/issues/67)) ([193b262](https://github.com/fx/ui/commit/193b26258bf961d0614d9ef1f913cee41bbeaa68))
* ask before a form dialog drops changed values ([#65](https://github.com/fx/ui/issues/65)) ([1944ac1](https://github.com/fx/ui/commit/1944ac1b433f8adf4bc2775d47de34a4ed87ce76))
* **board:** add lanes with a fixed order and fixed cards ([#66](https://github.com/fx/ui/issues/66)) ([fa08508](https://github.com/fx/ui/commit/fa08508c7773b7847c98cf9d6eb03e9eab39b2d9))
* export the load error, future times and a link for text ([#59](https://github.com/fx/ui/issues/59)) ([548194b](https://github.com/fx/ui/commit/548194beee2c7c946b6acb70f448e642de6e190b))
* **markdown:** turn patterns in the text into links ([#63](https://github.com/fx/ui/issues/63)) ([06b6213](https://github.com/fx/ui/commit/06b62135d59c4b92169ba712003b29101d5cac3a))
* **timeline:** add event details and replies that fold ([#61](https://github.com/fx/ui/issues/61)) ([f71ba53](https://github.com/fx/ui/commit/f71ba53210f28507019d0c5dc2ce0392190a89ba))


### Bug Fixes

* keep forms inside a form dialog apart and keep errors in view ([#64](https://github.com/fx/ui/issues/64)) ([7265843](https://github.com/fx/ui/commit/726584353689f6f49d4ba9b185148f6593c52def))

## [2.0.0](https://github.com/fx/ui/compare/ui-v1.0.0...ui-v2.0.0) (2026-12-26)


### ⚠ BREAKING CHANGES

* the `delay` of `TooltipProvider` takes effect: remove it, or set `delayDuration={0}` on a `Tooltip`, to keep opening at once. A `PopoverAnchor` in a `Popover` moves the popover to itself: use a plain `<div>` to keep it at the trigger. `ChartTooltipContent` and `ChartLegendContent` take only `className` beside their own props. The type of `className` in the props of `Toggle`, `ToggleGroup` and `ToggleGroupItem` includes a function.
* `Input`, `Textarea`, `SelectTrigger`, `ComboboxInput` and the outline `Toggle` have the page background instead of being transparent: add `bg-transparent` and a text colour to undo that. The default dark `--destructive-foreground` is near-black instead of near-white: if you override the dark `--destructive` with a dark colour, override its text colour too.
* the chart components and their types moved from `@fx/ui` to `@fx/ui/charts`, and `recharts` is an optional peer dependency: install it if you use charts. The compiled code is in several files: point Tailwind at `@fx/ui/dist/*.js` instead of `@fx/ui/dist/index.js`. In the chart tooltip, `--indicator-color` replaces `--color-bg` and `--color-border`. `ComboboxAnchor`, `ComboboxTrigger`, `ComboboxTriggerProps` and `ComboboxChipRemove` are gone. `ComboboxInput` draws the box and the arrow button, whose icon and element cannot be replaced. `ComboboxChip` draws its remove button, which `removeLabel` names; the default name is "Remove" and the text of the chip. `className` on `ComboboxInput` applies to the box and is a string only, and its `ref` is typed for an input or a button. `ComboboxChips` goes inside the `ComboboxInput` of a `multiple` combobox; it is a plain `<div>` without `render`, and its `className` and `style` are no longer functions. With chips, Backspace in the empty input removes the last value, and the arrow keys move between the chips. The `combobox*Variants` functions, `useComboboxContext` and `ComboboxContextValue` are gone: use `size`, `variant` and `className`. By default, a `Combobox` compares objects by their JSON instead of by identity, which throws for a cycle or a bigint: set `isItemEqualToValue={Object.is}` to compare by identity.
* overlays, toasts and toggles have fewer parts. `AlertDialog`, all its parts and their types are gone: use `ConfirmDialog`, or `Dialog` for other content. `ToastProvider`, `ToastViewport`, `ToastRoot`, `ToastTitle`, `ToastDescription`, `ToastClose`, `useToastManager` and the type `ToastRootProps` are gone: render `<Toaster />` once and call `toast()`. `ToggleGroup` has no `type`: use `multiple` for more than one value. Its `value`, `defaultValue` and the argument of `onValueChange` are always arrays. The group is one tab stop, and the arrow keys move between its items. `Toggle` and `ToggleGroupItem` set `data-pressed` instead of `data-state`, and `onPressedChange` gets the event details as a second argument. The parts of `ConfirmDialog` have `confirm-dialog-*` data slots, its confirm button `confirm-dialog-confirm` instead of `button`, and its content is in `confirm-dialog-body`. The children of `SheetContent` are in `sheet-body`, which scrolls instead of `sheet-content`. In a `Dialog`, `ConfirmDialog` or `Sheet` that overflows, the content takes the initial focus, unless a child has `autoFocus`: set `initialFocus` to change that.
* `asChild` is gone. Pass the element to `render` instead: `<DialogTrigger render={<Button />}>Open</DialogTrigger>`. Buttons and triggers that render something other than a `<button>` need `nativeButton={false}`, `CollapsibleTrigger` included. `TooltipTrigger` has no such prop and needs none, and `DropdownMenuSubTrigger` needs `nativeButton` only when it renders a `<button>`. `SelectTrigger` and `DropdownMenuSubTrigger` add their icon after children passed to them, also with `render`. `Slot`, `SlotProps` and `mergeRefs` are no longer exported: use `render`, or `useRender` and `mergeProps` from Base UI. `AspectRatio` and `AspectRatioProps` are gone: use an `aspect-*` class or the CSS `aspect-ratio` property. `Menubar`, its parts and `MenubarTriggerProps` are gone: use `DropdownMenu`, or Menubar from Base UI. `ThemeProvider`, `useTheme` and `ThemeToggle` are gone: set the `dark` class on the root element, or `color-scheme` with the browser stylesheet, as the documentation shows. `Redacted`, `RedactedProps`, `getStreamerColor`, `StreamerModeProvider`, `useStreamerMode`, `StreamerModeContextValue`, `StatusOverlay` and `statusOverlayVariants` are gone and have no replacement.
* Base UI is no longer bundled, ComboboxGroup and ComboboxLabel throw outside a Combobox, and DialogContent wraps its children in a scrolling element.
* **button,select,toggle:** sm button/select/toggle height changes from 32px to 36px. icon-sm button size changes from 32px to 36px.
* **theme:** the colour variables hold complete CSS colours instead of bare HSL channels. If you override one, wrap its value: `--background: hsl(0 0% 100%)` instead of `--background: 0 0% 100%`. In your own CSS, write `var(--background)` instead of `hsl(var(--background))`.

### Features

* add a board with cards to move between lanes ([#44](https://github.com/fx/ui/issues/44)) ([8873962](https://github.com/fx/ui/commit/8873962e92dd5de3568542c85c4c07758b5438ac))
* add a component for Markdown ([#46](https://github.com/fx/ui/issues/46)) ([3826e44](https://github.com/fx/ui/commit/3826e445057448a9a235721d89c532857409e61e))
* add a detail view ([#41](https://github.com/fx/ui/issues/41)) ([968c130](https://github.com/fx/ui/commit/968c130b8dad83675362955a946bee54a995eb15))
* add a form dialog ([#42](https://github.com/fx/ui/issues/42)) ([2fea8dd](https://github.com/fx/ui/commit/2fea8ddb3e085c4e80775799964413c2e6e7c80d))
* add a page frame and an empty state ([#39](https://github.com/fx/ui/issues/39)) ([167e3ba](https://github.com/fx/ui/commit/167e3ba4ca1e601ada65756915c05c7034641ed5))
* add a resource list with filters and sorting ([#40](https://github.com/fx/ui/issues/40)) ([d492d2a](https://github.com/fx/ui/commit/d492d2ac9e82cbed0d034d65a709c3858e3ef73c))
* add a timeline of comments and events ([#45](https://github.com/fx/ui/issues/45)) ([f4e6292](https://github.com/fx/ui/commit/f4e6292aff5bbe223f4bde6ac2a19c8b11186527))
* add Badge asChild/icon-only and StatusOverlay component ([#6](https://github.com/fx/ui/issues/6)) ([2a24846](https://github.com/fx/ui/commit/2a24846a1c56b3e1f29c4ea96919fbc455911fad))
* **browser:** follow the page's color-scheme ([#30](https://github.com/fx/ui/issues/30)) ([7dcda67](https://github.com/fx/ui/commit/7dcda67b590216f754397b4114d4ad77badacf23))
* build browser modules with one compiled stylesheet ([#29](https://github.com/fx/ui/issues/29)) ([0d99361](https://github.com/fx/ui/commit/0d993617ef2f1eeba22596669c6e4fc324d699ce))
* **button,select,toggle:** bump sm size from h-8 to h-9 for input alignment ([#9](https://github.com/fx/ui/issues/9)) ([52a7f48](https://github.com/fx/ui/commit/52a7f48f8117472761431f8ec32c773131495b50))
* **cells:** draw Markdown for tx plugins ([#53](https://github.com/fx/ui/issues/53)) ([3c188ac](https://github.com/fx/ui/commit/3c188acc5f0c16c6b491fae4c16b907b76b03066))
* **cells:** offer tables and search lists to tx plugins ([#52](https://github.com/fx/ui/issues/52)) ([a6e68ff](https://github.com/fx/ui/commit/a6e68ff267f97f841fb1ce07c7fabe30d871e18e))
* **cells:** offer tabs, wrapped text and key hints to tx plugins ([#51](https://github.com/fx/ui/issues/51)) ([224339a](https://github.com/fx/ui/commit/224339a172c1e9773291f59a9ff4093d05194d92))
* **combobox:** add multi-select support with chip components ([#12](https://github.com/fx/ui/issues/12)) ([e8d210e](https://github.com/fx/ui/commit/e8d210ece133b6ecc95b673231af8062d7174401))
* **combobox:** add xs size, dropdown variant, and ComboboxSearch ([#11](https://github.com/fx/ui/issues/11)) ([c783631](https://github.com/fx/ui/commit/c78363185228d4d34398b534fb25034f1bb75bfc))
* compose with render only and remove unused components ([#31](https://github.com/fx/ui/issues/31)) ([952c1b9](https://github.com/fx/ui/commit/952c1b94d9c6b7cf81447fce4f14298b3ff2baed))
* generate a plain-text reference of every export ([#49](https://github.com/fx/ui/issues/49)) ([8c7ce34](https://github.com/fx/ui/commit/8c7ce34577865e13d213cb17aec5c4485406472d))
* move charts to their own entry point and trim combobox ([#33](https://github.com/fx/ui/issues/33)) ([b623175](https://github.com/fx/ui/commit/b6231750348e6acb406aa87101728944d9791835))
* move to @base-ui/react 1.x ([#27](https://github.com/fx/ui/issues/27)) ([df4567f](https://github.com/fx/ui/commit/df4567ffdc5008776b1b7225b98472b631f6aa85))
* offer the browser modules as tx plugins ([#35](https://github.com/fx/ui/issues/35)) ([2cbf992](https://github.com/fx/ui/commit/2cbf99244301cd44bd7c9675a90c66357129282e))
* simplify overlays, toasts, toggles and copy buttons ([#32](https://github.com/fx/ui/issues/32)) ([19b165e](https://github.com/fx/ui/commit/19b165e45277149b3436f6807167d3e785cb918d))
* **slider:** add accessible scalar and range controls ([#21](https://github.com/fx/ui/issues/21)) ([042f0f1](https://github.com/fx/ui/commit/042f0f16d81d67f343438a007789e67dff878e27))
* **styles:** register @tailwindcss/typography plugin in globals.css ([#14](https://github.com/fx/ui/issues/14)) ([a70aabe](https://github.com/fx/ui/commit/a70aabe38dcaf50b57dca9c41058619c1281deab))
* **theme:** use oklch colors and color-space agnostic theme mappings ([#7](https://github.com/fx/ui/issues/7)) ([7821307](https://github.com/fx/ui/commit/7821307bf53d88afb7d815258cbef7313823da37))
* **tokens:** keep design tokens as data and follow host theme colours ([#28](https://github.com/fx/ui/issues/28)) ([f671f7b](https://github.com/fx/ui/commit/f671f7bf06225f6c43e3f684354baba37102828a))
* turn bare links in Markdown into links ([#47](https://github.com/fx/ui/issues/47)) ([b53d8bd](https://github.com/fx/ui/commit/b53d8bd20456cf8d675b7ba2789e4e4462be8782))
* **ui:** add clipboard commands and theme controls ([#22](https://github.com/fx/ui/issues/22)) ([a481115](https://github.com/fx/ui/commit/a4811151bf3f13671a18950919692b11d87aca85))
* **ui:** add comment thread components and identity colours ([#25](https://github.com/fx/ui/issues/25)) ([dfdd934](https://github.com/fx/ui/commit/dfdd93409181e9f1cc8ea2e9e58090710ef813cf))
* **ui:** add component customization options ([#18](https://github.com/fx/ui/issues/18)) ([b228040](https://github.com/fx/ui/commit/b2280403bbb3a8690b7f99fb77526b6ec86925f8))
* **ui:** add confirmation and date range controls ([#20](https://github.com/fx/ui/issues/20)) ([b74a0a5](https://github.com/fx/ui/commit/b74a0a5ae74f2197ca823bac6747c25b449a6c9d))


### Bug Fixes

* **button:** keep native button props in the emitted ButtonProps type ([#15](https://github.com/fx/ui/issues/15)) ([6aa8396](https://github.com/fx/ui/commit/6aa839680e751b85fc9f84b1f792e26904165ae7))
* **chart:** stop the size warning when a chart is first drawn ([#55](https://github.com/fx/ui/issues/55)) ([df5b041](https://github.com/fx/ui/commit/df5b04199d2ad26d551717e1ecb472779521d0ff))
* **date-range-fields:** fit narrow containers ([#23](https://github.com/fx/ui/issues/23)) ([92596bd](https://github.com/fx/ui/commit/92596bd1921b7273f8ad6d9050625fb50d312991))
* **date-range-fields:** match native controls to theme ([#24](https://github.com/fx/ui/issues/24)) ([5e435a1](https://github.com/fx/ui/commit/5e435a196644a3032717cd4c3f8ab8af00ad7cd8))
* floating components z-index above modals ([#8](https://github.com/fx/ui/issues/8)) ([057c4fc](https://github.com/fx/ui/commit/057c4fc08276f57e76782d99405bfb326de64b2d))
* improve contrast and set text colours on controls ([#34](https://github.com/fx/ui/issues/34)) ([ea9e524](https://github.com/fx/ui/commit/ea9e524f5291c5cdaee684ac6760479118a33719))
* keep the confirm dialog working when its error goes away ([#43](https://github.com/fx/ui/issues/43)) ([bcb13ae](https://github.com/fx/ui/commit/bcb13ae696c36ffbd0b9fc38518dcd4cd7d91190))
* make every component prop take effect or remove it ([#50](https://github.com/fx/ui/issues/50)) ([bbb5ab8](https://github.com/fx/ui/commit/bbb5ab8d239236bd7aa4e55b98901108320ac7e1))
* **packaging:** generate reliable consumer styles and types ([#17](https://github.com/fx/ui/issues/17)) ([f94220a](https://github.com/fx/ui/commit/f94220a9e1d0fe8428da36d1de955a9371f7743a))
* **redacted:** use --color-* CSS variables for format-agnostic colors ([7f3e2cc](https://github.com/fx/ui/commit/7f3e2cc445768e8bb2d28fc841974564637dc79e))
* repair submenu mouse use, prose colours and disabled chips ([#38](https://github.com/fx/ui/issues/38)) ([1fb96ba](https://github.com/fx/ui/commit/1fb96badf6743cbc7b23a1b63921324c6786b928))
* **styles:** ship tw-animate-css as a runtime dependency ([#16](https://github.com/fx/ui/issues/16)) ([8f9d443](https://github.com/fx/ui/commit/8f9d4439046f58b019cff022f3fd26523b8c5ac2))
* **toast:** clear pending timers when provider unmounts ([#26](https://github.com/fx/ui/issues/26)) ([21aa808](https://github.com/fx/ui/commit/21aa808a8bf1c08d87db38219300cf5701746f4d))
* **types:** import React in the shipped declarations ([#57](https://github.com/fx/ui/issues/57)) ([5b77f39](https://github.com/fx/ui/commit/5b77f395abd6cd207d9dbed89f62d4241ccdc904))
* **ui:** improve overlay accessibility and declarations ([#19](https://github.com/fx/ui/issues/19)) ([a182422](https://github.com/fx/ui/commit/a1824225559b59cc684bc925f839ff297ef02e85))


### Miscellaneous

* add docs structure and skip CI on docs-only changes ([#10](https://github.com/fx/ui/issues/10)) ([8e5af40](https://github.com/fx/ui/commit/8e5af4030f41ae12e7c4926c44d1f9a728c3e471))


### Documentation

* add a guide to writing a tx web face ([#56](https://github.com/fx/ui/issues/56)) ([a808016](https://github.com/fx/ui/commit/a808016bd88c50f14033a42b6374b1858a47eb0b))
* add Tailwind v4 integration guide ([#13](https://github.com/fx/ui/issues/13)) ([e6bd2b6](https://github.com/fx/ui/commit/e6bd2b6c7a86451f0dae5535fa062cee1ed603ce))
* add the licence and describe every component ([#48](https://github.com/fx/ui/issues/48)) ([f20f05a](https://github.com/fx/ui/commit/f20f05af37878adef31bf0098bc152b3dacba6b4))
* **cells:** explain double clicks on lists that scroll ([#54](https://github.com/fx/ui/issues/54)) ([416427d](https://github.com/fx/ui/commit/416427dfec45654385469037cbd2b943c5696d31))
* show how to check the types of a tx web face ([#58](https://github.com/fx/ui/issues/58)) ([f1ab31d](https://github.com/fx/ui/commit/f1ab31d538bbc93e4d118b061fbd6c33ac7e17d6))


### Tests

* run at most six browsers at once ([#37](https://github.com/fx/ui/issues/37)) ([da63cce](https://github.com/fx/ui/commit/da63ccecd4d95543ebfa256a06299f08481348d1))

## 1.0.0 (2026-03-15)


### Features

* add StreamerModeProvider and Redacted component for content privacy ([#4](https://github.com/fx/ui/issues/4)) ([2c80354](https://github.com/fx/ui/commit/2c8035454c6e843a5c5ad10d63af00a37b1732d8))
* **ci:** add preview package publishing ([#2](https://github.com/fx/ui/issues/2)) ([28fe5ad](https://github.com/fx/ui/commit/28fe5ad61b3723837f05b9a5caf59bb6a7666300))
* initial release ([b317f5b](https://github.com/fx/ui/commit/b317f5b0d8713b4ce0af3e1c51ac29d60741bcd7))
