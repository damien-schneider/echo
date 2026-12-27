# Build Instructions

This guide covers how to set up the development environment and build Echo from source across different platforms.

## Prerequisites

### All Platforms
- [Rust](https://rustup.rs/) (latest stable)
- [Bun](https://bun.sh/) package manager
- [Tauri Prerequisites](https://tauri.app/start/prerequisites/)

### Platform-Specific Requirements

#### macOS
- Xcode Command Line Tools
- Install with: `xcode-select --install`

#### Windows  
- Microsoft C++ Build Tools
- Visual Studio 2019/2022 with C++ development tools
- Or Visual Studio Build Tools 2019/2022
- The component `Microsoft.VisualStudio.Component.VC.Redist.14.Latest`, which the C++ workload includes. `bun run prepare:polish-runtime` copies the Visual C++ runtime from it, because a clean PC has none. Run that command once before calling `cargo` directly: the Windows bundle config lists the folder it writes.

#### Linux
- Build essentials
- ALSA development libraries
- Install with:
  ```bash
  # Ubuntu/Debian
  sudo apt update
  sudo apt install build-essential libasound2-dev pkg-config libssl-dev libvulkan-dev vulkan-tools glslc libgtk-3-dev libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev patchelf libspeechd-dev libshaderc-dev libgtk-layer-shell-dev libopenblas-dev libxtst-dev libxrandr-dev

  # Fedora/RHEL
  sudo dnf groupinstall "Development Tools"
  sudo dnf install alsa-lib-devel pkgconf openssl-devel vulkan-devel \
    gtk3-devel webkit2gtk4.1-devel libappindicator-gtk3-devel librsvg2-devel

  # Arch Linux
  sudo pacman -S base-devel alsa-lib pkgconf openssl vulkan-devel \
    gtk3 webkit2gtk-4.1 libappindicator-gtk3 librsvg
  ```

## Setup Instructions

### 1. Clone the Repository
```bash
git clone git@github.com:damien-schneider/Echo.git
cd Echo
```

### 2. Install Dependencies
```bash
bun install
```

### 3. Run in Development Mode
```bash
bun run tauri:dev
```

The Silero VAD model Echo needs ships in the repository at `src-tauri/resources/models/silero_vad_v4.onnx`; no download step is required.

## App Icon

The icon's source is the Icon Composer document `src-tauri/icons/Echo.icon`. After editing it, regenerate every platform's icon on a Mac with Xcode 26 or later:

```bash
bun run generate:app-icons
```

It writes `Assets.car` (macOS 26+ Liquid Glass, with Dark, Clear and Tinted styles) and `icon.icns` (older macOS and `tauri:dev`) on Apple's icon grid, plus `icon.ico` (Windows) and the PNGs (Linux) with a small margin and no shadow. Don't use `tauri icon`: it draws the artwork edge to edge, so Echo looks bigger than other apps in the Dock and the app switcher.
