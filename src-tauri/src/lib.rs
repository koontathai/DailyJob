mod date_parser;
mod sql_worker;
mod notifications;

use sql_worker::SqlConfig;
use notifications::{EmailConfig, TelegramConfig};
use std::path::PathBuf;
use tauri::Emitter;

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
async fn run_extraction(
    app_handle: tauri::AppHandle,
    sql_config: SqlConfig,
    email_config: Option<EmailConfig>,
    telegram_config: Option<TelegramConfig>,
    query: String,
    output_filename: String,
) -> Result<u32, String> {
    // 1. Parse dynamic dates in query
    let parsed_query = date_parser::parse_dynamic_dates(&query);
    
    // 2. Set output path
    let output_path = PathBuf::from(&output_filename);

    // 3. Run extraction
    let rows = match sql_worker::extract_sql_to_excel(&app_handle, sql_config, parsed_query, output_path.clone()).await {
        Ok(r) => r,
        Err(e) => return Err(format!("Extraction failed: {}", e)),
    };

    // 4. Send Email if configured
    if let Some(ec) = email_config {
        if !ec.smtp_server.is_empty() && !ec.receiver.is_empty() {
            let _ = app_handle.emit("progress", sql_worker::ProgressPayload {
                message: "Sending email with attachment...".to_string(),
                status: "emailing".to_string(),
            });
            if let Err(e) = notifications::send_email_with_attachment(ec, output_path.clone()).await {
                println!("Email failed but extraction succeeded: {}", e);
            }
        }
    }

    // 5. Send Telegram if configured
    if let Some(tc) = telegram_config {
        if !tc.bot_token.is_empty() && !tc.chat_id.is_empty() {
            let _ = app_handle.emit("progress", sql_worker::ProgressPayload {
                message: "Sending Telegram alert...".to_string(),
                status: "notifying".to_string(),
            });
            if let Err(e) = notifications::send_telegram_notification(tc, rows).await {
                println!("Telegram failed but extraction succeeded: {}", e);
            }
        }
    }

    let _ = app_handle.emit("progress", sql_worker::ProgressPayload {
        message: "Task completed successfully!".to_string(),
        status: "completed".to_string(),
    });

    Ok(rows)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![greet, run_extraction])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
