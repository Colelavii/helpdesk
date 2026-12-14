import type { ReactNode } from "react";

// A labelled description-list entry: a quiet <dt> label above its <dd>
// value. Render inside a <dl>.
export default function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <dt className="text-sm text-muted-foreground">
        {label}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}
