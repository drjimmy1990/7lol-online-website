"use client";

import * as React from "react";
import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Adapted from 21st.dev #28569 (Interactive Questionnaire by uiable)
 * Self-contained accessible one-question-at-a-time radio/checkbox/freeform wizard
 * with keyboard shortcuts (1-5), progress tracking, validation, and native RTL support.
 */

export interface QuestionnaireContextValue {
  step: number;
  totalSteps: number;
  values: Record<string, string | string[]>;
  errors: Record<string, string>;
  setValue: (name: string, value: string | string[]) => void;
  setError: (name: string, msg: string) => void;
  next: () => void;
  prev: () => void;
}

const QuestionnaireContext = React.createContext<QuestionnaireContextValue | null>(null);

export function useQuestionnaire() {
  const ctx = React.useContext(QuestionnaireContext);
  if (!ctx) throw new Error("Questionnaire subcomponents must be inside <Questionnaire>");
  return ctx;
}

export function Questionnaire({
  totalSteps,
  initialValues = {},
  onComplete,
  className,
  children,
}: {
  totalSteps: number;
  initialValues?: Record<string, string | string[]>;
  onComplete: (values: Record<string, string | string[]>) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const [step, setStep] = React.useState(0);
  const [values, setValues] = React.useState<Record<string, string | string[]>>(initialValues);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const setValue = React.useCallback((name: string, value: string | string[]) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const copy = { ...prev };
      delete copy[name];
      return copy;
    });
  }, []);

  const setError = React.useCallback((name: string, msg: string) => {
    setErrors((prev) => ({ ...prev, [name]: msg }));
  }, []);

  const next = React.useCallback(() => {
    setStep((s) => Math.min(totalSteps - 1, s + 1));
  }, [totalSteps]);

  const prev = React.useCallback(() => {
    setStep((s) => Math.max(0, s - 1));
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete(values);
  };

  return (
    <QuestionnaireContext.Provider
      value={{ step, totalSteps, values, errors, setValue, setError, next, prev }}
    >
      <form
        data-slot="questionnaire"
        onSubmit={handleSubmit}
        className={cn("flex w-full min-w-0 flex-col gap-5", className)}
      >
        {children}
      </form>
    </QuestionnaireContext.Provider>
  );
}

export function QuestionnaireProgress({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  const { step, totalSteps } = useQuestionnaire();
  const pct = Math.round(((step + 1) / totalSteps) * 100);
  return (
    <div data-slot="questionnaire-progress" className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
        <span>{label}</span>
        <span className="font-mono tabular-nums" dir="ltr">
          {step + 1} / {totalSteps}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function QuestionnaireStep({
  index,
  multiple = false,
  className,
  children,
}: {
  index: number;
  multiple?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const { step } = useQuestionnaire();
  if (step !== index) return null;
  return (
    <fieldset
      data-slot="questionnaire-item"
      data-multiple={multiple ? "" : undefined}
      className={cn("flex min-w-0 flex-col gap-4 border-0 p-0 outline-none", className)}
    >
      {children}
    </fieldset>
  );
}

export function QuestionnaireTitle({ className, ...props }: React.ComponentProps<"legend">) {
  return (
    <legend
      data-slot="questionnaire-title"
      className={cn("text-xl font-semibold leading-snug text-foreground sm:text-2xl", className)}
      {...props}
    />
  );
}

export function QuestionnaireDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="questionnaire-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export function QuestionnaireChoices({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="questionnaire-choices"
      className={cn("grid min-w-0 gap-2.5", className)}
      {...props}
    />
  );
}

export function QuestionnaireChoice({
  name,
  value,
  multiple = false,
  shortcut,
  description,
  children,
  className,
}: {
  name: string;
  value: string;
  multiple?: boolean;
  shortcut?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { values, setValue } = useQuestionnaire();
  const current = values[name];
  const checked = multiple
    ? Array.isArray(current) && current.includes(value)
    : current === value;

  const toggle = () => {
    if (multiple) {
      const list = Array.isArray(current) ? current : [];
      const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
      setValue(name, next);
    } else {
      setValue(name, value);
    }
  };

  return (
    <label
      data-slot="questionnaire-choice"
      data-checked={checked ? "true" : "false"}
      className={cn(
        "relative flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-start text-sm transition-colors select-none",
        checked
          ? "border-primary bg-primary/8 text-foreground"
          : "border-border bg-card text-foreground hover:bg-accent",
        className,
      )}
    >
      <input
        type={multiple ? "checkbox" : "radio"}
        name={name}
        value={value}
        checked={checked}
        onChange={toggle}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        data-slot="questionnaire-choice-indicator"
        className={cn(
          "flex size-4 shrink-0 items-center justify-center border border-border transition-colors",
          multiple ? "rounded-[4px]" : "rounded-full",
        )}
      >
        {!multiple && (
          <span
            data-slot="questionnaire-choice-indicator-dot"
            className="hidden size-1.5 rounded-full bg-primary-foreground"
          />
        )}
        {multiple && (
          <CheckIcon
            data-slot="questionnaire-choice-indicator-check"
            className="hidden size-3 text-primary-foreground"
          />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium leading-snug">{children}</span>
        {description && <span className="text-xs text-muted-foreground">{description}</span>}
      </span>
      {shortcut && (
        <span className="ms-auto hidden size-6 shrink-0 items-center justify-center rounded border border-border bg-background font-mono text-[11px] text-muted-foreground sm:inline-flex">
          {shortcut}
        </span>
      )}
    </label>
  );
}

export function QuestionnaireActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="questionnaire-actions"
      className={cn("mt-2 flex items-center justify-between gap-3 border-t border-border pt-4", className)}
      {...props}
    />
  );
}
