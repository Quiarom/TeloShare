import { type LucideIcon, Inbox } from 'lucide-react';
import { Link } from 'react-router-dom';

interface EmptyStateProps {
  icon?: LucideIcon;
  title?: string;
  message: string;
  actionLabel?: string;
  actionTo?: string;
  className?: string;
}

const EmptyState = ({
  icon: Icon = Inbox,
  title,
  message,
  actionLabel,
  actionTo,
  className = '',
}: EmptyStateProps) => {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-border/30 bg-card/20 p-12 text-center ${className}`}
    >
      <Icon className="mb-3 h-8 w-8 text-muted-foreground/30" />
      {title && (
        <h3 className="mb-1 font-display text-base font-semibold text-foreground">
          {title}
        </h3>
      )}
      <p className="text-sm text-muted-foreground">{message}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
};

export default EmptyState;
