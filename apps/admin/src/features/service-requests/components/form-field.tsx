import { Label } from "@mongkolka/ui/label";

/** Label, control and error, wired together for screen readers. Spread `field` on the control. */
export function FormField({
  id,
  label,
  hint,
  error,
  wide,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  wide?: boolean;
  children: (field: { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined }) => React.ReactNode;
}) {
  const message = error ?? hint;
  return (
    <div className={wide ? "flex min-w-0 flex-col gap-2 sm:col-span-2" : "flex min-w-0 flex-col gap-2"}>
      <Label htmlFor={id}>{label}</Label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": message ? `${id}-hint` : undefined })}
      {message && (
        <p id={`${id}-hint`} className={error ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {message}
        </p>
      )}
    </div>
  );
}
