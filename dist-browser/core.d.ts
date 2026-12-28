import * as react_jsx_runtime from 'react/jsx-runtime';
import * as React from 'react';
import { ReactNode, ReactElement, Ref } from 'react';

/** One of the eight `--identity-N` colour tokens defined in `tokens.css`. */
type IdentityTone = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
/**
 * Maps a stable key (a user id, an email, a name) to an identity tone in `1..count`.
 *
 * Uses 32-bit FNV-1a over the key's UTF-8 bytes, so the same key always gets the
 * same tone in every environment.
 */
declare function identityIndex(key: string, count?: number): number;

type ClassValue$1 = ClassArray | ClassDictionary | string | number | bigint | null | boolean | undefined;
type ClassDictionary = Record<string, any>;
type ClassArray = ClassValue$1[];

/** Joins class names as `clsx` does. Of Tailwind classes that conflict, the last one stays. */
declare function cn(...inputs: ClassValue$1[]): string;
/**
 * How far a timestamp in milliseconds is from now, such as "5m ago", "2d ago" or "in 3d". Less than
 * a minute ahead is "now", as clocks differ a little. Without a timestamp, or with 0, "Never".
 */
declare function formatRelativeTime(timestampMs: number | null | undefined): string;
/**
 * The date and time of a timestamp in milliseconds, in US English and the local time zone. Without
 * a timestamp, or with 0, "Never".
 */
declare function formatFullTime(timestampMs: number | null | undefined): string;

/** An item needs an id that is unique in its list, also as text: not both `1` and `'1'`. */
interface ResourceItem {
    id: string | number;
}
type ResourceValue = string | number | boolean | Date | null | undefined | readonly string[];
interface ResourceOption<Value extends string = string> {
    value: Value;
    label: string;
}
/** The properties of an item that a field can read by their name alone. */
type ResourceKey<Item> = {
    [Key in Extract<keyof Item, string>]: Item[Key] extends ResourceValue ? Key : never;
}[Extract<keyof Item, string>];
/** The menu of a filter. By default it has a check mark for every value. */
interface ResourceFilter {
    /** Allows one value only. "Any" unsets it. */
    single?: boolean;
    /** Adds a search to the menu, for fields with many values. */
    search?: boolean;
}
/** Describes one property of an item. The first visible field is the title of the item. */
type ResourceField<Item> = {
    label: string;
    /** Shows the value in another way. Search, sort and filter still use the value. */
    render?: (item: Item) => ReactNode;
    /** The possible values, in the order to sort them. Their labels are shown. */
    options?: readonly ResourceOption[];
    /** Offers a filter: the `options`, or else the values that the items have. A view can filter without it. */
    filter?: boolean | ResourceFilter;
    /**
     * Default true. A function compares two items in ascending order. Empty values stay last.
     * `false` only removes the sort button: a view that names the field still sorts by it.
     */
    sort?: boolean | ((a: Item, b: Item) => number);
    /** Default true. */
    search?: boolean;
    /** Not shown, only for search, sort and filter. */
    hidden?: boolean;
    align?: 'start' | 'end';
    /** Only for `ResourceList`: cuts a long text to one line, or wraps it. By default only the title wraps. */
    longText?: 'cut' | 'wrap';
    /**
     * Only for `ResourceList`: the column is as wide as its content. The spare width goes to the first
     * visible column without this.
     */
    width?: 'content';
} & ({
    id: ResourceKey<Item>;
    value?: (item: Item) => ResourceValue;
} | {
    id: string;
    value: (item: Item) => ResourceValue;
});
/** What a list shows, as plain JSON. `{}` is everything in the given order. */
interface ResourceView {
    search?: string;
    /** Values per field id: any of a field, and every field. `''` is no value, a date its ISO string. */
    filters?: Readonly<Record<string, readonly string[]>>;
    sort?: {
        field: string;
        direction: 'asc' | 'desc';
    };
}
/** What the user did to change a `ResourceView`. `field` is the id of the field. */
type ResourceViewChange = {
    type: 'search';
} | {
    type: 'filter';
    field: string;
} | {
    type: 'sort';
    field: string;
}
/** "Clear", or "Clear search and filters". */
 | {
    type: 'clear';
};
interface LoadState {
    /** Shows placeholders, or keeps the data that is already there. */
    loading?: boolean;
    /** Shown above the data that is already there. */
    error?: ReactNode;
    /** Adds a "Try again" button to the error. */
    onRetry?: () => void;
}
/** Searches, filters and sorts items as a `ResourceList` does. Returns a new array. */
declare function applyResourceView<Item>(items: readonly Item[], fields: readonly ResourceField<Item>[], view: ResourceView): Item[];

type OnMove<Item> = (item: Item, move: {
    lane: string;
    before: Item | null;
    from: string;
}) => void | Promise<void>;
/** How many items a lane has in all, or `'more'` than those that the board got. */
type LaneTotal = (lane: string) => number | 'more' | undefined;

interface BoardProps<Item extends ResourceItem> extends LoadState, Omit<React.ComponentPropsWithRef<'div'>, 'children'> {
    /** Accessible name of the lanes, such as "Plants". */
    label: string;
    /** The cards of a lane keep this order. */
    items: readonly Item[];
    /**
     * The items belong to an earlier view, such as other filters. While `loading`, they are dimmed
     * after a moment, and this is announced.
     */
    outdated?: boolean;
    /** The first visible one is the title of a card. */
    fields: readonly ResourceField<Item>[];
    /** The id of a field with `options`: each one is a lane. */
    laneField: string;
    /** The ids of the fields to show under the title. */
    cardFields?: readonly string[];
    /** Makes the title a link. */
    itemHref?: (item: Item) => string;
    /**
     * Makes the cards movable. The card moves at once, and goes back if the promise rejects.
     * `before` is the card that it now stands in front of, or `null` at the end of the lane.
     * `from` is the value of the lane that the board showed it in, or `''` for the lane of the items
     * without a value. It is the same as `lane` for a move within a lane.
     */
    onMove?: OnMove<Item>;
    /** Which cards the user can move: all of them, if left out. The others have no menu, and cannot be dragged. */
    canMove?: (item: Item) => boolean;
    /**
     * For lanes with an order of their own: cards move only to other lanes, and `before` is always
     * `null`. A moved card is the last one of its lane until there are new `items`.
     */
    fixedOrder?: boolean;
    /**
     * How many items a lane has in all, if `items` may lack some: `'more'` if only that is
     * known. `lane` is the value of the lane, or `''` for the items without a value. The total
     * belongs to `items`: the board itself counts the moves that are not in them yet.
     */
    laneTotal?: LaneTotal;
    /** Shown below the cards of a lane, such as a "Show more" button. `lane` is as in `laneTotal`. */
    laneFooter?: (lane: string) => React.ReactNode;
    /** Keeps the lanes when there are no items, instead of `empty`. */
    keepLanes?: boolean;
    /** Shown when there are no items at all, and no lane has more. */
    empty?: React.ReactNode;
}
/** Items as cards in lanes, one lane for each option of a field. */
declare function Board<Item extends ResourceItem>({ label, items, outdated, fields, laneField: laneFieldId, cardFields, itemHref, onMove, canMove, fixedOrder, laneTotal, laneFooter, keepLanes, loading, error, onRetry, empty, tabIndex, className, onFocus, onBlur, ...props }: BoardProps<Item>): react_jsx_runtime.JSX.Element;

interface DetailViewProps<Item> extends LoadState, React.ComponentPropsWithRef<'div'> {
    item: Item | null | undefined;
    /** The properties. Leave out the title if it is shown above: `fields.slice(1)`. */
    fields: readonly ResourceField<Item>[];
    /** Shown when there is no item, unless it is loading or failed. */
    empty?: React.ReactNode;
    /** The main content, beside the properties. Shown only with an item. */
    children?: React.ReactNode;
}
/** The properties of one item, and its content. */
declare function DetailView<Item>({ item, fields, loading, error, onRetry, empty, tabIndex, className, children, onFocus, onBlur, ...props }: DetailViewProps<Item>): react_jsx_runtime.JSX.Element;

interface EmptyStateProps extends Omit<React.ComponentPropsWithRef<'div'>, 'title'> {
    title: React.ReactNode;
    description?: React.ReactNode;
    /** Actions, such as a button. */
    children?: React.ReactNode;
}
/** Stands in for content that is not there. */
declare function EmptyState({ title, description, children, className, ...props }: EmptyStateProps): react_jsx_runtime.JSX.Element;

/** What a `custom` field gives to its control. Pass on all of it that the control supports. */
interface FormControl {
    /** The element with this id gets the focus when the field has an error. */
    id: string;
    value: unknown;
    onValueChange: (value: unknown) => void;
    disabled: boolean;
    required: boolean;
    invalid: boolean;
    'aria-labelledby': string;
    /** Names the description and the error. With several inputs, give it to each of them. */
    'aria-describedby': string | undefined;
}
/** What a field gives to its `errorAction`. */
interface FormFieldError {
    message: string;
    /** The current value, in the type that the field submits. */
    value: unknown;
    /**
     * Sets the value of the field, checks it and moves the focus there. Does nothing if the field is
     * gone or disabled by then.
     */
    onValueChange: (value: unknown) => void;
}
interface FormFieldBase {
    /** Unique in the form. */
    name: string;
    label: string;
    description?: React.ReactNode;
    required?: boolean;
    /** Submits its default value. */
    disabled?: boolean;
    placeholder?: string;
    /**
     * A button or a link beside the error of the field. It can open a dialog. Put inputs into that
     * dialog, not beside the error, where they would belong to the form. Every new error can start with
     * a new action, so keep state that has to last in the component around the form dialog. The action
     * goes away with its error, so at the first key typed.
     */
    errorAction?: (error: FormFieldError) => React.ReactNode;
}
/** Describes one field of a form. The limits work as on the native controls. */
type FormField = FormFieldBase & ({
    type?: 'text' | 'email' | 'url' | 'password' | 'date';
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    min?: string;
    max?: string;
} | {
    /**
     * The value is a local time without a zone, such as `2026-03-14T09:30`. A text with a zone,
     * as from `toISOString()`, is not a value here: the control stays empty.
     */
    type: 'datetime';
    /** Such as `2026-01-01T00:00`. */
    min?: string;
    max?: string;
    /** In seconds, default 60. Less than that shows the seconds. */
    step?: number | 'any';
} | {
    type: 'textarea';
    rows?: number;
    minLength?: number;
    maxLength?: number;
} | {
    type: 'number';
    min?: number;
    max?: number;
    step?: number | 'any';
} | {
    type: 'select';
    options: readonly ResourceOption[];
} | {
    type: 'multiselect';
    options: readonly ResourceOption[];
} | {
    type: 'checkbox';
} | {
    type: 'custom';
    render: (control: FormControl) => React.ReactNode;
});
type OptionValue<Field> = Field extends {
    options: readonly ResourceOption<infer Value>[];
} ? Value : string;
/** `Empty`, unless the form cannot be submitted without a value. A disabled field is not checked. */
type Unfilled<Field, Empty> = Field extends {
    required: true;
    disabled?: false;
} ? never : Empty;
type FormValue<Field extends FormField> = Field extends {
    type: 'checkbox';
} ? boolean : Field extends {
    type: 'number';
} ? number | Unfilled<Field, null> : Field extends {
    type: 'select';
} ? OptionValue<Field> | Unfilled<Field, ''> : Field extends {
    type: 'multiselect';
} ? OptionValue<Field>[] : Field extends {
    type: 'custom';
} ? unknown : string;
/** The values of a form by field name, from the types and options of its fields. */
type FormValues<Fields extends readonly FormField[]> = {
    [Field in Fields[number] as Field['name']]: FormValue<Field>;
};
/** The values a form can start with: also no value in a required field. */
type FormDefaultValues<Fields extends readonly FormField[]> = {
    [Field in Fields[number] as Field['name']]?: FormValue<Field> | (Field extends {
        type: 'number';
    } ? null : Field extends {
        type: 'select';
    } ? '' : never);
};

/** Messages by field name. */
type FormErrors<Name extends string = string> = {
    readonly [Key in Name]?: string | undefined;
};
type FormResult<Fields extends readonly FormField[]> = void | FormErrors<Fields[number]['name']>;
/** The texts of the question before changed values are dropped. */
interface FormDiscardLabels {
    /** Default "Discard your changes?". */
    title?: React.ReactNode;
    description?: React.ReactNode;
    /** Default "Discard". */
    confirmLabel?: string;
    /** Default "Keep editing". */
    cancelLabel?: string;
}
interface FormDialogProps<Fields extends readonly FormField[]> {
    title: React.ReactNode;
    description?: React.ReactNode;
    fields: Fields;
    /** The values at each opening. */
    defaultValues?: FormDefaultValues<NoInfer<Fields>>;
    /** Return messages by field name, or throw, to keep the dialog open with the error. */
    onSubmit: (values: FormValues<NoInfer<Fields>>) => FormResult<NoInfer<Fields>> | Promise<FormResult<NoInfer<Fields>>>;
    /** Default "Save". */
    submitLabel?: string;
    /** Default "Cancel". */
    cancelLabel?: string;
    /** The button that opens the dialog. */
    trigger?: React.ReactElement;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    /**
     * Asks before Escape, "Cancel" or the close button drops values that the user has changed. Give an
     * object for other texts.
     */
    confirmDiscard?: boolean | FormDiscardLabels;
    /** Shown below the fields. */
    children?: React.ReactNode;
}
/**
 * A form in a dialog. It closes when `onSubmit` succeeds, and stays open while that is pending. A
 * press outside does not close it, so that no input is lost. Escape and "Cancel" drop the input; with
 * `confirmDiscard` they ask first.
 */
declare function FormDialog<const Fields extends readonly FormField[]>({ title, description, fields, defaultValues, onSubmit, submitLabel, cancelLabel, trigger, open: controlledOpen, onOpenChange, confirmDiscard, children, }: FormDialogProps<Fields>): react_jsx_runtime.JSX.Element;

/**
 * Copyright 2022 Joe Bell. All rights reserved.
 *
 * This file is licensed to you under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with the
 * License. You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
 * WARRANTIES OR REPRESENTATIONS OF ANY KIND, either express or implied. See the
 * License for the specific language governing permissions and limitations under
 * the License.
 */

type ClassValue = ClassValue$1;
type ClassProp = {
    class: ClassValue;
    className?: never;
} | {
    class?: never;
    className: ClassValue;
} | {
    class?: never;
    className?: never;
};
type OmitUndefined<T> = T extends undefined ? never : T;

/**
 * Copyright 2022 Joe Bell. All rights reserved.
 *
 * This file is licensed to you under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with the
 * License. You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
 * WARRANTIES OR REPRESENTATIONS OF ANY KIND, either express or implied. See the
 * License for the specific language governing permissions and limitations under
 * the License.
 */

type VariantProps<Component extends (...args: any) => any> = Omit<OmitUndefined<Parameters<Component>[0]>, "class" | "className">;

declare const alertVariants: (props?: ({
    variant?: "default" | "destructive" | "success" | "warning" | "info" | null | undefined;
} & ClassProp) | undefined) => string;
interface AlertProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof alertVariants> {
    ref?: React.Ref<HTMLDivElement>;
}
/**
 * A message in the page. An `<svg>` as its first child becomes the icon. Its `role` is `alert` by
 * default.
 */
declare function Alert({ className, variant, ref, ...props }: AlertProps): react_jsx_runtime.JSX.Element;
interface AlertTitleProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/** Goes in `Alert`, above the description: a short title. */
declare function AlertTitle({ className, ref, ...props }: AlertTitleProps): react_jsx_runtime.JSX.Element;
interface AlertDescriptionProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/** Goes in `Alert`: the message itself. */
declare function AlertDescription({ className, ref, ...props }: AlertDescriptionProps): react_jsx_runtime.JSX.Element;

interface LoadErrorProps extends Omit<AlertProps, 'children' | 'variant' | 'dangerouslySetInnerHTML'> {
    /** The message. Nothing is drawn for `undefined`, `null`, a boolean or an empty text. */
    error: React.ReactNode;
    /** Adds a "Try again" button. */
    onRetry?: LoadState['onRetry'] | undefined;
}
/**
 * The error of a part of the page that loads by itself, with a button to try again. The patterns
 * that take `error` and `onRetry` show it themselves. Other props go to the `Alert`.
 */
declare function LoadError({ error, onRetry, ...props }: LoadErrorProps): react_jsx_runtime.JSX.Element | null;

declare const none: 'none';
declare const triggerPress: 'trigger-press';
declare const triggerHover: 'trigger-hover';
declare const triggerFocus: 'trigger-focus';
declare const outsidePress: 'outside-press';
declare const itemPress: 'item-press';
declare const closePress: 'close-press';
declare const linkPress: 'link-press';
declare const clearPress: 'clear-press';
declare const chipRemovePress: 'chip-remove-press';
declare const trackPress: 'track-press';
declare const incrementPress: 'increment-press';
declare const decrementPress: 'decrement-press';
declare const inputChange: 'input-change';
declare const inputClear: 'input-clear';
declare const inputBlur: 'input-blur';
declare const inputPaste: 'input-paste';
declare const inputPress: 'input-press';
declare const focusOut: 'focus-out';
declare const escapeKey: 'escape-key';
declare const closeWatcher: 'close-watcher';
declare const listNavigation: 'list-navigation';
declare const keyboard: 'keyboard';
declare const pointer: 'pointer';
declare const drag: 'drag';
declare const wheel: 'wheel';
declare const scrub: 'scrub';
declare const cancelOpen: 'cancel-open';
declare const siblingOpen: 'sibling-open';
declare const disabled: 'disabled';
declare const missing: 'missing';
declare const initial: 'initial';
declare const imperativeAction: 'imperative-action';
declare const formReset: 'form-reset';
declare const formSubmit: 'form-submit';
declare const swipe: 'swipe';
declare const windowResize: 'window-resize';

interface ReasonToEventMap {
  [none]: Event;
  [triggerPress]: MouseEvent | PointerEvent | TouchEvent | KeyboardEvent;
  [triggerHover]: MouseEvent;
  [triggerFocus]: FocusEvent;
  [outsidePress]: MouseEvent | PointerEvent | TouchEvent;
  [itemPress]: MouseEvent | KeyboardEvent | PointerEvent;
  [closePress]: MouseEvent | KeyboardEvent | PointerEvent;
  [linkPress]: MouseEvent | PointerEvent;
  [clearPress]: PointerEvent | MouseEvent | KeyboardEvent;
  [chipRemovePress]: PointerEvent | MouseEvent | KeyboardEvent;
  [trackPress]: PointerEvent | MouseEvent | TouchEvent;
  [incrementPress]: PointerEvent | MouseEvent | TouchEvent;
  [decrementPress]: PointerEvent | MouseEvent | TouchEvent;
  [inputChange]: InputEvent | Event;
  [inputClear]: InputEvent | FocusEvent | Event;
  [inputBlur]: FocusEvent;
  [inputPaste]: ClipboardEvent;
  [inputPress]: MouseEvent | PointerEvent | TouchEvent | KeyboardEvent;
  [focusOut]: FocusEvent | KeyboardEvent;
  [escapeKey]: KeyboardEvent;
  [closeWatcher]: Event;
  [listNavigation]: KeyboardEvent;
  [keyboard]: KeyboardEvent;
  [pointer]: PointerEvent;
  [drag]: PointerEvent | TouchEvent;
  [swipe]: PointerEvent | TouchEvent;
  [wheel]: WheelEvent;
  [scrub]: PointerEvent;
  [cancelOpen]: MouseEvent;
  [siblingOpen]: Event;
  [disabled]: Event;
  [missing]: Event;
  [initial]: Event;
  [imperativeAction]: Event;
  [formSubmit]: SubmitEvent;
  [formReset]: Event;
  [windowResize]: UIEvent;
}
/**
 * Maps a change `reason` string to the corresponding native event type.
 */
type ReasonToEvent<Reason extends string> = Reason extends keyof ReasonToEventMap ? ReasonToEventMap[Reason] : Event;
type BaseUIChangeEventDetail<Reason extends string, CustomProperties extends object> = {
  /**
   * The reason for the event.
   */
  reason: Reason;
  /**
   * The native event associated with the custom event.
   */
  event: ReasonToEvent<Reason>;
  /**
   * Cancels Base UI from handling the event.
   */
  cancel: () => void;
  /**
   * Allows the event to propagate in cases where Base UI will stop the propagation.
   */
  allowPropagation: () => void;
  /**
   * Indicates whether the event has been canceled.
   */
  isCanceled: boolean;
  /**
   * Indicates whether the event is allowed to propagate.
   */
  isPropagationAllowed: boolean;
  /**
   * The element that triggered the event, if applicable.
   * When a popup closes for a reason that names no element, such as Escape or an outside press,
   * this is the trigger the popup was opened from, as long as it's still in the document.
   * Navigation Menu leaves it unset.
   */
  trigger: Element | undefined;
} & CustomProperties;
/**
 * Details of custom change events emitted by Base UI components.
 */
type BaseUIChangeEventDetails<Reason extends string, CustomProperties extends object = {}> = Reason extends string ? BaseUIChangeEventDetail<Reason, CustomProperties> & {} : never;
/**
 * Details of custom generic events emitted by Base UI components.
 */
type BaseUIGenericEventDetail<Reason extends string, CustomProperties extends object> = {
  /**
   * The reason for the event.
   */
  reason: Reason;
  /**
   * The native event associated with the custom event.
   */
  event: ReasonToEvent<Reason>;
} & CustomProperties;
type BaseUIGenericEventDetails<Reason extends string, CustomProperties extends object = {}> = Reason extends string ? BaseUIGenericEventDetail<Reason, CustomProperties> & {} : never;
/** Highlight navigation uses mouse events for hover and pointer events for leaving an item. */
type BaseUIHighlightEventDetails<Reason extends string, CustomProperties extends object = {}> = Reason extends typeof pointer ? {
  reason: Reason;
  event: MouseEvent | PointerEvent;
} & CustomProperties : BaseUIGenericEventDetails<Reason, CustomProperties>;

type HTMLProps<T = any> = React.HTMLAttributes<T> & {
  ref?: React.Ref<T> | undefined;
};
/**
 * Shape of the render prop: a function that takes props to be spread on the element and component's state and returns a React element.
 *
 * @template Props Props to be spread on the rendered element.
 * @template State Component's internal state.
 */
type ComponentRenderFn<Props, State> = (props: Props, state: State) => React.ReactElement<unknown>;
type BaseUIEvent<E extends React.SyntheticEvent<Element, Event>> = E & {
  preventBaseUIHandler: () => void;
  readonly baseUIHandlerPrevented?: boolean | undefined;
};

interface FloatingUIOpenChangeDetails {
  open: boolean;
  reason: string;
  nativeEvent: Event;
  triggerElement?: Element | undefined;
}
type WithPreventBaseUIHandler<T> = T extends ((event: infer E) => any) ? E extends React.SyntheticEvent<Element, Event> ? (event: BaseUIEvent<E>) => ReturnType<T> : T : T extends undefined ? undefined : T;
/**
 * Adds a `preventBaseUIHandler` method to all event handlers.
 */
type WithBaseUIEvent<T> = { [K in keyof T]: WithPreventBaseUIHandler<T[K]> };
/**
 * Props shared by all Base UI components.
 * Contains `className` (string or callback taking the component's state as an argument) and `render` (function to customize rendering).
 */
type BaseUIComponentProps<ElementType extends React.ElementType, State, RenderFunctionProps = HTMLProps> = Omit<WithBaseUIEvent<React.ComponentPropsWithRef<ElementType>>, 'className' | 'color' | 'defaultValue' | 'defaultChecked' | 'style'> & {
  /**
   * CSS class applied to the element, or a function that
   * returns a class based on the component's state.
   */
  className?: string | ((state: State) => string | undefined) | undefined;
  /**
   * Allows you to replace the component's HTML element
   * with a different tag, or compose it with another component.
   *
   * Accepts a `ReactElement` or a function that returns the element to render.
   */
  render?: React.ReactElement | ComponentRenderFn<RenderFunctionProps, State> | undefined;
  /**
   * Style applied to the element, or a function that
   * returns a style object based on the component's state.
   */
  style?: React.CSSProperties | ((state: State) => React.CSSProperties | undefined) | undefined;
};
interface NativeButtonProps {
  /**
   * Whether the component renders a native `<button>` element when replacing it
   * via the `render` prop.
   * Set to `false` if the rendered element is not a button (for example, `<div>`).
   * @default true
   */
  nativeButton?: boolean | undefined;
}
interface NonNativeButtonProps {
  /**
   * Whether the component renders a native `<button>` element when replacing it
   * via the `render` prop.
   * Set to `true` if the rendered element is a native button.
   * @default false
   */
  nativeButton?: boolean | undefined;
}
type Orientation = 'horizontal' | 'vertical';

type StateAttributesMapping<State> = { [Property in keyof State]?: (state: State[Property]) => Record<string, string> | null };

type UseRenderRenderProp<State = Record<string, unknown>> = React.ReactElement | ComponentRenderFn<React.HTMLAttributes<any>, State>;
type UseRenderElementProps<ElementType extends React.ElementType> = React.ComponentPropsWithRef<ElementType>;
type UseRenderComponentProps<ElementType extends React.ElementType, State = {}, RenderFunctionProps = HTMLProps> = React.ComponentPropsWithRef<ElementType> & {
  /**
   * Allows you to replace the component's HTML element
   * with a different tag, or compose it with another component.
   *
   * Accepts a `ReactElement` or a function that returns the element to render.
   */
  render?: React.ReactElement | ComponentRenderFn<RenderFunctionProps, State> | undefined;
};
interface UseRenderParameters<State, RenderedElementType extends Element, Enabled extends boolean | undefined> {
  /**
   * The React element or a function that returns one to override the default element.
   */
  render?: UseRenderRenderProp<State> | undefined;
  /**
   * The ref to apply to the rendered element.
   */
  ref?: React.Ref<RenderedElementType> | React.Ref<RenderedElementType>[] | undefined;
  /**
   * The state of the component, passed as the second argument to the `render` callback.
   * State properties are automatically converted to data-* attributes.
   */
  state?: State | undefined;
  /**
   * Custom mapping for converting state properties to data-* attributes.
   * @example
   * { isActive: (value) => (value ? { 'data-is-active': '' } : null) }
   */
  stateAttributesMapping?: StateAttributesMapping<State> | undefined;
  /**
   * Props to be spread on the rendered element.
   * They are merged with the internal props of the component, so that event handlers
   * are merged, `className` strings and `style` properties are joined, while other external props overwrite the
   * internal ones.
   */
  props?: Record<string, unknown> | undefined;
  /**
   * If `false`, the hook will skip most of its internal logic and return `null`.
   * This is useful for rendering a component conditionally.
   * @default true
   */
  enabled?: Enabled | undefined;
  /**
   * The default tag name to use for the rendered element when `render` is not provided.
   * @default 'div'
   */
  defaultTagName?: keyof React.JSX.IntrinsicElements | undefined;
}
type UseRenderReturnValue<Enabled extends boolean | undefined> = Enabled extends false ? null : React.ReactElement;
interface UseRenderState {}
/**
 * Renders a Base UI element.
 *
 * @public
 */
declare function useRender<State extends Record<string, unknown>, RenderedElementType extends Element, Enabled extends boolean | undefined = undefined>(params: useRender.Parameters<State, RenderedElementType, Enabled>): useRender.ReturnValue<Enabled>;
declare namespace useRender {
  type State = UseRenderState;
  type RenderProp<TState = Record<string, unknown>> = UseRenderRenderProp<TState>;
  type ElementProps<ElementType extends React.ElementType> = UseRenderElementProps<ElementType>;
  type ComponentProps<ElementType extends React.ElementType, TState = {}, RenderFunctionProps = HTMLProps> = UseRenderComponentProps<ElementType, TState, RenderFunctionProps>;
  type Parameters<TState, RenderedElementType extends Element, Enabled extends boolean | undefined> = UseRenderParameters<TState, RenderedElementType, Enabled>;
  type ReturnValue<Enabled extends boolean | undefined> = UseRenderReturnValue<Enabled>;
}

interface PageLink {
    label: React.ReactNode;
    href: string;
    /** Marks the link to the page that is open. */
    current?: boolean;
}
interface PageProps extends Omit<useRender.ComponentProps<'main'>, 'title'> {
    /** The `h1`. */
    title: React.ReactNode;
    description?: React.ReactNode;
    /**
     * Links to the areas of the whole app, above everything else. `current` marks the area that the
     * page belongs to.
     */
    areas?: readonly PageLink[];
    /** Accessible name of the areas. Default "App". */
    areasLabel?: string;
    /** The pages above this one. */
    breadcrumbs?: readonly PageLink[];
    /** Links to the views of this page, shown like tabs. */
    navigation?: readonly PageLink[];
    /** Accessible name of the navigation. Default "Views". */
    navigationLabel?: string;
    /** Buttons beside the title. */
    actions?: React.ReactNode;
    width?: 'narrow' | 'default' | 'full';
    /** A plain click on a relative link inside. Call `event.preventDefault()` if you handle it. */
    onNavigate?: (href: string, event: React.MouseEvent<HTMLElement>) => void;
}
/** The frame of a screen: title, links to other pages, actions and content. */
declare function Page({ title, description, areas, areasLabel, breadcrumbs, navigation, navigationLabel, actions, width, onNavigate, onClick, className, children, render, ref, ...props }: PageProps): React.ReactElement<unknown, string | React.JSXElementConstructor<any>>;
interface PageSectionProps extends Omit<React.ComponentPropsWithRef<'section'>, 'title'> {
    /** The `h2`, which also names the region. */
    title: React.ReactNode;
    description?: React.ReactNode;
    /** Buttons beside the title. */
    actions?: React.ReactNode;
}
/**
 * A titled part of a page, in a panel of its own. An `EmptyState` right in it has no other frame. In
 * the theme webtui a short title stands in the top line of the frame.
 */
declare function PageSection({ title, description, actions, className, children, ...props }: PageSectionProps): react_jsx_runtime.JSX.Element;

interface ResourceFiltersProps<Item> extends React.ComponentPropsWithRef<'div'> {
    /** Names what is searched, such as "Plants". */
    label: string;
    /** All items, not only those that match. */
    items: readonly Item[];
    fields: readonly ResourceField<Item>[];
    view: ResourceView;
    onViewChange: (view: ResourceView, change: ResourceViewChange) => void;
    /** Default true. */
    search?: boolean;
    /** Shown after the filters. */
    children?: React.ReactNode;
}
/** Search and filters for a `ResourceView`. `ResourceList` includes them. */
declare function ResourceFilters<Item>({ label, items, fields, view, onViewChange, search, className, children, onFocus, onBlur, ...props }: ResourceFiltersProps<Item>): react_jsx_runtime.JSX.Element;

interface ResourceListProps<Item extends ResourceItem> extends LoadState, Omit<React.ComponentPropsWithRef<'div'>, 'children'> {
    /** Accessible name of the table, such as "Plants". The search uses it too. */
    label: string;
    items: readonly Item[];
    /**
     * The items belong to an earlier view, such as other filters. While `loading`, they are dimmed
     * after a moment, and this is announced.
     */
    outdated?: boolean;
    /** The columns. The first visible one is the title of the item. */
    fields: readonly ResourceField<Item>[];
    /** Makes the title a link. */
    itemHref?: (item: Item) => string;
    view?: ResourceView;
    defaultView?: ResourceView;
    onViewChange?: (view: ResourceView, change: ResourceViewChange) => void;
    /** The items are already searched, filtered and sorted, such as by a server. */
    manual?: boolean;
    /** Default true. */
    search?: boolean;
    /** Shown after the filters. */
    toolbar?: React.ReactNode;
    /** Shown when there are no items at all. */
    empty?: React.ReactNode;
}
/** A table of items that can be searched, filtered and sorted. */
declare function ResourceList<Item extends ResourceItem>({ label, items, outdated, fields, itemHref, view: controlledView, defaultView, onViewChange, manual, search, toolbar, loading, error, onRetry, empty, tabIndex, className, onFocus, onBlur, ...props }: ResourceListProps<Item>): react_jsx_runtime.JSX.Element;

/**
 * The items below an item. A list is all of them; an empty one or `undefined` is an item without
 * children. An object is for children that load when their item opens: it always has a button, and
 * without `items` they are not loaded yet.
 */
