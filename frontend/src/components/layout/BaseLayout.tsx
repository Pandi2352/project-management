import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { ProjectsQuickPanel } from './ProjectsQuickPanel';

interface BaseLayoutProps {
  children: React.ReactNode;
}

export const BaseLayout: React.FC<BaseLayoutProps> = ({
  children,
}) => {
  const [isProjectsPanelOpen, setIsProjectsPanelOpen] = useState(false);
  const location = useLocation();

  // Close the projects quick panel whenever the route changes, so it never
  // lingers open on another page (e.g. /users).
  useEffect(() => {
    setIsProjectsPanelOpen(false);
  }, [location.pathname]);

  // Global shortcut: Ctrl/Cmd + J toggles the Projects quick panel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'j' || e.key === 'J')) {
        e.preventDefault();
        setIsProjectsPanelOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen bg-white overflow-hidden font-sans relative">
      {/* Top Navbar */}
      <Navbar
        onToggleProjectsPanel={() => setIsProjectsPanelOpen((prev) => !prev)}
      />

      {/* Main body area below Navbar */}
      <div className="flex flex-1 w-full overflow-hidden relative z-10">
        {/* Left Sidebar */}
        <Sidebar />

        {/* Dynamic page content container */}
        <main className="flex-1 flex flex-col overflow-y-auto bg-slate-50 focus:outline-none min-h-0">
          <div className="flex-1 flex flex-col min-h-0">
            {children}
          </div>
        </main>
      </div>

      {/* Right-side Projects quick-access panel */}
      <ProjectsQuickPanel
        isOpen={isProjectsPanelOpen}
        onClose={() => setIsProjectsPanelOpen(false)}
      />
    </div>
  );
};

