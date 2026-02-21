<p align="center">
  <img src="src/images/logo.png" alt="ResponsiveView Logo" width="160" />
</p>

<h1 align="center">ResponsiveView</h1>

<p align="center">
  <a href="https://opensource.org/licenses/MIT">
    <img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License" />
  </a>
  <a href="https://electronjs.org/">
    <img src="https://img.shields.io/badge/Electron-40-blue.svg" alt="Electron" />
  </a>
  <a href="https://nodejs.org/">
    <img src="https://img.shields.io/badge/Node.js-16%2B-green.svg" alt="Node.js" />
  </a>
  <a href="https://github.com/kodzamani/ResponsiveViewApp/releases">
    <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg" alt="Platform" />
  </a>
  <a href="https://github.com/kodzamani/ResponsiveViewApp/stargazers">
    <img src="https://img.shields.io/github/stars/kodzamani/ResponsiveViewApp?style=social" alt="Stars" />
  </a>
</p>

<p align="center">
  Test responsive layouts across multiple device viewports simultaneously.
</p>

## Overview

ResponsiveView is an Electron desktop application that helps developers test their websites and web applications across different screen sizes and devices. It displays multiple viewports side by side, allowing you to see how your responsive design looks on various devices at once.

<img src="docs/ss1.png">

## Features

- **Multiple device viewports** (mobile, tablet, desktop)
- **Device presets** (built-in + configurable)
- **Synchronized scrolling**
- **Screenshots** (visible area / full page)
- **Recent URLs**



## Getting Started

### Prerequisites

- Node.js 16+
- npm

### Setup

1. Clone this repository:
```bash
git clone https://github.com/kodzamani/ResponsiveViewApp.git
cd ResponsiveViewApp
```

2. Install dependencies:
```bash
npm install
```

## Usage

### Development

Start the application:
```bash
npm start
```

### Build

Build for your current platform:
```bash
npm run build
```

Platform-specific builds:
```bash
npm run build:win    # Windows
npm run build:linux  # Linux
npm run build:mac    # macOS
```

### Test

Run tests:
```bash
npm test
```

Run unit tests only:
```bash
npm run test:unit
```

## How to Use

1. Launch the app with `npm start`
2. Click **New Preview** and enter a URL (e.g. `example.com`)
3. Enable/disable viewports from **Devices**
4. Use **Sync scroll** and **Screenshot** options as needed

## Architecture

This project follows a clean architecture pattern:

- **Domain**: core logic (presets, validation, scroll sync)
- **Infrastructure**: Electron IPC & window management
- **Renderer**: UI

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

### Development Guidelines

- Keep changes small and readable
- Add/update tests when applicable

---

<p align="center">
  If you liked this project, don’t forget to star it.
</p>

<p align="center">
  MIT License · <a href="LICENSE">LICENSE</a>
  <br />
  Created by <strong>Aygün AKYILDIZ</strong> · <a href="https://github.com/aygun-dev">GitHub</a>
</p>
