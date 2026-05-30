import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  message?: string;
  className?: string;
}

const LoadingState = ({
  message = 'Loading...',
  className = '',
}: LoadingStateProps) => {
  return (
    <div
      className={`flex flex-col items-center justify-center py-24 text-center ${className}`}
    >
      <Loader2 className="mb-4 h-8 w-8 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
};

export default LoadingState;
