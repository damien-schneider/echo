//! Exact answers a small model gets wrong by itself.

mod calculator;
mod dates;
mod units;

use anyhow::Result;
use chrono::Local;

pub(super) fn calculation(expression: &str) -> Result<String> {
    let value = calculator::calculate(expression)?;
    Ok(format!("{} = {}", expression.trim(), readable(value)))
}

pub(super) fn current_time() -> String {
    dates::today_and_time(Local::now())
}

pub(super) fn days_between(from: &str, to: &str) -> Result<String> {
    let days = dates::days_between(from, to)?;
    let unit = if days == 1 { "day" } else { "days" };
    Ok(format!("{days} {unit} between {from} and {to}"))
}

pub(super) fn conversion(quantity: f64, from: &str, to: &str) -> Result<String> {
    let value = units::convert(quantity, from, to)?;
    Ok(format!(
        "{} {from} = {} {to}",
        readable(quantity),
        readable(value)
    ))
}

/// Six decimals hide the noise of binary fractions, and keep every digit a person would use.
fn readable(value: f64) -> String {
    let fixed = format!("{value:.6}");
    let short = fixed.trim_end_matches('0').trim_end_matches('.');
    if short == "-0" {
        return "0".to_string();
    }
    short.to_string()
}

#[cfg(test)]
mod tests {
    use super::{calculation, conversion, days_between};

    #[test]
    fn an_answer_shows_what_was_computed() -> Result<(), anyhow::Error> {
        assert_eq!(calculation("0.1 + 0.2")?, "0.1 + 0.2 = 0.3");
        assert_eq!(calculation("100 * 10")?, "100 * 10 = 1000");
        assert_eq!(calculation("-0.0000001 * 1")?, "-0.0000001 * 1 = 0");
        assert_eq!(
            days_between("2026-12-24", "2026-12-25")?,
            "1 day between 2026-12-24 and 2026-12-25"
        );
        assert_eq!(conversion(2.0, "km", "m")?, "2 km = 2000 m");
        Ok(())
    }
}
