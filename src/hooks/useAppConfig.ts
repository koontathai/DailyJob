import { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { AppConfig } from "../types";

const STORAGE_KEY = "sql2excel_config";

export interface ProgressEvent {
  message: string;
  status: string;
}

const DEFAULT_CONFIG: AppConfig = {
  sql: {
    host: "localhost",
    user: "sa",
    pass: "",
    database: "master",
    query: "SELECT TOP 100 * FROM sys.objects",
  },
  email: {
    smtpServer: "smtp.gmail.com",
    port: 587,
    sender: "",
    pass: "",
    receiver: "",
    subject: "SQL Report",
    body: "Please find the attached report.",
  },
  telegram: {
    botToken: "",
    chatId: "",
    messageTemplate: "SQL Report generated: {rows} rows found.",
  },
  schedule: {
    enabled: false,
    time: "08:00",
  },
  outputPath: "",
};

export const useAppConfig = () => {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState<ProgressEvent | null>(null);
  const lastRunRef = useRef<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Merge with defaults to ensure new fields exist
        setConfig({ ...DEFAULT_CONFIG, ...parsed });
      } catch (e) {
        console.error("Failed to parse saved config", e);
      }
    }
    setIsLoading(false);

    let unlistenFn: UnlistenFn | null = null;

    if (window && (window as any).__TAURI_INTERNALS__) {
      const setupListen = async () => {
        unlistenFn = await listen<ProgressEvent>("progress", (event) => {
          setProgress(event.payload);
        });
      };
      setupListen();
    }

    return () => {
      if (unlistenFn) unlistenFn();
    };
  }, []);

  // Scheduling Logic
  useEffect(() => {
    if (!config.schedule.enabled) return;

    const interval = setInterval(() => {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const currentDate = now.toDateString();

      if (currentTime === config.schedule.time && lastRunRef.current !== currentDate) {
        lastRunRef.current = currentDate;
        console.log("Scheduled task triggered at", currentTime);
        runTask();
      }
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [config.schedule, config.sql, config.email, config.telegram, config.outputPath]);

  const saveConfig = (newConfig: AppConfig) => {
    setConfig(newConfig);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newConfig));
  };

  const runTask = async () => {
    setProgress({ message: "Starting task...", status: "start" });
    try {
      // Use configured path or default to "report.xlsx" in current dir
      const fileName = config.outputPath 
        ? `${config.outputPath}/report_${new Date().getTime()}.xlsx`.replace(/\/+/g, '/')
        : "report.xlsx";

      const result = await invoke<number>("run_extraction", {
        sqlConfig: {
          host: config.sql.host,
          user: config.sql.user,
          pass: config.sql.pass,
          database: config.sql.database,
        },
        emailConfig: {
          smtp_server: config.email.smtpServer,
          port: Number(config.email.port),
          sender: config.email.sender,
          pass: config.email.pass,
          receiver: config.email.receiver,
          subject: config.email.subject,
          body: config.email.body,
        },
        telegramConfig: {
          bot_token: config.telegram.botToken,
          chat_id: config.telegram.chatId,
          message_template: config.telegram.messageTemplate,
        },
        query: config.sql.query,
        outputFilename: fileName,
      });
      return { success: true, rows: result };
    } catch (e) {
      console.error("Task failed", e);
      return { success: false, error: String(e) };
    }
  };

  return {
    config,
    saveConfig,
    runTask,
    isLoading,
    progress,
    setProgress,
  };
};
