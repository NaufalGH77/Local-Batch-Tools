import { useEffect, useState } from 'react';
import { ToolHub } from './components/hub/ToolHub';
import { Navbar } from './components/layout/Navbar';
import { ToolWorkspace } from './components/tools/ToolWorkspace';
import { TOOLS } from './data/tools';
import type { ToolId } from './types/batch';

export function App() {
  const [activeTool, setActiveTool] = useState<ToolId>('hub');
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const currentTool = TOOLS.find((t) => t.id === activeTool);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar
        activeTool={activeTool}
        onBackHome={() => setActiveTool('hub')}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      <main className="pb-12">
        {activeTool === 'hub' || !currentTool ? (
          <ToolHub onSelectTool={(id) => setActiveTool(id)} />
        ) : (
          <ToolWorkspace tool={currentTool} />
        )}
      </main>
    </div>
  );
}