type ResourceTreeChildren<Item extends ResourceItem> = readonly Item[] | ({
    items?: readonly Item[];
} & LoadState) | undefined;
/** What the user has just opened or closed. */
interface ResourceTreeChange<Item extends ResourceItem> {
    item: Item;
    open: boolean;
}
interface ResourceTreeProps<Item extends ResourceItem> extends LoadState, Omit<React.ComponentPropsWithRef<'div'>, 'children'> {
    /** Accessible name of the outermost list, such as "Garden". */
    label: string;
    /** The outermost items. Each `id` is unique in the whole tree. */
    items: readonly Item[];
    /**
     * The items belong to an earlier view, such as other filters. While `loading`, they are dimmed
     * after a moment, and this is announced.
     */
    outdated?: boolean;
    /** The items below an item. Not called for items in a closed one. */
    itemChildren: (item: Item) => ResourceTreeChildren<Item>;
    /** The first visible one is the title of an item. The others follow it, unless they are empty. */
    fields: readonly ResourceField<Item>[];
    /** Makes the title a link. */
    itemHref?: (item: Item) => string;
    /** The ids of the open items. They can include items that are not there. */
    open?: readonly Item['id'][];
    defaultOpen?: readonly Item['id'][];
    /**
     * Called when the user opens or closes an item, such as to load what is in it. Not called for items
     * that are open at first or that the page opens: the page starts those loads itself.
     */
    onOpenChange?: (open: Item['id'][], change: ResourceTreeChange<Item>) => void;
    /** Shown when there are no items at all. */
    empty?: React.ReactNode;
}
/** Items in items, in lists that fold. */
declare function ResourceTree<Item extends ResourceItem>({ label, items, outdated, itemChildren, fields, itemHref, open: controlledOpen, defaultOpen, onOpenChange, loading, error, onRetry, empty, tabIndex, className, onFocus, onBlur, ...props }: ResourceTreeProps<Item>): react_jsx_runtime.JSX.Element;

type TimelineComment = {
    kind: 'comment';
    /** Unique among the entries of its kind in the same list, also as text. */
    id: string | number;
    /** The `id` gives the author a colour. */
    author?: {
        id: string;
        name: string;
    };
    time: Date;
    /**
     * The `id` of the element of the comment, for links to it. Unique in the whole page. The element
     * can then take the focus from a link or a script, but not with Tab.
     */
    elementId?: string;
    /** Makes the time a link, usually to the comment itself, such as `#note-1`. */
    href?: string;
    body: React.ReactNode;
    /** Buttons at the end of the header. */
    actions?: React.ReactNode;
    /**
     * Draws a ring around the comment, such as one that a link points to. The replies it is in open
     * when it becomes highlighted, and on each click on a link to its `href` or `elementId`.
     */
    highlighted?: boolean;
    /** Shown below the comment, with a button that folds them. They can have replies too. */
    replies?: readonly TimelineComment[];
    /** Hides the replies at first, unless one of them is highlighted. */
    defaultFolded?: boolean;
};
type TimelineEntry = TimelineComment | (Pick<TimelineComment, 'id' | 'author' | 'time'> & {
    kind: 'event';
    /** What happened. It follows the name of the author. */
    text: React.ReactNode;
    /** Shown below the text, such as the old and the new value. */
    details?: React.ReactNode;
});
type TimelineFold = {
    /** Shown at the start. */
    first: number;
    /** Shown at the end. */
    last: number;
};
interface TimelineProps extends LoadState, React.ComponentPropsWithRef<'div'> {
    /** Accessible name of the list, such as "Notes". */
    label: string;
    /** Shown in this order. */
    entries: readonly TimelineEntry[];
    /**
     * Hides the middle of a long list of entries behind a button, if that hides at least 3. What is
     * hidden is fixed when the list first shows: later entries are always visible. A `highlighted`
     * comment in the hidden part opens the list.
     */
    foldEntries?: TimelineFold;
    /** Does the same in every list of replies. */
    foldReplies?: TimelineFold;
    /** Shown when there are no entries, unless they are loading or failed. */
    empty?: React.ReactNode;
    /** Always shown below the entries, such as a form for a new comment. */
    children?: React.ReactNode;
}
/** Comments and events in one list. */
declare function Timeline({ label, entries, foldEntries, foldReplies, loading, error, onRetry, empty, tabIndex, className, children, onFocus, onBlur, ...props }: TimelineProps): react_jsx_runtime.JSX.Element;

type AvatarTone = 'neutral' | 'inverse' | IdentityTone;
declare const avatarVariants: (props?: ({
    tone?: 1 | 2 | "neutral" | "inverse" | 3 | 4 | 5 | 6 | 7 | 8 | null | undefined;
    size?: "sm" | "md" | null | undefined;
} & ClassProp) | undefined) => string;
interface AvatarProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
    /** Accessible name, e.g. the person's display name. Also the source of default initials. */
    label: string;
    /** Up to two characters shown in place of the derived initials. */
    initials?: string;
    /** Icon shown in place of initials. */
    icon?: React.ReactNode;
    tone?: AvatarTone;
    size?: 'sm' | 'md';
    /** Hide the avatar from assistive technology when a visible name sits next to it. */
    decorative?: boolean;
    ref?: React.Ref<HTMLSpanElement>;
}
/**
 * A square avatar showing initials or an icon, optionally filled with an identity tone.
 */
declare function Avatar({ label, initials, icon, tone, size, decorative, className, ref, ...props }: AvatarProps): react_jsx_runtime.JSX.Element;

declare const badgeVariants: (props?: ({
    variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "success" | "warning" | "info" | null | undefined;
} & ClassProp) | undefined) => string;
interface BadgeProps extends useRender.ComponentProps<'span'>, VariantProps<typeof badgeVariants> {
}
/** A small label, such as a status or a count. Pass `render` to make it a link. */
declare function Badge({ className, variant, render, ref, children, ...props }: BadgeProps): ReactElement<unknown, string | React.JSXElementConstructor<any>>;

interface ButtonState {
  /**
   * Whether the button should ignore user interaction.
   */
  disabled: boolean;
}
interface ButtonProps$1 extends NativeButtonProps, BaseUIComponentProps<'button', ButtonState> {
  /**
   * Whether the button should be focusable when disabled.
   * @default false
   */
  focusableWhenDisabled?: boolean | undefined;
}
/**
 * A button component that can be used to trigger actions.
 * Renders a `<button>` element.
 *
 * Documentation: [Base UI Button](https://base-ui.com/react/components/button)
 */
declare const Button$1: React.ForwardRefExoticComponent<Omit<ButtonProps$1, "ref"> & React.RefAttributes<HTMLElement>>;
declare namespace Button$1 {
  type State = ButtonState;
  type Props = ButtonProps$1;
}

declare const buttonVariants: (props?: ({
    variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link" | null | undefined;
    size?: "default" | "xs" | "sm" | "lg" | "icon" | "icon-xs" | "icon-sm" | "icon-lg" | null | undefined;
} & ClassProp) | undefined) => string;
type ButtonProps = React.ComponentPropsWithRef<typeof Button$1> & VariantProps<typeof buttonVariants>;
/**
 * A button component built on Base UI's Button primitive.
 *
 * Renders another element or component with Base UI's `render` prop. Set
 * `nativeButton={false}` when that is not a `<button>`.
 */
declare function Button({ className, variant, size, ...props }: ButtonProps): react_jsx_runtime.JSX.Element;

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/**
 * A box for content that belongs together. Its parts are all optional. In the theme webtui a short
 * title stands in the top line of the frame.
 */
declare function Card({ className, ref, ...props }: CardProps): react_jsx_runtime.JSX.Element;
interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/** The top of a `Card`, for `CardTitle`, `CardDescription` and `CardAction`. */
declare function CardHeader({ className, ref, ...props }: CardHeaderProps): react_jsx_runtime.JSX.Element;
interface CardTitleProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/** Goes in `CardHeader`. A `<div>`, so put a heading in it if the page needs one. */
declare function CardTitle({ className, ref, ...props }: CardTitleProps): react_jsx_runtime.JSX.Element;
interface CardDescriptionProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/** Goes in `CardHeader`, after the title, in muted text. */
declare function CardDescription({ className, ref, ...props }: CardDescriptionProps): react_jsx_runtime.JSX.Element;
interface CardActionProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/** Goes in `CardHeader`, for a button or menu at the end of it. */
declare function CardAction({ className, ref, ...props }: CardActionProps): react_jsx_runtime.JSX.Element;
interface CardContentProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/** The main part of a `Card`, after `CardHeader`. */
declare function CardContent({ className, ref, ...props }: CardContentProps): react_jsx_runtime.JSX.Element;
interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/** The end of a `Card`, such as for its buttons, in a row. */
declare function CardFooter({ className, ref, ...props }: CardFooterProps): react_jsx_runtime.JSX.Element;

interface FieldRootState {
  /**
   * Whether the component should ignore user interaction.
   */
  disabled: boolean;
  /**
   * Whether the field has been touched.
   */
  touched: boolean;
  /**
   * Whether the field value has changed from its initial value.
   */
  dirty: boolean;
  /**
   * Whether the field is valid.
   */
  valid: boolean | null;
  /**
   * Whether the field has a value.
   */
  filled: boolean;
  /**
   * Whether the field is focused.
   */
  focused: boolean;
}

interface CheckboxRootState extends FieldRootState {
  /**
   * Whether the checkbox is currently ticked.
   */
  checked: boolean;
  /**
   * Whether the component should ignore user interaction.
   */
  disabled: boolean;
  /**
   * Whether the user should be unable to tick or untick the checkbox.
   */
  readOnly: boolean;
  /**
   * Whether the user must tick the checkbox before submitting a form.
   */
  required: boolean;
  /**
   * Whether the checkbox is in a mixed state: neither ticked, nor unticked.
   */
  indeterminate: boolean;
}
interface CheckboxRootProps extends NonNativeButtonProps, Omit<BaseUIComponentProps<'span', CheckboxRootState>, 'onChange' | 'value'> {
  /**
   * The id of the input element.
   */
  id?: string | undefined;
  /**
   * Identifies the field when a form is submitted.
   * @default undefined
   */
  name?: string | undefined;
  /**
   * Identifies the form that owns the hidden input.
   * Useful when the checkbox is rendered outside the form.
   */
  form?: string | undefined;
  /**
   * Whether the checkbox is currently ticked.
   *
   * To render an uncontrolled checkbox, use the `defaultChecked` prop instead.
   * @default undefined
   */
  checked?: boolean | undefined;
  /**
   * Whether the checkbox is initially ticked.
   *
   * To render a controlled checkbox, use the `checked` prop instead.
   * @default false
   */
  defaultChecked?: boolean | undefined;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Event handler called when the checkbox is ticked or unticked.
   */
  onCheckedChange?: ((checked: boolean, eventDetails: CheckboxRootChangeEventDetails) => void) | undefined;
  /**
   * Whether the user should be unable to tick or untick the checkbox.
   * @default false
   */
  readOnly?: boolean | undefined;
  /**
   * Whether the user must tick the checkbox before submitting a form.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * Whether the checkbox is in a mixed state: neither ticked, nor unticked.
   * @default false
   */
  indeterminate?: boolean | undefined;
  /**
   * A ref to access the hidden `<input>` element.
   */
  inputRef?: React.Ref<HTMLInputElement> | undefined;
  /**
   * Whether the checkbox controls a group of child checkboxes.
   *
   * Must be used in a [Checkbox Group](https://base-ui.com/react/components/checkbox-group).
   * @default false
   */
  parent?: boolean | undefined;
  /**
   * The value submitted with the form when the checkbox is unchecked.
   * By default, unchecked checkboxes do not submit any value, matching native checkbox behavior.
   */
  uncheckedValue?: string | undefined;
  /**
   * The checkbox's value. Identifies it within a [Checkbox Group](https://base-ui.com/react/components/checkbox-group), falling back to `name` when omitted.
   * When submitting a form, a checked box submits `value`; with no `value`, it submits the native "on".
   */
  value?: string | undefined;
}
type CheckboxRootChangeEventReason = typeof none;
type CheckboxRootChangeEventDetails = BaseUIChangeEventDetails<CheckboxRoot.ChangeEventReason>;
/**
 * Represents the checkbox itself.
 * Renders a `<span>` element and a hidden `<input>` beside.
 *
 * Documentation: [Base UI Checkbox](https://base-ui.com/react/components/checkbox)
 */
declare const CheckboxRoot: React.ForwardRefExoticComponent<Omit<CheckboxRootProps, "ref"> & React.RefAttributes<HTMLElement>>;
declare namespace CheckboxRoot {
  type State = CheckboxRootState;
  type Props = CheckboxRootProps;
  type ChangeEventReason = CheckboxRootChangeEventReason;
  type ChangeEventDetails = CheckboxRootChangeEventDetails;
}

type TransitionStatus = 'starting' | 'ending' | 'idle' | undefined;

interface CheckboxProps extends React.ComponentPropsWithRef<typeof CheckboxRoot> {
}
/** A checkbox, which can also show a mixed state with `indeterminate`. */
declare function Checkbox({ className, checked: controlledChecked, defaultChecked, indeterminate, onCheckedChange, ...props }: CheckboxProps): react_jsx_runtime.JSX.Element;

interface ClampedContentProps extends React.HTMLAttributes<HTMLDivElement> {
    /** CSS length the content is clipped to while collapsed. */
    maxHeight?: string;
    /**
     * Clamp only when the natural height exceeds `maxHeight × threshold`, so a toggle never
     * hides just a few lines.
     */
    threshold?: number;
    expanded?: boolean;
    defaultExpanded?: boolean;
    onExpandedChange?: (expanded: boolean) => void;
    moreLabel?: React.ReactNode;
    lessLabel?: React.ReactNode;
    /** CSS colour of the strip over the cut at the bottom; match the surface behind the content. */
    fadeFrom?: string;
    ref?: React.Ref<HTMLDivElement>;
}
/**
 * Clips tall content to a maximum height with a dashed cut and a Show more / Show less toggle.
 * Content that only slightly exceeds the limit is shown in full.
 */
declare function ClampedContent({ maxHeight, threshold, expanded: expandedProp, defaultExpanded, onExpandedChange, moreLabel, lessLabel, fadeFrom, className, children, ref, ...props }: ClampedContentProps): react_jsx_runtime.JSX.Element;

interface UseCollapsibleRootReturnValue {
  defaultPanelId: React.HTMLAttributes<Element>['id'];
  /**
   * Whether the component should ignore user interaction.
   */
  disabled: boolean;
  handleTrigger: (event: React.MouseEvent | React.KeyboardEvent) => void;
  /**
   * Whether the collapsible panel is mounted for transition and hidden-state
   * purposes. This can be `false` while the element remains in the DOM when
   * `keepMounted` or `hiddenUntilFound` is enabled.
   */
  mounted: boolean;
  onOpenChange: (open: boolean, eventDetails: CollapsibleRoot.ChangeEventDetails) => void;
  /**
   * Whether the collapsible panel is currently open.
   */
  open: boolean;
  panelId: React.HTMLAttributes<Element>['id'];
  setMounted: (nextMounted: boolean) => void;
  setOpen: (open: boolean) => void;
  setPanelIdState: React.Dispatch<React.SetStateAction<string | null | undefined>>;
  state: CollapsibleRootState;
  transitionStatus: TransitionStatus;
}

interface CollapsibleRootState extends Pick<UseCollapsibleRootReturnValue, 'open' | 'disabled' | 'transitionStatus'> {}
interface CollapsibleRootProps extends BaseUIComponentProps<'div', CollapsibleRootState> {
  /**
   * Whether the collapsible panel is currently open.
   *
   * To render an uncontrolled collapsible, use the `defaultOpen` prop instead.
   */
  open?: boolean | undefined;
  /**
   * Whether the collapsible panel is initially open.
   *
   * To render a controlled collapsible, use the `open` prop instead.
   * @default false
   */
  defaultOpen?: boolean | undefined;
  /**
   * Event handler called when the panel is opened or closed.
   */
  onOpenChange?: ((open: boolean, eventDetails: CollapsibleRootChangeEventDetails) => void) | undefined;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
}
type CollapsibleRootChangeEventReason = typeof triggerPress | typeof none;
type CollapsibleRootChangeEventDetails = BaseUIChangeEventDetails<CollapsibleRootChangeEventReason>;
/**
 * Groups all parts of the collapsible.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Collapsible](https://base-ui.com/react/components/collapsible)
 */
declare const CollapsibleRoot: React.ForwardRefExoticComponent<Omit<CollapsibleRootProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace CollapsibleRoot {
  type State = CollapsibleRootState;
  type Props = CollapsibleRootProps;
  type ChangeEventReason = CollapsibleRootChangeEventReason;
  type ChangeEventDetails = CollapsibleRootChangeEventDetails;
}

interface CollapsibleTriggerState extends CollapsibleRootState {}
interface CollapsibleTriggerProps$1 extends NativeButtonProps, BaseUIComponentProps<'button', CollapsibleTriggerState> {}
/**
 * A button that opens and closes the collapsible panel.
 * Renders a `<button>` element.
 *
 * Documentation: [Base UI Collapsible](https://base-ui.com/react/components/collapsible)
 */
declare const CollapsibleTrigger$1: React.ForwardRefExoticComponent<Omit<CollapsibleTriggerProps$1, "ref"> & React.RefAttributes<HTMLButtonElement>>;
declare namespace CollapsibleTrigger$1 {
  type State = CollapsibleTriggerState;
  type Props = CollapsibleTriggerProps$1;
}

interface CollapsiblePanelState extends CollapsibleRootState {
  /**
   * The transition status of the component.
   */
  transitionStatus: TransitionStatus;
}
interface CollapsiblePanelProps extends BaseUIComponentProps<'div', CollapsiblePanelState> {
  /**
   * Allows the browser's built-in page search to find and expand the panel contents.
   *
   * Overrides the `keepMounted` prop and uses `hidden="until-found"`
   * to hide the element without removing it from the DOM.
   *
   * @default false
   */
  hiddenUntilFound?: boolean | undefined;
  /**
   * Whether to keep the element in the DOM while the panel is hidden.
   * This prop is ignored when `hiddenUntilFound` is used.
   * @default false
   */
  keepMounted?: boolean | undefined;
}
/**
 * A panel with the collapsible contents.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Collapsible](https://base-ui.com/react/components/collapsible)
 */
declare const CollapsiblePanel: React.ForwardRefExoticComponent<Omit<CollapsiblePanelProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace CollapsiblePanel {
  type State = CollapsiblePanelState;
  type Props = CollapsiblePanelProps;
}

interface CollapsibleProps extends React.ComponentPropsWithRef<typeof CollapsibleRoot> {
}
/** Content that opens and closes with a button. */
declare function Collapsible(props: CollapsibleProps): react_jsx_runtime.JSX.Element;
interface CollapsibleTriggerProps extends React.ComponentPropsWithRef<typeof CollapsibleTrigger$1> {
    /**
     * Whether there is a chevron. By default there is one, unless the trigger has an `<svg>` of your
     * own. Set it to `true` when that is decoration.
     */
    indicator?: boolean;
}
/**
 * Goes in `Collapsible`: the button that opens and closes it. A chevron after its content turns when
 * it opens. With an `<svg>` of your own in the trigger there is no chevron, unless you set `indicator`:
 * turn that icon instead, such as with `in-data-panel-open:rotate-180`. The content goes in the
 * trigger, not in the `render` element: children of that element would replace it and the chevron.
 */
declare function CollapsibleTrigger({ className, children, indicator, ...props }: CollapsibleTriggerProps): react_jsx_runtime.JSX.Element;
interface CollapsibleContentProps extends React.ComponentPropsWithRef<typeof CollapsiblePanel> {
}
/** Goes in `Collapsible`: what the button opens and closes. */
declare function CollapsibleContent({ className, ...props }: CollapsibleContentProps): react_jsx_runtime.JSX.Element;

interface Group<Item = any> {
  [key: string]: unknown;
  items: ReadonlyArray<Item>;
}

/**
 * An opaque collection created by `createItems()`.
 *
 * It carries the source item and derived value types so the root can infer the list item and
 * selection value types.
 *
 * Pass it directly to the root's `items` prop; it has no public members.
 */
declare class ComboboxItemCollection<in out Item, Value = Item> {
  private constructor();
  private readonly __itemCollectionBrand;
}

type InternalAriaComboboxProps<Value, Mode extends SelectionMode, Item = Value> = AriaComboboxProps<Value, Mode, Item> & {
  filterQuery?: string | undefined;
  /** Applies an inline completion for Autocomplete. */
  onInlineHighlight?: ((value: Value | undefined) => void) | undefined;
};
type SelectionMode = 'single' | 'multiple' | 'none';
type ComboboxItemValueType<ItemValue, Mode extends SelectionMode> = Mode extends 'multiple' ? ItemValue[] : ItemValue;
interface ComboboxRootProps$1<ItemValue, Item = ItemValue> {
  children?: React.ReactNode;
  /**
   * Identifies the field when a form is submitted.
   */
  name?: string | undefined;
  /**
   * Identifies the form that owns the internal input.
   * Useful when the combobox is rendered outside the form.
   */
  form?: string | undefined;
  /**
   * The id of the component.
   */
  id?: string | undefined;
  /**
   * Whether the user must choose a value before submitting a form.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * Whether the user should be unable to choose a different option from the popup.
   * @default false
   */
  readOnly?: boolean | undefined;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Whether the popup is initially open.
   *
   * To render a controlled popup, use the `open` prop instead.
   * @default false
   */
  defaultOpen?: boolean | undefined;
  /**
   * Whether the popup is currently open. Use when controlled.
   */
  open?: boolean | undefined;
  /**
   * Event handler called when the popup is opened or closed.
   */
  onOpenChange?: ((open: boolean, eventDetails: AriaCombobox.OpenChangeEventDetails) => void) | undefined;
  /**
   * Event handler called after any animations complete when the popup is opened or closed.
   */
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  /**
   * Whether the popup opens when clicking the input.
   * @default true
   */
  openOnInputClick?: boolean | undefined;
  /**
   * Whether the first matching item is highlighted automatically.
   * - `false`: do not highlight automatically.
   * - `true`: highlight after the user types and keep the highlight while the query changes.
   * - `'always'`: highlight the first item as soon as the list opens.
   * @default false
   */
  autoHighlight?: boolean | 'always' | undefined;
  /**
   * Whether the highlighted item should be preserved when the pointer leaves the list.
   * @default false
   */
  keepHighlight?: boolean | undefined;
  /**
   * Whether moving the pointer over items should highlight them.
   * Disabling this prop allows CSS `:hover` to be differentiated from the `:focus` (`data-highlighted`) state.
   * @default true
   */
  highlightItemOnHover?: boolean | undefined;
  /**
   * Whether to loop keyboard focus back to the input when the end of the list is reached while using the arrow keys. The first item can then be reached by pressing <kbd>ArrowDown</kbd> again from the input, or the last item can be reached by pressing <kbd>ArrowUp</kbd> from the input.
   * The input is always included in the focus loop per [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).
   * When disabled, focus does not move when on the last element and the user presses <kbd>ArrowDown</kbd>, or when on the first element and the user presses <kbd>ArrowUp</kbd>.
   * @default true
   */
  loopFocus?: boolean | undefined;
  /**
   * The input value of the combobox. Use when controlled.
   */
  inputValue?: React.ComponentProps<'input'>['value'] | undefined;
  /**
   * Callback fired when the input value of the combobox changes.
   */
  onInputValueChange?: ((value: string, eventDetails: AriaCombobox.ChangeEventDetails) => void) | undefined;
  /**
   * The uncontrolled input value when initially rendered.
   *
   * To render a controlled input, use the `inputValue` prop instead.
   */
  defaultInputValue?: React.ComponentProps<'input'>['defaultValue'] | undefined;
  /**
   * A ref to imperative actions.
   * - `unmount`: Ends the closing phase of the combobox after an externally controlled closing animation finishes.
   * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the combobox completes closing on its own.
   * Whether it leaves the DOM is decided by `keepMounted` on the portal.
   * - `close`: Closes the combobox imperatively when called.
   */
  actionsRef?: React.RefObject<AriaCombobox.Actions | null> | undefined;
  /**
   * Callback fired when an item is highlighted or unhighlighted.
   * Receives the highlighted item value (or `undefined` if no item is highlighted) and event details with a `reason` property describing why the highlight changed.
   * The `reason` can be:
   * - `'keyboard'`: the highlight changed due to keyboard navigation.
   * - `'pointer'`: the highlight changed due to pointer hovering. The event may be a `MouseEvent`
   *   rather than a `PointerEvent`.
   * - `'none'`: the highlight changed for another reason, such as typing, `autoHighlight`, the
   *   item list changing, or the popup opening or closing.
   */
  onItemHighlighted?: ((itemValue: ItemValue | undefined, eventDetails: AriaCombobox.HighlightEventDetails) => void) | undefined;
  /**
   * A ref to the hidden input element.
   */
  inputRef?: React.Ref<HTMLInputElement> | undefined;
  /**
   * Whether list items are presented in a grid layout.
   * When enabled, arrow keys navigate across rows and columns inferred from DOM rows.
   * @default false
   */
  grid?: boolean | undefined;
  /**
   * The items to be displayed in the list.
   * Can be a flat array of items, an array of groups with items, or a collection created by
   * the `createItems()` function, which derives each item's selection value and label.
   * Nullish entries are not supported: remove them from the data before passing it.
   */
  items?: readonly any[] | readonly Group<any>[] | ComboboxItemCollection<Item, ItemValue> | undefined;
  /**
   * Filtered items to display in the list.
   * When provided, the list uses these items instead of filtering the `items` prop internally.
   * When `items` is also provided, this array must preserve its flat or grouped structure.
   * With a `createItems()` collection, pass source items rather than derived values.
   * Nullish entries are not supported, as in `items`.
   * Use when you want to control filtering logic externally with the `useFilter()` hook.
   */
  filteredItems?: readonly Item[] | readonly Group<Item>[] | undefined;
  /**
   * Filter function used to match items vs input query.
   * Receives the source item, which is the derived value's item when `items` is a `createItems()`
   * collection, and the item itself otherwise.
   */
  filter?: null | ((item: Item, query: string, itemToString?: (item: Item) => string) => boolean) | undefined;
  /**
   * When the item values are objects (`<Combobox.Item value={object}>`), this function converts the object value to a string representation for display in the input.
   * If the shape of the object is `{ value, label }`, the label will be used automatically without needing to specify this prop.
   * With a `createItems()` collection, this receives the derived value, and the collection's
   * `getLabel` takes precedence for values it can resolve.
   */
  itemToStringLabel?: ((itemValue: ItemValue) => string) | undefined;
  /**
   * When the item values are objects (`<Combobox.Item value={object}>`), this function converts the object value to a string representation for form submission.
   * If the shape of the object is `{ value, label }`, the value will be used automatically without needing to specify this prop.
   * With a `createItems()` collection, this receives the derived value.
   */
  itemToStringValue?: ((itemValue: ItemValue) => string) | undefined;
  /**
   * Custom comparison logic used to determine if a combobox item value matches the current selected value. Useful when item values are objects without matching referentially.
   * With a `createItems()` collection, both arguments are derived values.
   * Defaults to `Object.is` comparison.
   */
  isItemEqualToValue?: ((itemValue: ItemValue, value: ItemValue) => boolean) | undefined;
  /**
   * Whether the items are being externally virtualized.
   * @default false
   */
  virtualized?: boolean | undefined;
  /**
   * Whether the list is rendered inline without using the component's own popup.
   *
   * Specify `open` unconditionally in conjunction with this prop so the list is considered
   * visible: `<Combobox.Root inline open>`
   *
   * In a `Combobox.Root` > `Dialog.Root` composition, bind the Combobox's `open` and
   * `onOpenChange` props to the `Dialog`'s `open` and `onOpenChange` state instead so the
   * component resets its transient state (filter query, highlighted item, and input value) when
   * the dialog closes.
   * @default false
   */
  inline?: boolean | undefined;
  /**
   * Determines if the popup enters a modal state when open.
   * - `true`: user interaction is limited to the popup: document page scroll is locked and pointer interactions on outside elements are disabled.
   * - `false`: user interaction with the rest of the document is allowed.
   *
   * On touch devices, a `true` modal blocks outside taps but leaves the page scrollable unless the popup spans nearly the full viewport width, matching native iOS behavior.
   * @default false
   */
  modal?: boolean | undefined;
  /**
   * The maximum number of items to display in the list.
   * @default -1
   */
  limit?: number | undefined;
  /**
   * Controls how the component behaves with respect to list filtering and inline autocompletion.
   * - `list` (default): items are dynamically filtered based on the input value. The input value does not change based on the active item.
   * - `both`: items are dynamically filtered based on the input value, which will temporarily change based on the active item (inline autocompletion).
   * - `inline`: items are static (not filtered), and the input value will temporarily change based on the active item (inline autocompletion).
   * - `none`: items are static (not filtered), and the input value will not change based on the active item.
   * @default 'list'
   */
  autoComplete?: 'list' | 'both' | 'inline' | 'none' | undefined;
  /**
   * Provides a hint to the browser for autofill on the hidden input element.
   * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete
   */
  formAutoComplete?: string | undefined;
  /**
   * The locale to use for string comparison.
   * Defaults to the user's runtime locale.
   */
  locale?: Intl.LocalesArgument | undefined;
  /**
   * Whether clicking an item should submit the owning form.
   * @default false
   */
  submitOnItemClick?: boolean | undefined;
  /**
   * INTERNAL: When `selectionMode` is `none`, controls whether selecting an item fills the input.
   */
  fillInputOnItemPress?: boolean | undefined;
}
interface AriaComboboxState {}
type AriaComboboxProps<Value, Mode extends SelectionMode = 'none', Item = Value> = ComboboxRootProps$1<Value, Item> & {
  /**
   * How the combobox should remember the selected value.
   * - `single`: Remembers the last selected value.
   * - `multiple`: Remember all selected values.
   * - `none`: Do not remember the selected value.
   */
  selectionMode: Mode;
  /**
   * The selected value of the combobox. Use when controlled.
   */
  selectedValue?: ComboboxItemValueType<Value, Mode> | undefined;
  /**
   * The uncontrolled selected value of the combobox when it's initially rendered.
   *
   * To render a controlled combobox, use the `selectedValue` prop instead.
   */
  defaultSelectedValue?: ComboboxItemValueType<Value, Mode> | null | undefined;
  /**
   * Callback fired when the selected value of the combobox changes.
   */
  onSelectedValueChange?: ((value: ComboboxItemValueType<Value, Mode>, eventDetails: AriaCombobox.ChangeEventDetails) => void) | undefined;
};
declare function AriaCombobox<Value, Mode extends SelectionMode = 'none', Item = Value>(props: Omit<InternalAriaComboboxProps<Value, Mode, Item>, 'items'> & {
  items?: readonly any[] | ComboboxItemCollection<Item, any> | undefined;
}): React.JSX.Element;
declare namespace AriaCombobox {
  type Props<Value, Mode extends SelectionMode = 'none', Item = Value> = AriaComboboxProps<Value, Mode, Item>;
  type State = AriaComboboxState;
  interface Actions {
    unmount: () => void;
    close: () => void;
  }
  type HighlightEventReason = typeof keyboard | typeof pointer | typeof none;
  type HighlightEventDetails = BaseUIHighlightEventDetails<HighlightEventReason, {
    index: number;
  }>;
  type ChangeEventReason = typeof triggerPress | typeof inputPress | typeof outsidePress | typeof itemPress | typeof closePress | typeof escapeKey | typeof listNavigation | typeof focusOut | typeof inputChange | typeof inputClear | typeof clearPress | typeof chipRemovePress | typeof cancelOpen | typeof imperativeAction | typeof none;
  type OpenChangeEventDetails = ChangeEventDetails & {
    /** Prevents the popup from unmounting until the `unmount` action is called. */
    preventUnmountOnClose: () => void;
  };
  type ChangeEventDetails = BaseUIChangeEventDetails<ChangeEventReason> & {
    /**
     * When `reason` is `input-clear` in multiple mode, indicates whether an item press caused the
     * clear. Automatic cleanup clears omit this property.
     */
    isItemPress?: boolean | undefined;
  };
}

