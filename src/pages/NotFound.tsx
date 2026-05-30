import { Link } from 'react-router-dom';
import { ArrowLeft, Ghost } from 'lucide-react';
import Layout from '@/components/Layout';

const NotFound = () => {
  return (
    <Layout>
      <div className="mx-auto flex max-w-md flex-col items-center justify-center px-4 py-32 text-center">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
          <Ghost className="h-8 w-8 text-muted-foreground" />
        </div>
        <h1 className="font-display text-3xl font-bold text-foreground">
          404
        </h1>
        <p className="mt-2 text-muted-foreground">
          This drop doesn't exist — or it's been removed.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl border border-border px-5 py-2.5 text-sm font-medium text-muted-foreground transition-all hover:border-foreground/20 hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </div>
    </Layout>
  );
};

export default NotFound;
