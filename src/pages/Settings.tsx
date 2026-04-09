import { useState, useEffect } from "react";
import { Database, Mail, Send, Save, Info, Clock, FolderOpen } from "lucide-react";
import { useAppConfig } from "../hooks/useAppConfig";
import { open } from "@tauri-apps/plugin-dialog";

const Settings = () => {
  const [activeTab, setActiveTab] = useState("general");
  const { config, saveConfig, isLoading } = useAppConfig();
  const [localConfig, setLocalConfig] = useState(config);

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  if (isLoading) return <div className="p-8 text-slate-500">Loading config...</div>;

  const handleChange = (section: string, field: string, value: any) => {
    setLocalConfig((prev: any) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  const handleGeneralChange = (field: string, value: any) => {
    setLocalConfig((prev: any) => ({
      ...prev,
      [field]: value,
    }));
  };

  const selectFolder = async () => {
    const selected = await open({
      directory: true,
      multiple: false,
    });
    if (selected) {
      handleGeneralChange("outputPath", selected);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden max-w-4xl mx-auto mb-8 text-slate-900">
      <div className="flex border-b border-slate-200 bg-slate-50/50 overflow-x-auto no-scrollbar">
        <TabButton 
          active={activeTab === "general"} 
          onClick={() => setActiveTab("general")}
          icon={<Clock className="w-4 h-4" />}
          label="General"
        />
        <TabButton 
          active={activeTab === "sql"} 
          onClick={() => setActiveTab("sql")}
          icon={<Database className="w-4 h-4" />}
          label="SQL Server"
        />
        <TabButton 
          active={activeTab === "email"} 
          onClick={() => setActiveTab("email")}
          icon={<Mail className="w-4 h-4" />}
          label="Email"
        />
        <TabButton 
          active={activeTab === "telegram"} 
          onClick={() => setActiveTab("telegram")}
          icon={<Send className="w-4 h-4" />}
          label="Telegram"
        />
        <TabButton 
          active={activeTab === "query"} 
          onClick={() => setActiveTab("query")}
          icon={<Info className="w-4 h-4" />}
          label="Query"
        />
      </div>

      <div className="p-8">
        {activeTab === "general" && (
          <GeneralSettings 
            config={localConfig} 
            onChange={handleGeneralChange} 
            onScheduleChange={(f:string, v:any) => handleChange("schedule", f, v)}
            onBrowse={selectFolder}
          />
        )}
        {activeTab === "sql" && (
          <SqlSettings config={localConfig.sql} onChange={(f: string, v: string) => handleChange("sql", f, v)} />
        )}
        {activeTab === "email" && (
          <EmailSettings config={localConfig.email} onChange={(f: string, v: string | number) => handleChange("email", f, v)} />
        )}
        {activeTab === "telegram" && (
          <TelegramSettings config={localConfig.telegram} onChange={(f: string, v: string) => handleChange("telegram", f, v)} />
        )}
        {activeTab === "query" && (
          <QuerySettings query={localConfig.sql.query} onChange={(v: string) => handleChange("sql", "query", v)} />
        )}

        <div className="mt-8 pt-6 border-t border-slate-100 flex justify-end gap-3">
          <button 
            onClick={() => setLocalConfig(config)}
            className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-50 rounded-lg transition-colors"
          >
            Discard Changes
          </button>
          <button 
            onClick={() => saveConfig(localConfig)}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Save className="w-4 h-4" />
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
};

const TabButton = ({ active, onClick, icon, label }: any) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-6 py-4 font-medium transition-all relative shrink-0 ${
      active ? "text-blue-600 bg-white" : "text-slate-500 hover:text-slate-800"
    }`}
  >
    {icon}
    {label}
    {active && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />}
  </button>
);

const GeneralSettings = ({ config, onScheduleChange, onBrowse }: any) => (
  <div className="space-y-6 animate-in fade-in duration-300">
    <div>
      <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
        <FolderOpen className="w-5 h-5 text-blue-600" />
        Save Location
      </h3>
      <div className="flex gap-2">
        <div className="flex-1">
          <input
            type="text"
            readOnly
            placeholder="Default application directory"
            className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none text-slate-600 truncate"
            value={config.outputPath}
          />
        </div>
        <button 
          onClick={onBrowse}
          className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors flex items-center gap-2 text-sm font-medium"
        >
          <FolderOpen className="w-4 h-4" />
          Browse
        </button>
      </div>
      <p className="text-xs text-slate-400 mt-2 italic">* Files will be saved with timestamp (e.g. report_1712586000.xlsx)</p>
    </div>

    <div className="pt-4 border-t border-slate-100">
      <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
        <Clock className="w-5 h-5 text-blue-600" />
        Task Scheduling
      </h3>
      <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold text-slate-800">Enable Auto-Run</p>
            <p className="text-sm text-slate-500">Run the task daily at a specific time</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input 
              type="checkbox" 
              checked={config.schedule.enabled} 
              onChange={(e) => onScheduleChange("enabled", e.target.checked)}
              className="sr-only peer" 
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>

        {config.schedule.enabled && (
          <div className="flex items-center gap-4 pt-2 animate-in slide-in-from-top-2 duration-300">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Execution Time</label>
              <input
                type="time"
                className="block w-full px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-slate-800 font-medium"
                value={config.schedule.time}
                onChange={(e) => onScheduleChange("time", e.target.value)}
              />
            </div>
            <div className="flex-1 mt-6">
              <div className="p-3 bg-blue-50 text-blue-700 text-xs rounded-lg border border-blue-100 italic">
                The application must be running in the background for the scheduler to trigger.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
);

const FormField = ({ label, type = "text", placeholder, value, onChange }: any) => (
  <div className="space-y-1.5">
    <label className="text-sm font-semibold text-slate-700">{label}</label>
    <input
      type={type}
      placeholder={placeholder}
      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 text-slate-800"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

const SqlSettings = ({ config, onChange }: any) => (
  <div className="space-y-4 animate-in fade-in duration-300">
    <h3 className="text-lg font-bold text-slate-800 mb-4">Database Connection</h3>
    <div className="grid grid-cols-2 gap-4">
      <FormField label="Host / Server" placeholder="e.g. 192.168.1.100,1433" value={config.host} onChange={(v:any) => onChange("host", v)} />
      <FormField label="Database Name" placeholder="e.g. SalesDB" value={config.database} onChange={(v:any) => onChange("database", v)} />
      <FormField label="Username" placeholder="e.g. sa" value={config.user} onChange={(v:any) => onChange("user", v)} />
      <FormField label="Password" type="password" placeholder="••••••••" value={config.pass} onChange={(v:any) => onChange("pass", v)} />
    </div>
  </div>
);

const EmailSettings = ({ config, onChange }: any) => (
  <div className="space-y-4 animate-in fade-in duration-300">
    <h3 className="text-lg font-bold text-slate-800 mb-4">SMTP Configuration</h3>
    <div className="grid grid-cols-2 gap-4">
      <FormField label="SMTP Server" placeholder="e.g. smtp.gmail.com" value={config.smtpServer} onChange={(v:any) => onChange("smtpServer", v)} />
      <FormField label="Port" placeholder="e.g. 587" value={config.port} onChange={(v:any) => onChange("port", v)} />
      <FormField label="Sender Email" placeholder="e.g. bot@company.com" value={config.sender} onChange={(v:any) => onChange("sender", v)} />
      <FormField label="App Password" type="password" placeholder="••••••••" value={config.pass} onChange={(v:any) => onChange("pass", v)} />
      <div className="col-span-2">
        <FormField label="Receiver Emails" placeholder="user1@company.com, user2@company.com" value={config.receiver} onChange={(v:any) => onChange("receiver", v)} />
      </div>
      <div className="col-span-2">
        <FormField label="Subject" placeholder="Report Subject" value={config.subject} onChange={(v:any) => onChange("subject", v)} />
      </div>
      <div className="col-span-2">
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-slate-700">Email Body</label>
          <textarea
            rows={3}
            className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-slate-800"
            value={config.body}
            onChange={(e) => onChange("body", e.target.value)}
          />
        </div>
      </div>
    </div>
  </div>
);

const TelegramSettings = ({ config, onChange }: any) => (
  <div className="space-y-4 animate-in fade-in duration-300">
    <h3 className="text-lg font-bold text-slate-800 mb-4">Bot Alerts</h3>
    <div className="space-y-4">
      <FormField label="Bot Token" placeholder="e.g. 123456789:ABC..." value={config.botToken} onChange={(v:any) => onChange("botToken", v)} />
      <FormField label="Chat ID / Group ID" placeholder="e.g. -100123456789" value={config.chatId} onChange={(v:any) => onChange("chatId", v)} />
      <div className="space-y-1.5">
        <label className="text-sm font-semibold text-slate-700">Message Template</label>
        <textarea
          rows={3}
          className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-slate-800"
          placeholder="Report generated: {rows} rows."
          value={config.messageTemplate}
          onChange={(e) => onChange("messageTemplate", e.target.value)}
        />
        <p className="text-xs text-slate-400">Use <code className="bg-slate-100 px-1 rounded">{"{rows}"}</code> as a placeholder for total rows extracted.</p>
      </div>
    </div>
  </div>
);

const QuerySettings = ({ query, onChange }: any) => (
  <div className="space-y-4 animate-in fade-in duration-300">
    <h3 className="text-lg font-bold text-slate-800 mb-4">SQL Query & Dynamic Dates</h3>
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-sm font-semibold text-slate-700">SQL Query</label>
        <textarea
          rows={6}
          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-mono text-sm text-slate-800"
          placeholder="SELECT * FROM Sales WHERE OrderDate >= '{today-7}'"
          value={query}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      
      <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
        <div className="flex gap-3">
          <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-bold mb-1">Supported Dynamic Variables:</p>
            <ul className="list-disc list-inside space-y-1 opacity-90">
              <li><code className="bg-blue-100 px-1 rounded">{"{today}"}</code> - Today's date</li>
              <li><code className="bg-blue-100 px-1 rounded">{"{today+N}"}</code> - N days in future</li>
              <li><code className="bg-blue-100 px-1 rounded">{"{today-N}"}</code> - N days in past</li>
              <li><code className="bg-blue-100 px-1 rounded">{"{month_start}"}</code> - First day of month</li>
              <li><code className="bg-blue-100 px-1 rounded">{"{month_end}"}</code> - Last day of month</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </div>
);

export default Settings;