type ModeFromMultiple<Multiple extends boolean | undefined> = Multiple extends true ? 'multiple' : 'single';
type ComboboxInputValue<Value, Multiple extends boolean | undefined> = Multiple extends true ? readonly Value[] : Value;
type ComboboxOutputValue<Value, Multiple extends boolean | undefined> = Multiple extends true ? Value[] : Value;
type ComboboxRootProps<Value, Multiple extends boolean | undefined = false, Item = Value> = Omit<AriaCombobox.Props<Value, ModeFromMultiple<Multiple>, Item>, 'fillInputOnItemPress' | 'autoComplete' | 'formAutoComplete' | 'submitOnItemClick' | 'autoHighlight' | 'keepHighlight' | 'highlightItemOnHover' | 'itemToStringLabel' | 'itemToStringValue' | 'isItemEqualToValue' | 'selectionMode' | 'defaultSelectedValue' | 'selectedValue' | 'onSelectedValueChange' | 'actionsRef' | 'onOpenChange' | 'onInputValueChange' | 'onItemHighlighted'> & {
  /**
   * Whether multiple items can be selected.
   * @default false
   */
  multiple?: Multiple | undefined;
  /**
   * Provides a hint to the browser for autofill.
   * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete
   */
  autoComplete?: string | undefined;
  /**
   * Whether the first matching item is highlighted automatically while filtering.
   * @default false
   */
  autoHighlight?: boolean | undefined;
  /**
   * Whether moving the pointer over items should highlight them.
   * Disabling this prop allows CSS `:hover` to be differentiated from the `:focus` (`data-highlighted`) state.
   * @default true
   */
  highlightItemOnHover?: boolean | undefined;
  /**
   * When the item values are objects (`<Combobox.Item value={object}>`), this function converts the object value to a string representation for display in the input.
   * If the shape of the object is `{ value, label }`, the label will be used automatically without needing to specify this prop.
   * With a `createItems()` collection, this receives the derived value, and the collection's
   * `getLabel` takes precedence for values it can resolve.
   */
  itemToStringLabel?: ((itemValue: Value) => string) | undefined;
  /**
   * When the item values are objects (`<Combobox.Item value={object}>`), this function converts the object value to a string representation for form submission.
   * If the shape of the object is `{ value, label }`, the value will be used automatically without needing to specify this prop.
   * With a `createItems()` collection, this receives the derived value.
   */
  itemToStringValue?: ((itemValue: Value) => string) | undefined;
  /**
   * Custom comparison logic used to determine if a combobox item value matches the current selected value. Useful when item values are objects without matching referentially.
   * With a `createItems()` collection, both arguments are derived values.
   * Defaults to `Object.is` comparison.
   */
  isItemEqualToValue?: ((itemValue: Value, value: Value) => boolean) | undefined;
  /**
   * The uncontrolled selected value of the combobox when it's initially rendered.
   *
   * To render a controlled combobox, use the `value` prop instead.
   */
  defaultValue?: ComboboxInputValue<Value, Multiple> | null | undefined;
  /**
   * A ref to imperative actions.
   * - `unmount`: Ends the closing phase of the combobox after an externally controlled closing animation finishes.
   * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the combobox completes closing on its own.
   * Whether it leaves the DOM is decided by `keepMounted` on the portal.
   * - `close`: Closes the combobox imperatively when called.
   */
  actionsRef?: React.RefObject<ComboboxRoot.Actions | null> | undefined;
  /**
   * Event handler called when the popup is opened or closed.
   */
  onOpenChange?: ((open: boolean, eventDetails: ComboboxRoot.OpenChangeEventDetails) => void) | undefined;
  /**
   * Event handler called when the input value changes.
   */
  onInputValueChange?: ((inputValue: string, eventDetails: ComboboxRoot.ChangeEventDetails) => void) | undefined;
  /**
   * Callback fired when an item is highlighted or unhighlighted.
   * Receives the highlighted item value (or `undefined` if no item is highlighted) and event details with a `reason` property describing why the highlight changed.
   * The `reason` can be:
   * - `'keyboard'`: the highlight changed due to keyboard navigation.
   * - `'pointer'`: the highlight changed due to pointer hovering. The event may be a `MouseEvent`
   *   rather than a `PointerEvent`.
   * - `'none'`: the highlight changed for another reason, such as typing, `autoHighlight`, the
   *   item list changing, or the popup opening or closing.
   */
  onItemHighlighted?: ((highlightedValue: Value | undefined, eventDetails: ComboboxRoot.HighlightEventDetails) => void) | undefined;
  /**
   * The selected value of the combobox. Use when controlled.
   */
  value?: ComboboxInputValue<Value, Multiple> | null | undefined;
  /**
   * Event handler called when the selected value of the combobox changes.
   */
  onValueChange?: ((value: ComboboxOutputValue<Value, Multiple> | (Multiple extends true ? never : null), eventDetails: ComboboxRoot.ChangeEventDetails) => void) | undefined;
};
interface ComboboxRootState extends AriaComboboxState {}
type ComboboxRootActions = AriaCombobox.Actions;
type ComboboxRootOpenChangeEventDetails = AriaCombobox.OpenChangeEventDetails;
type ComboboxRootChangeEventReason = AriaCombobox.ChangeEventReason;
type ComboboxRootChangeEventDetails = AriaCombobox.ChangeEventDetails;
type ComboboxRootHighlightEventReason = AriaCombobox.HighlightEventReason;
type ComboboxRootHighlightEventDetails = AriaCombobox.HighlightEventDetails;
/**
 * Groups all parts of the combobox.
 * Doesn't render its own HTML element.
 *
 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
 */
declare function ComboboxRoot<Value, Multiple extends boolean | undefined = false, Item = Value>(props: ComboboxRoot.Props<Value, Multiple, Item>): React.JSX.Element;
declare namespace ComboboxRoot {
  type Props<Value, Multiple extends boolean | undefined = false, Item = Value> = ComboboxRootProps<Value, Multiple, Item>;
  type State = ComboboxRootState;
  type Actions = ComboboxRootActions;
  type ChangeEventReason = ComboboxRootChangeEventReason;
  type ChangeEventDetails = ComboboxRootChangeEventDetails;
  type OpenChangeEventDetails = ComboboxRootOpenChangeEventDetails;
  type HighlightEventReason = ComboboxRootHighlightEventReason;
  type HighlightEventDetails = ComboboxRootHighlightEventDetails;
}

declare type AlignedPlacement = `${Side$1}-${Alignment}`;

declare type Alignment = 'start' | 'end';

declare type Axis = 'x' | 'y';

declare type ClientRectObject = Prettify<Rect & SideObject>;

declare type Coords = {
    [key in Axis]: number;
};

declare type Dimensions = {
    [key in Length]: number;
};

declare type Length = 'width' | 'height';

declare type Placement = Prettify<Side$1 | AlignedPlacement>;

declare type Prettify<T> = {
    [K in keyof T]: T[K];
} & {};

declare type Rect = Prettify<Coords & Dimensions>;

declare type Side$1 = 'top' | 'right' | 'bottom' | 'left';

declare type SideObject = {
    [key in Side$1]: number;
};

/**
 * Custom positioning reference element.
 * @see https://floating-ui.com/docs/virtual-elements
 */
declare interface VirtualElement {
    getBoundingClientRect(): ClientRectObject;
    getClientRects?: (() => Array<ClientRectObject> | DOMRectList) | undefined;
    contextElement?: Element | undefined;
}

/**
 * An event emitter whose events and payloads are listed in `EventMap`.
 */
interface EventEmitter<EventMap extends object> {
  emit<Name extends keyof EventMap & string>(event: Name, data: EventMap[Name]): void;
  on<Name extends keyof EventMap & string>(event: Name, handler: (data: EventMap[Name]) => void): void;
  off<Name extends keyof EventMap & string>(event: Name, handler: (data: EventMap[Name]) => void): void;
}

/**
 * The events shared by the popups of one popup tree.
 */
interface PopupTreeEventMap {
  /**
   * A node opened on hover closed after the pointer left it, so its ancestors can close too.
   */
  nodeHoverClose: MouseEvent;
}
type PopupTreeEvents = EventEmitter<PopupTreeEventMap>;
/**
 * What a popup tree member shares with the other members about its interactions.
 */
type PopupNodeInteraction = Pick<PopupInteractionContext, 'orientation' | 'escapeKeyBubbles' | 'outsidePressBubbles'>;
/**
 * What a popup tree member publishes about itself for the other members: whether it is open, its
 * elements, and the interaction fields the other members read. The node holds the member's
 * positioning context, written in a layout effect after the member renders, so a node the member
 * no longer updates keeps the last `open` and `elements`. The interaction fields are read from the
 * member's interaction store, which its interaction hooks update in place.
 */
interface PopupNodeSnapshot {
  open: boolean;
  elements: Pick<ExtendedElements, 'floating' | 'domReference'>;
  rootStore: {
    context: PopupNodeInteraction;
  };
}
interface PopupNodeType {
  id: string | undefined;
  parentId: string | null;
  context?: PopupNodeSnapshot | undefined;
}
/**
 * Keeps the nodes of one popup tree, answers queries about them, and carries the tree's events.
 * `PopupTree` provides it to the popups rendered inside it.
 */
declare class PopupTreeRegistry {
  /**
   * Every node registered in the tree, including members whose parent is in another family's tree.
   * Only `addNode` and `removeNode` change it.
   */
  readonly nodes: Array<PopupNodeType>;
  readonly events: PopupTreeEvents;
  addNode(node: PopupNodeType): void;
  removeNode(node: PopupNodeType): void;
  /**
   * Returns the node with the given id.
   */
  getNode(id: string | null | undefined): PopupNodeType | undefined;
  /**
   * Returns the descendants of a node, in tree order. With `onlyOpen`, closed descendants are left
   * out, but their own descendants are still searched.
   */
  descendants(id: string | undefined, onlyOpen?: boolean): Array<PopupNodeType>;
  /**
   * Returns the ancestors of a node, nearest first.
   */
  ancestors(id: string | undefined): PopupNodeType[];
  /**
   * Whether an open descendant of a node keeps the dismissal its `bubbleKey` names from bubbling up
   * to it.
   */
  hasBlockingChild(id: string | undefined, bubbleKey: 'escapeKeyBubbles' | 'outsidePressBubbles'): boolean;
  /**
   * Whether the popup of a descendant of a node contains the target.
   * @param includeClosed Whether closed descendants count too. Only open ones do by default.
   * @param includeTriggers Whether a descendant's trigger counts as well as its popup.
   */
  descendantContains(id: string | undefined, target: Element | null | undefined, includeClosed?: boolean, includeTriggers?: boolean): boolean;
}

/**
 * Data structure to keep track of popup trigger elements by their IDs.
 *
 * Element lookups iterate the id map rather than maintaining a parallel Set. Registration is O(1),
 * while `hasElement` and `hasMatchingElement` are linear in the number of triggers.
 */
declare class PopupTriggerMap {
  private idMap;
  /**
   * Adds a trigger element with the given ID.
   *
   * Note: The provided element is assumed to not be registered under multiple IDs.
   */
  add(id: string, element: Element): void;
  /**
   * Removes the trigger element with the given ID.
   */
  delete(id: string): void;
  /**
   * Whether the given element is registered as a trigger.
   */
  hasElement(element: Element): boolean;
  /**
   * Whether there is a registered trigger element matching the given predicate.
   */
  hasMatchingElement(predicate: (el: Element) => boolean): boolean;
  /**
   * Returns the trigger element associated with the given ID, or undefined if no such element exists.
   */
  getById(id: string): Element | undefined;
  /**
   * Returns an iterable of all registered trigger entries, where each entry is a tuple of [id, element].
   */
  entries(): IterableIterator<[string, Element]>;
  /**
   * Returns an iterable of all registered trigger elements.
   */
  elements(): IterableIterator<Element>;
  /**
   * Returns the number of registered trigger elements.
   */
  get size(): number;
}

type NarrowedElement<T> = T extends Element ? T : Element;
interface ExtendedElements {
  reference: ReferenceType | null;
  floating: HTMLElement | null;
  domReference: NarrowedElement<ReferenceType> | null;
}
/**
 * The events of one popup's interaction hooks.
 */
interface PopupEventMap {
  /**
   * An accepted open change, emitted by `dispatchOpenChange`.
   */
  openChange: FloatingUIOpenChangeDetails;
  /**
   * A close request dropped because the popup was already closed, emitted by the popup store so a
   * pending hover open is cancelled.
   */
  droppedClose: undefined;
}
type PopupEvents = EventEmitter<PopupEventMap>;
/**
 * What `useFloating()` publishes about a positioned popup for the interaction hooks: its placement
 * and elements. Written in a layout effect after every render.
 */
interface FloatingPositioningData {
  placement: Placement;
  elements: ExtendedElements;
  refs: {
    floating: React.RefObject<HTMLElement | null>;
  };
}
/**
 * Reads the interaction state of a popup by key.
 */
interface PopupInteractionReader {
  (key: 'open'): boolean;
  (key: 'transitionStatus'): TransitionStatus | undefined;
  /**
   * The active trigger's element. Popup stores keep it after the popup unmounts;
   * `FloatingRootStore` clears it while the popup isn't mounted.
   */
  (key: 'anchorElement'): Element | null;
  /**
   * The anchor the interaction hooks see: the anchor override, such as the cursor position from
   * `useClientPoint`, or else the owner's anchor (usually the active trigger). A Positioner's
   * `anchor` prop isn't included; positioning applies it on its own.
   */
  (key: 'anchor'): ReferenceType | null;
  /**
   * The popup's positioner element, or the popup itself when it has no positioner.
   */
  (key: 'positionerElement'): HTMLElement | null;
  /**
   * The popup's id unless its element sets one.
   */
  (key: 'defaultPopupId'): string | undefined;
  /**
   * The popup tree the popup belongs to or reads, if any.
   */
  (key: 'popupTree'): PopupTreeRegistry | null;
  /**
   * The id of the popup's own node in its popup tree. Only tree members have one.
   */
  (key: 'popupNodeId'): string | undefined;
  /**
   * The id of the node the popup is nested in, if any.
   */
  (key: 'popupParentNodeId'): string | null;
}
/**
 * Non-reactive values shared by the interaction hooks of one popup.
 * The inert stores that detached triggers use before a Root attaches freeze their context, so
 * code that can run against them only reads these fields.
 */
interface PopupInteractionContext {
  readonly events: PopupEvents;
  readonly triggerElements: PopupTriggerMap;
  /**
   * The event that opened the popup. Written by `dispatchOpenChange`; NavigationMenu clears it.
   */
  openEvent?: Event | undefined;
  /**
   * The popup's positioning. Written by `useFloating()`.
   */
  positioning?: FloatingPositioningData | undefined;
  /**
   * The popup's list navigation orientation, which nested lists read from their parent. Written by
   * `useListNavigation`.
   */
  orientation?: 'vertical' | 'horizontal' | 'both' | undefined;
  /**
   * Whether the current event passed through the popup's React tree, such as from a portaled
   * child, so native listeners that see it as outside ignore it. Set by `useDismiss` and the focus
   * manager, and cleared on the next tick.
   */
  insideReactTree?: boolean | undefined;
  /**
   * Whether an Escape key press bubbles to the parent popup. Written by `useDismiss` and never
   * cleared.
   */
  escapeKeyBubbles?: boolean | undefined;
  /**
   * Whether an outside press bubbles to the parent popup. Written by `useDismiss` and never
   * cleared.
   */
  outsidePressBubbles?: boolean | undefined;
}
/**
 * The store that interaction hooks, the focus manager and positioning read and write.
 * Popup stores implement it directly. Navigation Menu and Toast, which keep their open state
 * outside a store, use `FloatingRootStore`.
 */
interface PopupInteractionStore {
  select: PopupInteractionReader;
  useState: PopupInteractionReader;
  set(key: 'anchorOverride', value: ReferenceType | null): void;
  set(key: 'anchorElement', value: Element | null): void;
  setOpen(open: boolean, eventDetails: BaseUIChangeEventDetails<string>): void;
  readonly context: PopupInteractionContext;
}
type ReferenceType = Element | VirtualElement;

type Listener<T> = (state: T) => void;
/**
 * A data store implementation that allows subscribing to state changes and updating the state.
 * It uses an observer pattern to notify subscribers when the state changes.
 */
declare class Store<State> {
  /**
   * Creates a store with the given initial state, constructing the class it is called on.
   * Calling it on a generic base class (e.g. `ReactStore.create(...)`) constructs that
   * class but degrades the inferred instance type to `Store`; use `new` there instead.
   */
  static create<T, This extends Store<T>>(this: new (state: T) => This, state: T): This;
  /**
   * The current state of the store.
   * This property is updated immediately when the state changes as a result of calling {@link setState}, {@link update}, or {@link set}.
   * To subscribe to state changes, use the {@link useState} method. The value returned by {@link useState} is updated after the component renders (similarly to React's useState).
   * The values can be used directly (to avoid subscribing to the store) in effects or event handlers.
   *
   * Do not modify properties in state directly. Instead, use the provided methods to ensure proper state management and listener notification.
   */
  state: State;
  private listeners;
  private updateTick;
  constructor(state: State);
  /**
   * Registers a listener that will be called whenever the store's state changes.
   *
   * @param fn The listener function to be called on state changes.
   * @returns A function to unsubscribe the listener.
   */
  subscribe: (fn: Listener<State>) => () => void;
  /**
   * Returns the current state of the store.
   */
  getSnapshot: () => State;
  /**
   * Updates the entire store's state and notifies all registered listeners.
   *
   * @param newState The new state to set for the store.
   */
  setState(newState: State): void;
  /**
   * Merges the provided changes into the current state and notifies listeners if there are changes.
   * Each value must match its state key. Pass an exact known subset rather than a broad
   * `Partial<State>`, which may contain `undefined` for required state fields.
   *
   * @param changes An object containing the changes to apply to the current state.
   */
  update<const Key extends keyof State>(changes: Pick<State, Key>): void;
  /**
   * Sets a specific key in the store's state to a new value and notifies listeners if the value has changed.
   *
   * @param key The key in the store's state to update.
   * @param value The new value to set for the specified key.
   */
  set<Key extends keyof State>(key: Key, value: State[Key]): void;
  /**
   * Gives the state a new reference and updates all registered listeners.
   */
  notifyAll(): void;
  use<F extends (...args: any) => any>(selector: F, ...args: SelectorArgs$1<F>): ReturnType<F>;
}
type SelectorArgs$1<Selector> = Selector extends ((...params: infer Params) => any) ? Tail$1<Params> : never;
type Tail$1<T extends readonly any[]> = T extends readonly [any, ...infer Rest] ? Rest : [];

/**
 * A Store that supports controlled state keys, non-reactive values and provides utility methods for React.
 */
declare class ReactStore<State extends object, Context = Record<string, never>, Selectors extends Record<string, SelectorFunction<State>> = Record<string, never>> extends Store<State> {
  /**
   * Creates a new ReactStore instance.
   *
   * @param state Initial state of the store.
   * @param context Non-reactive context values.
   * @param selectors Optional selectors for use with `useState`.
   */
  constructor(state: State, context?: Context, selectors?: Selectors);
  /**
   * Non-reactive values such as refs, callbacks, etc.
   */
  readonly context: Context;
  private selectors;
  /**
   * Synchronizes a single external value into the store.
   *
   * Note that the while the value in `state` is updated immediately, the value returned
   * by `useState` is updated before the next render (similarly to React's `useState`).
   */
  useSyncedValue<Key extends keyof State>(key: Key, value: State[Key]): void;
  /**
   * Synchronizes a single external value into the store and
   * cleans it up (sets to `undefined`) on unmount.
   *
   * Note that the while the value in `state` is updated immediately, the value returned
   * by `useState` is updated before the next render (similarly to React's `useState`).
   */
  useSyncedValueWithCleanup<Key extends KeysAllowingUndefined<State>>(key: Key, value: State[Key]): void;
  /**
   * Synchronizes multiple external values into the store.
   * Each value must match its state key. Pass an exact known subset rather than a broad
   * `Partial<State>`, which may contain `undefined` for required state fields.
   *
   * Note that the while the values in `state` are updated immediately, the values returned
   * by `useState` are updated before the next render (similarly to React's `useState`).
   *
   * @param statePart An exact subset of state fields to synchronize. Unknown keys are not accepted.
   */
  useSyncedValues<const Key extends keyof State>(statePart: Pick<State, Key>): void;
  /**
   * Registers a controllable prop pair (`controlled`, `defaultValue`) for a specific key. If `controlled`
   * is non-undefined, the store's state at `key` is updated to match `controlled`.
   */
  useControlledProp<Key extends keyof State>(key: Key, controlled: State[Key] | undefined): void;
  /** Gets the current value from the store using a selector with the provided key.
   *
   * @param key Key of the selector to use.
   */
  select<Key extends keyof Selectors>(key: Key, ...args: SelectorArgs<Selectors[Key]>): ReturnType<Selectors[Key]>;
  /**
   * Returns a value from the store's state using a selector function.
   * Used to subscribe to specific parts of the state.
   * This methods causes a rerender whenever the selected state changes.
   *
   * @param key Key of the selector to use.
   */
  useState<Key extends keyof Selectors>(key: Key, ...args: SelectorArgs<Selectors[Key]>): ReturnType<Selectors[Key]>;
  /**
   * Wraps a function with `useStableCallback` to ensure it has a stable reference
   * and assigns it to the context.
   *
   * @param key Key of the event callback. Must be a function in the context.
   * @param fn Function to assign.
   */
  useContextCallback<Key extends ContextFunctionKeys<Context>>(key: Key, fn: ContextFunction<Context, Key> | undefined): void;
  /**
   * Returns a stable setter function for a specific key in the store's state.
   * It's commonly used to pass as a ref callback to React elements.
   *
   * @param key Key of the state to set.
   */
  useStateSetter<const Key extends keyof State>(key: Key): (value: State[Key]) => void;
  /**
   * Observes changes derived from the store's selectors and calls the listener when the selected value changes.
   *
   * @param key Key of the selector to observe.
   * @param listener Listener function called when the selector result changes.
   */
  observe<Key extends keyof Selectors>(selector: Key, listener: (newValue: ReturnType<Selectors[Key]>, oldValue: ReturnType<Selectors[Key]>, store: this) => void): () => void;
  observe<Selector extends ObserveSelector<State>>(selector: Selector, listener: (newValue: ReturnType<Selector>, oldValue: ReturnType<Selector>, store: this) => void): () => void;
}
type MaybeCallable = (...args: any[]) => any;
type ContextFunctionKeys<Context> = { [Key in keyof Context]-?: Extract<Context[Key], MaybeCallable> extends never ? never : Key }[keyof Context];
type ContextFunction<Context, Key extends keyof Context> = Extract<Context[Key], MaybeCallable>;
type KeysAllowingUndefined<State> = { [Key in keyof State]-?: undefined extends State[Key] ? Key : never }[keyof State];
type ObserveSelector<State> = (state: State) => any;
type SelectorFunction<State> = (state: State, ...args: any[]) => any;
type Tail<T extends readonly any[]> = T extends readonly [any, ...infer Rest] ? Rest : [];
type SelectorArgs<Selector> = Selector extends ((...params: infer Params) => any) ? Tail<Params> : never;

type Side = 'top' | 'bottom' | 'left' | 'right' | 'inline-end' | 'inline-start';
type Align = 'start' | 'center' | 'end';

interface ComboboxInputState extends FieldRootState {
  /**
   * Whether the corresponding popup is open.
   */
  open: boolean;
  /**
   * Indicates which side the corresponding popup is positioned relative to its anchor.
   */
  popupSide: Side | null;
  /**
   * Present when the corresponding items list is empty.
   */
  listEmpty: boolean;
  /**
   * Whether the component should ignore user edits.
   */
  readOnly: boolean;
}
interface ComboboxInputProps$1 extends BaseUIComponentProps<'input', ComboboxInputState> {
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
}
/**
 * A text input to search for items in the list.
 * Renders an `<input>` element.
 *
 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
 */
declare const ComboboxInput$1: React.ForwardRefExoticComponent<Omit<ComboboxInputProps$1, "ref"> & React.RefAttributes<HTMLInputElement>>;
declare namespace ComboboxInput$1 {
  type State = ComboboxInputState;
  type Props = ComboboxInputProps$1;
}

interface ComboboxListState {
  /**
   * Whether the list is empty.
   */
  empty: boolean;
}
interface ComboboxListProps extends Omit<BaseUIComponentProps<'div', ComboboxListState>, 'children'> {
  children?: React.ReactNode | ((item: any, index: number) => React.ReactNode);
}
/**
 * A list container for the items.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
 */
declare const ComboboxList$1: React.ForwardRefExoticComponent<Omit<ComboboxListProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace ComboboxList$1 {
  type State = ComboboxListState;
  type Props = ComboboxListProps;
}

type InteractionType = 'mouse' | 'touch' | 'pen' | 'keyboard' | '';

interface ComboboxPopupState {
  /**
   * Whether the component is open.
   */
  open: boolean;
  /**
   * The side of the anchor the component is placed on.
   */
  side: Side;
  /**
   * The alignment of the component relative to the anchor.
   */
  align: Align;
  /**
   * Whether the anchor element is hidden.
   */
  anchorHidden: boolean;
  /**
   * The transition status of the component.
   */
  transitionStatus: TransitionStatus;
  /**
   * Whether there are no items to display.
   */
  empty: boolean;
  /**
   * Whether transitions should be skipped.
   */
  instant: 'click' | 'dismiss' | undefined;
}
interface ComboboxPopupProps extends BaseUIComponentProps<'div', ComboboxPopupState> {
  /**
   * Determines the element to focus when the popup is opened.
   *
   * - `false`: Do not move focus.
   * - `true`: Move focus based on the default behavior (first tabbable element or popup).
   * - `RefObject`: Move focus to the ref element.
   * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
   *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to do nothing.
   */
  initialFocus?: boolean | React.RefObject<HTMLElement | null> | ((openType: InteractionType) => void | boolean | HTMLElement | null) | undefined;
  /**
   * Determines the element to focus when the popup is closed.
   *
   * - `false`: Do not move focus.
   * - `true`: Move focus based on the default behavior (trigger or previously focused element).
   * - `RefObject`: Move focus to the ref element.
   * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
   *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to do nothing.
   */
  finalFocus?: boolean | React.RefObject<HTMLElement | null> | ((closeType: InteractionType) => void | boolean | HTMLElement | null) | undefined;
}
/**
 * A container for the list.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
 */
declare const ComboboxPopup: React.ForwardRefExoticComponent<Omit<ComboboxPopupProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace ComboboxPopup {
  type State = ComboboxPopupState;
  type Props = ComboboxPopupProps;
}

interface ComboboxGroupState {}
interface ComboboxGroupProps extends BaseUIComponentProps<'div', ComboboxGroupState> {
  /**
   * Items to be rendered within this group.
   * When provided, child `Collection` components will use these items.
   */
  items?: readonly any[] | undefined;
}
/**
 * Groups related items with the corresponding label.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
 */
declare const ComboboxGroup$1: React.ForwardRefExoticComponent<Omit<ComboboxGroupProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace ComboboxGroup$1 {
  type State = ComboboxGroupState;
  type Props = ComboboxGroupProps;
}

interface ComboboxGroupLabelState {}
interface ComboboxGroupLabelProps extends BaseUIComponentProps<'div', ComboboxGroupLabelState> {}
/**
 * An accessible label that is automatically associated with its parent group.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
 */
declare const ComboboxGroupLabel: React.ForwardRefExoticComponent<Omit<ComboboxGroupLabelProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace ComboboxGroupLabel {
  type State = ComboboxGroupLabelState;
  type Props = ComboboxGroupLabelProps;
}

interface ComboboxItemState {
  /**
   * Whether the item should ignore user interaction.
   */
  disabled: boolean;
  /**
   * Whether the item is selected.
   */
  selected: boolean;
  /**
   * Whether the item is highlighted.
   */
  highlighted: boolean;
}
interface ComboboxItemProps$1 extends NonNativeButtonProps, Omit<BaseUIComponentProps<'div', ComboboxItemState>, 'id'> {
  children?: React.ReactNode;
  /**
   * An optional click handler for the item when selected.
   * It fires when clicking the item with the pointer, as well as when pressing `Enter` with the keyboard if the item is highlighted when the `Input` or `List` element has focus.
   */
  onClick?: BaseUIComponentProps<'div', ComboboxItemState>['onClick'] | undefined;
  /**
   * The index of the item in the list. Improves performance when specified by avoiding the need to calculate the index automatically from the DOM.
   */
  index?: number | undefined;
  /**
   * A unique value that identifies this item.
   * @default null
   */
  value?: any;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
}
/**
 * An individual item in the list.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
 */
declare const ComboboxItem$1: React.NamedExoticComponent<Omit<ComboboxItemProps$1, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace ComboboxItem$1 {
  type State = ComboboxItemState;
  type Props = ComboboxItemProps$1;
}

interface ComboboxChipState {
  /**
   * Whether the component should ignore user interaction.
   */
  disabled: boolean;
  /**
   * Whether the user should be unable to remove the chip.
   */
  readOnly: boolean;
}
interface ComboboxChipProps$1 extends BaseUIComponentProps<'div', ComboboxChipState> {}
/**
 * An individual chip that represents a value in a multiselectable input.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
 */
declare const ComboboxChip$1: React.ForwardRefExoticComponent<Omit<ComboboxChipProps$1, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace ComboboxChip$1 {
  type State = ComboboxChipState;
  type Props = ComboboxChipProps$1;
}

interface ComboboxEmptyState {}
interface ComboboxEmptyProps extends BaseUIComponentProps<'div', ComboboxEmptyState> {}
/**
 * Renders its children only when the list is empty.
 * Requires the `items` prop on the root component.
 * Announces changes politely to screen readers.
 * This component's root element must remain mounted in the DOM to announce
 * changes consistently across screen readers. Avoid hiding or removing the
 * component itself with `display: none`, `hidden`, `aria-hidden`, or conditional
 * rendering. Prefer updating or conditionally rendering its children instead.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
 */
declare const ComboboxEmpty$1: React.ForwardRefExoticComponent<Omit<ComboboxEmptyProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace ComboboxEmpty$1 {
  type State = ComboboxEmptyState;
  type Props = ComboboxEmptyProps;
}

type ComboboxVariant = 'default' | 'dropdown';
type ComboboxSize = 'default' | 'xs';
interface ComboboxProps<Value, Multiple extends boolean | undefined = false> extends React.ComponentPropsWithRef<typeof ComboboxRoot<Value, Multiple>> {
    size?: ComboboxSize;
    variant?: ComboboxVariant;
}
/**
 * Chooses one value, or several with `multiple`, from a list that typing can filter. By default,
 * objects are equal when their JSON is. Comparing those that JSON cannot hold, such as with a cycle
 * or a bigint, then throws: set `isItemEqualToValue` for them.
 */
declare function Combobox<Value, Multiple extends boolean | undefined = false>({ size, variant, isItemEqualToValue, ...props }: ComboboxProps<Value, Multiple>): react_jsx_runtime.JSX.Element;
interface ComboboxInputProps extends Omit<React.ComponentPropsWithRef<typeof ComboboxInput$1>, 'children' | 'className' | 'ref'> {
    /**
     * Goes to the box around the input. The popup is at least as wide as the box and wider for long
     * options, as far as the screen allows.
     */
    className?: string;
    /** Drawn in the box before the input: `ComboboxChips`, for example. */
    children?: React.ReactNode;
    /** The input, or the button that opens the popup in the dropdown variant. */
    ref?: React.Ref<HTMLInputElement | HTMLButtonElement>;
}
/** The whole control: a box with the input and an arrow button, or a dropdown button. */
declare function ComboboxInput({ className, children, ...props }: ComboboxInputProps): react_jsx_runtime.JSX.Element;
interface ComboboxSearchProps extends Omit<React.ComponentPropsWithRef<typeof ComboboxInput$1>, 'children'> {
}
/** The search field at the top of the popup, for the dropdown variant. */
declare function ComboboxSearch({ className, ...props }: ComboboxSearchProps): react_jsx_runtime.JSX.Element;
interface ComboboxContentProps extends React.ComponentPropsWithRef<typeof ComboboxPopup> {
    /** `false` renders the popup in place, not at the end of the body: for example, inside a dialog. */
    portal?: boolean;
}
/** Goes in `Combobox`, after `ComboboxInput`: the popup with the options. */
declare function ComboboxContent({ className, children, portal, ...props }: ComboboxContentProps): react_jsx_runtime.JSX.Element;
/**
 * Goes in `ComboboxContent`, around the options. A function as its child draws each match in
 * `items`: a `ComboboxItem`, or for grouped items a `ComboboxGroup` with an item for each of
 * `group.items`. Typing does not filter options that are plain children.
 */
declare function ComboboxList(props: React.ComponentPropsWithRef<typeof ComboboxList$1>): react_jsx_runtime.JSX.Element;
/**
 * Goes in `ComboboxContent`, before the list. Shows its text when nothing matches: "No results
 * found." by default.
 */
declare function ComboboxEmpty({ className, children, ...props }: React.ComponentPropsWithRef<typeof ComboboxEmpty$1>): react_jsx_runtime.JSX.Element;
interface ComboboxItemProps extends React.ComponentPropsWithRef<typeof ComboboxItem$1> {
}
/**
 * Goes in `ComboboxList` or `ComboboxGroup`: an option, with a check mark when it is chosen. With
 * `multiple` each option has a box for the mark.
 */
