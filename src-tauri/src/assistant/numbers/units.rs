use anyhow::{ensure, Context, Result};

use crate::assistant::words::folded;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Dimension {
    Length,
    Mass,
    Volume,
    Speed,
    Duration,
    Data,
    Area,
    Temperature,
}

/// One unit is `scale` base units, starting `offset` base units from zero.
struct Unit {
    names: &'static [&'static str],
    dimension: Dimension,
    scale: f64,
    offset: f64,
}

const fn unit(names: &'static [&'static str], dimension: Dimension, scale: f64) -> Unit {
    Unit {
        names,
        dimension,
        scale,
        offset: 0.0,
    }
}

/// English and French names, without accents and in the singular.
const UNITS: &[Unit] = &[
    unit(
        &["mm", "millimeter", "millimetre"],
        Dimension::Length,
        0.001,
    ),
    unit(&["cm", "centimeter", "centimetre"], Dimension::Length, 0.01),
    unit(&["m", "meter", "metre"], Dimension::Length, 1.0),
    unit(&["km", "kilometer", "kilometre"], Dimension::Length, 1000.0),
    unit(&["in", "inch", "inche", "pouce"], Dimension::Length, 0.0254),
    unit(&["ft", "foot", "feet", "pied"], Dimension::Length, 0.3048),
    unit(&["yd", "yard"], Dimension::Length, 0.9144),
    unit(&["mi", "mile"], Dimension::Length, 1609.344),
    unit(&["mg", "milligram", "milligramme"], Dimension::Mass, 1e-6),
    unit(&["g", "gram", "gramme"], Dimension::Mass, 0.001),
    unit(
        &["kg", "kilo", "kilogram", "kilogramme"],
        Dimension::Mass,
        1.0,
    ),
    unit(&["t", "tonne", "metric ton"], Dimension::Mass, 1000.0),
    unit(&["oz", "ounce", "once"], Dimension::Mass, 0.028_349_523_125),
    unit(&["lb", "pound", "livre"], Dimension::Mass, 0.453_592_37),
    unit(
        &["ml", "milliliter", "millilitre"],
        Dimension::Volume,
        0.001,
    ),
    unit(&["cl", "centiliter", "centilitre"], Dimension::Volume, 0.01),
    unit(&["l", "liter", "litre"], Dimension::Volume, 1.0),
    unit(&["cup", "us cup"], Dimension::Volume, 0.236_588_236_5),
    unit(
        &["gal", "gallon", "us gallon"],
        Dimension::Volume,
        3.785_411_784,
    ),
    unit(&["m/s", "meter per second"], Dimension::Speed, 1.0),
    unit(
        &["km/h", "kmh", "kph", "kilometer per hour"],
        Dimension::Speed,
        1.0 / 3.6,
    ),
    unit(&["mph", "mile per hour"], Dimension::Speed, 0.447_04),
    unit(
        &["kn", "knot", "noeud"],
        Dimension::Speed,
        0.514_444_444_444,
    ),
    unit(&["s", "sec", "second", "seconde"], Dimension::Duration, 1.0),
    unit(&["min", "minute"], Dimension::Duration, 60.0),
    unit(&["h", "hr", "hour", "heure"], Dimension::Duration, 3600.0),
    unit(&["d", "day", "jour"], Dimension::Duration, 86_400.0),
    unit(&["week", "semaine"], Dimension::Duration, 604_800.0),
    unit(&["kb", "ko", "kilobyte"], Dimension::Data, 1e3),
    unit(&["mb", "mo", "megabyte"], Dimension::Data, 1e6),
    unit(&["gb", "go", "gigabyte"], Dimension::Data, 1e9),
    unit(&["tb", "to", "terabyte"], Dimension::Data, 1e12),
    unit(&["m2", "square meter", "metre carre"], Dimension::Area, 1.0),
    unit(&["ha", "hectare"], Dimension::Area, 10_000.0),
    unit(&["acre"], Dimension::Area, 4046.856_422_4),
    unit(
        &["sq ft", "ft2", "square foot", "square feet"],
        Dimension::Area,
        0.092_903_04,
    ),
    unit(&["k", "kelvin"], Dimension::Temperature, 1.0),
    Unit {
        names: &["c", "celsius", "degree celsius"],
        dimension: Dimension::Temperature,
        scale: 1.0,
        offset: 273.15,
    },
    Unit {
        names: &["f", "fahrenheit", "degree fahrenheit"],
        dimension: Dimension::Temperature,
        scale: 5.0 / 9.0,
        offset: 459.67 * 5.0 / 9.0,
    },
];

fn unit_named(name: &str) -> Result<&'static Unit> {
    let wanted = folded(name).replace('°', "").replace('²', "2");
    let wanted = wanted.trim().trim_end_matches('.');
    let singular = wanted.trim_end_matches('s');
    UNITS
        .iter()
        .find(|unit| unit.names.contains(&wanted))
        .or_else(|| UNITS.iter().find(|unit| unit.names.contains(&singular)))
        .with_context(|| format!("Echo doesn’t know the unit '{}'", name.trim()))
}

pub(super) fn convert(quantity: f64, from: &str, to: &str) -> Result<f64> {
    let (source, target) = (unit_named(from)?, unit_named(to)?);
    ensure!(
        source.dimension == target.dimension,
        "{from} and {to} don’t measure the same thing"
    );
    let base = quantity * source.scale + source.offset;
    Ok((base - target.offset) / target.scale)
}

#[cfg(test)]
mod tests {
    use super::convert;

    fn converted(quantity: f64, from: &str, to: &str) -> f64 {
        let value = convert(quantity, from, to)
            .unwrap_or_else(|error| panic!("{from} to {to} should convert: {error:#}"));
        (value * 100.0).round() / 100.0
    }

    #[test]
    fn everyday_conversions_are_exact_to_the_cent() {
        assert_eq!(converted(42.0, "km", "miles"), 26.1);
        assert_eq!(converted(180.0, "livres", "kilos"), 81.65);
        assert_eq!(converted(6.0, "Feet", "cm"), 182.88);
        assert_eq!(converted(100.0, "km/h", "mph"), 62.14);
        assert_eq!(converted(90.0, "minutes", "heures"), 1.5);
    }

    #[test]
    fn temperatures_shift_as_well_as_scale() {
        assert_eq!(converted(0.0, "°C", "°F"), 32.0);
        assert_eq!(converted(98.6, "fahrenheit", "celsius"), 37.0);
        assert_eq!(converted(-40.0, "C", "F"), -40.0);
    }

    #[test]
    fn units_that_cannot_convert_are_refused() {
        assert!(convert(1.0, "kg", "km").is_err());
        assert!(convert(1.0, "bananas", "km").is_err());
    }
}
