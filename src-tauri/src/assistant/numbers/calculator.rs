use anyhow::{bail, ensure, Context, Result};

/// Also bounds how deep parentheses can nest.
const LONGEST_EXPRESSION: usize = 200;

#[derive(Clone, Copy, Debug, PartialEq)]
enum Token {
    Number(f64),
    Plus,
    Minus,
    Times,
    Over,
    Power,
    Percent,
    Open,
    Close,
}

/// "15%" is worth 0.15, but added to 240 it means 15% of 240.
#[derive(Clone, Copy)]
struct Term {
    value: f64,
    is_percentage: bool,
}

pub(super) fn calculate(expression: &str) -> Result<f64> {
    ensure!(
        expression.chars().count() <= LONGEST_EXPRESSION,
        "the calculation is too long"
    );
    let mut parser = Parser {
        tokens: tokens(expression)?,
        next: 0,
    };
    let value = parser.sum()?.value;
    ensure!(parser.peek().is_none(), "the calculation is not complete");
    ensure!(value.is_finite(), "the calculation has no finite result");
    Ok(value)
}

fn tokens(expression: &str) -> Result<Vec<Token>> {
    let mut rest = expression.trim_start();
    let mut found = Vec::new();
    while let Some(first) = rest.chars().next() {
        let length = if first.is_ascii_digit() || first == '.' {
            let length = number_length(rest);
            found.push(Token::Number(number_value(&rest[..length])?));
            length
        } else {
            let (token, length) = symbol(rest, first)?;
            found.extend(token);
            length
        };
        rest = rest[length..].trim_start();
    }
    Ok(found)
}

fn is_thousands_space(character: char) -> bool {
    matches!(character, '\u{a0}' | '\u{202f}' | '\'')
}

fn number_length(text: &str) -> usize {
    text.find(|c: char| !(c.is_ascii_digit() || matches!(c, '.' | ',') || is_thousands_space(c)))
        .unwrap_or(text.len())
}

/// "3,5" and "0,125" are French for 3.5 and 0.125, "1,250" is English for 1250.
fn number_value(text: &str) -> Result<f64> {
    let digits: String = text.chars().filter(|c| !is_thousands_space(*c)).collect();
    let decimal_mark = match (digits.rfind(','), digits.rfind('.')) {
        (Some(comma), Some(dot)) if comma > dot => ',',
        (Some(comma), None)
            if digits.matches(',').count() == 1
                && (digits.len() - comma - 1 != 3 || digits.starts_with("0,")) =>
        {
            ','
        }
        _ => '.',
    };
    let plain: String = digits
        .chars()
        .filter(|c| c.is_ascii_digit() || *c == decimal_mark)
        .map(|c| if c == decimal_mark { '.' } else { c })
        .collect();
    plain
        .parse()
        .with_context(|| format!("'{text}' is not a number"))
}

fn symbol(rest: &str, first: char) -> Result<(Option<Token>, usize)> {
    if let Some(word) = ["of", "de"].iter().find(|word| rest.starts_with(**word)) {
        return Ok((Some(Token::Times), word.len()));
    }
    let token = match first {
        '+' => Some(Token::Plus),
        '-' | '−' => Some(Token::Minus),
        '*' | '×' | 'x' => Some(Token::Times),
        '/' | '÷' => Some(Token::Over),
        '^' => Some(Token::Power),
        '%' => Some(Token::Percent),
        '(' => Some(Token::Open),
        ')' => Some(Token::Close),
        '=' | '?' | '$' | '€' | '£' => None,
        other => bail!("'{other}' is not part of a calculation"),
    };
    Ok((token, first.len_utf8()))
}

struct Parser {
    tokens: Vec<Token>,
    next: usize,
}

impl Parser {
    fn peek(&self) -> Option<Token> {
        self.tokens.get(self.next).copied()
    }

    fn take(&mut self, wanted: Token) -> bool {
        let found = self.peek() == Some(wanted);
        if found {
            self.next += 1;
        }
        found
    }

