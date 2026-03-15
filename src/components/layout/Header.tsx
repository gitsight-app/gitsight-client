import { Github } from 'lucide-react';

export const Header = () => {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b bg-white px-6">
      <div className="flex items-center gap-2 font-semibold">
        <Github className="h-6 w-6" />
        <span>GitSight</span>
      </div>
      <div className="flex items-center gap-4">
        <div className="h-8 w-8 rounded-full bg-slate-200" />
      </div>
    </header>
  );
};