declare function ComboboxItem({ className, children, ...props }: ComboboxItemProps): react_jsx_runtime.JSX.Element;
/** Goes around options that belong together and their `ComboboxLabel`. */
declare function ComboboxGroup({ className, ...props }: React.ComponentPropsWithRef<typeof ComboboxGroup$1>): react_jsx_runtime.JSX.Element;
/** The title of a `ComboboxGroup`. It fails outside one. */
declare function ComboboxLabel({ className, ...props }: React.ComponentPropsWithRef<typeof ComboboxGroupLabel>): react_jsx_runtime.JSX.Element;
/** Goes in `ComboboxList`: a line between options or groups. */
declare function ComboboxSeparator({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): react_jsx_runtime.JSX.Element;
interface ComboboxChipsProps extends Omit<React.ComponentPropsWithRef<'div'>, 'children'> {
    /** The chips, or a function that draws the chip of one selected value. */
    children?: React.ReactNode | ((value: unknown, index: number) => React.ReactNode);
}
/** The chosen values of a `multiple` combobox. Put it in `ComboboxInput`. */
declare function ComboboxChips({ className, children, ...props }: ComboboxChipsProps): react_jsx_runtime.JSX.Element;
interface ComboboxChipProps extends React.ComponentPropsWithRef<typeof ComboboxChip$1> {
    /** Accessible name of the remove button. "Remove" and the chip's text by default. */
    removeLabel?: string;
}
/** Goes in `ComboboxChips`: one chosen value, with a button that removes it. */
declare function ComboboxChip({ className, children, removeLabel, ...props }: ComboboxChipProps): react_jsx_runtime.JSX.Element;

type CopyButtonProps = Omit<ButtonProps, 'children' | 'dangerouslySetInnerHTML' | 'onClick' | 'aria-label' | 'render' | 'nativeButton'> & {
    text: string;
    /** Copies the text instead of the browser's clipboard. A throw or rejection shows as a failure. */
    copy?: ((text: string) => void | Promise<void>) | undefined;
};
/** An icon button that copies `text`, and shows for a moment if that worked. */
declare function CopyButton({ text, copy, variant, size, ...props }: CopyButtonProps): react_jsx_runtime.JSX.Element;

type CommandBlockProps = Omit<React.ComponentProps<'div'>, 'children' | 'dangerouslySetInnerHTML'> & {
    commands: string[];
    label?: string;
    /** Copies the commands instead of the browser's clipboard, as in `CopyButton`. */
    copy?: CopyButtonProps['copy'];
};
/**
 * Commands for a terminal, each on a line of its own after a `$`, with a button that copies all of
 * them.
 */
declare function CommandBlock({ commands, label, copy, className, ...props }: CommandBlockProps): react_jsx_runtime.JSX.Element;

type CommentAccent = 'neutral' | 'inverse' | IdentityTone;
declare const commentVariants: (props?: ({
    accent?: 1 | 2 | "neutral" | "inverse" | 3 | 4 | 5 | 6 | 7 | 8 | null | undefined;
    highlighted?: boolean | null | undefined;
} & ClassProp) | undefined) => string;
interface CommentProps extends React.HTMLAttributes<HTMLElement> {
    /** Colour of the left stripe, usually the author's identity tone. */
    accent?: CommentAccent;
    /** Draw a ring around the comment, e.g. when it is the linked target. */
    highlighted?: boolean;
    ref?: React.Ref<HTMLElement>;
}
/** A bordered comment card with an accent stripe; compose it with the Comment* parts. */
declare function Comment({ accent, highlighted, className, ref, ...props }: CommentProps): react_jsx_runtime.JSX.Element;
interface CommentHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/**
 * The comment's header row. Direct `CommentAction` children stay pinned at the end while the
 * rest (author, meta, time) wraps inside its own region on narrow screens.
 */
declare function CommentHeader({ className, ref, children, ...props }: CommentHeaderProps): react_jsx_runtime.JSX.Element;
interface CommentAuthorProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
    avatar?: React.ReactNode;
    name: React.ReactNode;
    /** Secondary detail shown inline after the name, e.g. a role or handle. */
    meta?: React.ReactNode;
    ref?: React.Ref<HTMLDivElement>;
}
/** Goes in `CommentHeader`: who wrote the comment. */
declare function CommentAuthor({ avatar, name, meta, className, ref, ...props }: CommentAuthorProps): react_jsx_runtime.JSX.Element;
interface CommentMetaProps extends React.HTMLAttributes<HTMLSpanElement> {
    ref?: React.Ref<HTMLSpanElement>;
}
/** Goes in `CommentHeader`, for a detail in muted text, such as the time. */
declare function CommentMeta({ className, ref, ...props }: CommentMetaProps): react_jsx_runtime.JSX.Element;
interface CommentActionProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/** Goes straight in `CommentHeader`, for buttons at its end. */
declare function CommentAction({ className, ref, ...props }: CommentActionProps): react_jsx_runtime.JSX.Element;
interface CommentBodyProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/** Goes in `Comment`, after the header: the text. */
declare function CommentBody({ className, ref, ...props }: CommentBodyProps): react_jsx_runtime.JSX.Element;
interface CommentFooterProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/** Goes in `Comment`, after the body, for muted text. */
declare function CommentFooter({ className, ref, ...props }: CommentFooterProps): react_jsx_runtime.JSX.Element;

type TimeoutId = number;
declare class Timeout {
  static create(): Timeout;
  currentId: TimeoutId;
  /**
   * Executes `fn` after `delay`, clearing any previously scheduled call.
   */
  start(delay: number, fn: Function): void;
  isStarted(): boolean;
  clear: () => void;
  disposeEffect: () => () => void;
}

type AdaptiveOriginMiddleware = {
  name: string;
  fn: (...args: any[]) => any;
};

/**
 * State common to all popup stores.
 */
type PopupStoreState<Payload> = {
  /**
   * Whether the popup is open (internal state).
   * When `openProp` is set, this holds the last open-change request since the prop last closed
   * the popup instead (see `useOpenStateTransitions`).
   */
  open: boolean;
  /**
   * Whether the popup is open (external prop).
   */
  readonly openProp: boolean | undefined;
  /**
   * Whether the popup should be mounted in the DOM.
   * This usually follows `open` but can be different during exit transitions.
   */
  mounted: boolean;
  /**
   * The current enter/exit transition status of the popup.
   */
  transitionStatus: TransitionStatus;
  /**
   * The popup's id unless its element sets one.
   */
  defaultPopupId: string | undefined;
  /**
   * Number of trigger elements currently registered for this popup.
   */
  triggerCount: number;
  /**
   * The popup tree the popup belongs to or reads, if any.
   */
  popupTree: PopupTreeRegistry | null;
  /**
   * The id of the popup's own node in its popup tree. Only tree members have one.
   */
  popupNodeId: string | undefined;
  /**
   * The id of the node the popup is nested in, if any.
   */
  popupParentNodeId: string | null;
  /**
   * Whether to prevent unmounting the popup when closed.
   * Useful for interacting with JS animation libraries that control unmounting themselves.
   */
  preventUnmountingOnClose: boolean;
  /**
   * Optional payload set by the trigger.
   */
  payload: Payload | undefined;
  /**
   * ID of the currently active trigger.
   */
  activeTriggerId: string | null;
  /**
   * The currently active trigger DOM element.
   */
  activeTriggerElement: Element | null;
  /**
   * The last trigger element the popup was anchored to. Unlike `activeTriggerElement`, it is kept
   * once the popup unmounts, so the interaction hooks still recognize the trigger that the popup
   * last belonged to.
   */
  anchorElement: Element | null;
  /**
   * Whether the popup is open because of a request that deliberately carried no trigger, such as a
   * handle's `open(null)` or `openWithPayload()`. While set, a lone registered trigger is not
   * implicitly associated with the popup, so its trigger-owned state (such as `payload`) is not
   * forwarded. Reset by the Root once the popup is effectively closed.
   */
  openedWithoutTrigger: boolean;
  /**
   * The reason for the last accepted open change.
   */
  openChangeReason: string | null;
  /**
   * ID of the trigger (external prop).
   */
  readonly triggerIdProp: string | null | undefined;
  /**
   * The popup DOM element.
   */
  popupElement: HTMLElement | null;
  /**
   * The positioner DOM element.
   */
  positionerElement: HTMLElement | null;
  /**
   * A virtual anchor that overrides the active trigger, such as the cursor position of a tooltip
   * that follows it.
   */
  anchorOverride: ReferenceType | null;
  /**
   * Props to spread onto the active trigger element.
   */
  activeTriggerProps: HTMLProps;
  /**
   * Props to spread onto inactive trigger elements.
   */
  inactiveTriggerProps: HTMLProps;
  /**
   * Props to spread onto the popup element.
   */
  popupProps: HTMLProps;
};
type PopupStoreContext<ChangeEventDetails> = PopupInteractionContext & {
  /**
   * Map of registered trigger elements.
   */
  readonly triggerElements: PopupTriggerMap;
  /**
   * Reference to the popup element.
   */
  readonly popupRef: React.RefObject<HTMLElement | null>;
  /**
   * Callback fired when the open state changes.
   */
  onOpenChange?: ((open: boolean, eventDetails: ChangeEventDetails) => void) | undefined;
  /**
   * Callback fired when the open state change animation completes.
   */
  onOpenChangeComplete: ((open: boolean) => void) | undefined;
  /**
   * Internal events for the interaction hooks, such as `openchange`.
   */
  readonly events: PopupEvents;
};
type S = PopupStoreState<unknown>;
declare const activeTriggerIdSelector: (state: S) => string | null;
declare const openSelector: (state: S) => boolean;
declare const activeTriggerElementSelector: (state: S) => Element | null;
declare const popupIdSelector: (state: S) => string | undefined;
declare function triggerOwnsOpenPopup(state: S, triggerId: string | undefined): boolean;
declare const popupStoreSelectors: {
  open: typeof openSelector;
  mounted: (state: S) => boolean;
  transitionStatus: (state: S) => TransitionStatus;
  triggerCount: (state: S) => number;
  popupTree: (state: S) => PopupTreeRegistry | null;
  popupNodeId: (state: S) => string | undefined;
  popupParentNodeId: (state: S) => string | null;
  preventUnmountingOnClose: (state: S) => boolean;
  payload: (state: S) => unknown;
  activeTriggerId: typeof activeTriggerIdSelector;
  activeTriggerElement: typeof activeTriggerElementSelector;
  popupId: typeof popupIdSelector;
  /**
   * Whether the trigger with the given ID was used to open the popup.
   */
  isTriggerActive: (state: S, triggerId: string | undefined) => boolean;
  /**
   * Whether the popup is open and was activated by a trigger with the given ID.
   */
  isOpenedByTrigger: typeof triggerOwnsOpenPopup;
  /**
   * Whether the popup is mounted and was activated by a trigger with the given ID.
   */
  isMountedByTrigger: (state: S, triggerId: string | undefined) => boolean;
  triggerProps: (state: S, isActive: boolean) => HTMLProps;
  /**
   * Popup id for the trigger that currently owns the open popup.
   */
  triggerPopupId: (state: S, triggerId: string | undefined) => string | undefined;
  popupProps: (state: S) => HTMLProps;
  popupElement: (state: S) => HTMLElement | null;
  positionerElement: (state: S) => HTMLElement | null;
  defaultPopupId: (state: S) => string | undefined;
  anchorElement: (state: S) => Element | null;
  anchor: (state: S) => ReferenceType | null;
};
type PopupStoreSelectors = typeof popupStoreSelectors;
type PopupOpenState = Pick<PopupStoreState<unknown>, 'open' | 'preventUnmountingOnClose' | 'activeTriggerId' | 'activeTriggerElement' | 'openedWithoutTrigger'>;
/**
 * The change event details a popup passes to `onOpenChange`.
 */
type PopupOpenChangeEventDetails = BaseUIChangeEventDetails<string> & {
  preventUnmountOnClose(): void;
};
/**
 * State a popup store commits along with an accepted open change, on top of the open state that
 * every popup commits.
 */
type PopupOpenChangeState<State extends PopupStoreState<unknown>> = Partial<Omit<State, keyof PopupOpenState | 'openChangeReason'>>;
/**
 * State a popup store resets once its popup unmounts, on top of the fields every popup resets.
 */
type PopupUnmountState<State extends PopupStoreState<unknown>> = Partial<Omit<State, PopupUnmountKey>>;
type PopupUnmountKey = 'activeTriggerId' | 'activeTriggerElement' | 'mounted' | 'preventUnmountingOnClose';
/**
 * The store of a popup Root. It holds the state every popup shares and runs every open change in
 * the same order:
 *
 * 1. A close request while the popup is closed is dropped, and `isOpenChangeIgnored` can drop any
 *    other change, before `onOpenChange` hears about it. A dropped close still cancels a pending
 *    hover open.
 * 2. `getCloseTrigger` can name the trigger a close request without one reports.
 * 3. `preventUnmountOnClose()` is added to the event details.
 * 4. `onOpenChange` is called and can cancel the change.
 * 5. A cancelled change goes no further.
 * 6. The interactions are notified.
 * 7. `prepareOpenChange` runs the store's own side effects and returns its extra state.
 * 8. One update commits the change, synchronously when `isCommittedSynchronously` says so. By
 *    default only hover changes are, and a store can turn that off, as Menu does.
 *
 * `onOpenChange` only hears about changes that can happen. A change the store would not commit
 * belongs in step 1, so it is dropped before it is reported. A controlled popup's last request
 * counts as its state until the `open` prop changes, so a close after an open the parent declined
 * without `cancel()` is still reported. A store can drop more in step 1 through
 * `isOpenChangeIgnored`, as Menu and Combobox do.
 *
 * Once the popup has finished closing and unmounts, `resetOnUnmount` clears what the open session
 * left behind, along with the store's own fields from `prepareUnmount`.
 *
 * Each popup store overrides only the steps where it differs.
 */
declare abstract class BasePopupStore<State extends PopupStoreState<unknown>, Context extends PopupStoreContext<ChangeEventDetails>, Selectors extends Record<string, (state: Readonly<State>, ...args: any[]) => any>, ChangeEventDetails extends PopupOpenChangeEventDetails> extends ReactStore<Readonly<State>, Context, Selectors> {
  private openSession;
  private appliedOpenProp;
  setState(newState: Readonly<State>): void;
  /**
   * Whether the popup anchors to the trigger that opened it. A store that keeps its anchor in
   * `anchorElement` itself turns this off.
   */
  protected anchorsToActiveTrigger(): boolean;
  /**
   * Clears the anchor element and the anchor override. The trigger and positioner elements come
   * from the popup's own state, so they stay.
   */
  clearPositioning(): void;
  setOpen: (nextOpen: boolean, eventDetails: Omit<ChangeEventDetails, 'preventUnmountOnClose'>) => void;
  /**
   * Returns whether to drop an open change before `onOpenChange` hears about it.
   */
  protected isOpenChangeIgnored(_nextOpen: boolean, _eventDetails: ChangeEventDetails): boolean;
  /**
   * Returns the trigger to report for a close request that carries none: the trigger the popup is
   * open from.
   */
  protected getCloseTrigger(): Element | null | undefined;
  /**
   * Runs the store's own side effects for an accepted open change and returns the state to commit
   * with it.
   */
  protected prepareOpenChange(_nextOpen: boolean, _eventDetails: ChangeEventDetails): PopupOpenChangeState<State>;
  /**
   * Applies the controlled `open` prop. A prop that matches the last request is the parent
   * accepting it, so what the request committed stays. Any other change of the prop comes from the
   * parent alone: it drops the request and what the store keeps about it, such as why its
   * transition is instant. The prop a popup mounts with is not a change.
   */
  applyOpenProp(openProp: boolean | undefined): void;
  /**
   * Returns the state to reset when the `open` prop changes the popup without a matching request.
   */
  protected prepareOpenPropChange(): PopupOpenChangeState<State>;
  /**
   * Returns whether to commit an open change synchronously. Hover changes are, so
   * `node.getAnimations()` sees the new state.
   */
  protected isCommittedSynchronously(eventDetails: ChangeEventDetails): boolean;
  /**
   * Clears what the open session left behind once the popup has finished closing and unmounted.
   */
  resetOnUnmount(): void;
  /**
   * Runs the store's own cleanup once the popup has unmounted and returns the state to reset with
   * it.
   */
  protected prepareUnmount(): PopupUnmountState<State>;
}
/**
 * Store members a detached handle-backed trigger reads or invokes for trigger registration and data
 * forwarding. `set`/`update` are included only for trigger-count and trigger-data bookkeeping; on a
 * detached (inert) store they are intentionally no-ops, so a write through them is not guaranteed to
 * be durable. Component handle-store views Pick these from their concrete store (preserving its
 * context and selectors) and add any component-specific trigger-invoked members such as `setOpen`.
 */
type PopupTriggerStoreKeys = 'context' | 'select' | 'set' | 'state' | 'update' | 'useState';
/**
 * The subset of a popup store that trigger registration and data forwarding rely on. Narrow enough
 * that an inert store can be passed while detached.
 */
type PopupTriggerDataStore<State extends PopupStoreState<unknown>> = Pick<ReactStore<Readonly<State>, PopupStoreContext<never>, PopupStoreSelectors>, PopupTriggerStoreKeys>;

type State$3<Payload> = PopupStoreState<Payload> & {
  disabled: boolean;
  modal: boolean | undefined;
  openMethod: InteractionType | null;
  /** Whether the popup last opened from the keyboard or an assistive-technology press. */
  keyboardOpen: boolean;
  allowMouseEnter: boolean;
  highlightItemOnHover: boolean;
  parent: MenuParent;
  rootId: string | undefined;
  activeIndex: number | null;
  /** The `Menu.List` element, which takes the `menu` role from the popup when rendered. */
  listElement: HTMLElement | null;
  /**
   * Props a filter root adds to its triggers (dialog semantics and the key relay to the input).
   * Published by the filter implementation so a plain menu never bundles them.
   */
  filterTriggerProps: HTMLProps;
  /** List navigation props for the element that holds real focus under virtual focus. */
  inputProps: HTMLProps;
  /** Whether this menu's filter input has focus. */
  inputFocused: boolean;
  /** The element at `activeIndex` once the item list settles. Only virtual focus publishes it. */
  highlightedItem: HTMLElement | undefined;
  hoverEnabled: boolean;
  instantType: 'dismiss' | 'click' | 'group' | 'trigger-change' | undefined;
  openChangeReason: MenuRoot.ChangeEventReason | null;
  /** The tree the menu joins when no active trigger places it in one. */
  ownTree: PopupTreeRegistry;
  /**
   * The tree the active trigger sits in. A trigger outside any tree leaves the menu in its own
   * tree. Only `Menu.Trigger` reports one, so submenus and context menus stay where their Root
   * renders.
   */
  triggerTree: PopupTreeRegistry | null | undefined;
  /** The node the active trigger sits in, or `undefined` when no trigger reported one. */
  triggerParentNodeId: string | null | undefined;
  itemProps: HTMLProps;
  closeDelay: number;
  keyboardEventRelay: ((event: React.KeyboardEvent<any>) => void) | undefined;
  adaptiveOrigin: AdaptiveOriginMiddleware | undefined;
};
type Context$3 = PopupStoreContext<MenuRoot.ChangeEventDetails> & {
  readonly positionerRef: React.RefObject<HTMLElement | null>;
  readonly popupRef: React.RefObject<HTMLElement | null>;
  readonly typingRef: React.RefObject<boolean>;
  readonly itemDomElements: React.RefObject<(HTMLElement | null)[]>;
  readonly itemLabels: React.RefObject<(string | null)[]>;
  /** Why the next `activeIndex` write happens, consumed by `onItemHighlighted` on commit. */
  highlightReason: MenuRoot.HighlightEventReason;
  /** The event that caused the next `activeIndex` write, reported along with `highlightReason`. */
  highlightEvent: Event | undefined;
  /** The item last committed as highlighted, kept in every menu so reasons compare against it. */
  reportedItem: HTMLElement | undefined;
  allowMouseUpTriggerRef: React.RefObject<boolean>;
  /** The element that holds real focus while virtual list navigation is active. */
  virtualFocusRef: React.RefObject<HTMLElement | null> | undefined;
  /** Whether a filterable menu's trigger was last pressed by a screen reader. */
  virtualPress?: boolean | undefined;
  readonly triggerFocusTargetRef: React.RefObject<HTMLElement | null>;
  readonly beforeTriggerFocusGuardRef: React.RefObject<HTMLElement | null>;
  readonly beforeContentFocusGuardRef: React.RefObject<HTMLElement | null>;
  /**
   * The event of the menu's last open change, unlike `openEvent`, which keeps the event of a
   * click open when a hover open follows. Cleared once the menu is closed.
   */
  lastOpenChangeEvent: Event | undefined;
  /**
   * Whether a touch click may close the menu. Some mobile browsers fire `focus` and then a delayed
   * `click` for one tap, so a focus-open briefly ignores touch clicks.
   */
  allowTouchToClose: boolean;
  readonly allowTouchToCloseTimeout: Timeout;
  /**
   * Returns the open state the `Menu.Root` last committed, which tells a repeated request apart.
   * Set only while the Root is mounted, so open changes requested while it isn't are dropped.
   */
  getCommittedOpenState: (() => MenuCommittedOpenState) | undefined;
};
/**
 * The open state a `Menu.Root` last committed.
 */
interface MenuCommittedOpenState {
  open: boolean;
  activeTriggerElement: Element | null;
  openChangeReason: MenuRoot.ChangeEventReason | null;
}
declare const selectors$3: {
  open: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => boolean;
  mounted: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => boolean;
  transitionStatus: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => TransitionStatus;
  triggerCount: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => number;
  popupNodeId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | undefined;
  preventUnmountingOnClose: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => boolean;
  payload: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => unknown;
  activeTriggerId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | null;
  activeTriggerElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => Element | null;
  popupId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | undefined;
  isTriggerActive: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => boolean;
  isOpenedByTrigger: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => boolean;
  isMountedByTrigger: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => boolean;
  triggerProps: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, isActive: boolean) => HTMLProps;
  triggerPopupId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => string | undefined;
  popupProps: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => HTMLProps;
  popupElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => HTMLElement | null;
  positionerElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => HTMLElement | null;
  defaultPopupId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | undefined;
  anchorElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => Element | null;
  anchor: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => ReferenceType | null;
  disabled: (state: State$3<unknown>) => boolean;
  modal: (state: State$3<unknown>) => boolean;
  openMethod: (state: State$3<unknown>) => InteractionType | null;
  keyboardOpen: (state: State$3<unknown>) => boolean;
  allowMouseEnter: (state: State$3<unknown>) => boolean;
  highlightItemOnHover: (state: State$3<unknown>) => boolean;
  parent: (state: State$3<unknown>) => MenuParent;
  rootId: (state: State$3<unknown>) => string | undefined;
  activeIndex: (state: State$3<unknown>) => number | null;
  listElement: (state: State$3<unknown>) => HTMLElement | null;
  /** The trigger's `aria-controls`: the list when one holds the `menu` role, else the popup. */
  triggerControlsId: (state: State$3<unknown>, triggerId: string | undefined) => string | undefined;
  filterTriggerProps: (state: State$3<unknown>) => HTMLProps;
  inputProps: (state: State$3<unknown>) => HTMLProps;
  webkitAriaSelected: (state: State$3<unknown>, highlighted: boolean) => true | undefined;
  highlightedItemId: (state: State$3<unknown>) => string | undefined;
  isActive: (state: State$3<unknown>, itemIndex: number) => boolean;
  highlightedWhileOpen: (state: State$3<unknown>, highlighted: boolean) => boolean;
  hoverEnabled: (state: State$3<unknown>) => boolean;
  instantType: (state: State$3<unknown>) => "click" | "dismiss" | "group" | "trigger-change" | undefined;
  lastOpenChangeReason: (state: State$3<unknown>) => "cancel-open" | "close-press" | "escape-key" | "focus-out" | "imperative-action" | "item-press" | "list-navigation" | "none" | "outside-press" | "sibling-open" | "trigger-focus" | "trigger-hover" | "trigger-press" | null;
  popupTree: (state: State$3<unknown>) => PopupTreeRegistry;
  popupParentNodeId: (state: State$3<unknown>) => string | null;
  itemProps: (state: State$3<unknown>) => HTMLProps;
  closeDelay: (state: State$3<unknown>) => number;
  adaptiveOrigin: (state: State$3<unknown>) => AdaptiveOriginMiddleware | undefined;
  keyboardEventRelay: (state: State$3<unknown>) => React.KeyboardEventHandler<any> | undefined;
};
type Selectors$2 = typeof selectors$3;
/**
 * The store view that detached handle-backed triggers read from. Both the real `MenuStore` and the
 * inert fallback store satisfy it, so a trigger can read from whichever store the handle currently
 * exposes. Narrowed to the members a trigger actually uses — the trigger-data members plus `setOpen`
 * (called by the focus guards) — so the exposed surface can't bypass the open-change pipeline; on
 * the detached fallback store every one of these mutations is a no-op.
 */
type MenuHandleStore<Payload> = Pick<MenuStore<Payload>, PopupTriggerStoreKeys | 'setOpen'>;
declare class MenuStore<Payload> extends BasePopupStore<State$3<Payload>, Context$3, Selectors$2, MenuRoot.ChangeEventDetails> {
  constructor(initialState?: Partial<State$3<Payload>>, defaultPopupId?: string | undefined);
  /**
   * Registers the menu's node in the popup tree its location names, and moves the same node
   * whenever the location changes, so its snapshot follows it.
   * @returns A function that removes the node and stops following the location.
   */
  registerTreeNode(id: string): () => void;
  /**
   * Propagates changes of the parent menu's shared tree state to this store's subscribers.
   * The owning `Menu.Root` calls it from an effect so the parent store subscription is released
   * when the submenu unmounts.
   * @returns A function that removes the parent store subscription.
   */
  subscribeToParentMenu(): (() => void) | undefined;
  protected isOpenChangeIgnored(nextOpen: boolean, eventDetails: MenuRoot.ChangeEventDetails): boolean;
  protected getCloseTrigger(): Element | null;
  protected isCommittedSynchronously(): boolean;
  protected prepareOpenChange(nextOpen: boolean, eventDetails: MenuRoot.ChangeEventDetails): {
    keyboardOpen: boolean;
    instantType: "click" | "dismiss" | "group" | undefined;
  };
  protected prepareOpenPropChange(): {
    instantType: undefined;
  };
  protected prepareUnmount(): {
    allowMouseEnter: boolean;
  };
  setActiveIndex(activeIndex: number | null, reason: MenuRoot.HighlightEventReason, event?: Event | undefined): void;
  highlightItem(element: Element | null, reason: MenuRoot.HighlightEventReason, event?: Event | undefined): void;
}

interface MenuRootContext<Payload = unknown> {
  store: MenuStore<Payload>;
  parent: MenuParent;
  orientation: MenuRoot.Orientation;
  loopFocus: boolean;
  /** Whether arrow keys can step from either end of the list back to a virtual focus owner. */
  allowEscape: boolean;
  generatedPopupId: string | undefined;
  /** Records the id the popup rendered with, when it differs from `generatedPopupId`. */
  setRenderedPopupId: React.Dispatch<React.SetStateAction<string | undefined>>;
  virtualFocus: boolean;
  parentVirtualFocus: boolean;
  /** Re-emits `onItemHighlighted` after the item registry settles. */
  syncHighlightedItem: () => void;
}
declare const MenuRootContext: React.Context<MenuRootContext<unknown> | undefined>;

/**
 * Store shape holding a trigger registry, required by `BasePopupHandle.open` to resolve a trigger
 * element by id on both the attached root's store and the fallback store.
 */
interface PopupHandleStoreWithTriggers {
  readonly context: {
    readonly triggerElements: PopupTriggerMap;
  };
}
/**
 * Store shape required by `BasePopupHandle.open`/`close`/`isOpen`.
 * Only the root-owned `Store` must implement it; the fallback `HandleStore` used while detached
 * does not need to satisfy this contract.
 */
interface PopupHandleStoreWithOpen extends PopupHandleStoreWithTriggers {
  select(key: 'open'): boolean;
  setOpen(open: boolean, eventDetails: BaseUIChangeEventDetails<typeof imperativeAction>): void;
}
/**
 * Shared implementation for popup handles that coordinate detached triggers with a mounted root.
 *
 * Subclasses can add component-specific methods such as `openWithPayload`, while this base class
 * owns `open`, `close`, `isOpen`, the fallback store, root store attachment stack, subscriber
 * notifications, and the development warning for overlapping roots.
 *
 * @template HandleStore Store shape exposed to detached triggers.
 * @template Store Root-owned store attached by the component root.
 * @template TriggerId Trigger ID type accepted by `open()`.
 */
declare class BasePopupHandle<HandleStore extends PopupHandleStoreWithTriggers, Store extends HandleStore & PopupHandleStoreWithOpen, TriggerId extends string | null | undefined = string> {
  protected readonly fallbackStore: HandleStore;
  private readonly componentName;
  private readonly throwOnMissingTrigger;
  /**
   * Stores of every root currently using this handle, in attach order. A handle is meant to be used
   * by a single mounted root, but roots can transiently overlap (e.g. during an animated route
   * transition), so this stack lets `attachStore`'s cleanup restore the previous root instead of
   * leaving a still-mounted root uncontrollable when a newer overlapping root detaches first.
   */
  private readonly attachedStores;
  /**
   * Store of the root that currently controls the handle: the most recently attached one still
   * mounted, or `null` when no root is attached. Imperative methods are no-ops while this is `null`.
   */
  private attachedStoreValue;
  /**
   * Listeners notified when `attachedStore` changes, so detached triggers can follow the store pointer.
   */
  private readonly storeListeners;
  /**
   * Creates a handle backed by the store used while no root is attached.
   *
   * @param fallbackStore Inert, closed store handed to detached triggers while no root is attached,
   * so they can render and register without a mounted root. Triggers register into whichever store
   * `store` currently resolves to, so while detached they live in this store's trigger map and
   * migrate themselves to the root's store (and back) as it attaches/detaches.
   * @param componentName Component name used to prefix dev warnings, e.g. `'Menu'` produces
   * `MenuHandle.open()` in warning text.
   * @param throwOnMissingTrigger Whether `open(triggerId)` throws when no trigger with that id is
   * registered. Anchored popups (Menu, Popover, Tooltip, PreviewCard) need a trigger to anchor to,
   * so they throw; Dialog is not anchored and instead opens unassociated with a dev warning.
   */
  constructor(fallbackStore: HandleStore, componentName: string, throwOnMissingTrigger?: boolean);
  protected get attachedStore(): Store | null;
  /**
   * Sets the store that currently controls the handle and notifies subscribers when it changes, so
   * detached triggers re-render and migrate their registration to the new store.
   */
  private setActiveStore;
  /**
   * Opens the popup and associates it with the trigger with the given ID.
   * If the handle's `open()` accepts null, passing it opens the popup without an associated trigger.
   *
   * This method should only be called in an event handler or an effect (not during rendering).
   *
   * @param triggerId ID of the trigger to associate with the popup. The trigger must have this handle passed to its `handle` prop.
   */
  open(triggerId: TriggerId): void;
  /**
   * Closes the popup.
   *
   * This method should only be called in an event handler or an effect (not during rendering).
   */
  close(): void;
  /**
   * Whether the popup is currently open. Returns `false` while no root is attached to the handle.
   */
  get isOpen(): boolean;
  /**
   * Implementation of `open()` and override point for subclasses.
   * Opens the attached root's store and associates it with the trigger with the given ID, or a
   * no-op (with a dev warning) while no root is attached.
   *
   * When a trigger ID is given but no matching trigger is registered, anchored popups throw (see
   * `throwOnMissingTrigger`); otherwise the popup opens unassociated with a dev warning.
   *
   * @param triggerId ID of the trigger to associate with the popup, or `null`/`undefined` to open
   * without associating any trigger.
   */
  protected openByTrigger(triggerId: string | null | undefined): void;
  /**
   * Implementation of `close()` and override point for subclasses.
   * Closes the attached root's store, or a no-op (with a dev warning) while no root is attached.
   */
  protected closePopup(): void;
}

/**
 * Controls a Menu imperatively and associates detached `Menu.Trigger` components with a `Menu.Root`.
 * Create one with `Menu.createHandle()` and pass it to the `handle` prop of the root and of any
 * triggers rendered outside of it.
 *
 * The imperative methods take effect only while a root using this handle is mounted; calls made
 * before a root attaches (or after it unmounts) are ignored.
 */