    fn sum(&mut self) -> Result<Term> {
        let mut total = self.product()?;
        loop {
            let sign = if self.take(Token::Plus) {
                1.0
            } else if self.take(Token::Minus) {
                -1.0
            } else {
                return Ok(total);
            };
            let term = self.product()?;
            let added = if term.is_percentage && !total.is_percentage {
                total.value * term.value
            } else {
                term.value
            };
            total.value += sign * added;
        }
    }

    fn product(&mut self) -> Result<Term> {
        let mut total = self.signed()?;
        loop {
            if self.take(Token::Times) {
                total.value *= self.signed()?.value;
            } else if self.take(Token::Over) {
                let divisor = self.signed()?.value;
                ensure!(divisor != 0.0, "nothing can be divided by zero");
                total.value /= divisor;
            } else {
                return Ok(total);
            }
            total.is_percentage = false;
        }
    }

    fn signed(&mut self) -> Result<Term> {
        if self.take(Token::Minus) {
            let term = self.signed()?;
            return Ok(Term {
                value: -term.value,
                ..term
            });
        }
        self.power()
    }

    fn power(&mut self) -> Result<Term> {
        let base = self.percentage()?;
        if !self.take(Token::Power) {
            return Ok(base);
        }
        Ok(Term {
            value: base.value.powf(self.signed()?.value),
            is_percentage: false,
        })
    }

    fn percentage(&mut self) -> Result<Term> {
        let value = self.atom()?;
        let is_percentage = self.take(Token::Percent);
        Ok(Term {
            value: if is_percentage { value / 100.0 } else { value },
            is_percentage,
        })
    }

    fn atom(&mut self) -> Result<f64> {
        let token = self.peek().context("the calculation is not complete")?;
        self.next += 1;
        match token {
            Token::Number(value) => Ok(value),
            Token::Open => {
                let inside = self.sum()?.value;
                ensure!(self.take(Token::Close), "a parenthesis is not closed");
                Ok(inside)
            }
            _ => bail!("the calculation is not complete"),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::calculate;

    fn result(expression: &str) -> f64 {
        let value = calculate(expression)
            .unwrap_or_else(|error| panic!("{expression} should compute: {error:#}"));
        (value * 1e9).round() / 1e9
    }

    #[test]
    fn operations_follow_the_usual_order() {
        assert_eq!(result("1847 * 392"), 724_024.0);
        assert_eq!(result("2 + 3 * 4"), 14.0);
        assert_eq!(result("(2 + 3) × 4 ÷ 2"), 10.0);
        assert_eq!(result("-2^2"), -4.0);
        assert_eq!(result("2^3^2"), 512.0);
        assert_eq!(result("10 - 4 - 3"), 3.0);
    }

    #[test]
    fn percentages_mean_what_a_person_means() {
        assert_eq!(result("15% of 240"), 36.0);
        assert_eq!(result("15% de 240"), 36.0);
        assert_eq!(result("240 + 15%"), 276.0);
        assert_eq!(result("80 - 25%"), 60.0);
        assert_eq!(result("10% + 5%"), 0.15);
    }

    #[test]
    fn numbers_read_in_french_and_in_english() {
        assert_eq!(result("3,5 * 12"), 42.0);
        assert_eq!(result("1,250 + 1"), 1251.0);
        assert_eq!(result("0,125 * 8"), 1.0);
        assert_eq!(result("1.250,50 + 1"), 1251.5);
        assert_eq!(result("1\u{202f}250,5 €"), 1250.5);
        assert_eq!(result("$1,234.56 * 2"), 2469.12);
    }

    #[test]
    fn what_cannot_be_computed_is_an_error_never_a_number() {
        for expression in [
            "", "12 / 0", "12 +", "(1 + 2", "1 2", "rm -rf", "9^999999", "1.2.3",
        ] {
            assert!(calculate(expression).is_err(), "{expression} computed");
        }
        assert!(calculate(&"(".repeat(5000)).is_err());
    }
}
