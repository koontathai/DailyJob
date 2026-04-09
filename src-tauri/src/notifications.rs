use serde::{Deserialize, Serialize};
use lettre::{Message, SmtpTransport, Transport, transport::smtp::authentication::Credentials};
use lettre::message::{MultiPart, SinglePart, Attachment};
use anyhow::{Result, anyhow};
use std::path::PathBuf;
use std::fs;

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct EmailConfig {
    pub smtp_server: String,
    pub port: u16,
    pub sender: String,
    pub pass: String,
    pub receiver: String,
    pub subject: String,
    pub body: String,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct TelegramConfig {
    pub bot_token: String,
    pub chat_id: String,
    pub message_template: String,
}

pub async fn send_email_with_attachment(
    config: EmailConfig,
    attachment_path: PathBuf,
) -> Result<()> {
    let file_data = fs::read(&attachment_path)?;
    let file_name = attachment_path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("report.xlsx");

    let attachment = Attachment::new(file_name.to_string())
        .body(file_data, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet".parse().unwrap());

    let email = Message::builder()
        .from(config.sender.parse()?)
        .to(config.receiver.parse()?)
        .subject(config.subject)
        .multipart(
            MultiPart::mixed()
                .singlepart(SinglePart::plain(config.body))
                .singlepart(attachment)
        )?;

    let creds = Credentials::new(config.sender, config.pass);

    let mailer = SmtpTransport::relay(&config.smtp_server)?
        .port(config.port)
        .credentials(creds)
        .build();

    // lettre doesn't have native async for smtp transport yet (without extra crates), 
    // so we wrap it in spawn_blocking for better Tauri performance.
    tokio::task::spawn_blocking(move || {
        mailer.send(&email).map_err(|e| anyhow!("Email failed: {}", e))
    }).await??;

    Ok(())
}

pub async fn send_telegram_notification(
    config: TelegramConfig,
    rows: u32,
) -> Result<()> {
    let message = config.message_template.replace("{rows}", &rows.to_string());
    let url = format!(
        "https://api.telegram.org/bot{}/sendMessage",
        config.bot_token
    );

    let client = reqwest::Client::new();
    let res = client
        .post(url)
        .json(&serde_json::json!({
            "chat_id": config.chat_id,
            "text": message
        }))
        .send()
        .await?;

    if res.status().is_success() {
        Ok(())
    } else {
        let err_text = res.text().await?;
        Err(anyhow!("Telegram failed: {}", err_text))
    }
}