declare class MenuHandle<Payload> extends BasePopupHandle<MenuHandleStore<Payload>, MenuStore<Payload>> {
  constructor();
}

interface MenuTriggerProps<Payload = unknown> extends NativeButtonProps, BaseUIComponentProps<'button', MenuTriggerState> {
  children?: React.ReactNode;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * A handle to associate the trigger with a menu.
   */
  handle?: MenuHandle<Payload> | undefined;
  /**
   * A payload to pass to the menu when it is opened.
   */
  payload?: Payload | undefined;
  /**
   * How long to wait before the menu may be opened on hover. Specified in milliseconds.
   *
   * Requires the `openOnHover` prop.
   * @default 100
   */
  delay?: number | undefined;
  /**
   * How long to wait before closing the menu that was opened on hover.
   * Specified in milliseconds.
   *
   * Requires the `openOnHover` prop.
   * @default 0
   */
  closeDelay?: number | undefined;
  /**
   * Whether the menu should also open when the trigger is hovered.
   */
  openOnHover?: boolean | undefined;
}
interface MenuTriggerState {
  /**
   * Whether the menu is currently open and was opened by this trigger.
   */
  open: boolean;
  /**
   * Whether the trigger is disabled.
   */
  disabled: boolean;
}
/**
 * A button that opens the menu.
 * Renders a `<button>` element.
 *
 * Documentation: [Base UI Menu](https://base-ui.com/react/components/menu)
 */
declare const MenuTrigger: MenuTrigger;
interface MenuTrigger {
  <Payload>(componentProps: MenuTriggerProps<Payload> & React.RefAttributes<HTMLElement>): React.JSX.Element;
}
declare namespace MenuTrigger {
  type Props<Payload = unknown> = MenuTriggerProps<Payload>;
  type State = MenuTriggerState;
}

interface MenubarTriggerProps extends Pick<MenuTrigger.Props, 'render' | 'className' | 'style'> {
  store: PopupInteractionStore;
  state: MenuTrigger.State;
  focusEnabled: boolean;
  refs: React.Ref<HTMLElement>[];
  getProps: (menubarProps: HTMLProps) => (HTMLProps | ((props: HTMLProps) => HTMLProps) | undefined)[];
}
declare function MenubarTrigger(props: MenubarTriggerProps): React.ReactElement<unknown, string | React.JSXElementConstructor<any>>;

interface MenubarProviderValue {
  Trigger: typeof MenubarTrigger;
  parent: {
    type: 'menubar';
    context: MenubarContext;
  };
}
interface MenubarContext {
  modal: boolean;
  disabled: boolean;
  contentElement: HTMLElement | null;
  setContentElement: (element: HTMLElement | null) => void;
  hasSubmenuOpen: boolean;
  setHasSubmenuOpen: (open: boolean) => void;
  orientation: MenuRoot.Orientation;
  allowMouseUpTriggerRef: React.RefObject<boolean>;
  rootId: string | undefined;
}
declare const MenubarContext: React.Context<MenubarProviderValue | null>;

interface ContextMenuRootContext {
  anchor: {
    getBoundingClientRect: () => DOMRect;
  };
  setAnchor: React.Dispatch<React.SetStateAction<ContextMenuRootContext['anchor']>>;
  backdropRef: React.RefObject<HTMLDivElement | null>;
  internalBackdropRef: React.RefObject<HTMLDivElement | null>;
  actionsRef: React.RefObject<{
    setOpen: (nextOpen: boolean, eventDetails: ContextMenuRoot.ChangeEventDetails) => void;
  } | null>;
  positionerRef: React.RefObject<HTMLElement | null>;
  allowMouseUpTriggerRef: React.RefObject<boolean>;
  initialCursorPointRef: React.RefObject<{
    x: number;
    y: number;
  } | null>;
  rootId: string | undefined;
}
declare const ContextMenuRootContext: React.Context<ContextMenuRootContext | undefined>;

type PayloadChildRenderFunction<Payload> = (arg: {
  payload: Payload | undefined;
}) => React.ReactNode;

interface MenuRootState {}
interface MenuRootProps<Payload = unknown> {
  /**
   * Whether the menu is initially open.
   *
   * To render a controlled menu, use the `open` prop instead.
   * @default false
   */
  defaultOpen?: boolean | undefined;
  /**
   * Whether to loop keyboard focus back to the first item
   * when the end of the list is reached while using the arrow keys.
   * @default true
   */
  loopFocus?: boolean | undefined;
  /**
   * Whether moving the pointer over items should highlight them.
   * Disabling this prop allows CSS `:hover` to be differentiated from the `:focus` (`data-highlighted`) state.
   * @default true
   */
  highlightItemOnHover?: boolean | undefined;
  /**
   * Determines if the menu enters a modal state when open.
   * - `true`: user interaction is limited to the menu: document page scroll is locked and pointer interactions on outside elements are disabled.
   * - `false`: user interaction with the rest of the document is allowed.
   *
   * On touch devices, a `true` modal blocks outside taps but leaves the page scrollable unless the popup spans nearly the full viewport width, matching native iOS behavior.
   *
   * Nested menus ignore this prop, and menus opened by hover are never modal.
   * @default true
   */
  modal?: boolean | undefined;
  /**
   * Event handler called when the menu is opened or closed.
   */
  onOpenChange?: ((open: boolean, eventDetails: MenuRoot.ChangeEventDetails) => void) | undefined;
  /**
   * Event handler called after any animations complete when the menu is opened or closed.
   */
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  /**
   * Callback fired when an item is highlighted or unhighlighted.
   * Receives the highlighted item element (or `undefined` if no item is highlighted) and details
   * containing the reason for the change, the event, and the item's text label.
   * The `reason` can be:
   * - `'keyboard'`: the highlight changed due to keyboard navigation.
   * - `'pointer'`: the highlight changed due to pointer hovering. The event may be a `MouseEvent`
   *   rather than a `PointerEvent`.
   * - `'none'`: the highlight changed for another reason, such as automatic highlighting while
   *   filtering, the item list changing, or the popup opening or closing.
   */
  onItemHighlighted?: ((highlightedItem: HTMLElement | undefined, eventDetails: MenuRoot.HighlightEventDetails) => void) | undefined;
  /**
   * Whether the menu is currently open.
   */
  open?: boolean | undefined;
  /**
   * The visual orientation of the menu.
   * Controls whether roving focus uses up/down or left/right arrow keys.
   * @default 'vertical'
   */
  orientation?: MenuRoot.Orientation | undefined;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * When in a submenu, determines whether pressing the Escape key
   * closes the entire menu, or only the current child menu.
   * @default false
   */
  closeParentOnEsc?: boolean | undefined;
  /**
   * A ref to imperative actions.
   * - `unmount`: Ends the closing phase of the menu after an externally controlled closing animation finishes.
   *   Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the menu completes closing on its own.
   *   Whether it leaves the DOM is decided by `keepMounted` on the portal.
   * - `close`: Closes the menu imperatively when called.
   */
  actionsRef?: React.RefObject<MenuRoot.Actions | null> | undefined;
  /**
   * ID of the trigger that the menu is associated with.
   * This is useful in conjunction with the `open` prop to create a controlled menu.
   * There's no need to specify this prop when the menu is uncontrolled (that is, when the `open` prop is not set).
   */
  triggerId?: string | null | undefined;
  /**
   * ID of the trigger that the menu is associated with.
   * This is useful in conjunction with the `defaultOpen` prop to create an initially open menu.
   */
  defaultTriggerId?: string | null | undefined;
  /**
   * A handle to associate the menu with a trigger.
   * If specified, allows external triggers to control the menu's open state.
   */
  handle?: MenuHandle<Payload> | undefined;
  /**
   * The content of the menu.
   * This can be a regular React node or a render function that receives the `payload` of the active trigger.
   */
  children?: React.ReactNode | PayloadChildRenderFunction<Payload>;
}
interface MenuRootActions {
  unmount: () => void;
  close: () => void;
}
type MenuRootChangeEventReason = typeof triggerHover | typeof triggerFocus | typeof triggerPress | typeof outsidePress | typeof focusOut | typeof listNavigation | typeof escapeKey | typeof itemPress | typeof closePress | typeof siblingOpen | typeof cancelOpen | typeof imperativeAction | typeof none;
type MenuRootChangeEventDetails = BaseUIChangeEventDetails<MenuRoot.ChangeEventReason> & {
  /** Prevents the popup from unmounting until the `unmount` action is called. */
  preventUnmountOnClose: () => void;
};
type MenuRootHighlightEventReason = typeof keyboard | typeof pointer | typeof none;
type MenuRootHighlightEventDetails = BaseUIHighlightEventDetails<MenuRoot.HighlightEventReason, {
  /**
   * The highlighted item's `label` prop, or its text content when the prop is not set.
   */
  label: string | undefined;
}>;
type MenuRootOrientation = 'horizontal' | 'vertical';
type MenuParent = {
  type: 'menu';
  store: MenuStore<unknown>;
} | {
  type: 'menubar';
  context: MenubarContext;
} | {
  type: 'context-menu';
  context: ContextMenuRootContext;
} | {
  type: 'nested-context-menu';
  context: ContextMenuRootContext;
  menuContext: MenuRootContext;
} | {
  type: undefined;
};
/**
 * Groups all parts of the menu.
 * Doesn't render its own HTML element.
 *
 * Documentation: [Base UI Menu](https://base-ui.com/react/components/menu)
 */
declare function MenuRoot<Payload>(props: MenuRoot.Props<Payload>): React.JSX.Element;
declare namespace MenuRoot {
  type State = MenuRootState;
  type Props<Payload = unknown> = MenuRootProps<Payload>;
  type Actions = MenuRootActions;
  type ChangeEventReason = MenuRootChangeEventReason;
  type ChangeEventDetails = MenuRootChangeEventDetails;
  type HighlightEventReason = MenuRootHighlightEventReason;
  type HighlightEventDetails = MenuRootHighlightEventDetails;
  type Orientation = MenuRootOrientation;
}

interface MenuCheckboxItemState {
  /**
   * Whether the checkbox item should ignore user interaction.
   */
  disabled: boolean;
  /**
   * Whether the checkbox item is currently highlighted.
   */
  highlighted: boolean;
  /**
   * Whether the checkbox item is currently ticked.
   */
  checked: boolean;
}
interface MenuCheckboxItemProps extends NonNativeButtonProps, BaseUIComponentProps<'div', MenuCheckboxItemState> {
  /**
   * Whether the checkbox item is currently ticked.
   *
   * To render an uncontrolled checkbox item, use the `defaultChecked` prop instead.
   */
  checked?: boolean | undefined;
  /**
   * Whether the checkbox item is initially ticked.
   *
   * To render a controlled checkbox item, use the `checked` prop instead.
   * @default false
   */
  defaultChecked?: boolean | undefined;
  /**
   * Event handler called when the checkbox item is ticked or unticked.
   */
  onCheckedChange?: ((checked: boolean, eventDetails: MenuCheckboxItem.ChangeEventDetails) => void) | undefined;
  /**
   * The click handler for the menu item.
   */
  onClick?: BaseUIComponentProps<'div', MenuCheckboxItemState>['onClick'] | undefined;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Overrides the text used for keyboard text navigation and filtering.
   * Falls back to the rendered text when not provided.
   */
  label?: string | undefined;
  /**
   * @ignore
   */
  id?: string | undefined;
  /**
   * Whether to close the menu when the item is clicked.
   * @default false
   */
  closeOnClick?: boolean | undefined;
}
type MenuCheckboxItemChangeEventReason = MenuRoot.ChangeEventReason;
type MenuCheckboxItemChangeEventDetails = MenuRoot.ChangeEventDetails;
/**
 * A menu item that toggles a setting on or off.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Menu](https://base-ui.com/react/components/menu)
 */
declare const MenuCheckboxItem: React.ForwardRefExoticComponent<Omit<MenuCheckboxItemProps, "ref"> & React.RefAttributes<HTMLElement>>;
declare namespace MenuCheckboxItem {
  type State = MenuCheckboxItemState;
  type Props = MenuCheckboxItemProps;
  type ChangeEventReason = MenuCheckboxItemChangeEventReason;
  type ChangeEventDetails = MenuCheckboxItemChangeEventDetails;
}

interface MenuGroupProps extends BaseUIComponentProps<'div', MenuGroupState> {
  /**
   * The content of the component.
   */
  children?: React.ReactNode;
}
interface MenuGroupState {}
/**
 * Groups related menu items with the corresponding label.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Menu](https://base-ui.com/react/components/menu)
 */
declare const MenuGroup: React.ForwardRefExoticComponent<Omit<MenuGroupProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace MenuGroup {
  type Props = MenuGroupProps;
  type State = MenuGroupState;
}

interface MenuItemState {
  /**
   * Whether the item should ignore user interaction.
   */
  disabled: boolean;
  /**
   * Whether the item is highlighted.
   */
  highlighted: boolean;
}
interface MenuItemProps extends NonNativeButtonProps, BaseUIComponentProps<'div', MenuItemState> {
  /**
   * The click handler for the menu item.
   */
  onClick?: BaseUIComponentProps<'div', MenuItemState>['onClick'] | undefined;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Overrides the text used for keyboard text navigation and filtering.
   * Falls back to the rendered text when not provided.
   */
  label?: string | undefined;
  /**
   * @ignore
   */
  id?: string | undefined;
  /**
   * Whether to close the menu when the item is clicked.
   *
   * @default true
   */
  closeOnClick?: boolean | undefined;
}
/**
 * An individual interactive item in the menu.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Menu](https://base-ui.com/react/components/menu)
 */
declare const MenuItem: React.ForwardRefExoticComponent<Omit<MenuItemProps, "ref"> & React.RefAttributes<HTMLElement>>;
declare namespace MenuItem {
  type State = MenuItemState;
  type Props = MenuItemProps;
}

interface MenuPopupProps extends BaseUIComponentProps<'div', MenuPopupState> {
  children?: React.ReactNode;
  /**
   * @ignore
   */
  id?: string | undefined;
  /**
   * Determines the element to focus when the menu is closed.
   *
   * - `false`: Do not move focus.
   * - `true`: Move focus based on the default behavior (trigger or previously focused element).
   * - `RefObject`: Move focus to the ref element.
   * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
   *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to do nothing.
   */
  finalFocus?: boolean | React.RefObject<HTMLElement | null> | ((closeType: InteractionType) => boolean | HTMLElement | null | void) | undefined;
}
interface MenuPopupState {
  /**
   * The transition status of the component.
   */
  transitionStatus: TransitionStatus;
  /**
   * The side of the anchor the component is placed on.
   */
  side: Side;
  /**
   * The alignment of the component relative to the anchor.
   */
  align: Align;
  /**
   * Whether the menu is currently open.
   */
  open: boolean;
  /**
   * Whether the component is nested.
   */
  nested: boolean;
  /**
   * Whether transitions should be skipped.
   */
  instant: 'dismiss' | 'click' | 'group' | 'trigger-change' | undefined;
}
/**
 * A container for the menu items.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Menu](https://base-ui.com/react/components/menu)
 */
declare const MenuPopup: React.ForwardRefExoticComponent<Omit<MenuPopupProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace MenuPopup {
  type Props = MenuPopupProps;
  type State = MenuPopupState;
}

interface MenuRadioGroupProps<Value = any> extends BaseUIComponentProps<'div', MenuRadioGroupState> {
  /**
   * The content of the component.
   */
  children?: React.ReactNode;
  /**
   * The controlled value of the radio item that should be currently selected.
   *
   * To render an uncontrolled radio group, use the `defaultValue` prop instead.
   */
  value?: Value | undefined;
  /**
   * The uncontrolled value of the radio item that should be initially selected.
   *
   * To render a controlled radio group, use the `value` prop instead.
   */
  defaultValue?: Value | undefined;
  /**
   * Function called when the selected value changes.
   */
  onValueChange?: ((value: Value, eventDetails: MenuRadioGroup.ChangeEventDetails) => void) | undefined;
  /**
   * Whether the component should ignore user interaction.
   *
   * @default false
   */
  disabled?: boolean | undefined;
}
interface MenuRadioGroupState {
  /**
   * Whether the component is disabled.
   */
  disabled: boolean;
}
type MenuRadioGroupChangeEventReason = MenuRoot.ChangeEventReason;
type MenuRadioGroupChangeEventDetails = MenuRoot.ChangeEventDetails;
/**
 * Groups related radio items.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Menu](https://base-ui.com/react/components/menu)
 */
declare const MenuRadioGroup: {
  <Value = any>(props: MenuRadioGroup.Props<Value>): React.JSX.Element;
};
declare namespace MenuRadioGroup {
  type Props<Value = any> = MenuRadioGroupProps<Value>;
  type State = MenuRadioGroupState;
  type ChangeEventReason = MenuRadioGroupChangeEventReason;
  type ChangeEventDetails = MenuRadioGroupChangeEventDetails;
}

interface MenuRadioItemState {
  /**
   * Whether the radio item should ignore user interaction.
   */
  disabled: boolean;
  /**
   * Whether the radio item is currently highlighted.
   */
  highlighted: boolean;
  /**
   * Whether the radio item is currently selected.
   */
  checked: boolean;
}
interface MenuRadioItemProps extends NonNativeButtonProps, BaseUIComponentProps<'div', MenuRadioItemState> {
  /**
   * Value of the radio item.
   * This is the value that will be set in the MenuRadioGroup when the item is selected.
   */
  value: any;
  /**
   * The click handler for the menu item.
   */
  onClick?: BaseUIComponentProps<'div', MenuRadioItemState>['onClick'] | undefined;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Overrides the text used for keyboard text navigation and filtering.
   * Falls back to the rendered text when not provided.
   */
  label?: string | undefined;
  /**
   * @ignore
   */
  id?: string | undefined;
  /**
   * Whether to close the menu when the item is clicked.
   * @default false
   */
  closeOnClick?: boolean | undefined;
}
/**
 * A menu item that works like a radio button in a given group.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Menu](https://base-ui.com/react/components/menu)
 */
declare const MenuRadioItem: React.ForwardRefExoticComponent<Omit<MenuRadioItemProps, "ref"> & React.RefAttributes<HTMLElement>>;
declare namespace MenuRadioItem {
  type State = MenuRadioItemState;
  type Props = MenuRadioItemProps;
}

interface MenuSubmenuRootProps extends Omit<MenuRoot.Props, 'modal' | 'openOnHover' | 'onOpenChange' | 'handle' | 'triggerId' | 'defaultTriggerId' | 'children'> {
  /**
   * Event handler called when the menu is opened or closed.
   */
  onOpenChange?: ((open: boolean, eventDetails: MenuSubmenuRoot.ChangeEventDetails) => void) | undefined;
  /**
   * When in a submenu, determines whether pressing the Escape key
   * closes the entire menu, or only the current child menu.
   * @default false
   */
  closeParentOnEsc?: boolean | undefined;
  /**
   * The content of the submenu.
   */
  children?: React.ReactNode;
}
interface MenuSubmenuRootState {}
type MenuSubmenuRootChangeEventReason = MenuRoot.ChangeEventReason;
type MenuSubmenuRootChangeEventDetails = MenuRoot.ChangeEventDetails;
/**
 * Groups all parts of a submenu.
 * Doesn't render its own HTML element.
 *
 * Documentation: [Base UI Menu](https://base-ui.com/react/components/menu)
 */
declare function MenuSubmenuRoot(props: MenuSubmenuRoot.Props): React.JSX.Element;
declare namespace MenuSubmenuRoot {
  type Props = MenuSubmenuRootProps;
  type State = MenuSubmenuRootState;
  type ChangeEventReason = MenuSubmenuRootChangeEventReason;
  type ChangeEventDetails = MenuSubmenuRootChangeEventDetails;
}

interface SeparatorProps$1 extends BaseUIComponentProps<'div', SeparatorState> {
  /**
   * The orientation of the separator.
   * @default 'horizontal'
   */
  orientation?: Orientation | undefined;
}
interface SeparatorState {
  /**
   * The orientation of the separator.
   */
  orientation: Orientation;
}
/**
 * A separator element accessible to screen readers.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Separator](https://base-ui.com/react/components/separator)
 */
declare const Separator$1: React.ForwardRefExoticComponent<Omit<SeparatorProps$1, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace Separator$1 {
  type Props = SeparatorProps$1;
  type State = SeparatorState;
}

interface MenuSubmenuTriggerState {
  /**
   * Whether the component should ignore user interaction.
   */
  disabled: boolean;
  /**
   * Whether the item is highlighted.
   */
  highlighted: boolean;
  /**
   * Whether the menu is currently open.
   */
  open: boolean;
}
interface MenuSubmenuTriggerProps extends NonNativeButtonProps, BaseUIComponentProps<'div', MenuSubmenuTriggerState> {
  onClick?: BaseUIComponentProps<'div', MenuSubmenuTriggerState>['onClick'] | undefined;
  /**
   * Overrides the text used for keyboard text navigation and filtering.
   * Falls back to the rendered text when not provided.
   */
  label?: string | undefined;
  /**
   * @ignore
   */
  id?: string | undefined;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * How long to wait before the menu may be opened on hover. Specified in milliseconds.
   *
   * Requires the `openOnHover` prop.
   * @default 100
   */
  delay?: number | undefined;
  /**
   * How long to wait before closing the menu that was opened on hover.
   * Specified in milliseconds.
   *
   * Requires the `openOnHover` prop.
   * @default 0
   */
  closeDelay?: number | undefined;
  /**
   * Whether the menu should also open when the trigger is hovered.
   * @default true
   */
  openOnHover?: boolean | undefined;
}
/**
 * A menu item that opens a submenu.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Menu](https://base-ui.com/react/components/menu)
 */
declare const MenuSubmenuTrigger: React.ForwardRefExoticComponent<Omit<MenuSubmenuTriggerProps, "ref"> & React.RefAttributes<HTMLElement>>;
declare namespace MenuSubmenuTrigger {
  type Props = MenuSubmenuTriggerProps;
  type State = MenuSubmenuTriggerState;
}

interface ContextMenuRootState {}
interface ContextMenuRootProps extends Omit<MenuRoot.Props, 'handle' | 'triggerId' | 'defaultTriggerId' | 'modal' | 'openOnHover' | 'delay' | 'closeDelay' | 'closeParentOnEsc' | 'onOpenChange' | 'actionsRef' | 'children'> {
  /**
   * Event handler called when the menu is opened or closed.
   */
  onOpenChange?: ((open: boolean, eventDetails: ContextMenuRoot.ChangeEventDetails) => void) | undefined;
  /**
   * A ref to imperative actions.
   * - `unmount`: Ends the closing phase of the menu after an externally controlled closing animation finishes.
   * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the menu completes closing on its own.
   * Whether it leaves the DOM is decided by `keepMounted` on the portal.
   * - `close`: Closes the menu imperatively when called.
   */
  actionsRef?: React.RefObject<ContextMenuRoot.Actions | null> | undefined;
  /**
   * @ignore
   * @deprecated This prop has no effect on Context Menu.
   */
  closeParentOnEsc?: MenuRoot.Props['closeParentOnEsc'] | undefined;
  children?: React.ReactNode | undefined;
}
type ContextMenuRootActions = MenuRoot.Actions;
type ContextMenuRootChangeEventReason = MenuRoot.ChangeEventReason;
type ContextMenuRootChangeEventDetails = BaseUIChangeEventDetails<ContextMenuRoot.ChangeEventReason>;
/**
 * A component that creates a context menu activated by right clicking or long pressing.
 * Doesn't render its own HTML element.
 *
 * Documentation: [Base UI Context Menu](https://base-ui.com/react/components/context-menu)
 */
declare function ContextMenuRoot(props: ContextMenuRoot.Props): React.JSX.Element;
declare namespace ContextMenuRoot {
  type State = ContextMenuRootState;
  type Props = ContextMenuRootProps;
  type Actions = ContextMenuRootActions;
  type ChangeEventReason = ContextMenuRootChangeEventReason;
  type ChangeEventDetails = ContextMenuRootChangeEventDetails;
}

interface DialogCloseProps extends NativeButtonProps, BaseUIComponentProps<'button', DialogCloseState> {}
interface DialogCloseState {
  /**
   * Whether the button is currently disabled.
   */
  disabled: boolean;
}
/**
 * A button that closes the dialog.
 * Renders a `<button>` element.
 *
 * Documentation: [Base UI Dialog](https://base-ui.com/react/components/dialog)
 */
declare const DialogClose$1: React.ForwardRefExoticComponent<Omit<DialogCloseProps, "ref"> & React.RefAttributes<HTMLButtonElement>>;
declare namespace DialogClose$1 {
  type Props = DialogCloseProps;
  type State = DialogCloseState;
}

interface DialogDescriptionProps extends BaseUIComponentProps<'p', DialogDescriptionState> {}
interface DialogDescriptionState {}
/**
 * A paragraph with additional information about the dialog.
 * Renders a `<p>` element.
 *
 * Documentation: [Base UI Dialog](https://base-ui.com/react/components/dialog)
 */
declare const DialogDescription$1: React.ForwardRefExoticComponent<Omit<DialogDescriptionProps, "ref"> & React.RefAttributes<HTMLParagraphElement>>;
declare namespace DialogDescription$1 {
  type Props = DialogDescriptionProps;
  type State = DialogDescriptionState;
}

interface DialogPopupProps extends BaseUIComponentProps<'div', DialogPopupState> {
  /**
   * Determines the element to focus when the dialog is opened.
   * By default, focus moves to the first tabbable element inside the popup, except when the dialog
   * is opened by touch — then the popup itself is focused to avoid opening the virtual keyboard.
   *
   * - `false`: Do not move focus.
   * - `true`: Move focus based on the default behavior (first tabbable element or popup).
   * - `RefObject`: Move focus to the ref element.
   * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
   *   Return an element to focus, `true` to use the default behavior, `null` to fall back to the default behavior, or `false`/`undefined` to do nothing.
   */
  initialFocus?: boolean | React.RefObject<HTMLElement | null> | ((openType: InteractionType) => boolean | HTMLElement | null | void) | undefined;
  /**
   * Determines the element to focus when the dialog is closed.
   *
   * - `false`: Do not move focus.
   * - `true`: Move focus based on the default behavior (trigger or previously focused element).
   * - `RefObject`: Move focus to the ref element.
   * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
   *   Return an element to focus, `true` to use the default behavior, `null` to fall back to the default behavior, or `false`/`undefined` to do nothing.
   */
  finalFocus?: boolean | React.RefObject<HTMLElement | null> | ((closeType: InteractionType) => boolean | HTMLElement | null | void) | undefined;
}
interface DialogPopupState {
  /**
   * Whether the dialog is currently open.
   */
  open: boolean;
  /**
   * The transition status of the component.
   */
  transitionStatus: TransitionStatus;
  /**
   * Whether the dialog is nested within a parent dialog.
   */
  nested: boolean;
  /**
   * Whether the dialog has nested dialogs open.
   */
  nestedDialogOpen: boolean;
}
/**
 * A container for the dialog contents.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Dialog](https://base-ui.com/react/components/dialog)
 */
declare const DialogPopup: React.ForwardRefExoticComponent<Omit<DialogPopupProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace DialogPopup {
  type Props = DialogPopupProps;
  type State = DialogPopupState;
}

interface DialogTitleProps extends BaseUIComponentProps<'h2', DialogTitleState> {}
interface DialogTitleState {}
/**
 * A heading that labels the dialog.
 * Renders an `<h2>` element.
 *
 * Documentation: [Base UI Dialog](https://base-ui.com/react/components/dialog)
 */
declare const DialogTitle$1: React.ForwardRefExoticComponent<Omit<DialogTitleProps, "ref"> & React.RefAttributes<HTMLHeadingElement>>;
declare namespace DialogTitle$1 {
  type Props = DialogTitleProps;
  type State = DialogTitleState;
}

interface DialogTriggerProps$1<Payload = unknown> extends NativeButtonProps, BaseUIComponentProps<'button', DialogTriggerState> {
  /**
   * A handle to associate the trigger with a dialog.
   * Can be created with the Dialog.createHandle() method.
   */
  handle?: DialogHandle<Payload> | undefined;
  /**
   * A payload to pass to the dialog when it is opened.
   */
  payload?: Payload | undefined;
  /**
   * ID of the trigger. In addition to being forwarded to the rendered element,
   * it is also used to specify the active trigger for the dialog in controlled mode (with the DialogRoot `triggerId` prop).
   */
  id?: string | undefined;
}
interface DialogTriggerState {
  /**
   * Whether the trigger is currently disabled.
   */
  disabled: boolean;
  /**
   * Whether the dialog is currently open and was opened by this trigger.
   */
  open: boolean;
}
/**
 * A button that opens the dialog.
 * Renders a `<button>` element.
 *
 * Documentation: [Base UI Dialog](https://base-ui.com/react/components/dialog)
 */
declare const DialogTrigger$1: DialogTrigger$1;
interface DialogTrigger$1 {
  <Payload>(componentProps: DialogTriggerProps$1<Payload> & React.RefAttributes<HTMLElement>): React.JSX.Element;
}
declare namespace DialogTrigger$1 {
  type Props<Payload = unknown> = DialogTriggerProps$1<Payload>;
  type State = DialogTriggerState;
}

interface FieldControlState extends FieldRootState {}
interface FieldControlProps extends BaseUIComponentProps<'input', FieldControlState> {
  /**
   * Callback fired when the `value` changes. Use when controlled.
   */
  onValueChange?: ((value: string, eventDetails: FieldControl.ChangeEventDetails) => void) | undefined;
  defaultValue?: React.ComponentProps<'input'>['defaultValue'] | undefined;
}
type FieldControlChangeEventReason = typeof none;
type FieldControlChangeEventDetails = BaseUIChangeEventDetails<FieldControl.ChangeEventReason>;
/**
 * The form control to label and validate.
 * Renders an `<input>` element.
 *
 * You can omit this part and use any Base UI input component instead. For example,
 * [Input](https://base-ui.com/react/components/input), [Checkbox](https://base-ui.com/react/components/checkbox),
 * or [Select](https://base-ui.com/react/components/select), among others, will work with Field out of the box.
 *
 * Documentation: [Base UI Field](https://base-ui.com/react/components/field)
 */
declare const FieldControl: React.ForwardRefExoticComponent<Omit<FieldControlProps, "ref"> & React.RefAttributes<HTMLElement>>;
declare namespace FieldControl {
  type State = FieldControlState;
  type Props = FieldControlProps;
  type ChangeEventReason = FieldControlChangeEventReason;
  type ChangeEventDetails = FieldControlChangeEventDetails;
}

interface InputProps$1 extends BaseUIComponentProps<'input', InputState> {
  /**
   * Callback fired when the `value` changes. Use when controlled.
   */
  onValueChange?: ((value: string, eventDetails: Input$1.ChangeEventDetails) => void) | undefined;
  /**
   * The default value of the input. Use when uncontrolled.
   */
  defaultValue?: FieldControl.Props['defaultValue'] | undefined;
  /**
   * The value of the input. Use when controlled.
   */
  value?: React.ComponentProps<'input'>['value'] | undefined;
}
interface InputState extends FieldControlState {}
type InputChangeEventReason = FieldControl.ChangeEventReason;
type InputChangeEventDetails = FieldControl.ChangeEventDetails;
/**
 * A native input element that automatically works with [Field](https://base-ui.com/react/components/field).
 * Renders an `<input>` element.
 *
 * Documentation: [Base UI Input](https://base-ui.com/react/components/input)
 */
declare const Input$1: React.ForwardRefExoticComponent<Omit<InputProps$1, "ref"> & React.RefAttributes<HTMLElement>>;
declare namespace Input$1 {
  type Props = InputProps$1;
  type State = InputState;
  type ChangeEventReason = InputChangeEventReason;
  type ChangeEventDetails = InputChangeEventDetails;
}

