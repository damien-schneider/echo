use anyhow::{Context, Result};
use chrono::{DateTime, Local, NaiveDate};

pub(super) fn today_and_time(now: DateTime<Local>) -> String {
    now.format("%A %-d %B %Y, %H:%M").to_string()
}

fn date(text: &str) -> Result<NaiveDate> {
    NaiveDate::parse_from_str(text.trim(), "%Y-%m-%d")
        .with_context(|| format!("'{text}' is not a date Echo can read"))
}

/// Counted forwards whichever date comes first: people ask how far apart, not in which order.
pub(super) fn days_between(from: &str, to: &str) -> Result<i64> {
    Ok((date(to)? - date(from)?).num_days().abs())
}

#[cfg(test)]
mod tests {
    use super::days_between;

    #[test]
    fn days_are_counted_across_months_and_leap_years() -> anyhow::Result<()> {
        assert_eq!(days_between("2026-03-03", "2026-07-14")?, 133);
        assert_eq!(days_between("2028-02-28", "2028-03-01")?, 2);
        assert_eq!(days_between("2027-03-01", "2026-12-25")?, 66);
        assert_eq!(days_between("2026-12-25", "2026-12-25")?, 0);
        Ok(())
    }

    #[test]
    fn a_date_that_does_not_exist_is_an_error() {
        assert!(days_between("2026-02-30", "2026-03-01").is_err());
        assert!(days_between("tomorrow", "2026-03-01").is_err());
    }
}
