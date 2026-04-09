import { useState } from "react";
import { LayoutDashboard, Settings as SettingsIcon, Play, Database, Loader2 } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import Settings from "./pages/Settings";
import { useAppConfig } from "./hooks/useAppConfig";
import "./App.css";

function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "settings">("dashboard");
  const { runTask, progress, setProgress } = useAppConfig();
  const [isExecuting, setIsExecuting] = useState(false);

  const handleRun = async () => {
    setIsExecuting(true);
    const result = await runTask();
    setIsExecuting(false);
    
    if (result.success) {
      // Clear progress after some time
      setTimeout(() => setProgress(null), 5000);
    } else {
      alert(`Error: ${result.error}`);
      setProgress(null);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <Database className="w-8 h-8 text-blue-400" />
          <h1 className="text-xl font-bold tracking-tight">SQL2Excel</h1>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTab === "dashboard" ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Dashboard</span>
          </button>
          
          <button
            onClick={() => setActiveTab("settings")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTab === "settings" ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <SettingsIcon className="w-5 h-5" />
            <span>Settings</span>
          </button>
        </nav>
        
        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-800 rounded-lg p-3 text-xs text-slate-400">
            <p>Version 0.1.0</p>
            <p>Ready to extract</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden bg-slate-50">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shadow-sm">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-slate-800 capitalize">{activeTab}</h2>
            {progress && (
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border animate-pulse ${
                progress.status === 'completed' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-blue-50 text-blue-700 border-blue-100'
              }`}>
                {progress.status !== 'completed' && <Loader2 className="w-3 h-3 animate-spin" />}
                {progress.message}
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={handleRun}
              disabled={isExecuting}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors shadow-sm font-medium ${
                isExecuting ? "bg-slate-400 cursor-not-allowed" : "bg-green-600 hover:bg-green-700 text-white"
              }`}
            >
              {isExecuting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
              {isExecuting ? "Running..." : "Run Task"}
            </button>
          </div>
        </header>
        
        <div className="flex-1 overflow-auto p-8">
          {activeTab === "dashboard" ? <Dashboard /> : <Settings />}
        </div>
      </main>
    </div>
  );
}

export default App;
