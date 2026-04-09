use chrono::{Duration, Local, NaiveDate, Datelike};
use regex::Regex;

pub fn parse_dynamic_dates(query: &str) -> String {
    let mut result = query.to_string();
    let today = Local::now().date_naive();

    // 1. Handle {today}
    result = result.replace("{today}", &today.format("%Y-%m-%d").to_string());

    // 2. Handle {today+N} and {today-N}
    let re_offset = Regex::new(r"\{today([+-])(\d+)\}").unwrap();
    result = re_offset.replace_all(&result, |caps: &regex::Captures| {
        let op = &caps[1];
        let days: i64 = caps[2].parse().unwrap_or(0);
        
        let new_date = if op == "+" {
            today + Duration::days(days)
        } else {
            today - Duration::days(days)
        };
        new_date.format("%Y-%m-%d").to_string()
    }).to_string();

    // 3. Handle {month_start}
    let month_start = NaiveDate::from_ymd_opt(today.year(), today.month(), 1).unwrap();
    result = result.replace("{month_start}", &month_start.format("%Y-%m-%d").to_string());

    // 4. Handle {month_end}
    let next_month = if today.month() == 12 {
        NaiveDate::from_ymd_opt(today.year() + 1, 1, 1).unwrap()
    } else {
        NaiveDate::from_ymd_opt(today.year(), today.month() + 1, 1).unwrap()
    };
    let month_end = next_month - Duration::days(1);
    result = result.replace("{month_end}", &month_end.format("%Y-%m-%d").to_string());

    result
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::Local;

    #[test]
    fn test_date_parsing() {
        let today = Local::now().date_naive();
        let query = "SELECT * FROM Table WHERE date = '{today}' AND start = '{today-1}'";
        let parsed = parse_dynamic_dates(query);
        
        let today_str = today.format("%Y-%m-%d").to_string();
        let yesterday_str = (today - chrono::Duration::days(1)).format("%Y-%m-%d").to_string();
        
        assert!(parsed.contains(&today_str));
        assert!(parsed.contains(&yesterday_str));
    }
}
