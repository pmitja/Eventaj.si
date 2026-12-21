"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useMediaQuery } from "@/hooks/use-media-query";
import { Calendar } from "@/components/ui/calendar";
import {
  dateFromDateString,
  dateToDateString,
  formatSlovenianDate,
  getSlovenianDateString,
} from "@/lib/slovenian-date";
import { cn } from "@/lib/utils";
import { sl } from "date-fns/locale";
import { CalendarDays } from "lucide-react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { useState } from "react";

interface SlovenianDatePickerProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  required?: boolean;
}

export function SlovenianDatePicker({
  value,
  onChange,
  className,
  placeholder = "Izberi datum",
  required,
}: SlovenianDatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = dateFromDateString(value);
  const today = dateFromDateString(getSlovenianDateString())!;

  const compact = useMediaQuery("(max-width: 767px), (max-height: 600px)");

  const trigger = (
    <button
      type="button"
      className={cn(
        "eventaj-input flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 text-left transition-colors",
        !value && "text-[var(--eventaj-muted)]",
        className
      )}
      aria-label="Izberi datum dogodka"
      data-required={required || undefined}
    >
      <span>{selected ? formatSlovenianDate(value) : placeholder}</span>
      <CalendarDays className="h-5 w-5 shrink-0 text-[var(--eventaj-muted)]" />
    </button>
  );

  const calendar = (
    <>
      <Calendar
        mode="single"
        locale={sl}
        selected={selected}
        defaultMonth={selected ?? today}
        disabled={{ before: today }}
        onSelect={(date) => {
          if (!date) return;
          onChange(dateToDateString(date));
          setOpen(false);
        }}
        initialFocus
      />
      <p className="border-t border-[rgba(20,17,15,0.1)] px-4 py-2 text-center text-xs text-[var(--eventaj-muted)]">
        Časovni pas: Slovenija
      </p>
    </>
  );

  // On phones there may be too little room for a month on either side of the field.
  if (compact) {
    return (
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="ev-dialog-tokens fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-3">
            <Dialog.Content
              aria-describedby={undefined}
              className="max-h-full overflow-y-auto overscroll-contain rounded-[4px] bg-[var(--eventaj-paper)] text-[var(--eventaj-ink)] shadow-xl outline-none"
            >
              <div className="flex items-center justify-between border-b px-3">
                <Dialog.Title className="text-sm font-medium">Datum dogodka</Dialog.Title>
                <Dialog.Close aria-label="Zapri koledar" className="-mr-2 h-11 w-11 text-xl">×</Dialog.Close>
              </div>
              {calendar}
            </Dialog.Content>
          </Dialog.Overlay>
        </Dialog.Portal>
      </Dialog.Root>
    );
  }

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          className="ev-dialog-tokens z-[110] w-auto border border-[rgba(20,17,15,0.15)] bg-[var(--eventaj-paper)] p-0 text-[var(--eventaj-ink)] shadow-[0_24px_60px_-28px_rgba(20,17,15,0.6)] outline-none"
        >
          {calendar}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
