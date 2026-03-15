import { NavLink } from 'react-router-dom';
import { LayoutDashboard, TrendingUp, History, Network } from 'lucide-react';

export const Sidebar = () => {
  return (
    <div className="hidden border-r bg-white w-64 md:block">
      <div className="flex h-full flex-col">
        <div className="flex-1 py-6 px-4">
          <nav className="grid gap-1">
            <NavLink 
              to="/" 
              end
              className={({ isActive }) => 
                `flex items-center gap-3 rounded-lg px-3 py-2 transition-all ${
                  isActive 
                    ? "text-slate-900 bg-slate-100 font-medium" 
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                }`
              }
            >
              <LayoutDashboard className="h-4 w-4" />
              Overview
            </NavLink>
            <NavLink 
              to="/pipeline" 
              className={({ isActive }) => 
                `flex items-center gap-3 rounded-lg px-3 py-2 transition-all ${
                  isActive 
                    ? "text-slate-900 bg-slate-100 font-medium" 
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                }`
              }
            >
              <Network className="h-4 w-4" />
              Data Pipeline
            </NavLink>
            <NavLink 
              to="/trending" 
              className={({ isActive }) => 
                `flex items-center gap-3 rounded-lg px-3 py-2 transition-all ${
                  isActive 
                    ? "text-slate-900 bg-slate-100 font-medium" 
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                }`
              }
            >
              <TrendingUp className="h-4 w-4" />
              Trending
            </NavLink>
            <NavLink 
              to="/history" 
              className={({ isActive }) => 
                `flex items-center gap-3 rounded-lg px-3 py-2 transition-all ${
                  isActive 
                    ? "text-slate-900 bg-slate-100 font-medium" 
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                }`
              }
            >
              <History className="h-4 w-4" />
              History
            </NavLink>
          </nav>
        </div>
      </div>
    </div>
  );
};

