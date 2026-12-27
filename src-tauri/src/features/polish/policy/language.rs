use whichlang::Lang;

/// Fewer letters than this and the guess is no better than chance.
const LETTERS_TO_BE_SURE: usize = 40;

pub(in crate::features::polish) fn certain_language(text: &str) -> Option<Lang> {
    let letters = text
        .chars()
        .filter(|character| character.is_alphabetic())
        .count();
    (letters >= LETTERS_TO_BE_SURE).then(|| whichlang::detect_language(text))
}

pub(in crate::features::polish) fn language_name(language: Lang) -> &'static str {
    match language {
        Lang::Ara => "Arabic",
        Lang::Cmn => "Chinese",
        Lang::Deu => "German",
        Lang::Eng => "English",
        Lang::Fra => "French",
        Lang::Hin => "Hindi",
        Lang::Ita => "Italian",
        Lang::Jpn => "Japanese",
        Lang::Kor => "Korean",
        Lang::Nld => "Dutch",
        Lang::Por => "Portuguese",
        Lang::Rus => "Russian",
        Lang::Spa => "Spanish",
        Lang::Swe => "Swedish",
        Lang::Tur => "Turkish",
        Lang::Vie => "Vietnamese",
    }
}
