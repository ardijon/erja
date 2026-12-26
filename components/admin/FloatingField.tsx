"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface FloatingFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  as?: "input" | "textarea";
  textareaRows?: number;
  ref?: React.Ref<HTMLInputElement>;
}

/**
 * فیلد فرم ادمین — برچسب همیشه بالای فیلد است (نه شناور روی مقدار)،
 * تا متن پرشده هیچ‌وقت زیر برچسب پنهان نشود. فیلدهای عددی/تلفن با
 * dir="ltr" چپ‌چین می‌شوند.
 */
const baseClasses =
  "flex w-full rounded-xl border border-input bg-card px-3.5 py-2 text-sm text-foreground shadow-[inset_0_1px_2px_rgb(23_53_43/0.04)] transition-colors placeholder:text-muted-foreground/70 hover:border-primary/40 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive/60";

const labelClasses = "text-xs font-medium text-foreground/75";

export function FloatingField({ label, className, as = "input", textareaRows, id, ref, ...props }: FloatingFieldProps) {
  const generatedId = React.useId();
  const inputId = id || generatedId;
  // Merge react-hook-form's ref callback with internal ref for textarea
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const mergedTextareaRef = React.useCallback(
    (node: HTMLTextAreaElement | null) => {
      textareaRef.current = node;
      if (typeof ref === "function") ref(node as unknown as HTMLInputElement);
      else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = node as unknown as HTMLInputElement;
    },
    [ref],
  );

  const ltrAlign = props.dir === "ltr" ? "text-left tnum" : undefined;

  if (as === "textarea") {
    const textareaProps = Object.fromEntries(
      Object.entries(props).filter(([key]) => key !== "type"),
    ) as React.TextareaHTMLAttributes<HTMLTextAreaElement>;
    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={inputId} className={labelClasses}>
          {label}
        </label>
        <textarea
          ref={mergedTextareaRef}
          id={inputId}
          rows={textareaRows}
          className={cn(baseClasses, "min-h-24 resize-y leading-7", className, ltrAlign)}
          {...textareaProps}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className={labelClasses}>
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        className={cn(baseClasses, "h-11", className, ltrAlign)}
        {...props}
      />
    </div>
  );
}
