export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="border-border flex flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-center">
      <h3 className="font-medium">{title}</h3>
      <p className="text-muted max-w-sm text-sm">{description}</p>
      {action}
    </div>
  );
}
