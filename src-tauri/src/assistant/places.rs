//! Folders and web pages the user asks to see.

use anyhow::{bail, ensure, Context, Result};
use reqwest::Url;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

use super::words::folded;
use crate::commands::opening;

/// Keeps no profile of who searches, like the rest of Echo.
const SEARCH_ENGINE: &str = "https://duckduckgo.com/";

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Folder {
    Desktop,
    Documents,
    Downloads,
    Home,
    Music,
    Pictures,
    Videos,
}

fn folder_named(name: &str) -> Option<Folder> {
    let name = folded(name.trim());
    let word = name
        .trim_start_matches("my ")
        .trim_start_matches("mes ")
        .trim_end_matches(" folder");
    match word {
        "desktop" | "bureau" => Some(Folder::Desktop),
        "documents" | "document" => Some(Folder::Documents),
        "downloads" | "download" | "telechargements" => Some(Folder::Downloads),
        "home" | "~" | "dossier personnel" => Some(Folder::Home),
        "music" | "musique" => Some(Folder::Music),
        "pictures" | "photos" | "images" => Some(Folder::Pictures),
        "videos" | "movies" | "films" => Some(Folder::Videos),
        _ => None,
    }
}

fn folder_path(app: &AppHandle, folder: Folder) -> tauri::Result<PathBuf> {
    let paths = app.path();
    match folder {
        Folder::Desktop => paths.desktop_dir(),
        Folder::Documents => paths.document_dir(),
        Folder::Downloads => paths.download_dir(),
        Folder::Home => paths.home_dir(),
        Folder::Music => paths.audio_dir(),
        Folder::Pictures => paths.picture_dir(),
        Folder::Videos => paths.video_dir(),
    }
}

pub(super) fn open_folder(app: &AppHandle, name: &str) -> Result<()> {
    let folder = folder_named(name)
        .with_context(|| format!("Echo opens Desktop, Documents, Downloads, Home, Music, Pictures and Videos, not “{name}”"))?;
    let path = folder_path(app, folder).context("this computer has no such folder")?;
    opening::open_folder(app, &path).context("the folder didn’t open")
}

/// "github.com" is enough: only http and https open, whatever the model wrote.
fn website(address: &str) -> Result<Url> {
    let address = address.trim();
    let url = match Url::parse(address) {
        Ok(url) if url.has_host() => url,
        _ => Url::parse(&format!("https://{address}"))
            .with_context(|| format!("“{address}” is not a web address"))?,
    };
    ensure!(
        matches!(url.scheme(), "http" | "https"),
        "“{address}” is not a web address"
    );
    let is_site = url
        .host_str()
        .is_some_and(|host| host.contains('.') || host == "localhost");
    ensure!(is_site, "“{address}” is not a web address");
    Ok(url)
}

fn open_url(app: &AppHandle, url: &Url) -> Result<()> {
    opening::open_link(app, url.as_str()).context("the browser didn’t open")
}

/// Gives back the site that opened.
pub(super) fn open_website(app: &AppHandle, address: &str) -> Result<String> {
    let url = website(address)?;
    open_url(app, &url)?;
    Ok(url.host_str().unwrap_or(address).to_string())
}

pub(super) fn search_web(app: &AppHandle, query: &str) -> Result<()> {
    if query.trim().is_empty() {
        bail!("there is nothing to search for");
    }
    let url = Url::parse_with_params(SEARCH_ENGINE, [("q", query.trim())])
        .context("the search can’t be written as a link")?;
    open_url(app, &url)
}

#[cfg(test)]
mod tests {
    use super::{folder_named, website, Folder};

    #[test]
    fn everyday_folder_names_are_known_in_both_languages() {
        assert_eq!(folder_named("Downloads"), Some(Folder::Downloads));
        assert_eq!(folder_named("mes téléchargements"), Some(Folder::Downloads));
        assert_eq!(folder_named("Bureau"), Some(Folder::Desktop));
        assert_eq!(folder_named("/etc"), None);
    }

    #[test]
    fn a_site_opens_with_or_without_its_scheme() -> anyhow::Result<()> {
        assert_eq!(website("github.com")?.as_str(), "https://github.com/");
        assert_eq!(
            website("localhost:3000")?.as_str(),
            "https://localhost:3000/"
        );
        assert_eq!(
            website("http://example.org/a?b=c")?.as_str(),
            "http://example.org/a?b=c"
        );
        Ok(())
    }

    #[test]
    fn nothing_but_a_web_page_opens() {
        for address in [
            "",
            "Le Monde",
            "monde",
            "file:///etc/passwd",
            "javascript:alert(1)",
            "ftp://example.org",
        ] {
            assert!(website(address).is_err(), "{address}");
        }
    }
}
