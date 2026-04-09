import { Database, FileSpreadsheet, Mail, Send, CheckCircle, Clock } from "lucide-react";

const Dashboard = () => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={<Database className="text-blue-500" />} 
          title="SQL Connection" 
          value="Connected" 
          status="online"
        />
        <StatCard 
          icon={<FileSpreadsheet className="text-green-500" />} 
          title="Last Run" 
          value="2,450 rows" 
          subText="10 min ago"
        />
        <StatCard 
          icon={<Mail className="text-purple-500" />} 
          title="Email Notifications" 
          value="Sent" 
          status="online"
        />
        <StatCard 
          icon={<Send className="text-sky-500" />} 
          title="Telegram Alerts" 
          value="Sent" 
          status="online"
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800">Execution History</h3>
          <button className="text-xs text-blue-600 font-medium hover:underline">View All</button>
        </div>
        <div className="divide-y divide-slate-100">
          <HistoryItem 
            title="Hourly Report" 
            time="Apr 8, 2026 15:00" 
            status="success" 
            rows={1240} 
          />
          <HistoryItem 
            title="Hourly Report" 
            time="Apr 8, 2026 14:00" 
            status="success" 
            rows={1120} 
          />
          <HistoryItem 
            title="Daily Summary" 
            time="Apr 8, 2026 08:00" 
            status="success" 
            rows={45890} 
          />
          <HistoryItem 
            title="Hourly Report" 
            time="Apr 7, 2026 17:00" 
            status="failed" 
            rows={0} 
            error="Connection Timeout"
          />
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon, title, value, status, subText }: any) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
    <div className="flex items-center gap-4">
      <div className="p-3 bg-slate-50 rounded-lg">{icon}</div>
      <div>
        <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">{title}</p>
        <div className="flex items-center gap-2">
          <h4 className="text-xl font-bold text-slate-800">{value}</h4>
          {status === "online" && (
            <span className="flex h-2 w-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
          )}
        </div>
        {subText && <p className="text-xs text-slate-400 mt-1">{subText}</p>}
      </div>
    </div>
  </div>
);

const HistoryItem = ({ title, time, status, rows, error }: any) => (
  <div className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
    <div className="flex items-center gap-4">
      {status === "success" ? (
        <CheckCircle className="w-5 h-5 text-green-500" />
      ) : (
        <Clock className="w-5 h-5 text-red-500" />
      )}
      <div>
        <p className="font-medium text-slate-800">{title}</p>
        <p className="text-xs text-slate-400">{time}</p>
      </div>
    </div>
    <div className="text-right">
      <p className={`font-semibold ${status === "success" ? "text-slate-800" : "text-red-600"}`}>
        {status === "success" ? `${rows.toLocaleString()} rows` : "Failed"}
      </p>
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  </div>
);

export default Dashboard;
