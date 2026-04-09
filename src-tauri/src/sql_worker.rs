use serde::{Deserialize, Serialize};
use tiberius::{Client, Config, AuthMethod, Column};
use tokio::net::TcpStream;
use tokio_util::compat::TokioAsyncWriteCompatExt;
use rust_xlsxwriter::*;
use std::path::PathBuf;
use anyhow::Result;
use futures::TryStreamExt;
use tauri::Emitter;

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct SqlConfig {
    pub host: String,
    pub user: String,
    pub pass: String,
    pub database: String,
}

#[derive(Clone, Serialize)]
pub struct ProgressPayload {
    pub message: String,
    pub status: String,
}

pub async fn extract_sql_to_excel(
    app_handle: &tauri::AppHandle,
    sql_config: SqlConfig,
    query: String,
    output_path: PathBuf,
) -> Result<u32> {
    let _ = app_handle.emit("progress", ProgressPayload {
        message: "Connecting to SQL Server...".to_string(),
        status: "connecting".to_string(),
    });

    // 1. Setup SQL Connection
    let mut config = Config::new();
    
    if let Some((host, port)) = sql_config.host.split_once(',') {
        config.host(host);
        if let Ok(p) = port.trim().parse::<u16>() {
            config.port(p);
        }
    } else {
        config.host(&sql_config.host);
        config.port(1433);
    }
    
    config.authentication(AuthMethod::sql_server(&sql_config.user, &sql_config.pass));
    config.database(&sql_config.database);
    config.trust_cert();

    let tcp = TcpStream::connect(config.get_addr()).await?;
    tcp.set_nodelay(true)?;
    
    let mut client = Client::connect(config, tcp.compat_write()).await?;

    let _ = app_handle.emit("progress", ProgressPayload {
        message: "Executing Query...".to_string(),
        status: "querying".to_string(),
    });

    // 2. Execute Query
    let stream = client.query(query, &[]).await?;
    let mut row_stream = stream.into_row_stream();

    let _ = app_handle.emit("progress", ProgressPayload {
        message: "Processing data and writing to Excel...".to_string(),
        status: "exporting".to_string(),
    });

    // 3. Setup Excel
    let mut workbook = Workbook::new();
    let worksheet = workbook.add_worksheet();
    
    // Note: constant_memory mode might vary by version, 
    // omitting for now to ensure compilation.
    
    let header_format = Format::new()
        .set_bold()
        .set_border(FormatBorder::Thin)
        .set_background_color(Color::RGB(0xDDEBF7));

    let mut row_idx: u32 = 0;
    let mut headers_written = false;

    // 4. Stream rows to Excel
    while let Some(row) = row_stream.try_next().await? {
        if !headers_written {
            let columns: &[Column] = row.columns();
            for (col_idx, column) in columns.iter().enumerate() {
                let name: &str = column.name();
                worksheet.write_with_format(0, col_idx as u16, name, &header_format)?;
            }
            headers_written = true;
            row_idx = 1;
        }

        let column_count = row.columns().len();
        for col_idx in 0..column_count {
            let val: String = match row.try_get::<&str, _>(col_idx) {
                Ok(Some(s)) => s.to_string(),
                _ => match row.try_get::<i64, _>(col_idx) {
                    Ok(Some(i)) => i.to_string(),
                    _ => match row.try_get::<f64, _>(col_idx) {
                        Ok(Some(f)) => f.to_string(),
                        _ => match row.try_get::<bool, _>(col_idx) {
                            Ok(Some(b)) => b.to_string(),
                            _ => "".to_string(),
                        }
                    }
                }
            };
            worksheet.write(row_idx, col_idx as u16, &val)?;
        }
        row_idx += 1;

        // Progress update every 10,000 rows
        if row_idx % 10000 == 0 {
            let _ = app_handle.emit("progress", ProgressPayload {
                message: format!("Processed {} rows...", row_idx),
                status: "exporting".to_string(),
            });
        }
    }

    let _ = app_handle.emit("progress", ProgressPayload {
        message: "Finalizing Excel file...".to_string(),
        status: "saving".to_string(),
    });

    // 5. Save Excel
    workbook.save(&output_path)?;

    Ok(if row_idx > 0 { row_idx - 1 } else { 0 })
}