type State$2<Payload> = PopupStoreState<Payload> & {
  disabled: boolean;
  instantType: 'dismiss' | 'click' | 'focus' | 'trigger-change' | undefined;
  modal: boolean | 'trap-focus';
  focusManagerModal: boolean;
  openMethod: InteractionType | null;
  openChangeReason: PopoverRoot.ChangeEventReason | null;
  titleElementId: string | undefined;
  descriptionElementId: string | undefined;
  openOnHover: boolean;
  closeDelay: number;
  adaptiveOrigin: AdaptiveOriginMiddleware | undefined;
};
type Context$2 = PopupStoreContext<PopoverRoot.ChangeEventDetails> & {
  readonly triggerFocusTargetRef: React.RefObject<HTMLElement | null>;
  readonly beforeTriggerFocusGuardRef: React.RefObject<HTMLElement | null>;
  readonly beforeContentFocusGuardRef: React.RefObject<HTMLElement | null>;
  readonly stickIfOpenTimeout: Timeout;
  stickIfOpen: boolean;
};
declare const selectors$2: {
  open: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => boolean;
  mounted: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => boolean;
  transitionStatus: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => TransitionStatus;
  triggerCount: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => number;
  popupTree: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => PopupTreeRegistry | null;
  popupNodeId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | undefined;
  popupParentNodeId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | null;
  preventUnmountingOnClose: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => boolean;
  payload: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => unknown;
  activeTriggerId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | null;
  activeTriggerElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => Element | null;
  popupId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | undefined;
  isTriggerActive: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => boolean;
  isOpenedByTrigger: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => boolean;
  isMountedByTrigger: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => boolean;
  triggerProps: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, isActive: boolean) => HTMLProps;
  triggerPopupId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => string | undefined;
  popupProps: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => HTMLProps;
  popupElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => HTMLElement | null;
  positionerElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => HTMLElement | null;
  defaultPopupId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | undefined;
  anchorElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => Element | null;
  anchor: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => ReferenceType | null;
  disabled: (state: State$2<unknown>) => boolean;
  instantType: (state: State$2<unknown>) => "click" | "dismiss" | "focus" | "trigger-change" | undefined;
  openMethod: (state: State$2<unknown>) => InteractionType | null;
  openChangeReason: (state: State$2<unknown>) => "close-press" | "escape-key" | "focus-out" | "imperative-action" | "none" | "outside-press" | "trigger-focus" | "trigger-hover" | "trigger-press" | null;
  isPressOpenedByTrigger: (state: State$2<unknown>, triggerId: string | undefined) => boolean;
  isTouchPressOpen: (state: State$2<unknown>, openOnHover: boolean) => boolean;
  hasTriggerFocusGuards: (state: State$2<unknown>, triggerId: string | undefined) => boolean;
  modal: (state: State$2<unknown>) => "trap-focus" | boolean;
  titleElementId: (state: State$2<unknown>) => string | undefined;
  descriptionElementId: (state: State$2<unknown>) => string | undefined;
  openOnHover: (state: State$2<unknown>) => boolean;
  closeDelay: (state: State$2<unknown>) => number;
  adaptiveOrigin: (state: State$2<unknown>) => AdaptiveOriginMiddleware | undefined;
};
type Selectors$1 = typeof selectors$2;
/**
 * The store view that detached handle-backed triggers read from. Both the real `PopoverStore` and
 * the inert fallback store satisfy it, so a trigger can read from whichever store the handle
 * currently exposes. Narrowed to the members a trigger actually uses — the trigger-data members plus
 * `setOpen` (called by the focus guards) — so the exposed surface can't bypass the open-change
 * pipeline; on the detached fallback store every one of these mutations is a no-op.
 */
type PopoverHandleStore<Payload> = Pick<PopoverStore<Payload>, PopupTriggerStoreKeys | 'setOpen'>;
declare class PopoverStore<Payload> extends BasePopupStore<State$2<Payload>, Context$2, Selectors$1, PopoverRoot.ChangeEventDetails> {
  constructor(initialState: Partial<State$2<Payload>>, defaultPopupId: string | undefined);
  protected prepareOpenChange(nextOpen: boolean, eventDetails: PopoverRoot.ChangeEventDetails): {
    instantType: "click" | "dismiss" | "focus" | undefined;
  };
  protected prepareOpenPropChange(): {
    instantType: undefined;
  };
  protected prepareUnmount(): {
    openChangeReason: null;
  };
}

/**
 * Controls a Popover imperatively and associates detached `Popover.Trigger` components with a
 * `Popover.Root`. Create one with `Popover.createHandle()` and pass it to the `handle` prop of the
 * root and of any triggers rendered outside of it.
 *
 * The imperative methods take effect only while a root using this handle is mounted; calls made
 * before a root attaches (or after it unmounts) are ignored.
 */
declare class PopoverHandle<Payload> extends BasePopupHandle<PopoverHandleStore<Payload>, PopoverStore<Payload>> {
  constructor();
}

interface PopoverRootState {}
interface PopoverRootProps<Payload = unknown> {
  /**
   * Whether the popover is initially open.
   *
   * To render a controlled popover, use the `open` prop instead.
   * @default false
   */
  defaultOpen?: boolean | undefined;
  /**
   * Whether the popover is currently open.
   */
  open?: boolean | undefined;
  /**
   * Event handler called when the popover is opened or closed.
   */
  onOpenChange?: ((open: boolean, eventDetails: PopoverRoot.ChangeEventDetails) => void) | undefined;
  /**
   * Event handler called after any animations complete when the popover is opened or closed.
   */
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  /**
   * A ref to imperative actions.
   * - `unmount`: Ends the closing phase of the popover after an externally controlled closing animation finishes.
   * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the popover completes closing on its own.
   * Whether it leaves the DOM is decided by `keepMounted` on the portal.
   * - `close`: Closes the popover imperatively when called.
   */
  actionsRef?: React.RefObject<PopoverRoot.Actions | null> | undefined;
  /**
   * Determines if the popover enters a modal state when open.
   * - `true`: user interaction is limited to the popover: document page scroll is locked, and pointer interactions on outside elements are disabled.
   * - `false`: user interaction with the rest of the document is allowed.
   * - `'trap-focus'`: focus is trapped inside the popover, but document page scroll is not locked and pointer interactions outside of it remain enabled.
   *
   * On touch devices, a `true` modal blocks outside taps but leaves the page scrollable unless the popup spans nearly the full viewport width, matching native iOS behavior.
   *
   * When `modal` is `true`, focus trapping is enabled only if `<Popover.Close>` is rendered
   * inside `<Popover.Popup>`. It can be visually hidden with your own CSS if needed, such as
   * Tailwind's `sr-only` utility.
   *
   * When `modal` is `'trap-focus'`, render `<Popover.Close>` inside `<Popover.Popup>` so touch
   * screen readers can escape the popup.
   * @default false
   */
  modal?: boolean | 'trap-focus' | undefined;
  /**
   * ID of the trigger that the popover is associated with.
   * This is useful in conjunction with the `open` prop to create a controlled popover.
   * There's no need to specify this prop when the popover is uncontrolled (that is, when the `open` prop is not set).
   */
  triggerId?: string | null | undefined;
  /**
   * ID of the trigger that the popover is associated with.
   * This is useful in conjunction with the `defaultOpen` prop to create an initially open popover.
   */
  defaultTriggerId?: string | null | undefined;
  /**
   * A handle to associate the popover with a trigger.
   * If specified, allows external triggers to control the popover's open state.
   */
  handle?: PopoverHandle<Payload> | undefined;
  /**
   * The content of the popover.
   * This can be a regular React node or a render function that receives the `payload` of the active trigger.
   */
  children?: React.ReactNode | PayloadChildRenderFunction<Payload>;
}
interface PopoverRootActions {
  unmount: () => void;
  close: () => void;
}
type PopoverRootChangeEventReason = typeof triggerHover | typeof triggerFocus | typeof triggerPress | typeof outsidePress | typeof escapeKey | typeof closePress | typeof focusOut | typeof imperativeAction | typeof none;
type PopoverRootChangeEventDetails = BaseUIChangeEventDetails<PopoverRoot.ChangeEventReason> & {
  /** Prevents the popup from unmounting until the `unmount` action is called. */
  preventUnmountOnClose: () => void;
};
/**
 * Groups all parts of the popover.
 * Doesn't render its own HTML element.
 *
 * Documentation: [Base UI Popover](https://base-ui.com/react/components/popover)
 */
declare function PopoverRoot<Payload = unknown>(props: PopoverRoot.Props<Payload>): React.JSX.Element;
declare namespace PopoverRoot {
  type State = PopoverRootState;
  type Props<Payload = unknown> = PopoverRootProps<Payload>;
  type Actions = PopoverRootActions;
  type ChangeEventReason = PopoverRootChangeEventReason;
  type ChangeEventDetails = PopoverRootChangeEventDetails;
}

interface PopoverTriggerState {
  /**
   * Whether the trigger is currently disabled.
   */
  disabled: boolean;
  /**
   * Whether the popover is currently open and was opened by this trigger.
   */
  open: boolean;
}
type PopoverTriggerProps$1<Payload = unknown> = NativeButtonProps & BaseUIComponentProps<'button', PopoverTriggerState> & {
  /**
   * Whether the component renders a native `<button>` element when replacing it
   * via the `render` prop.
   * Set to `false` if the rendered element is not a button (e.g. `<div>`).
   * @default true
   */
  nativeButton?: boolean | undefined;
  /**
   * A handle to associate the trigger with a popover.
   */
  handle?: PopoverHandle<Payload> | undefined;
  /**
   * A payload to pass to the popover when it is opened.
   */
  payload?: Payload | undefined;
  /**
   * ID of the trigger. In addition to being forwarded to the rendered element,
   * it is also used to specify the active trigger for the popover in controlled mode (with the PopoverRoot `triggerId` prop).
   */
  id?: string | undefined;
  /**
   * Whether the popover should also open when the trigger is hovered.
   * @default false
   */
  openOnHover?: boolean | undefined;
  /**
   * How long to wait before the popover may be opened on hover. Specified in milliseconds.
   *
   * Requires the `openOnHover` prop.
   * @default 300
   */
  delay?: number | undefined;
  /**
   * How long to wait before closing the popover that was opened on hover.
   * Specified in milliseconds.
   *
   * Requires the `openOnHover` prop.
   * @default 0
   */
  closeDelay?: number | undefined;
};
/**
 * A button that opens the popover.
 * Renders a `<button>` element.
 *
 * Documentation: [Base UI Popover](https://base-ui.com/react/components/popover)
 */
declare const PopoverTrigger$1: PopoverTrigger$1;
interface PopoverTrigger$1 {
  <Payload>(componentProps: PopoverTriggerProps$1<Payload> & React.RefAttributes<HTMLElement>): React.JSX.Element;
}
declare namespace PopoverTrigger$1 {
  type State = PopoverTriggerState;
  type Props<Payload = unknown> = PopoverTriggerProps$1<Payload>;
}

interface PopoverPopupState {
  /**
   * Whether the popover is currently open.
   */
  open: boolean;
  /**
   * The side of the anchor the component is placed on.
   */
  side: Side;
  /**
   * The alignment of the component relative to the anchor.
   */
  align: Align;
  /**
   * The transition status of the component.
   */
  transitionStatus: TransitionStatus;
  /**
   * Whether transitions should be skipped.
   */
  instant: 'dismiss' | 'click' | 'focus' | 'trigger-change' | undefined;
}
interface PopoverPopupProps extends BaseUIComponentProps<'div', PopoverPopupState> {
  /**
   * Determines the element to focus when the popover is opened.
   * By default, focus moves to the first tabbable element inside the popup, except when the popover
   * is opened by touch — then the popup itself is focused to avoid opening the virtual keyboard.
   *
   * - `false`: Do not move focus.
   * - `true`: Move focus based on the default behavior (first tabbable element or popup).
   * - `RefObject`: Move focus to the ref element.
   * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
   *   Return an element to focus, `true` to use the default behavior, `null` to fall back to the default behavior, or `false`/`undefined` to do nothing.
   */
  initialFocus?: boolean | React.RefObject<HTMLElement | null> | ((openType: InteractionType) => void | boolean | HTMLElement | null) | undefined;
  /**
   * Determines the element to focus when the popover is closed.
   *
   * - `false`: Do not move focus.
   * - `true`: Move focus based on the default behavior (trigger or previously focused element).
   * - `RefObject`: Move focus to the ref element.
   * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
   *   Return an element to focus, `true` to use the default behavior, `null` to fall back to the default behavior, or `false`/`undefined` to do nothing.
   */
  finalFocus?: boolean | React.RefObject<HTMLElement | null> | ((closeType: InteractionType) => void | boolean | HTMLElement | null) | undefined;
}
/**
 * A container for the popover contents.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Popover](https://base-ui.com/react/components/popover)
 */
declare const PopoverPopup: React.ForwardRefExoticComponent<Omit<PopoverPopupProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace PopoverPopup {
  type State = PopoverPopupState;
  type Props = PopoverPopupProps;
}

interface PopoverTitleState {}
interface PopoverTitleProps extends BaseUIComponentProps<'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6', PopoverTitleState> {}
/**
 * A heading that labels the popover.
 * Renders an `<h2>` element.
 *
 * Documentation: [Base UI Popover](https://base-ui.com/react/components/popover)
 */
declare const PopoverTitle$1: React.ForwardRefExoticComponent<Omit<PopoverTitleProps, "ref"> & React.RefAttributes<HTMLHeadingElement>>;
declare namespace PopoverTitle$1 {
  type State = PopoverTitleState;
  type Props = PopoverTitleProps;
}

interface PopoverDescriptionState {}
interface PopoverDescriptionProps extends BaseUIComponentProps<'p', PopoverDescriptionState> {}
/**
 * A paragraph with additional information about the popover.
 * Renders a `<p>` element.
 *
 * Documentation: [Base UI Popover](https://base-ui.com/react/components/popover)
 */
declare const PopoverDescription$1: React.ForwardRefExoticComponent<Omit<PopoverDescriptionProps, "ref"> & React.RefAttributes<HTMLParagraphElement>>;
declare namespace PopoverDescription$1 {
  type State = PopoverDescriptionState;
  type Props = PopoverDescriptionProps;
}

type ProgressStatus = 'indeterminate' | 'progressing' | 'complete';
interface ProgressRootState {
  /**
   * The current status.
   */
  status: ProgressStatus;
}
interface ProgressRootProps extends BaseUIComponentProps<'div', ProgressRootState> {
  /**
   * A string value that provides a user-friendly name for `aria-valuenow`, the current value of the progress bar.
   */
  'aria-valuetext'?: React.AriaAttributes['aria-valuetext'] | undefined;
  /**
   * Options to format the value.
   */
  format?: Intl.NumberFormatOptions | undefined;
  /**
   * Accepts a function which returns a string value that provides a human-readable text alternative for the current value of the progress bar.
   */
  getAriaValueText?: ((formattedValue: string, value: number | null) => string) | undefined;
  /**
   * The locale used by `Intl.NumberFormat` when formatting the value.
   * Defaults to the user's runtime locale.
   * When server rendering, `en-US` is used until hydration.
   */
  locale?: Intl.LocalesArgument | undefined;
  /**
   * The maximum value.
   * @default 100
   */
  max?: number | undefined;
  /**
   * The minimum value.
   * @default 0
   */
  min?: number | undefined;
  /**
   * The current value. The component is indeterminate when value is `null`.
   */
  value: number | null;
}
/**
 * Groups all parts of the progress bar and provides the task completion status to screen readers.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Progress](https://base-ui.com/react/components/progress)
 */
declare const ProgressRoot: React.ForwardRefExoticComponent<Omit<ProgressRootProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace ProgressRoot {
  type State = ProgressRootState;
  type Props = ProgressRootProps;
}

type SelectInputValue<Value, Multiple extends boolean | undefined> = Multiple extends true ? readonly Value[] : Value;
type SelectOutputValue<Value, Multiple extends boolean | undefined> = Multiple extends true ? Value[] : Value;
interface SelectRootProps<Value, Multiple extends boolean | undefined = false> {
  children?: React.ReactNode;
  /**
   * A ref to access the hidden input element.
   */
  inputRef?: React.Ref<HTMLInputElement> | undefined;
  /**
   * Identifies the field when a form is submitted.
   */
  name?: string | undefined;
  /**
   * Identifies the form that owns the hidden input.
   * Useful when the select is rendered outside the form.
   */
  form?: string | undefined;
  /**
   * Provides a hint to the browser for autofill.
   * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete
   */
  autoComplete?: string | undefined;
  /**
   * The id of the Select.
   */
  id?: string | undefined;
  /**
   * Whether the user must choose a value before submitting a form.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * Whether the user should be unable to choose a different option from the select popup.
   * @default false
   */
  readOnly?: boolean | undefined;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Whether multiple items can be selected.
   * @default false
   */
  multiple?: Multiple | undefined;
  /**
   * Whether moving the pointer over items should highlight them.
   * Disabling this prop allows CSS `:hover` to be differentiated from the `:focus` (`data-highlighted`) state.
   * @default true
   */
  highlightItemOnHover?: boolean | undefined;
  /**
   * Callback fired when an item is highlighted or unhighlighted.
   * Receives the highlighted item value (or `undefined` if no item is highlighted) and event details with a `reason` property describing why the highlight changed.
   * The `reason` can be:
   * - `'keyboard'`: the highlight changed due to keyboard navigation or typeahead.
   * - `'pointer'`: the highlight changed due to pointer hovering. The event may be a `MouseEvent`
   *   rather than a `PointerEvent`.
   * - `'none'`: the highlight changed for another reason, such as filtering, the item list
   *   changing, or the popup opening or closing.
   */
  onItemHighlighted?: ((itemValue: Value | undefined, eventDetails: SelectRoot.HighlightEventDetails) => void) | undefined;
  /**
   * Whether the select popup is initially open.
   *
   * To render a controlled select popup, use the `open` prop instead.
   * @default false
   */
  defaultOpen?: boolean | undefined;
  /**
   * Event handler called when the select popup is opened or closed.
   */
  onOpenChange?: ((open: boolean, eventDetails: SelectRootOpenChangeEventDetails) => void) | undefined;
  /**
   * Event handler called after any animations complete when the select popup is opened or closed.
   */
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  /**
   * Whether the select popup is currently open.
   */
  open?: boolean | undefined;
  /**
   * Determines if the select enters a modal state when open.
   * - `true`: user interaction is limited to the select: document page scroll is locked and pointer interactions on outside elements are disabled.
   * - `false`: user interaction with the rest of the document is allowed.
   *
   * On touch devices, a `true` modal blocks outside taps but leaves the page scrollable unless the popup spans nearly the full viewport width, matching native iOS behavior.
   * @default true
   */
  modal?: boolean | undefined;
  /**
   * A ref to imperative actions.
   * - `unmount`: Ends the closing phase of the select after an externally controlled closing animation finishes.
   * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the select completes closing on its own.
   * Whether it leaves the DOM is decided by `keepMounted` on the portal.
   * - `close`: Closes the select imperatively when called.
   */
  actionsRef?: React.RefObject<SelectRootActions | null> | undefined;
  /**
   * Data structure of the items rendered in the select popup.
   * When specified, `<Select.Value>` renders the label of the selected item instead of the raw value.
   * @example
   * ```tsx
   * const items = {
   *   sans: 'Sans-serif',
   *   serif: 'Serif',
   *   mono: 'Monospace',
   *   cursive: 'Cursive',
   * };
   * <Select.Root items={items} />
   * ```
   */
  items?: Record<string, React.ReactNode> | ReadonlyArray<{
    label: React.ReactNode;
    value: any;
  }> | ReadonlyArray<Group<any>> | undefined;
  /**
   * When the item values are objects (`<Select.Item value={object}>`), this function converts the object value to a string representation for display in the trigger.
   * If the shape of the object is `{ value, label }`, the label will be used automatically without needing to specify this prop.
   */
  itemToStringLabel?: ((itemValue: Value) => string) | undefined;
  /**
   * When the item values are objects (`<Select.Item value={object}>`), this function converts the object value to a string representation for form submission.
   * If the shape of the object is `{ value, label }`, the value will be used automatically without needing to specify this prop.
   */
  itemToStringValue?: ((itemValue: Value) => string) | undefined;
  /**
   * Custom comparison logic used to determine if a select item value matches the current selected value. Useful when item values are objects without matching referentially.
   * Defaults to `Object.is` comparison.
   */
  isItemEqualToValue?: ((itemValue: Value, value: Value) => boolean) | undefined;
  /**
   * The uncontrolled value of the select when it's initially rendered.
   *
   * To render a controlled select, use the `value` prop instead.
   */
  defaultValue?: SelectInputValue<Value, Multiple> | null | undefined;
  /**
   * The value of the select. Use when controlled.
   */
  value?: SelectInputValue<Value, Multiple> | null | undefined;
  /**
   * Event handler called when the value of the select changes.
   */
  onValueChange?: ((value: SelectOutputValue<Value, Multiple> | (Multiple extends true ? never : null), eventDetails: SelectRootChangeEventDetails) => void) | undefined;
}
interface SelectRootState {}
interface SelectRootActions {
  unmount: () => void;
  close: () => void;
}
type SelectRootChangeEventReason = typeof triggerPress | typeof outsidePress | typeof escapeKey | typeof windowResize | typeof itemPress | typeof focusOut | typeof listNavigation | typeof cancelOpen | typeof imperativeAction | typeof none;
type SelectRootOpenChangeEventDetails = SelectRootChangeEventDetails & {
  /** Prevents the popup from unmounting until the `unmount` action is called. */
  preventUnmountOnClose: () => void;
};
type SelectRootChangeEventDetails = BaseUIChangeEventDetails<SelectRootChangeEventReason>;
type SelectRootHighlightEventReason = typeof keyboard | typeof pointer | typeof none;
type SelectRootHighlightEventDetails = BaseUIHighlightEventDetails<SelectRootHighlightEventReason, {
  /**
   * The index of the highlighted item among the rendered items, or `-1` when no item is
   * highlighted. In a filterable select, only the items that match the query are rendered.
   */
  index: number;
}>;
/**
 * Groups all parts of the select.
 * Doesn't render its own HTML element.
 *
 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
 */
declare function SelectRoot<Value, Multiple extends boolean | undefined = false>(props: SelectRoot.Props<Value, Multiple>): React.JSX.Element;
declare namespace SelectRoot {
  type Props<Value, Multiple extends boolean | undefined = false> = SelectRootProps<Value, Multiple>;
  type State = SelectRootState;
  type Actions = SelectRootActions;
  type ChangeEventReason = SelectRootChangeEventReason;
  type ChangeEventDetails = SelectRootChangeEventDetails;
  type OpenChangeEventDetails = SelectRootOpenChangeEventDetails;
  type HighlightEventReason = SelectRootHighlightEventReason;
  type HighlightEventDetails = SelectRootHighlightEventDetails;
}

interface SelectTriggerState extends FieldRootState {
  /**
   * Whether the select popup is currently open.
   */
  open: boolean;
  /**
   * Whether the select popup is readonly.
   */
  readOnly: boolean;
  /**
   * Indicates which side the corresponding popup is positioned relative to its anchor.
   */
  popupSide: Side | null;
  /**
   * The value of the currently selected item.
   */
  value: any;
  /**
   * Whether the select doesn't have a value.
   */
  placeholder: boolean;
}
interface SelectTriggerProps$1 extends NativeButtonProps, BaseUIComponentProps<'button', SelectTriggerState> {
  children?: React.ReactNode;
  /**
   * Whether the component should ignore user interaction.
   */
  disabled?: boolean | undefined;
}
/**
 * A button that opens the select popup.
 * Renders a `<button>` element.
 *
 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
 */
declare const SelectTrigger$1: React.ForwardRefExoticComponent<Omit<SelectTriggerProps$1, "ref"> & React.RefAttributes<HTMLButtonElement>>;
declare namespace SelectTrigger$1 {
  type State = SelectTriggerState;
  type Props = SelectTriggerProps$1;
}

interface SelectValueState {
  /**
   * The value of the currently selected item.
   */
  value: any;
  /**
   * Whether the placeholder is being displayed.
   */
  placeholder: boolean;
}
interface SelectValueProps extends Omit<BaseUIComponentProps<'span', SelectValueState>, 'children'> {
  /**
   * Accepts a function that returns a `ReactNode` to format the selected value.
   * Treat the value as read-only: in `multiple` mode it may be a shared frozen array
   * when nothing is selected.
   * @example
   * ```tsx
   * <Select.Value>
   *   {(value: string | null) => value ? labels[value] : 'No value'}
   * </Select.Value>
   * ```
   */
  children?: React.ReactNode | ((value: any) => React.ReactNode);
  /**
   * The placeholder value to display when no value is selected.
   * This is overridden by `children` if specified, or by a null item's label in `items`.
   */
  placeholder?: React.ReactNode;
}
/**
 * A text label of the currently selected item.
 * Renders a `<span>` element.
 *
 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
 */
declare const SelectValue$1: React.ForwardRefExoticComponent<Omit<SelectValueProps, "ref"> & React.RefAttributes<HTMLSpanElement>>;
declare namespace SelectValue$1 {
  type State = SelectValueState;
  type Props = SelectValueProps;
}

interface SelectPopupProps extends BaseUIComponentProps<'div', SelectPopupState> {
  children?: React.ReactNode;
  /**
   * Determines the element to focus when the select popup is closed.
   *
   * - `false`: Do not move focus.
   * - `true`: Move focus based on the default behavior (trigger or previously focused element).
   * - `RefObject`: Move focus to the ref element.
   * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
   *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to do nothing.
   */
  finalFocus?: boolean | React.RefObject<HTMLElement | null> | ((closeType: InteractionType) => boolean | HTMLElement | null | void) | undefined;
}
interface SelectPopupState {
  /**
   * The side of the anchor the component is placed on.
   */
  side: Side | 'none';
  /**
   * The alignment of the component relative to the anchor.
   */
  align: Align;
  /**
   * Whether the component is open.
   */
  open: boolean;
  /**
   * The transition status of the component.
   */
  transitionStatus: TransitionStatus;
  /**
   * Whether transitions should be skipped.
   */
  instant: 'click' | 'dismiss' | undefined;
}
/**
 * A container for the select list.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
 */
declare const SelectPopup: React.ForwardRefExoticComponent<Omit<SelectPopupProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace SelectPopup {
  type Props = SelectPopupProps;
  type State = SelectPopupState;
}

interface SelectItemState {
  /**
   * Whether the item should ignore user interaction.
   */
  disabled: boolean;
  /**
   * Whether the item is selected.
   */
  selected: boolean;
  /**
   * Whether the item is highlighted.
   */
  highlighted: boolean;
}
interface SelectItemProps$1 extends NonNativeButtonProps, Omit<BaseUIComponentProps<'div', SelectItemState>, 'id'> {
  children?: React.ReactNode;
  /**
   * A unique value that identifies this select item.
   * @default null
   */
  value?: any;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Overrides the text used for keyboard text navigation and filtering inside `Select.FilterProvider`.
   *
   * Defaults to the item text content if not provided.
   */
  label?: string | undefined;
}
/**
 * An individual option in the select popup.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
 */
declare const SelectItem$1: React.NamedExoticComponent<Omit<SelectItemProps$1, "ref"> & React.RefAttributes<HTMLElement>>;
declare namespace SelectItem$1 {
  type State = SelectItemState;
  type Props = SelectItemProps$1;
}

interface SelectScrollDownArrowState {}
interface SelectScrollDownArrowProps extends BaseUIComponentProps<'div', SelectScrollDownArrowState> {
  /**
   * Whether to keep the HTML element in the DOM while the select popup is not scrollable.
   * @default false
   */
  keepMounted?: boolean | undefined;
}
/**
 * An element that scrolls the select popup down when hovered. Does not render when using touch input.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
 */
declare const SelectScrollDownArrow: React.ForwardRefExoticComponent<Omit<SelectScrollDownArrowProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace SelectScrollDownArrow {
  type State = SelectScrollDownArrowState;
  type Props = SelectScrollDownArrowProps;
}

interface SelectScrollUpArrowState {}
interface SelectScrollUpArrowProps extends BaseUIComponentProps<'div', SelectScrollUpArrowState> {
  /**
   * Whether to keep the HTML element in the DOM while the select popup is not scrollable.
   * @default false
   */
  keepMounted?: boolean | undefined;
}
/**
 * An element that scrolls the select popup up when hovered. Does not render when using touch input.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
 */
declare const SelectScrollUpArrow: React.ForwardRefExoticComponent<Omit<SelectScrollUpArrowProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace SelectScrollUpArrow {
  type State = SelectScrollUpArrowState;
  type Props = SelectScrollUpArrowProps;
}

interface SelectGroupState {}
interface SelectGroupProps extends BaseUIComponentProps<'div', SelectGroupState> {}
/**
 * Groups related select items with the corresponding label.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
 */
declare const SelectGroup$1: React.ForwardRefExoticComponent<Omit<SelectGroupProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace SelectGroup$1 {
  type State = SelectGroupState;
  type Props = SelectGroupProps;
}

interface SelectGroupLabelState {}
interface SelectGroupLabelProps extends BaseUIComponentProps<'div', SelectGroupLabelState> {}
/**
 * An accessible label that is automatically associated with its parent group.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
 */
declare const SelectGroupLabel: React.ForwardRefExoticComponent<Omit<SelectGroupLabelProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace SelectGroupLabel {
  type State = SelectGroupLabelState;
  type Props = SelectGroupLabelProps;
}

interface SliderRootState extends FieldRootState {
  /**
   * The index of the active thumb.
   */
  activeThumbIndex: number;
  /**
   * Whether the component should ignore user interaction.
   */
  disabled: boolean;
  /**
   * Whether the thumb is currently being dragged.
   */
  dragging: boolean;
  /**
   * The maximum value.
   */
  max: number;
  /**
   * The minimum value.
   */
  min: number;
  /**
   * The minimum steps between values in a range slider.
   * @default 0
   */
  minStepsBetweenValues: number;
  /**
   * The component orientation.
   */
  orientation: Orientation;
  /**
   * The step increment of the slider when incrementing or decrementing. It will snap
   * to multiples of this value. Decimal values are supported.
   * @default 1
   */
  step: number;
  /**
   * The raw number value of the slider.
   */
  values: readonly number[];
}
interface SliderRootProps<Value extends number | readonly number[] = number | readonly number[]> extends BaseUIComponentProps<'div', SliderRootState> {
  /**
   * The uncontrolled value of the slider when it's initially rendered.
   *
   * To render a controlled slider, use the `value` prop instead.
   */
  defaultValue?: Value | undefined;
  /**
   * Whether the slider should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Options to format the value.
   */
  format?: Intl.NumberFormatOptions | undefined;
  /**
   * The locale used by `Intl.NumberFormat` when formatting the value.
   * Defaults to the user's runtime locale.
   * When server rendering, `en-US` is used until hydration.
   */
  locale?: Intl.LocalesArgument | undefined;
  /**
   * The maximum allowed value of the slider.
   * Should not be equal to min.
   * @default 100
   */
  max?: number | undefined;
  /**
   * The minimum allowed value of the slider.
   * Should not be equal to max.
   * @default 0
   */
  min?: number | undefined;
  /**
   * The minimum steps between values in a range slider.
   * @default 0
   */
  minStepsBetweenValues?: number | undefined;
  /**
   * Identifies the field when a form is submitted.
   */
  name?: string | undefined;
  /**
   * Identifies the form that owns the slider inputs.
   * Useful when the slider is rendered outside the form.
   */
  form?: string | undefined;
  /**
   * The component orientation.
   * @default 'horizontal'
   */
  orientation?: Orientation | undefined;
  /**
   * The granularity with which the slider can step through values. (A "discrete" slider.)
   * The `min` prop serves as the origin for the valid values.
   * We recommend (max - min) to be evenly divisible by the step.
   * @default 1
   */
  step?: number | undefined;
  /**
   * The granularity with which the slider can step through values when using Page Up/Page Down or Shift + Arrow Up/Arrow Down.
   * @default 10
   */
  largeStep?: number | undefined;
  /**
   * How the thumb(s) are aligned relative to `Slider.Control` when the value is at `min` or `max`:
   * - `center`: The center of the thumb is aligned with the control edge
   * - `edge`: The thumb is inset within the control such that its edge is aligned with the control edge
   * - `edge-client-only`: Same as `edge` but renders after React hydration on the client, reducing bundle size in return
   * @default 'center'
   */
  thumbAlignment?: 'center' | 'edge' | 'edge-client-only' | undefined;
  /**
   * Controls how thumbs behave when they collide during pointer interactions.
   *
   * - `'push'` (default): Thumbs push each other without restoring their previous positions when dragged back.
   * - `'swap'`: Thumbs swap places when dragged past each other.
   * - `'none'`: Thumbs cannot move past each other; excess movement is ignored.
   *
   * @default 'push'
   */
  thumbCollisionBehavior?: 'push' | 'swap' | 'none' | undefined;
  /**
   * The value of the slider.
   * For range sliders, provide an array with one value per thumb.
   */
  value?: Value | undefined;
  /**
   * Callback function that is fired when the slider's value changed.
   * Receives the new value as the first argument; the originating event is
   * available as `eventDetails.event`. The value is also reflected on
   * `eventDetails.event.target.value` for form integration.
   *
   * The `eventDetails.reason` indicates what triggered the change:
   *
   * - `'input-change'` when the hidden range input emits a change event (for example, via form integration)
   * - `'track-press'` when the control track is pressed
   * - `'drag'` while dragging a thumb
   * - `'keyboard'` for keyboard input
   * - `'none'` when the change is triggered without a specific interaction
   */
  onValueChange?: ((value: Value extends number ? number : Value, eventDetails: SliderRoot.ChangeEventDetails) => void) | undefined;
  /**
   * Callback function that is fired when a value change is committed.
   * Does not fire if the value did not change, or if the change was canceled.
   * **Warning**: This is a generic event, not a change event.
   *
   * The `eventDetails.reason` indicates what triggered the commit:
   *
   * - `'drag'` while dragging a thumb
   * - `'track-press'` when the control track is pressed
   * - `'keyboard'` for keyboard input
   * - `'input-change'` when the hidden range input emits a change event (for example, via form integration)
   * - `'none'` when the commit occurs without a specific interaction
   */
  onValueCommitted?: ((value: Value extends number ? number : Value, eventDetails: SliderRoot.CommitEventDetails) => void) | undefined;
}
interface SliderRootChangeEventCustomProperties {
  /**
   * The index of the active thumb at the time of the change.
   */
  activeThumbIndex: number;
}
type SliderRootChangeEventReason = typeof inputChange | typeof trackPress | typeof drag | typeof keyboard | typeof none;
type SliderRootChangeEventDetails = BaseUIChangeEventDetails<SliderRoot.ChangeEventReason, SliderRootChangeEventCustomProperties>;
type SliderRootCommitEventReason = typeof inputChange | typeof trackPress | typeof drag | typeof keyboard | typeof none;
type SliderRootCommitEventDetails = BaseUIGenericEventDetails<SliderRoot.CommitEventReason>;
/**
 * Groups all parts of the slider.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Slider](https://base-ui.com/react/components/slider)
 */
