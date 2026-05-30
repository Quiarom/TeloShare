import { AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ErrorMessageProps {
  title?: string;
  message: string;
  showHomeLink?: boolean;
  className?: string;
}

const ErrorMessage = ({
  title = 'Something went wrong',
  message,
  showHomeLink = true,
  className = '',
}: ErrorMessageProps) => {
  return (
    <div
      className={`flex flex-col items-center justify-center py-24 text-center ${className}`}
    >
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10">
        <AlertTriangle className="h-8 w-8 text-destructive" />
      </div>
      <h2 className="font-display text-xl font-bold text-foreground">
        {title}
      </h2>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{message}</p>
      {showHomeLink && (
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl border border-border px-5 py-2.5 text-sm font-medium text-muted-foreground transition-all hover:border-foreground/20 hover:text-foreground"
        >
          Back to Home
        </Link>
      )}
    </div>
  );
};

export default ErrorMessage;
