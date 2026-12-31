"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { Children, forwardRef, useRef, useState, type ChangeEvent, type ChangeEventHandler, type FocusEvent, type FocusEventHandler, type ReactNode, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type SelectOption = { value: string; label: ReactNode; disabled: boolean };
type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "children" | "value" | "defaultValue" | "onChange"> & {
  children?: ReactNode;
  value?: string;
  defaultValue?: string;
  readOnly?: boolean;
  onChange?: ChangeEventHandler<HTMLSelectElement>;
  onValueChange?: (value: string) => void;
};

function layChu(option: ReactNode): string {
  if (typeof option === "string" || typeof option === "number") return String(option);
  return "";
}

export const Select = forwardRef<HTMLInputElement, SelectProps>(function Select({
  children,
  className,
  value,
  defaultValue,
  onChange,
  onValueChange,
  onBlur,
  onFocus,
  ...props
}, ref) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);
  const options: SelectOption[] = [];
  for (const child of Children.toArray(children)) {
    if (!child || typeof child !== "object" || !("props" in child)) continue;
    const option = child as { type: unknown; props: { value?: string | number; children?: ReactNode; disabled?: boolean } };
    if (option.type !== "option") continue;
    options.push({ value: String(option.props.value ?? ""), label: option.props.children, disabled: !!option.props.disabled });
  }

  const taoSuKien = (giaTri: string): ChangeEvent<HTMLSelectElement> => ({
    target: { name: props.name, value: giaTri },
    currentTarget: { name: props.name, value: giaTri },
    type: "change",
  } as ChangeEvent<HTMLSelectElement>);
  const xuLyThayDoi = (giaTri: string | null) => {
    const giaTriMoi = giaTri ?? "";
    onValueChange?.(giaTriMoi);
    onChange?.(taoSuKien(giaTriMoi));
  };
  const xuLyMo = (mo: boolean) => {
    if (!mo) return;
    const container = triggerRef.current?.closest<HTMLElement>('[role="dialog"]') ?? null;
    if (container !== portalContainer) setPortalContainer(container);
  };
  const xuLyMatFocus: FocusEventHandler<HTMLButtonElement> = (event) => {
    if (!onBlur) return;
    onBlur({ ...event, target: { name: props.name, value: String(value ?? defaultValue ?? "") }, currentTarget: { name: props.name, value: String(value ?? defaultValue ?? "") } } as unknown as FocusEvent<HTMLSelectElement>);
  };
  const xuLyFocus: FocusEventHandler<HTMLButtonElement> = (event) => {
    if (!onFocus) return;
    onFocus({ ...event, target: { name: props.name, value: String(value ?? defaultValue ?? "") }, currentTarget: { name: props.name, value: String(value ?? defaultValue ?? "") } } as unknown as FocusEvent<HTMLSelectElement>);
  };

  return (
    <SelectPrimitive.Root
      items={options.map((option) => ({ value: option.value === "" ? null : option.value, label: option.label }))}
      inputRef={ref}
      name={props.name}
      required={props.required}
      readOnly={props.readOnly}
      disabled={props.disabled}
      value={value === "" ? null : value}
      defaultValue={defaultValue === "" ? null : defaultValue}
      onValueChange={xuLyThayDoi}
      onOpenChange={xuLyMo}
    >
      <SelectPrimitive.Trigger
        ref={triggerRef}
        id={props.id}
        aria-label={props["aria-label"]}
        aria-labelledby={props["aria-labelledby"]}
        title={props.title}
        onBlur={xuLyMatFocus}
        onFocus={xuLyFocus}
        className={cn("flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-left text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 [&>span:first-child]:min-w-0 [&>span:first-child]:truncate", className)}
      >
        <SelectPrimitive.Value placeholder="Chọn..." />
        <SelectPrimitive.Icon><ChevronDown className="size-4 shrink-0 text-muted-foreground" /></SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      {/* absolute: thẻ portal không được chiếm khoảng gap của dialog flex/grid, nếu không dialog bị giật khi mở */}
      <SelectPrimitive.Portal className="absolute" {...(portalContainer ? { container: portalContainer } : {})}>
        <SelectPrimitive.Positioner positionMethod="fixed" sideOffset={4} alignItemWithTrigger={false} className="z-50 outline-none">
          <SelectPrimitive.Popup className="max-h-[min(20rem,var(--available-height))] min-w-(--anchor-width) overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
            <SelectPrimitive.List>
              {options.map((option) => <SelectPrimitive.Item key={`${option.value}:${layChu(option.label)}`} value={option.value === "" ? null : option.value} disabled={option.disabled} className="relative flex min-h-10 cursor-pointer items-center rounded-md py-2 pr-8 pl-3 text-sm outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50">
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="absolute right-2 inline-flex items-center justify-center"><Check className="size-4" /></SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>)}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
});