declare const SliderRoot: {
  <Value extends number | readonly number[]>(props: SliderRoot.Props<Value> & {
    ref?: React.Ref<HTMLDivElement> | undefined;
  }): React.JSX.Element;
};
declare namespace SliderRoot {
  type State = SliderRootState;
  type Props<Value extends number | readonly number[] = number | readonly number[]> = SliderRootProps<Value>;
  type ChangeEventReason = SliderRootChangeEventReason;
  type ChangeEventDetails = SliderRootChangeEventDetails;
  type CommitEventReason = SliderRootCommitEventReason;
  type CommitEventDetails = SliderRootCommitEventDetails;
}

interface SliderThumbState extends SliderRootState {}
interface SliderThumbProps extends Omit<BaseUIComponentProps<'div', SliderThumbState>, 'onBlur' | 'onFocus' | 'onKeyDown'> {
  /**
   * Whether the thumb should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * A string value forwarded to the [`aria-valuetext`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-valuetext) attribute of the `input`.
   * Ignored when `getAriaValueText` is provided.
   */
  'aria-valuetext'?: React.AriaAttributes['aria-valuetext'] | undefined;
  /**
   * A function which returns a string value for the [`aria-label`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-label) attribute of the `input`.
   */
  getAriaLabel?: ((index: number) => string) | null | undefined;
  /**
   * A function which returns a string value for the [`aria-valuetext`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-valuetext) attribute of the `input`.
   * This is important for screen reader users.
   */
  getAriaValueText?: ((formattedValue: string, value: number, index: number) => string) | null | undefined;
  /**
   * The index of the thumb which corresponds to the index of its value in the
   * `value` or `defaultValue` array.
   * This prop is required to support server-side rendering for range sliders
   * with multiple thumbs.
   * @example
   * ```tsx
   * <Slider.Root value={[10, 20]}>
   *   <Slider.Thumb index={0} />
   *   <Slider.Thumb index={1} />
   * </Slider.Root>
   * ```
   */
  index?: number | undefined;
  /**
   * A ref to access the nested input element.
   */
  inputRef?: React.Ref<HTMLInputElement> | undefined;
  /**
   * A blur handler forwarded to the `input`.
   */
  onBlur?: React.FocusEventHandler<HTMLInputElement> | undefined;
  /**
   * A focus handler forwarded to the `input`.
   */
  onFocus?: React.FocusEventHandler<HTMLInputElement> | undefined;
  /**
   * A keydown handler forwarded to the `input`.
   */
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement> | undefined;
  /**
   * Optional tab index attribute forwarded to the `input`.
   */
  tabIndex?: number | undefined;
}
/**
 * The draggable part of the slider at the tip of the indicator.
 * Renders a `<div>` element and a nested `<input type="range">`.
 *
 * Documentation: [Base UI Slider](https://base-ui.com/react/components/slider)
 */
declare const SliderThumb: React.ForwardRefExoticComponent<Omit<SliderThumbProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace SliderThumb {
  type State = SliderThumbState;
  type Props = SliderThumbProps;
}

interface SwitchRootState extends FieldRootState {
  /**
   * Whether the switch is currently active.
   */
  checked: boolean;
  /**
   * Whether the component should ignore user interaction.
   */
  disabled: boolean;
  /**
   * Whether the user should be unable to activate or deactivate the switch.
   */
  readOnly: boolean;
  /**
   * Whether the user must activate the switch before submitting a form.
   */
  required: boolean;
}
interface SwitchRootProps extends NonNativeButtonProps, Omit<BaseUIComponentProps<'span', SwitchRootState>, 'onChange'> {
  /**
   * The id of the hidden input element.
   *
   * When `nativeButton` is `true`, the id is applied to the root element.
   */
  id?: string | undefined;
  /**
   * Whether the switch is currently active.
   *
   * To render an uncontrolled switch, use the `defaultChecked` prop instead.
   */
  checked?: boolean | undefined;
  /**
   * Whether the switch is initially active.
   *
   * To render a controlled switch, use the `checked` prop instead.
   * @default false
   */
  defaultChecked?: boolean | undefined;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * A ref to access the hidden `<input>` element.
   */
  inputRef?: React.Ref<HTMLInputElement> | undefined;
  /**
   * Identifies the field when a form is submitted.
   */
  name?: string | undefined;
  /**
   * Identifies the form that owns the hidden input.
   * Useful when the switch is rendered outside the form.
   */
  form?: string | undefined;
  /**
   * Event handler called when the switch is activated or deactivated.
   */
  onCheckedChange?: ((checked: boolean, eventDetails: SwitchRoot.ChangeEventDetails) => void) | undefined;
  /**
   * Whether the user should be unable to activate or deactivate the switch.
   * @default false
   */
  readOnly?: boolean | undefined;
  /**
   * Whether the user must activate the switch before submitting a form.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * The value submitted with the form when the switch is on.
   * By default, switch submits the "on" value, matching native checkbox behavior.
   */
  value?: string | undefined;
  /**
   * The value submitted with the form when the switch is off.
   * By default, unchecked switches do not submit any value, matching native checkbox behavior.
   */
  uncheckedValue?: string | undefined;
}
type SwitchRootChangeEventReason = typeof none;
type SwitchRootChangeEventDetails = BaseUIChangeEventDetails<SwitchRoot.ChangeEventReason>;
/**
 * Represents the switch itself.
 * Renders a `<span>` element and a hidden `<input>` beside.
 *
 * Documentation: [Base UI Switch](https://base-ui.com/react/components/switch)
 */
declare const SwitchRoot: React.ForwardRefExoticComponent<Omit<SwitchRootProps, "ref"> & React.RefAttributes<HTMLElement>>;
declare namespace SwitchRoot {
  type State = SwitchRootState;
  type Props = SwitchRootProps;
  type ChangeEventReason = SwitchRootChangeEventReason;
  type ChangeEventDetails = SwitchRootChangeEventDetails;
}

interface ToggleState {
  /**
   * Whether the toggle is currently pressed.
   */
  pressed: boolean;
  /**
   * Whether the toggle should ignore user interaction.
   */
  disabled: boolean;
}
interface ToggleProps$1<Value extends string> extends NativeButtonProps, BaseUIComponentProps<'button', ToggleState> {
  /**
   * Whether the toggle button is currently pressed.
   * This is the controlled counterpart of `defaultPressed`.
   */
  pressed?: boolean | undefined;
  /**
   * Whether the toggle button is currently pressed.
   * This is the uncontrolled counterpart of `pressed`.
   * @default false
   */
  defaultPressed?: boolean | undefined;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Callback fired when the pressed state is changed.
   */
  onPressedChange?: ((pressed: boolean, eventDetails: Toggle$1.ChangeEventDetails) => void) | undefined;
  /**
   * A unique string that identifies the toggle when used
   * inside a toggle group.
   */
  value?: Value | undefined;
}
type ToggleChangeEventReason = typeof none;
type ToggleChangeEventDetails = BaseUIChangeEventDetails<Toggle$1.ChangeEventReason>;
/**
 * A two-state button that can be on or off.
 * Renders a `<button>` element.
 *
 * Documentation: [Base UI Toggle](https://base-ui.com/react/components/toggle)
 */
declare const Toggle$1: {
  <Value extends string>(props: Toggle$1.Props<Value> & React.RefAttributes<HTMLButtonElement>): React.JSX.Element;
};
declare namespace Toggle$1 {
  type State = ToggleState;
  type Props<TValue extends string = string> = ToggleProps$1<TValue>;
  type ChangeEventReason = ToggleChangeEventReason;
  type ChangeEventDetails = ToggleChangeEventDetails;
}

interface ToggleGroupState {
  /**
   * Whether the component should ignore user interaction.
   */
  disabled: boolean;
  /**
   * When `false` only one item in the group can be pressed. If any item in
   * the group becomes pressed, the others will become unpressed.
   * When `true` multiple items can be pressed.
   * @default false
   */
  multiple: boolean;
  /**
   * The orientation of the toggle group.
   */
  orientation: Orientation;
}
interface ToggleGroupProps$1<Value extends string> extends BaseUIComponentProps<'div', ToggleGroupState> {
  /**
   * The pressed state of the toggle group represented by an array of
   * the values of all pressed toggle buttons.
   * This is the controlled counterpart of `defaultValue`.
   */
  value?: readonly Value[] | undefined;
  /**
   * The pressed state of the toggle group represented by an array of
   * the values of all pressed toggle buttons.
   * This is the uncontrolled counterpart of `value`.
   */
  defaultValue?: readonly Value[] | undefined;
  /**
   * Callback fired when the pressed states of the toggle group changes.
   */
  onValueChange?: ((groupValue: Value[], eventDetails: ToggleGroup$1.ChangeEventDetails) => void) | undefined;
  /**
   * Whether the toggle group should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * @default 'horizontal'
   */
  orientation?: Orientation | undefined;
  /**
   * Whether to loop keyboard focus back to the first item
   * when the end of the list is reached while using the arrow keys.
   * @default true
   */
  loopFocus?: boolean | undefined;
  /**
   * When `false` only one item in the group can be pressed. If any item in
   * the group becomes pressed, the others will become unpressed.
   * When `true` multiple items can be pressed.
   * @default false
   */
  multiple?: boolean | undefined;
}
type ToggleGroupChangeEventReason = typeof none;
type ToggleGroupChangeEventDetails = BaseUIChangeEventDetails<ToggleGroup$1.ChangeEventReason>;
/**
 * Provides a shared state to a series of toggle buttons.
 *
 * Documentation: [Base UI Toggle Group](https://base-ui.com/react/components/toggle-group)
 */
declare const ToggleGroup$1: {
  <Value extends string>(props: ToggleGroup$1.Props<Value> & React.RefAttributes<HTMLDivElement>): React.JSX.Element;
};
declare namespace ToggleGroup$1 {
  type State = ToggleGroupState;
  type Props<Value extends string = string> = ToggleGroupProps$1<Value>;
  type ChangeEventReason = ToggleGroupChangeEventReason;
  type ChangeEventDetails = ToggleGroupChangeEventDetails;
}

type State$1<Payload> = PopupStoreState<Payload> & {
  disabled: boolean;
  instantType: 'delay' | 'dismiss' | 'focus' | undefined;
  isInstantPhase: boolean;
  trackCursorAxis: 'none' | 'x' | 'y' | 'both';
  disableHoverablePopup: boolean;
  openChangeReason: TooltipRoot.ChangeEventReason | null;
  closeOnClick: boolean;
  closeDelay: number;
  adaptiveOrigin: AdaptiveOriginMiddleware | undefined;
};
type Context$1 = PopupStoreContext<TooltipRoot.ChangeEventDetails> & {
  readonly popupRef: React.RefObject<HTMLElement | null>;
};
declare const selectors$1: {
  open: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => boolean;
  mounted: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => boolean;
  transitionStatus: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => TransitionStatus;
  triggerCount: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => number;
  popupTree: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => PopupTreeRegistry | null;
  popupNodeId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | undefined;
  popupParentNodeId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | null;
  preventUnmountingOnClose: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => boolean;
  payload: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => unknown;
  activeTriggerId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | null;
  activeTriggerElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => Element | null;
  popupId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | undefined;
  isTriggerActive: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => boolean;
  isOpenedByTrigger: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => boolean;
  isMountedByTrigger: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => boolean;
  triggerProps: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, isActive: boolean) => HTMLProps;
  triggerPopupId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => string | undefined;
  popupProps: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => HTMLProps;
  popupElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => HTMLElement | null;
  positionerElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => HTMLElement | null;
  defaultPopupId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | undefined;
  anchorElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => Element | null;
  anchor: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => ReferenceType | null;
  disabled: (state: State$1<unknown>) => boolean;
  instantType: (state: State$1<unknown>) => "delay" | "dismiss" | "focus" | undefined;
  isInstantPhase: (state: State$1<unknown>) => boolean;
  trackCursorAxis: (state: State$1<unknown>) => "both" | "none" | "x" | "y";
  disableHoverablePopup: (state: State$1<unknown>) => boolean;
  lastOpenChangeReason: (state: State$1<unknown>) => "disabled" | "escape-key" | "imperative-action" | "none" | "outside-press" | "trigger-focus" | "trigger-hover" | "trigger-press" | null;
  closeOnClick: (state: State$1<unknown>) => boolean;
  appliedTriggerProps: (state: State$1<unknown>, apply: boolean) => HTMLProps | undefined;
  closeDelay: (state: State$1<unknown>) => number;
  adaptiveOrigin: (state: State$1<unknown>) => AdaptiveOriginMiddleware | undefined;
};
type Selectors = typeof selectors$1;
/**
 * The store view that detached handle-backed triggers read from. Both the real `TooltipStore` and
 * the inert fallback store satisfy it, so a trigger can read from whichever store the handle
 * currently exposes. Narrowed to the members a trigger actually uses — the trigger-data members plus
 * `setOpen`/`cancelPendingOpen` (called by the trigger) and `closeForSibling` (called by the delay
 * group) — so the exposed surface can't bypass the open-change pipeline; on the detached fallback
 * store every one of these mutations is a no-op.
 */
type TooltipHandleStore<Payload> = Pick<TooltipStore<Payload>, PopupTriggerStoreKeys | 'setOpen' | 'cancelPendingOpen' | 'closeForSibling'>;
declare class TooltipStore<Payload> extends BasePopupStore<State$1<Payload>, Context$1, Selectors, TooltipRoot.ChangeEventDetails> {
  constructor(initialState: Partial<State$1<Payload>>, defaultPopupId: string | undefined);
  protected prepareOpenChange(nextOpen: boolean, eventDetails: TooltipRoot.ChangeEventDetails): {
    instantType?: 'dismiss' | 'focus' | undefined;
  };
  /**
   * Closes the tooltip because another tooltip in its delay group opened. A tooltip that is already
   * closing records the reason instead, so `Tooltip.Root` skips the rest of its exit transition.
   */
  closeForSibling: () => void;
  cancelPendingOpen(event: MouseEvent | PointerEvent): void;
}

/**
 * Controls a Tooltip imperatively and associates detached `Tooltip.Trigger` components with a
 * `Tooltip.Root`. Create one with `Tooltip.createHandle()` and pass it to the `handle` prop of the
 * root and of any triggers rendered outside of it.
 *
 * The imperative methods take effect only while a root using this handle is mounted; calls made
 * before a root attaches (or after it unmounts) are ignored.
 */
declare class TooltipHandle<Payload> extends BasePopupHandle<TooltipHandleStore<Payload>, TooltipStore<Payload>> {
  constructor();
}

interface TooltipRootState {}
interface TooltipRootProps<Payload = unknown> {
  /**
   * Whether the tooltip is initially open.
   *
   * To render a controlled tooltip, use the `open` prop instead.
   * @default false
   */
  defaultOpen?: boolean | undefined;
  /**
   * Whether the tooltip is currently open.
   */
  open?: boolean | undefined;
  /**
   * Event handler called when the tooltip is opened or closed.
   */
  onOpenChange?: ((open: boolean, eventDetails: TooltipRoot.ChangeEventDetails) => void) | undefined;
  /**
   * Event handler called after any animations complete when the tooltip is opened or closed.
   */
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  /**
   * Whether the tooltip contents can be hovered without closing the tooltip.
   * @default false
   */
  disableHoverablePopup?: boolean | undefined;
  /**
   * Determines which axis the tooltip should track the cursor on.
   * @default 'none'
   */
  trackCursorAxis?: 'none' | 'x' | 'y' | 'both' | undefined;
  /**
   * A ref to imperative actions.
   * - `unmount`: Ends the closing phase of the tooltip after an externally controlled closing animation finishes.
   * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the tooltip completes closing on its own.
   * Whether it leaves the DOM is decided by `keepMounted` on the portal.
   * - `close`: Closes the tooltip imperatively when called.
   */
  actionsRef?: React.RefObject<TooltipRoot.Actions | null> | undefined;
  /**
   * Whether the tooltip is disabled.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * A handle to associate the tooltip with a trigger.
   * If specified, allows external triggers to control the tooltip's open state.
   * Can be created with the Tooltip.createHandle() method.
   */
  handle?: TooltipHandle<Payload> | undefined;
  /**
   * The content of the tooltip.
   * This can be a regular React node or a render function that receives the `payload` of the active trigger.
   */
  children?: React.ReactNode | PayloadChildRenderFunction<Payload>;
  /**
   * ID of the trigger that the tooltip is associated with.
   * This is useful in conjunction with the `open` prop to create a controlled tooltip.
   * There's no need to specify this prop when the tooltip is uncontrolled (that is, when the `open` prop is not set).
   */
  triggerId?: string | null | undefined;
  /**
   * ID of the trigger that the tooltip is associated with.
   * This is useful in conjunction with the `defaultOpen` prop to create an initially open tooltip.
   */
  defaultTriggerId?: string | null | undefined;
}
interface TooltipRootActions {
  unmount: () => void;
  close: () => void;
}
type TooltipRootChangeEventReason = typeof triggerHover | typeof triggerFocus | typeof triggerPress | typeof outsidePress | typeof escapeKey | typeof disabled | typeof imperativeAction | typeof none;
type TooltipRootChangeEventDetails = BaseUIChangeEventDetails<TooltipRoot.ChangeEventReason> & {
  /** Prevents the popup from unmounting until the `unmount` action is called. */
  preventUnmountOnClose: () => void;
};
/**
 * Groups all parts of the tooltip.
 * Doesn't render its own HTML element.
 *
 * Documentation: [Base UI Tooltip](https://base-ui.com/react/components/tooltip)
 */
declare const TooltipRoot: <Payload>(props: TooltipRoot.Props<Payload>) => React.JSX.Element;
declare namespace TooltipRoot {
  type State = TooltipRootState;
  type Props<Payload = unknown> = TooltipRootProps<Payload>;
  type Actions = TooltipRootActions;
  type ChangeEventReason = TooltipRootChangeEventReason;
  type ChangeEventDetails = TooltipRootChangeEventDetails;
}

interface TooltipTriggerState {
  /**
   * Whether the tooltip is currently open and was opened by this trigger.
   */
  open: boolean;
}
interface TooltipTriggerProps$1<Payload = unknown> extends BaseUIComponentProps<'button', TooltipTriggerState> {
  /**
   * A handle to associate the trigger with a tooltip.
   */
  handle?: TooltipHandle<Payload> | undefined;
  /**
   * A payload to pass to the tooltip when it is opened.
   */
  payload?: Payload | undefined;
  /**
   * How long to wait before opening the tooltip on hover. Specified in milliseconds.
   * @default 600
   */
  delay?: number | undefined;
  /**
   * Whether the tooltip should close when this trigger is clicked.
   * @default true
   */
  closeOnClick?: boolean | undefined;
  /**
   * How long to wait before closing the tooltip. Specified in milliseconds.
   * @default 0
   */
  closeDelay?: number | undefined;
  /**
   * If `true`, the tooltip will not open when interacting with this trigger.
   * Note that this doesn't apply the `disabled` attribute to the trigger element.
   * If you want to disable the trigger element itself, you can pass the `disabled` prop to the trigger element via the `render` prop.
   * @default false
   */
  disabled?: boolean | undefined;
}
/**
 * An element to attach the tooltip to.
 * Renders a `<button>` element.
 *
 * Documentation: [Base UI Tooltip](https://base-ui.com/react/components/tooltip)
 */
declare const TooltipTrigger$1: TooltipTrigger$1;
interface TooltipTrigger$1 {
  <Payload>(componentProps: TooltipTrigger$1.Props<Payload> & React.RefAttributes<HTMLElement>): React.JSX.Element;
}
declare namespace TooltipTrigger$1 {
  type State = TooltipTriggerState;
  type Props<Payload = unknown> = TooltipTriggerProps$1<Payload>;
}

interface TooltipPopupState {
  /**
   * Whether the tooltip is currently open.
   */
  open: boolean;
  /**
   * The side of the anchor the component is placed on.
   */
  side: Side;
  /**
   * The alignment of the component relative to the anchor.
   */
  align: Align;
  /**
   * Whether transitions should be skipped.
   */
  instant: 'delay' | 'focus' | 'dismiss' | undefined;
  /**
   * The transition status of the component.
   */
  transitionStatus: TransitionStatus;
}
interface TooltipPopupProps extends BaseUIComponentProps<'div', TooltipPopupState> {}
/**
 * A container for the tooltip contents.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Tooltip](https://base-ui.com/react/components/tooltip)
 */
declare const TooltipPopup: React.ForwardRefExoticComponent<Omit<TooltipPopupProps, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare namespace TooltipPopup {
  type State = TooltipPopupState;
  type Props = TooltipPopupProps;
}

interface TooltipProviderState {}
interface TooltipProviderProps$1 {
  children?: React.ReactNode;
  /**
   * How long to wait before opening the tooltip on hover. Specified in milliseconds.
   */
  delay?: number | undefined;
  /**
   * How long to wait before closing a tooltip. Specified in milliseconds.
   */
  closeDelay?: number | undefined;
  /**
   * Another tooltip will open instantly if the previous tooltip
   * is closed within this timeout. Specified in milliseconds.
   * @default 400
   */
  timeout?: number | undefined;
}
/**
 * Provides a shared delay for multiple tooltips. The grouping logic ensures that
 * once a tooltip becomes visible, the adjacent tooltips will be shown instantly.
 *
 * Documentation: [Base UI Tooltip](https://base-ui.com/react/components/tooltip)
 */
declare const TooltipProvider$1: React.FC<TooltipProvider$1.Props>;
declare namespace TooltipProvider$1 {
  type State = TooltipProviderState;
  type Props = TooltipProviderProps$1;
}

type State<Payload> = PopupStoreState<Payload> & {
  modal: boolean | 'trap-focus';
  disablePointerDismissal: boolean;
  openMethod: InteractionType | null;
  nested: boolean;
  nestedOpenDialogCount: number;
  nestedOpenDrawerCount: number;
  titleElementId: string | undefined;
  descriptionElementId: string | undefined;
  viewportElement: HTMLElement | null;
  role: 'dialog' | 'alertdialog';
};
type Context = PopupStoreContext<DialogRoot.ChangeEventDetails> & {
  readonly backdropRef: React.RefObject<HTMLDivElement | null>;
  readonly internalBackdropRef: React.RefObject<HTMLDivElement | null>;
  readonly outsidePressEnabledRef: React.MutableRefObject<boolean>;
  readonly onNestedDialogOpen?: ((dialogCount: number, drawerCount: number) => void) | undefined;
};
declare const selectors: {
  open: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => boolean;
  mounted: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => boolean;
  transitionStatus: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => TransitionStatus;
  triggerCount: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => number;
  popupTree: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => PopupTreeRegistry | null;
  popupNodeId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | undefined;
  popupParentNodeId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | null;
  preventUnmountingOnClose: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => boolean;
  payload: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => unknown;
  activeTriggerId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | null;
  activeTriggerElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => Element | null;
  popupId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | undefined;
  isTriggerActive: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => boolean;
  isOpenedByTrigger: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => boolean;
  isMountedByTrigger: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => boolean;
  triggerProps: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, isActive: boolean) => HTMLProps;
  triggerPopupId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }, triggerId: string | undefined) => string | undefined;
  popupProps: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => HTMLProps;
  popupElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => HTMLElement | null;
  defaultPopupId: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => string | undefined;
  anchorElement: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => Element | null;
  anchor: (state: {
    open: boolean;
    readonly openProp: boolean | undefined;
    mounted: boolean;
    transitionStatus: TransitionStatus;
    defaultPopupId: string | undefined;
    triggerCount: number;
    popupTree: PopupTreeRegistry | null;
    popupNodeId: string | undefined;
    popupParentNodeId: string | null;
    preventUnmountingOnClose: boolean;
    payload: unknown;
    activeTriggerId: string | null;
    activeTriggerElement: Element | null;
    anchorElement: Element | null;
    openedWithoutTrigger: boolean;
    openChangeReason: string | null;
    readonly triggerIdProp: string | null | undefined;
    popupElement: HTMLElement | null;
    positionerElement: HTMLElement | null;
    anchorOverride: ReferenceType | null;
    activeTriggerProps: HTMLProps;
    inactiveTriggerProps: HTMLProps;
    popupProps: HTMLProps;
  }) => ReferenceType | null;
  modal: (state: State<unknown>) => "trap-focus" | boolean;
  nested: (state: State<unknown>) => boolean;
  nestedOpenDialogCount: (state: State<unknown>) => number;
  nestedOpenDrawerCount: (state: State<unknown>) => number;
  disablePointerDismissal: (state: State<unknown>) => boolean;
  openMethod: (state: State<unknown>) => InteractionType | null;
  descriptionElementId: (state: State<unknown>) => string | undefined;
  titleElementId: (state: State<unknown>) => string | undefined;
  viewportElement: (state: State<unknown>) => HTMLElement | null;
  role: (state: State<unknown>) => "alertdialog" | "dialog";
  positionerElement: (state: State<unknown>) => HTMLElement | null;
};
/**
 * The subset of `DialogStore` that detached handle-backed triggers rely on. Both the real
 * `DialogStore` and the inert fallback store satisfy it, so a trigger can read from whichever
 * store the handle currently exposes.
 */
type DialogHandleStore<Payload> = PopupTriggerDataStore<State<Payload>> & Pick<DialogStore<Payload>, 'setOpen'>;
declare class DialogStore<Payload> extends BasePopupStore<State<Payload>, Context, typeof selectors, DialogRoot.ChangeEventDetails> {
  constructor(initialState: Partial<State<Payload>> | undefined, defaultPopupId: string | undefined);
}

/**
 * Controls a Dialog imperatively and associates detached `Dialog.Trigger` components with a
 * `Dialog.Root`. Create one with `Dialog.createHandle()` and pass it to the `handle` prop of the
 * root and of any triggers rendered outside of it.
 *
 * The imperative methods take effect only while a root using this handle is mounted; calls made
 * before a root attaches (or after it unmounts) are ignored.
 */
declare class DialogHandle<Payload> extends BasePopupHandle<DialogHandleStore<Payload>, DialogStore<Payload>, string | null> {
  constructor();
  /**
   * Opens the dialog with the given payload, without associating it with any trigger.
   *
   * This method should only be called in an event handler or an effect (not during rendering).
   *
   * @param payload Payload to set when opening the dialog. It is exposed to the root's render-prop children.
   */
  openWithPayload(payload: Payload): void;
}

interface DialogRootState {}
interface DialogRootProps<Payload = unknown> {
  /**
   * Whether the dialog is currently open.
   */
  open?: boolean | undefined;
  /**
   * Whether the dialog is initially open.
   *
   * To render a controlled dialog, use the `open` prop instead.
   * @default false
   */
  defaultOpen?: boolean | undefined;
  /**
   * Determines if the dialog enters a modal state when open.
   * - `true`: user interaction is limited to just the dialog: focus is trapped, document page scroll is locked, and pointer interactions on outside elements are disabled.
   * - `false`: user interaction with the rest of the document is allowed.
   * - `'trap-focus'`: focus is trapped inside the dialog, but document page scroll is not locked and pointer interactions outside of it remain enabled.
   *
   * When `modal` is `true` or `'trap-focus'`, render `<Dialog.Close>` inside `<Dialog.Popup>` so
   * touch screen readers can escape the popup.
   * @default true
   */
  modal?: boolean | 'trap-focus' | undefined;
  /**
   * Event handler called when the dialog is opened or closed.
   */
  onOpenChange?: ((open: boolean, eventDetails: DialogRoot.ChangeEventDetails) => void) | undefined;
  /**
   * Event handler called after any animations complete when the dialog is opened or closed.
   */
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  /**
   * Whether to prevent the dialog from closing on outside presses.
   * For non-modal dialogs, this also prevents the dialog from closing when focus moves outside of it.
   * @default false
   */
  disablePointerDismissal?: boolean | undefined;
  /**
   * A ref to imperative actions.
   * - `unmount`: Ends the closing phase of the dialog after an externally controlled closing animation finishes.
   * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the dialog completes closing on its own.
   * Whether it leaves the DOM is decided by `keepMounted` on the portal.
   * - `close`: Closes the dialog imperatively when called.
   */
  actionsRef?: React.RefObject<DialogRoot.Actions | null> | undefined;
  /**
   * A handle to associate the dialog with a trigger.
   * If specified, allows external triggers to control the dialog's open state.
   * Can be created with the Dialog.createHandle() method.
   */
  handle?: DialogHandle<Payload> | undefined;
  /**
   * The content of the dialog.
   * This can be a regular React node or a render function that receives the `payload` of the active trigger.
   */
  children?: React.ReactNode | PayloadChildRenderFunction<Payload>;
  /**
   * ID of the trigger that the dialog is associated with.
   * This is useful in conjunction with the `open` prop to create a controlled dialog.
   * There's no need to specify this prop when the dialog is uncontrolled (that is, when the `open` prop is not set).
   */
  triggerId?: string | null | undefined;
  /**
   * ID of the trigger that the dialog is associated with.
   * This is useful in conjunction with the `defaultOpen` prop to create an initially open dialog.
   */
  defaultTriggerId?: string | null | undefined;
}
interface DialogRootActions {
  unmount: () => void;
  close: () => void;
}
type DialogRootChangeEventReason = typeof triggerPress | typeof outsidePress | typeof escapeKey | typeof closePress | typeof focusOut | typeof imperativeAction | typeof none;
type DialogRootChangeEventDetails = BaseUIChangeEventDetails<DialogRoot.ChangeEventReason> & {
  /** Prevents the popup from unmounting until the `unmount` action is called. */
  preventUnmountOnClose: () => void;
};
/**
 * Groups all parts of the dialog.
 * Doesn't render its own HTML element.
 *
 * Documentation: [Base UI Dialog](https://base-ui.com/react/components/dialog)
 */
declare const DialogRoot: <Payload>(props: DialogRoot.Props<Payload>) => React.JSX.Element;
declare namespace DialogRoot {
  type State = DialogRootState;
  type Props<Payload = unknown> = DialogRootProps<Payload>;
  type Actions = DialogRootActions;
  type ChangeEventReason = DialogRootChangeEventReason;
  type ChangeEventDetails = DialogRootChangeEventDetails;
}

declare const confirmDialogVariants: (props?: ({
    size?: "default" | "sm" | null | undefined;
} & ClassProp) | undefined) => string;
/**
 * When the content is taller than the dialog, it scrolls above the actions and takes the initial
 * focus. Set `initialFocus` to focus something else.
 */
interface ConfirmDialogProps extends Omit<React.ComponentPropsWithRef<typeof DialogPopup>, 'title' | 'children'>, VariantProps<typeof confirmDialogVariants> {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: React.ReactNode;
    description?: React.ReactNode;
    children?: React.ReactNode;
    confirmLabel?: React.ReactNode;
    cancelLabel?: React.ReactNode;
    onConfirm: () => void;
    pending?: boolean;
    error?: React.ReactNode;
    variant?: 'default' | 'destructive';
    showCloseButton?: boolean;
}
/**
 * Asks before an action. It does not close by itself after `onConfirm`: set `open`. While
 * `pending`, the user can neither confirm again nor close it.
 */
