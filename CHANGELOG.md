# Changelog

## 2.1.1 (2027-01-02)

- **iPhone and iPad app**: an unsigned `.ipa` on each release, for sideloading apps such as AltStore or Sideloadly. It carries the whole site, so it works with no connection. Installing from the website (Share, Add to Home Screen) still needs nothing.
- **Android**: the app is now a proper release build, signed with one kept key when the repository has an `ANDROID_KEY_PASSWORD` secret, so each release installs over the last and keeps what it saved. It is installed and used on an emulator before every release. (2.1.0 and earlier were signed with a different key each time: remove those once before installing this one.)
- **Android, fixed:** the page was drawn underneath the clock and the icons at the top of the screen. It now starts below them, and stays clear of the keyboard.
- The website is now tested in a real browser on every change: using it, installing it, no connection, three phone sizes, and with newer browser features removed.
- Phones: the header stays on one line, and *Get the app* moved to the footer there.

## 2.1.0 (2027-01-01)

Daily Baa as an app, on more systems.

- **Installs from the website.** guess.etworks.xyz is now a full web app: install it from the browser on iPhone, iPad, Android, Windows, macOS, Linux, FreeBSD and ChromeOS, with its own icon and window. It plays with no connection.
- **FreeBSD app**: a `.pkg` and a plain archive, built and started inside FreeBSD.
- **Linux on ARM** (Raspberry Pi and the like): `.AppImage`, `.deb`, `.rpm` and a plain archive for aarch64.
- **A terminal edition that runs anywhere**: one `.pyz` file for any system with Python 3.8 or newer. The Python package now needs 3.8, not 3.10.
- **Older browsers**: the website's scripts no longer need a recent browser, and the daily sheep no longer depends on the browser's own SHA-256 (missing on old browsers and on pages opened without https).
- The macOS app now asks for macOS 10.13 instead of 10.15.
- Installed apps get Practice and Classic shortcuts on their icon.

## 2.0.0 (2026-12-14)

Daily Baa, rebuilt from NumberGuessingGame.

- One sheep a day, hiding behind a number from 1 to 100. It's the same number for everyone, and there's a practice mode.
- A website at guess.etworks.xyz, the `baa` command and a Python library.
- **Daily Baa for VRChat**: the Sheep Field, a synced 100-cell board that uses the same daily number, with personal stats saved per player.
