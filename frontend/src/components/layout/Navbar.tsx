import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, Search, HelpCircle, Settings, ChevronDown, Maximize2, Minimize2, FolderKanban, LogOut, UserCircle } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { NotificationsMenu } from './NotificationsMenu';
import { ThemeSelector } from '../common/ThemeSelector';
import { FontSelector } from '../common/FontSelector';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../common/toast/ToastContext';

interface NavbarProps {
  onToggleProjectsPanel?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleProjectsPanel }) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Close the user menu when clicking outside it.
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setIsUserMenuOpen(false);
    await logout();
    toast.info('Signed out');
    navigate('/login', { replace: true });
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };
  return (
    <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-slate-200 bg-white px-4 select-none theme-transition">
      {/* Left section: App Brand & Navigation tabs */}
      <div className="flex items-center space-x-3">
        {/* App Launcher grid */}
        <button className="rounded p-1.5 hover:bg-slate-100/80 text-slate-500 transition-colors cursor-pointer">
          <LayoutGrid className="h-5 w-5" />
        </button>

        {/* Brand logo & title */}
        <div className="flex items-center space-x-2 mr-1 cursor-pointer select-none">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-white font-black text-sm transition-all duration-300">
            IQ
          </div>
          <span className="text-base font-bold text-slate-800 tracking-tight hidden xs:inline">
            SprintIQ
          </span>
        </div>

        {/* Top navigation tabs and Create button removed per request */}
      </div>

      {/* Right section: Search bar & User Profile */}
      <div className="flex items-center space-x-3">
        {/* Search Input bar */}
        <div className="relative hidden sm:block w-48 md:w-64">
          <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
            <Search className="h-4 w-4" />
          </div>
          <input
            type="text"
            placeholder="Search"
            className="w-full text-xs bg-white/70 rounded border border-slate-300/80 py-1.5 pl-8 pr-3 text-slate-800 placeholder-slate-400 transition duration-150 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30"
          />
        </div>

        {/* Action icons */}
        <div className="flex items-center space-x-1.5">
          {/* Dynamic Theme Customizer Switcher */}
          <ThemeSelector />

          {/* Dynamic Font Switcher */}
          <FontSelector />

          {/* Projects quick-access panel toggle (Ctrl/Cmd + J) */}
          <button
            onClick={onToggleProjectsPanel}
            title="Quick projects (Ctrl/Cmd + J)"
            className="p-1.5 rounded-md hover:bg-slate-100/85 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            <FolderKanban className="h-4.5 w-4.5" />
          </button>

          {/* Notifications (live via WebSocket) */}
          <NotificationsMenu />

          {/* Fullscreen view toggle */}
          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded-md hover:bg-slate-100/85 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            title={isFullscreen ? "Exit Full Screen" : "Full Screen"}
          >
            {isFullscreen ? <Minimize2 className="h-4.5 w-4.5" /> : <Maximize2 className="h-4.5 w-4.5" />}
          </button>

          {/* Help button */}
          <button className="p-1.5 rounded-md hover:bg-slate-100/85 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer hidden md:block">
            <HelpCircle className="h-4.5 w-4.5" />
          </button>

          {/* Settings button */}
          <button className="p-1.5 rounded-md hover:bg-slate-100/85 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer hidden md:block">
            <Settings className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Divider */}
        <div className="h-6 w-px bg-slate-200 hidden sm:block" />

        {/* User menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setIsUserMenuOpen((o) => !o)}
            className="flex items-center gap-1.5 rounded-full focus:outline-none cursor-pointer"
          >
            <Avatar name={user?.name ?? 'User'} size="sm" className="border border-slate-200" />
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden sm:block" />
          </button>

          {isUserMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-md border border-slate-200/70 bg-white py-1 z-50 shadow-lg shadow-slate-900/5">
              <div className="px-3 py-2.5 border-b border-slate-100">
                <p className="text-sm font-bold text-slate-800 truncate">{user?.name}</p>
                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                <span className="inline-block mt-1.5 text-[10px] font-bold text-primary bg-primary-glow/15 border border-primary/20 rounded px-1.5 py-0.5">
                  {user?.role}
                </span>
              </div>
              <button
                onClick={() => { setIsUserMenuOpen(false); navigate('/profile'); }}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <UserCircle className="h-4 w-4" />
                My Profile
              </button>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer border-t border-slate-100"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

