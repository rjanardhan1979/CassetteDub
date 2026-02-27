import { Disc3 } from 'lucide-react';
import type { ReactNode } from 'react';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background text-text-primary">
      <header className="border-b border-border bg-surface">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Disc3 className="w-8 h-8 text-accent animate-spin" style={{ animationDuration: '3s' }} />
            <h1 className="text-2xl font-bold">CassetteDub</h1>
          </div>
          <p className="text-text-secondary text-sm">Create your personal mixtapes</p>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  );
}
