//! The keys of a binding, spelled the way a Linux desktop reads them.

use super::combo::{Combo, Modifier};

/// The XDG shortcuts format: upper-case modifiers, then one xkbcommon key name.
pub(super) fn to_portal_trigger(combo: &Combo) -> String {
    spelled(combo, |modifier| match modifier {
        Modifier::Fn => "FN",
        Modifier::Ctrl => "CTRL",
        Modifier::Alt => "ALT",
        Modifier::Shift => "SHIFT",
        Modifier::Super => "LOGO",
    })
    .join("+")
}

/// The spelling GNOME keeps in dconf.
pub(super) fn to_gtk_accelerator(combo: &Combo) -> String {
    spelled(combo, |modifier| match modifier {
        Modifier::Fn => "<Fn>",
        Modifier::Ctrl => "<Control>",
        Modifier::Alt => "<Alt>",
        Modifier::Shift => "<Shift>",
        Modifier::Super => "<Super>",
    })
    .concat()
}

fn spelled(combo: &Combo, modifier_name: fn(Modifier) -> &'static str) -> Vec<String> {
    combo
        .modifiers()
        .map(|modifier| modifier_name(modifier).to_string())
        .chain(combo.key().map(xkb_key_name))
        .collect()
}

fn xkb_key_name(key: &str) -> String {
    if let Some(digit) = key.strip_prefix("num").filter(|rest| is_digit(rest)) {
        return format!("KP_{digit}");
    }
    if let Some(number) = key.strip_prefix('f').filter(|rest| is_number(rest)) {
        return format!("F{number}");
    }
    NAMED_KEYS
        .iter()
        .find(|(echo_name, _)| *echo_name == key)
        .map_or(key, |(_, xkb_name)| xkb_name)
        .to_string()
}

fn is_digit(text: &str) -> bool {
    text.len() == 1 && is_number(text)
}

fn is_number(text: &str) -> bool {
    !text.is_empty() && text.bytes().all(|byte| byte.is_ascii_digit())
}

/// Letters, digits and `space` carry the same name on both sides.
const NAMED_KEYS: &[(&str, &str)] = &[
    ("`", "grave"),
    ("-", "minus"),
    ("=", "equal"),
    ("[", "bracketleft"),
    ("]", "bracketright"),
    ("\\", "backslash"),
    (";", "semicolon"),
    ("'", "apostrophe"),
    (",", "comma"),
    (".", "period"),
    ("/", "slash"),
    ("backspace", "BackSpace"),
    ("capslock", "Caps_Lock"),
    ("delete", "Delete"),
    ("down", "Down"),
    ("end", "End"),
    ("enter", "Return"),
    ("esc", "Escape"),
    ("escape", "Escape"),
    ("home", "Home"),
    ("insert", "Insert"),
    ("left", "Left"),
    ("numadd", "KP_Add"),
    ("numdecimal", "KP_Decimal"),
    ("numdivide", "KP_Divide"),
    ("numenter", "KP_Enter"),
    ("numequal", "KP_Equal"),
    ("numlock", "Num_Lock"),
    ("nummultiply", "KP_Multiply"),
    ("numsubtract", "KP_Subtract"),
    ("pagedown", "Page_Down"),
    ("pageup", "Page_Up"),
    ("pause", "Pause"),
    ("printscreen", "Print"),
    ("right", "Right"),
    ("scrolllock", "Scroll_Lock"),
    ("tab", "Tab"),
    ("up", "Up"),
];

#[cfg(test)]
mod tests {
    use super::*;

    fn portal_trigger(binding: &str) -> String {
        to_portal_trigger(&Combo::parse(binding).unwrap())
    }

    /// Spelled any other way, the desktop drops the keys and its dialog opens with none.
    #[test]
    fn the_portal_is_asked_for_the_keys_echo_wants() {
        assert_eq!(portal_trigger("ctrl+shift+space"), "CTRL+SHIFT+space");
        assert_eq!(portal_trigger("Ctrl+Shift+1"), "CTRL+SHIFT+1");
        assert_eq!(portal_trigger("option+a"), "ALT+a");
        assert_eq!(portal_trigger("super+shift+f12"), "SHIFT+LOGO+F12");
    }

    #[test]
    fn keys_without_a_letter_keep_the_name_the_keyboard_library_knows() {
        for (key, name) in [
            ("enter", "Return"),
            ("esc", "Escape"),
            (",", "comma"),
            ("num4", "KP_4"),
            ("numadd", "KP_Add"),
            ("numlock", "Num_Lock"),
            ("f", "f"),
        ] {
            assert_eq!(xkb_key_name(key), name, "{key}");
        }
    }

    #[test]
    fn gnome_settings_get_gtk_accelerators() {
        let combo = Combo::parse("ctrl+shift+space").unwrap();

        assert_eq!(to_gtk_accelerator(&combo), "<Control><Shift>space");
    }
}
