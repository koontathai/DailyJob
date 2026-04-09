export interface SqlConfig {
  host: string;
  user: string;
  pass: string;
  database: string;
  query: string;
}

export interface EmailConfig {
  smtpServer: string;
  port: number;
  sender: string;
  pass: string;
  receiver: string;
  subject: string;
  body: string;
}

export interface TelegramConfig {
  botToken: string;
  chatId: string;
  messageTemplate: string;
}

export interface ScheduleConfig {
  enabled: boolean;
  time: string; // HH:mm
}

export interface AppConfig {
  sql: SqlConfig;
  email: EmailConfig;
  telegram: TelegramConfig;
  schedule: ScheduleConfig;
  outputPath: string;
}
