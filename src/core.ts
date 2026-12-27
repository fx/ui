// Utilities

export { type IdentityTone, identityIndex } from './lib/identity'
export { cn, formatFullTime, formatRelativeTime } from './lib/utils'

// Patterns

export { Board, type BoardProps } from './components/patterns/board'
export { DetailView, type DetailViewProps } from './components/patterns/detail-view'
export { EmptyState, type EmptyStateProps } from './components/patterns/empty-state'
export {
  FormDialog,
  type FormDialogProps,
  type FormDiscardLabels,
  type FormErrors,
} from './components/patterns/form-dialog'
export type {
  FormControl,
  FormDefaultValues,
  FormField,
  FormFieldError,
  FormValue,
  FormValues,
} from './components/patterns/form-fields'
export { LoadError, type LoadErrorProps } from './components/patterns/load-error'
export {
  Page,
  type PageLink,
  type PageProps,
  PageSection,
  type PageSectionProps,
} from './components/patterns/page'
export {
  applyResourceView,
  type LoadState,
  type ResourceField,
  type ResourceFilter,
  type ResourceItem,
  type ResourceKey,
  type ResourceOption,
  type ResourceValue,
  type ResourceView,
  type ResourceViewChange,
} from './components/patterns/resource'
export { ResourceFilters, type ResourceFiltersProps } from './components/patterns/resource-filters'
export { ResourceList, type ResourceListProps } from './components/patterns/resource-list'
export {
  ResourceTree,
  type ResourceTreeChange,
  type ResourceTreeChildren,
  type ResourceTreeProps,
} from './components/patterns/resource-tree'
export {
  Timeline,
  type TimelineComment,
  type TimelineEntry,
  type TimelineFold,
  type TimelineProps,
} from './components/patterns/timeline'

// UI Components

// Container
export {
  Alert,
  AlertDescription,
  type AlertDescriptionProps,
  type AlertProps,
  AlertTitle,
  type AlertTitleProps,
  alertVariants,
} from './components/ui/alert'
// Foundation
export {
  Avatar,
  type AvatarProps,
  type AvatarTone,
  avatarVariants,
} from './components/ui/avatar'
export { Badge, type BadgeProps, badgeVariants } from './components/ui/badge'
export { Button, type ButtonProps, buttonVariants } from './components/ui/button'
export {
  Card,
  CardAction,
  type CardActionProps,
  CardContent,
  type CardContentProps,
  CardDescription,
  type CardDescriptionProps,
  CardFooter,
  type CardFooterProps,
  CardHeader,
  type CardHeaderProps,
  type CardProps,
  CardTitle,
  type CardTitleProps,
} from './components/ui/card'
// Complex
// Form
export { Checkbox, type CheckboxProps } from './components/ui/checkbox'
export { ClampedContent, type ClampedContentProps } from './components/ui/clamped-content'
export {
  Collapsible,
  CollapsibleContent,
  type CollapsibleContentProps,
  type CollapsibleProps,
  CollapsibleTrigger,
  type CollapsibleTriggerProps,
} from './components/ui/collapsible'
export {
  Combobox,
  ComboboxChip,
  type ComboboxChipProps,
  ComboboxChips,
  type ComboboxChipsProps,
  ComboboxContent,
  type ComboboxContentProps,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  type ComboboxInputProps,
  ComboboxItem,
  type ComboboxItemProps,
  ComboboxLabel,
  ComboboxList,
  type ComboboxProps,
  ComboboxSearch,
  type ComboboxSearchProps,
  ComboboxSeparator,
  type ComboboxSize,
  type ComboboxVariant,
} from './components/ui/combobox'
export { CommandBlock, type CommandBlockProps } from './components/ui/command-block'
export {
  Comment,
  type CommentAccent,
  CommentAction,
  type CommentActionProps,
  CommentAuthor,
  type CommentAuthorProps,
  CommentBody,
  type CommentBodyProps,
  CommentFooter,
  type CommentFooterProps,
  CommentHeader,
  type CommentHeaderProps,
  CommentMeta,
  type CommentMetaProps,
  type CommentProps,
  commentVariants,
} from './components/ui/comment'
export { ConfirmDialog, type ConfirmDialogProps } from './components/ui/confirm-dialog'
export { CopyButton, type CopyButtonProps } from './components/ui/copy-button'
export {
  DateRangeFields,
  type DateRangeFieldsProps,
  type DateRangeValue,
} from './components/ui/date-range-fields'
export {
  Dialog,
  DialogClose,
  DialogContent,
  type DialogContentProps,
  DialogDescription,
  DialogFooter,
  type DialogFooterProps,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  type DialogTriggerProps,
} from './components/ui/dialog'
export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  type DropdownMenuItemProps,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  type DropdownMenuSubTriggerProps,
  DropdownMenuTrigger,
  type DropdownMenuTriggerProps,
} from './components/ui/dropdown-menu'
export { Input, type InputProps } from './components/ui/input'
export { Label, type LabelProps } from './components/ui/label'
export {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  type PopoverTriggerProps,
} from './components/ui/popover'
export { Progress, type ProgressProps } from './components/ui/progress'
export { Prose, type ProseProps, proseVariants } from './components/ui/prose'
export {
  Select,
  SelectContent,
  type SelectContentProps,
  SelectGroup,
  SelectItem,
  type SelectItemProps,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  type SelectTriggerProps,
  SelectValue,
} from './components/ui/select'
export { Separator, type SeparatorProps } from './components/ui/separator'
export {
  Sheet,
  SheetClose,
  SheetContent,
  type SheetContentProps,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  type SheetTriggerProps,
} from './components/ui/sheet'
export { Skeleton, type SkeletonProps } from './components/ui/skeleton'
export { Slider, type SliderProps } from './components/ui/slider'
export { Switch, type SwitchProps, switchVariants } from './components/ui/switch'
export {
  Table,
  TableBody,
  type TableBodyProps,
  TableCaption,
  type TableCaptionProps,
  TableCell,
  type TableCellProps,
  TableFooter,
  type TableFooterProps,
  TableHead,
  TableHeader,
  type TableHeaderProps,
  type TableHeadProps,
  type TableProps,
  TableRow,
  type TableRowProps,
} from './components/ui/table'
export { TextBlock, type TextBlockProps } from './components/ui/text-block'
export { TextLink, type TextLinkProps } from './components/ui/text-link'
export { Textarea, type TextareaProps } from './components/ui/textarea'
export {
  type CollapsedRange,
  Thread,
  ThreadExpander,
  type ThreadExpanderProps,
  ThreadItem,
  type ThreadItemProps,
  type ThreadProps,
  type UseCollapsedRangeOptions,
  useCollapsedRange,
} from './components/ui/thread'
export { Toaster, type ToasterProps, type ToastOptions, toast } from './components/ui/toast'
export { Toggle, type ToggleProps, toggleVariants } from './components/ui/toggle'
export {
  ToggleGroup,
  ToggleGroupItem,
  type ToggleGroupItemProps,
  type ToggleGroupProps,
} from './components/ui/toggle-group'
export {
  Tooltip,
  TooltipContent,
  type TooltipProps,
  TooltipProvider,
  type TooltipProviderProps,
  TooltipTrigger,
  type TooltipTriggerProps,
} from './components/ui/tooltip'