declare function ConfirmDialog({ open, onOpenChange, title, description, children, confirmLabel, cancelLabel, onConfirm, pending, error, variant, size, showCloseButton, initialFocus, className, ...props }: ConfirmDialogProps): react_jsx_runtime.JSX.Element;

interface DateRangeValue {
    from: string;
    to: string;
}
interface DateRangeFieldsProps extends Omit<React.ComponentPropsWithRef<'fieldset'>, 'onChange' | 'children'> {
    value: DateRangeValue;
    onChange: (value: DateRangeValue) => void;
    legend: React.ReactNode;
    fromLabel?: React.ReactNode;
    toLabel?: React.ReactNode;
    error?: React.ReactNode;
}
/**
 * Two date inputs in a fieldset. The dates are texts such as `2026-03-14`, or `''` for none. It
 * does not check their order; show a problem with `error`.
 */
declare function DateRangeFields({ value, onChange, legend, fromLabel, toLabel, error, className, disabled, ...props }: DateRangeFieldsProps): react_jsx_runtime.JSX.Element;

/** A window above the page. Give it a `DialogTitle`, which names it for a screen reader. */
declare function Dialog(props: React.ComponentPropsWithRef<typeof DialogRoot>): react_jsx_runtime.JSX.Element;
interface DialogTriggerProps extends React.ComponentPropsWithRef<typeof DialogTrigger$1> {
}
/** Goes in `Dialog`: the button that opens it. */
declare function DialogTrigger({ className, ...props }: DialogTriggerProps): react_jsx_runtime.JSX.Element;
/** Goes in `DialogContent`: a button that closes the dialog, such as "Cancel". */
declare function DialogClose({ className, ...props }: React.ComponentPropsWithRef<typeof DialogClose$1>): react_jsx_runtime.JSX.Element;
/**
 * When the content is taller than the dialog, the content itself takes the initial focus, so that
 * the dialog opens at its beginning. Set `initialFocus` to focus something else.
 */
interface DialogContentProps extends React.ComponentPropsWithRef<typeof DialogPopup> {
    showCloseButton?: boolean;
}
/** Goes in `Dialog`: the window itself, by default with a close button in its corner. */
declare function DialogContent({ className, children, showCloseButton, initialFocus, ...props }: DialogContentProps): react_jsx_runtime.JSX.Element;
/** Goes in `DialogContent`, around `DialogTitle` and `DialogDescription`. */
declare function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): react_jsx_runtime.JSX.Element;
interface DialogFooterProps extends React.HTMLAttributes<HTMLDivElement> {
    /** Draws the button in the corner of the dialog. For a `DialogContent` with none of its own. */
    showCloseButton?: boolean;
}
/** Goes last in `DialogContent`, for the buttons. */
declare function DialogFooter({ className, children, showCloseButton, ...props }: DialogFooterProps): react_jsx_runtime.JSX.Element;
/** Goes in `DialogHeader`, or straight in `DialogContent`: the name of the dialog. */
declare function DialogTitle({ className, ref, ...props }: React.ComponentPropsWithRef<typeof DialogTitle$1>): react_jsx_runtime.JSX.Element;
/** Goes in `DialogHeader`, after the title. A screen reader reads it with the title. */
declare function DialogDescription({ className, ...props }: React.ComponentPropsWithRef<typeof DialogDescription$1>): react_jsx_runtime.JSX.Element;

/** A menu of actions and choices that opens from a button. */
declare function DropdownMenu(props: React.ComponentPropsWithRef<typeof MenuRoot>): react_jsx_runtime.JSX.Element;
interface DropdownMenuTriggerProps extends React.ComponentPropsWithRef<typeof MenuTrigger> {
}
/** Goes in `DropdownMenu`: the button that opens it. */
declare function DropdownMenuTrigger({ className, ...props }: DropdownMenuTriggerProps): react_jsx_runtime.JSX.Element;
/**
 * Goes in `DropdownMenu`: the popup with the items. At a trigger with text the two share one frame,
 * as long as there is room for it. At an icon the popup stands apart.
 */
declare function DropdownMenuContent({ className, children, ...props }: React.ComponentPropsWithRef<typeof MenuPopup>): react_jsx_runtime.JSX.Element;
/** Goes in `DropdownMenuContent`, around items that belong together. */
declare function DropdownMenuGroup({ className, ...props }: React.ComponentPropsWithRef<typeof MenuGroup>): react_jsx_runtime.JSX.Element;
/** A title above items. It is plain text, which a screen reader does not connect with them. */
declare function DropdownMenuLabel({ className, inset, ...props }: React.HTMLAttributes<HTMLDivElement> & {
    inset?: boolean;
}): react_jsx_runtime.JSX.Element;
declare const dropdownMenuItemVariants: (props?: ({
    variant?: "default" | "destructive" | null | undefined;
    inset?: boolean | null | undefined;
} & ClassProp) | undefined) => string;
interface DropdownMenuItemProps extends React.ComponentPropsWithRef<typeof MenuItem>, VariantProps<typeof dropdownMenuItemVariants> {
}
/** Goes in `DropdownMenuContent`: an action, for its `onClick`. By default the menu closes after it. */
declare function DropdownMenuItem({ className, variant, inset, ...props }: DropdownMenuItemProps): react_jsx_runtime.JSX.Element;
/** Goes in `DropdownMenuContent`: turns an option on or off. By default the menu stays open. */
declare function DropdownMenuCheckboxItem({ className, children, checked, ...props }: React.ComponentPropsWithRef<typeof MenuCheckboxItem>): react_jsx_runtime.JSX.Element;
/** Goes in `DropdownMenuContent`, around `DropdownMenuRadioItem`s, and holds the chosen `value`. */
declare function DropdownMenuRadioGroup({ className, ...props }: React.ComponentPropsWithRef<typeof MenuRadioGroup>): react_jsx_runtime.JSX.Element;
/** Goes in `DropdownMenuRadioGroup`: one of its choices. By default the menu stays open. */
declare function DropdownMenuRadioItem({ className, children, ...props }: React.ComponentPropsWithRef<typeof MenuRadioItem>): react_jsx_runtime.JSX.Element;
/** Goes in `DropdownMenuContent`: a line between items. */
declare function DropdownMenuSeparator({ className, ...props }: React.ComponentPropsWithRef<typeof Separator$1>): react_jsx_runtime.JSX.Element;
/** Goes last in an item, to show its keys. It does not listen for them. */
declare function DropdownMenuShortcut({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>): react_jsx_runtime.JSX.Element;
/**
 * Goes in `DropdownMenuContent`: a submenu, around `DropdownMenuSubTrigger` and
 * `DropdownMenuSubContent`.
 */
declare function DropdownMenuSub(props: React.ComponentPropsWithRef<typeof MenuSubmenuRoot>): react_jsx_runtime.JSX.Element;
interface DropdownMenuSubTriggerProps extends React.ComponentPropsWithRef<typeof MenuSubmenuTrigger> {
    inset?: boolean;
}
/** Goes in `DropdownMenuSub`: the item that opens the submenu, with an arrow at its end. */
declare function DropdownMenuSubTrigger({ className, inset, children, ...props }: DropdownMenuSubTriggerProps): react_jsx_runtime.JSX.Element;
/**
 * Goes in `DropdownMenuSub`: the popup of the submenu, with items like those of
 * `DropdownMenuContent`.
 */
declare function DropdownMenuSubContent({ className, children, ...props }: React.ComponentPropsWithRef<typeof MenuPopup>): react_jsx_runtime.JSX.Element;

interface InputProps extends React.ComponentPropsWithRef<typeof Input$1> {
}
/** A native `<input>`. `onValueChange` gets the text, `onChange` the event. */
declare function Input({ className, ...props }: InputProps): react_jsx_runtime.JSX.Element;

interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
    ref?: React.Ref<HTMLLabelElement>;
}
/** The label of a control. Connect the two with `htmlFor`, or put the control inside. */
declare function Label({ className, ref, ...props }: LabelProps): react_jsx_runtime.JSX.Element;

/** A panel that opens beside its trigger, for more than a tooltip can hold. */
declare function Popover(props: React.ComponentPropsWithRef<typeof PopoverRoot>): react_jsx_runtime.JSX.Element;
interface PopoverTriggerProps extends React.ComponentPropsWithRef<typeof PopoverTrigger$1> {
}
/** Goes in `Popover`: the button that opens it. */
declare function PopoverTrigger({ className, ...props }: PopoverTriggerProps): react_jsx_runtime.JSX.Element;
/**
 * Goes in `Popover`, outside `PopoverContent`: a `<div>` at which the popover opens, instead of at
 * its trigger. Use one for each popover. Without it, or once it is gone, the popover is at its
 * trigger.
 */
declare function PopoverAnchor({ className, ref, ...props }: React.ComponentPropsWithRef<'div'>): React.ReactElement<unknown, string | React.JSXElementConstructor<any>>;
/** Goes in `Popover`: the panel that it opens. */
declare function PopoverContent({ className, children, ...props }: React.ComponentPropsWithRef<typeof PopoverPopup>): react_jsx_runtime.JSX.Element;
/** Goes in `PopoverContent`, around `PopoverTitle` and `PopoverDescription`. */
declare function PopoverHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): react_jsx_runtime.JSX.Element;
/** Goes in `PopoverHeader`, or straight in `PopoverContent`: the name of the popover. */
declare function PopoverTitle({ className, ...props }: React.ComponentPropsWithRef<typeof PopoverTitle$1>): react_jsx_runtime.JSX.Element;
/** Goes in `PopoverHeader`, after the title. A screen reader reads it with the title. */
declare function PopoverDescription({ className, ...props }: React.ComponentPropsWithRef<typeof PopoverDescription$1>): react_jsx_runtime.JSX.Element;

interface ProgressProps extends Omit<React.ComponentPropsWithRef<typeof ProgressRoot>, 'value'> {
    value?: number | undefined;
    trackClassName?: string;
    indicatorClassName?: string;
}
/** A bar for a `value` from 0 to 100. Name it with `aria-label` or `aria-labelledby`. */
declare function Progress({ className, trackClassName, indicatorClassName, value, ...props }: ProgressProps): react_jsx_runtime.JSX.Element;

declare const proseVariants: (props?: ({
    size?: "sm" | "base" | null | undefined;
    compactHeadings?: boolean | null | undefined;
} & ClassProp) | undefined) => string;
interface ProseProps extends React.HTMLAttributes<HTMLDivElement> {
    size?: 'sm' | 'base';
    /** Keep headings at body size so rendered content never outweighs a surrounding header. */
    compactHeadings?: boolean;
    ref?: React.Ref<HTMLDivElement>;
}
/**
 * Typography wrapper for rich text (rendered Markdown, articles) in the text colour of what it is
 * placed on. It styles React children only; parse Markdown or HTML into React nodes first.
 */
declare function Prose({ size, compactHeadings, className, ref, ...props }: ProseProps): react_jsx_runtime.JSX.Element;

declare const selectTriggerVariants: (props?: ({
    size?: "default" | "sm" | null | undefined;
} & ClassProp) | undefined) => string;
/**
 * Chooses one value from a list, or several with `multiple`. `items` can give the values labels for
 * `SelectValue` to show.
 */
declare function Select({ ...props }: React.ComponentPropsWithRef<typeof SelectRoot>): react_jsx_runtime.JSX.Element;
interface SelectTriggerProps extends React.ComponentPropsWithRef<typeof SelectTrigger$1>, VariantProps<typeof selectTriggerVariants> {
}
/** Goes in `Select`, around `SelectValue`: the button that opens the list. */
declare function SelectTrigger({ className, size, children, ...props }: SelectTriggerProps): react_jsx_runtime.JSX.Element;
/**
 * Goes in `SelectTrigger`, to show the choice. Children, or a function that takes the value,
 * replace what it shows.
 */
declare function SelectValue({ className, ...props }: React.ComponentPropsWithRef<typeof SelectValue$1>): react_jsx_runtime.JSX.Element;
interface SelectContentProps extends React.ComponentPropsWithRef<typeof SelectPopup> {
    /**
     * `popper` opens the list beside the trigger, `item-aligned` over it where that fits. A list
     * beside its trigger shares one frame with it, unless `side` or `align` place it.
     * @default 'popper'
     */
    position?: 'item-aligned' | 'popper';
    /**
     * The side of the trigger to open on, if there is room.
     * @default 'bottom'
     */
    side?: 'top' | 'bottom';
    /**
     * How to align the popup relative to the trigger.
     * @default 'start'
     */
    align?: 'start' | 'center' | 'end';
}
/** Goes in `Select`: the popup with the options. */
declare function SelectContent({ className, children, position, side, align, ...props }: SelectContentProps): react_jsx_runtime.JSX.Element;
interface SelectItemProps extends React.ComponentPropsWithRef<typeof SelectItem$1> {
}
/**
 * Goes in `SelectContent` or `SelectGroup`: an option, with a check mark when it is chosen. With
 * `multiple` each option has a box for the mark.
 */
declare function SelectItem({ className, children, ...props }: SelectItemProps): react_jsx_runtime.JSX.Element;
/** Goes in `SelectContent`, around the options that belong together and their `SelectLabel`. */
declare function SelectGroup({ className, ...props }: React.ComponentPropsWithRef<typeof SelectGroup$1>): react_jsx_runtime.JSX.Element;
/** The title of a `SelectGroup`. It fails outside one. */
declare function SelectLabel({ className, ...props }: React.ComponentPropsWithRef<typeof SelectGroupLabel>): react_jsx_runtime.JSX.Element;
/** Goes in `SelectContent`: a line between options or groups. */
declare function SelectSeparator({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): react_jsx_runtime.JSX.Element;
/** Goes first in `SelectContent`: an arrow that scrolls a long list up while the mouse is on it. */
declare function SelectScrollUpButton({ className, children, ...props }: React.ComponentPropsWithRef<typeof SelectScrollUpArrow>): react_jsx_runtime.JSX.Element;
/**
 * Goes last in `SelectContent`: an arrow that scrolls a long list down while the mouse is on it.
 */
declare function SelectScrollDownButton({ className, children, ...props }: React.ComponentPropsWithRef<typeof SelectScrollDownArrow>): react_jsx_runtime.JSX.Element;

interface SeparatorProps extends React.ComponentPropsWithRef<typeof Separator$1> {
    orientation?: 'horizontal' | 'vertical';
}
/** A thin line between things, horizontal by default. */
declare function Separator({ className, orientation, ...props }: SeparatorProps): react_jsx_runtime.JSX.Element;

/**
 * A dialog that slides in from an edge of the screen. Give it a `SheetTitle`, which names it for a
 * screen reader.
 */
declare function Sheet(props: React.ComponentPropsWithRef<typeof DialogRoot>): react_jsx_runtime.JSX.Element;
interface SheetTriggerProps extends React.ComponentPropsWithRef<typeof DialogTrigger$1> {
}
/** Goes in `Sheet`: the button that opens it. */
declare function SheetTrigger({ className, ...props }: SheetTriggerProps): react_jsx_runtime.JSX.Element;
/** Goes in `SheetContent`: a button that closes the sheet, such as "Done". */
declare function SheetClose({ className, ...props }: React.ComponentPropsWithRef<typeof DialogClose$1>): react_jsx_runtime.JSX.Element;
declare const sheetContentVariants: (props?: ({
    side?: "bottom" | "left" | "right" | "top" | null | undefined;
} & ClassProp) | undefined) => string;
/**
 * When the content is taller than the sheet, the content itself takes the initial focus, so that
 * the sheet opens at its beginning. Set `initialFocus` to focus something else.
 */
interface SheetContentProps extends React.ComponentPropsWithRef<typeof DialogPopup>, VariantProps<typeof sheetContentVariants> {
    /**
     * Removes the padding and the gap, for content that reaches the edges. A `SheetHeader` or
     * `SheetTitle` at the start stays clear of the close button. Other content has to keep the corner
     * free itself, or set `showCloseButton` to `false`.
     */
    flush?: boolean;
    showCloseButton?: boolean;
}
/** Goes in `Sheet`: the sheet itself, by default with a close button in its corner. */
declare function SheetContent({ side, className, children, flush, showCloseButton, initialFocus, ...props }: SheetContentProps): react_jsx_runtime.JSX.Element;
/** Goes in `SheetContent`, around `SheetTitle` and `SheetDescription`. */
declare function SheetHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): react_jsx_runtime.JSX.Element;
/** Goes last in `SheetContent`, for the buttons. */
declare function SheetFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): react_jsx_runtime.JSX.Element;
/** Goes in `SheetHeader`, or straight in `SheetContent`: the name of the sheet. */
declare function SheetTitle({ className, ref, ...props }: React.ComponentPropsWithRef<typeof DialogTitle$1>): react_jsx_runtime.JSX.Element;
/** Goes in `SheetHeader`, after the title. A screen reader reads it with the title. */
declare function SheetDescription({ className, ...props }: React.ComponentPropsWithRef<typeof DialogDescription$1>): react_jsx_runtime.JSX.Element;

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
    ref?: React.Ref<HTMLDivElement>;
}
/** Stands in for content while it loads. It has no size of its own: set one with `className`. */
declare function Skeleton({ className, ref, ...props }: SkeletonProps): react_jsx_runtime.JSX.Element;

type SliderProps<Value extends number | readonly number[] = number> = Omit<SliderRoot.Props<Value>, 'children'> & Pick<SliderThumb.Props, 'getAriaLabel' | 'getAriaValueText'> & {
    ref?: Ref<HTMLDivElement>;
};
/**
 * Chooses a number, or several with an array as the value: it has a thumb for each. Without
 * `value`, `defaultValue` decides how many there are.
 */
declare function Slider<Value extends number | readonly number[] = number>({ className, getAriaLabel, getAriaValueText, onValueChange, onValueCommitted, ...props }: SliderProps<Value>): react_jsx_runtime.JSX.Element;

declare const switchVariants: (props?: ({
    size?: "default" | "sm" | null | undefined;
} & ClassProp) | undefined) => string;
interface SwitchProps extends React.ComponentPropsWithRef<typeof SwitchRoot>, VariantProps<typeof switchVariants> {
}
/** Turns a setting on or off. */
declare function Switch({ className, size, checked: controlledChecked, defaultChecked, onCheckedChange, ...props }: SwitchProps): react_jsx_runtime.JSX.Element;

interface TableProps extends React.HTMLAttributes<HTMLTableElement> {
    ref?: React.Ref<HTMLTableElement>;
}
/**
 * A native `<table>` that scrolls sideways when it is too wide. Its props go to the `<table>`, not
 * to the box around it.
 */
declare function Table({ className, ref, ...props }: TableProps): react_jsx_runtime.JSX.Element;
interface TableHeaderProps extends React.HTMLAttributes<HTMLTableSectionElement> {
    ref?: React.Ref<HTMLTableSectionElement>;
}
/** Goes in `Table`, around the `TableRow` with the names of the columns. */
declare function TableHeader({ className, ref, ...props }: TableHeaderProps): react_jsx_runtime.JSX.Element;
interface TableBodyProps extends React.HTMLAttributes<HTMLTableSectionElement> {
    ref?: React.Ref<HTMLTableSectionElement>;
}
/** Goes in `Table`, around the rows with the data. */
declare function TableBody({ className, ref, ...props }: TableBodyProps): react_jsx_runtime.JSX.Element;
interface TableFooterProps extends React.HTMLAttributes<HTMLTableSectionElement> {
    ref?: React.Ref<HTMLTableSectionElement>;
}
/** Goes in `Table`, after the body, around rows such as totals. */
declare function TableFooter({ className, ref, ...props }: TableFooterProps): react_jsx_runtime.JSX.Element;
interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
    ref?: React.Ref<HTMLTableRowElement>;
}
/**
 * Goes in `TableHeader`, `TableBody` or `TableFooter`: a row of `TableHead` or `TableCell`. With
 * `aria-selected`, `aria-current` or `data-state="selected"` it is drawn as selected.
 */
declare function TableRow({ className, ref, ...props }: TableRowProps): react_jsx_runtime.JSX.Element;
interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
    ref?: React.Ref<HTMLTableCellElement>;
}
/** Goes in `TableRow`: a cell that names its column, or its row with `scope="row"`. */
declare function TableHead({ className, ref, ...props }: TableHeadProps): react_jsx_runtime.JSX.Element;
interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
    ref?: React.Ref<HTMLTableCellElement>;
}
/** Goes in `TableRow`: a cell with data. */
declare function TableCell({ className, ref, ...props }: TableCellProps): react_jsx_runtime.JSX.Element;
interface TableCaptionProps extends React.HTMLAttributes<HTMLTableCaptionElement> {
    ref?: React.Ref<HTMLTableCaptionElement>;
}
/** Goes first in `Table`: its title, by default drawn below it. */
declare function TableCaption({ className, ref, ...props }: TableCaptionProps): react_jsx_runtime.JSX.Element;

type TextBlockProps = Omit<React.ComponentProps<'div'>, 'children' | 'dangerouslySetInnerHTML'> & {
    text: string;
    label?: string;
    /** Copies the text instead of the browser's clipboard, as in `CopyButton`. */
    copy?: CopyButtonProps['copy'];
};
/**
 * Preformatted text exactly as given, such as JSON or a log, with a button beside it that copies
 * all of it. Long lines scroll. Set a maximum height with `style` or a class: the text then scrolls
 * under the label. The height includes the label: `6rem` is enough for a label of one line, and a
 * longer label needs more.
 */
declare function TextBlock({ text, label, copy, className, ...props }: TextBlockProps): react_jsx_runtime.JSX.Element;

type TextLinkProps = useRender.ComponentProps<'a'>;
/**
 * A link in running text, underlined and in the colour of the text around it. Pass `render` to use
 * the link of a router.
 */
declare function TextLink({ className, render, ref, ...props }: TextLinkProps): React.ReactElement<unknown, string | React.JSXElementConstructor<any>>;

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    ref?: React.Ref<HTMLTextAreaElement>;
}
/** A native `<textarea>`. In browsers with `field-sizing` it grows with its text. */
declare function Textarea({ className, ref, ...props }: TextareaProps): react_jsx_runtime.JSX.Element;

type ThreadProps = Omit<React.OlHTMLAttributes<HTMLOListElement>, 'aria-label'> & {
    ref?: React.Ref<HTMLOListElement>;
} & ({
    'aria-label': string;
    'aria-labelledby'?: string;
} | {
    'aria-label'?: string;
    'aria-labelledby': string;
});
/** An ordered list of comments. Children are `ThreadItem`s. Requires an accessible name. */
declare function Thread({ className, ref, ...props }: ThreadProps): react_jsx_runtime.JSX.Element;
interface ThreadItemProps extends React.LiHTMLAttributes<HTMLLIElement> {
    ref?: React.Ref<HTMLLIElement>;
}
/** Goes in `Thread`, around a `Comment`, a `ThreadExpander` or anything else in the list. */
declare function ThreadItem({ className, ref, ...props }: ThreadItemProps): react_jsx_runtime.JSX.Element;
interface ThreadExpanderProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick'> {
    /** Number of hidden items. */
    count: number;
    onExpand: () => void;
    label?: (count: number) => React.ReactNode;
    ref?: React.Ref<HTMLButtonElement>;
}
/** Full-width button standing in for collapsed items; render it inside a `ThreadItem`. */
declare function ThreadExpander({ count, onExpand, label, className, type, ref, ...props }: ThreadExpanderProps): react_jsx_runtime.JSX.Element;
interface UseCollapsedRangeOptions {
    /** Number of items in the thread. */
    total: number;
    /** Items always shown at the start. */
    keepFirst?: number;
    /** Items always shown at the end. */
    keepLast?: number;
    /** Collapse only when at least this many items would be hidden. */
    minHidden?: number;
    /** Item indices that must stay visible, e.g. a linked comment; any in the range cancels it. */
    forceVisible?: readonly number[];
}
interface CollapsedRange {
    /** `[start, end)` indices to replace with a `ThreadExpander`, or `null` to show everything. */
    hiddenRange: readonly [start: number, end: number] | null;
    hiddenCount: number;
    /** Whether `expand()` has been called. */
    expanded: boolean;
    expand: () => void;
}
/**
 * Works out which middle stretch of a long thread to collapse behind a single expander.
 */
declare function useCollapsedRange({ total, keepFirst, keepLast, minHidden, forceVisible, }: UseCollapsedRangeOptions): CollapsedRange;

interface ToastOptions {
    /** Identifies the toast. A toast that is open under the same id is replaced in place. */
    id?: string | undefined;
    title?: React.ReactNode;
    description?: React.ReactNode;
    /** A button. The toast closes after the click, unless `onClick` prevents the event's default. */
    action?: {
        label: React.ReactNode;
        onClick: (event: React.MouseEvent<HTMLElement>) => void;
    } | undefined;
    /** Milliseconds until the toast closes by itself; `0` keeps it open. Default: the `Toaster`'s. */
    timeout?: number | undefined;
    /** `high` announces the toast at once, instead of when the screen reader is idle. */
    priority?: 'low' | 'high' | undefined;
    onClose?: (() => void) | undefined;
}
/** Shows a toast in the mounted `Toaster`, or in the next one to mount, and returns its id. */
declare function toast(options: string | ToastOptions): string;
declare namespace toast {
    var close: (id?: string) => void;
}
interface ToasterProps {
    /** Classes for the region that holds the toasts. */
    className?: string | undefined;
    /** Milliseconds until a toast closes by itself; `0` keeps it open. Default: 5000. */
    timeout?: number | undefined;
    /** How many toasts are visible at once; older ones are hidden. Default: 3. */
    limit?: number | undefined;
}
/** Shows the toasts of `toast()`. Mount it once, anywhere in the page. */
declare function Toaster({ className, timeout, limit }: ToasterProps): react_jsx_runtime.JSX.Element;

declare const toggleVariants: (props?: ({
    variant?: "default" | "outline" | null | undefined;
    size?: "default" | "sm" | "lg" | null | undefined;
} & ClassProp) | undefined) => string;
interface ToggleProps extends React.ComponentPropsWithRef<typeof Toggle$1>, VariantProps<typeof toggleVariants> {
}
/** A button that is either pressed or not. */
declare function Toggle({ className, variant, size, ...props }: ToggleProps): react_jsx_runtime.JSX.Element;

interface ToggleGroupProps<Value extends string = string> extends ToggleGroup$1.Props<Value>, VariantProps<typeof toggleVariants> {
    ref?: React.Ref<HTMLDivElement> | undefined;
}
/**
 * Toggles that belong together. The value is always an array, also when only one can be pressed.
 * `variant` and `size` apply to every item that does not set its own.
 */
declare function ToggleGroup<Value extends string>({ className, variant, size, ...props }: ToggleGroupProps<Value>): react_jsx_runtime.JSX.Element;
interface ToggleGroupItemProps extends Omit<ToggleProps, 'pressed' | 'defaultPressed'> {
    value: string;
}
/**
 * Goes in `ToggleGroup`: a `Toggle` for one `value`. Without a `variant` or `size`, or with `null`,
 * it takes that of the group.
 */
declare function ToggleGroupItem({ className, variant, size, ...props }: ToggleGroupItemProps): react_jsx_runtime.JSX.Element;

interface TooltipProviderProps extends React.ComponentPropsWithRef<typeof TooltipProvider$1> {
}
/**
 * Goes around several `Tooltip`s, so that right after one the next opens at once. `delay` is the
 * usual wait in milliseconds of those that set no `delayDuration`. Without it, that of a provider
 * further out applies, or 0.
 */
declare function TooltipProvider({ delay, ...props }: TooltipProviderProps): react_jsx_runtime.JSX.Element;
interface TooltipProps extends Omit<React.ComponentPropsWithRef<typeof TooltipRoot>, 'delay'> {
    /** Default: the `delay` of the `TooltipProvider`, or 0. */
    delayDuration?: number;
}
/**
 * A short hint for the element that has the pointer or the focus. `delayDuration` is the usual wait
 * in milliseconds before the pointer opens it.
 */
declare function Tooltip({ delayDuration, ...props }: TooltipProps): react_jsx_runtime.JSX.Element;
interface TooltipTriggerProps extends React.ComponentPropsWithRef<typeof TooltipTrigger$1> {
}
/** Goes in `Tooltip`: the element that the hint is about, a button unless `render` replaces it. */
declare function TooltipTrigger({ className, delay, ...props }: TooltipTriggerProps): react_jsx_runtime.JSX.Element;
/** Goes in `Tooltip`: the hint itself, in a few words. */
declare function TooltipContent({ className, children, ...props }: React.ComponentPropsWithRef<typeof TooltipPopup>): react_jsx_runtime.JSX.Element;

export { Alert, AlertDescription, AlertTitle, Avatar, Badge, Board, Button, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Checkbox, ClampedContent, Collapsible, CollapsibleContent, CollapsibleTrigger, Combobox, ComboboxChip, ComboboxChips, ComboboxContent, ComboboxEmpty, ComboboxGroup, ComboboxInput, ComboboxItem, ComboboxLabel, ComboboxList, ComboboxSearch, ComboboxSeparator, CommandBlock, Comment, CommentAction, CommentAuthor, CommentBody, CommentFooter, CommentHeader, CommentMeta, ConfirmDialog, CopyButton, DateRangeFields, DetailView, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger, EmptyState, FormDialog, Input, Label, LoadError, Page, PageSection, Popover, PopoverAnchor, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger, Progress, Prose, ResourceFilters, ResourceList, ResourceTree, Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectScrollDownButton, SelectScrollUpButton, SelectSeparator, SelectTrigger, SelectValue, Separator, Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger, Skeleton, Slider, Switch, Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow, TextBlock, TextLink, Textarea, Thread, ThreadExpander, ThreadItem, Timeline, Toaster, Toggle, ToggleGroup, ToggleGroupItem, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, alertVariants, applyResourceView, avatarVariants, badgeVariants, buttonVariants, cn, commentVariants, formatFullTime, formatRelativeTime, identityIndex, proseVariants, switchVariants, toast, toggleVariants, useCollapsedRange };
export type { AlertDescriptionProps, AlertProps, AlertTitleProps, AvatarProps, AvatarTone, BadgeProps, BoardProps, ButtonProps, CardActionProps, CardContentProps, CardDescriptionProps, CardFooterProps, CardHeaderProps, CardProps, CardTitleProps, CheckboxProps, ClampedContentProps, CollapsedRange, CollapsibleContentProps, CollapsibleProps, CollapsibleTriggerProps, ComboboxChipProps, ComboboxChipsProps, ComboboxContentProps, ComboboxInputProps, ComboboxItemProps, ComboboxProps, ComboboxSearchProps, ComboboxSize, ComboboxVariant, CommandBlockProps, CommentAccent, CommentActionProps, CommentAuthorProps, CommentBodyProps, CommentFooterProps, CommentHeaderProps, CommentMetaProps, CommentProps, ConfirmDialogProps, CopyButtonProps, DateRangeFieldsProps, DateRangeValue, DetailViewProps, DialogContentProps, DialogFooterProps, DialogTriggerProps, DropdownMenuItemProps, DropdownMenuSubTriggerProps, DropdownMenuTriggerProps, EmptyStateProps, FormControl, FormDefaultValues, FormDialogProps, FormDiscardLabels, FormErrors, FormField, FormFieldError, FormValue, FormValues, IdentityTone, InputProps, LabelProps, LoadErrorProps, LoadState, PageLink, PageProps, PageSectionProps, PopoverTriggerProps, ProgressProps, ProseProps, ResourceField, ResourceFilter, ResourceFiltersProps, ResourceItem, ResourceKey, ResourceListProps, ResourceOption, ResourceTreeChange, ResourceTreeChildren, ResourceTreeProps, ResourceValue, ResourceView, ResourceViewChange, SelectContentProps, SelectItemProps, SelectTriggerProps, SeparatorProps, SheetContentProps, SheetTriggerProps, SkeletonProps, SliderProps, SwitchProps, TableBodyProps, TableCaptionProps, TableCellProps, TableFooterProps, TableHeadProps, TableHeaderProps, TableProps, TableRowProps, TextBlockProps, TextLinkProps, TextareaProps, ThreadExpanderProps, ThreadItemProps, ThreadProps, TimelineComment, TimelineEntry, TimelineFold, TimelineProps, ToastOptions, ToasterProps, ToggleGroupItemProps, ToggleGroupProps, ToggleProps, TooltipProps, TooltipProviderProps, TooltipTriggerProps, UseCollapsedRangeOptions };
