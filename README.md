# App Blocker

App Blocker helps you stay focused by letting you choose distracting apps and block them during a focus session. Create profiles for different activities, set a session length, and link NFC tags to unlock.

## Run the app

The app uses a custom Android native module. Run it in an Android emulator or on a USB-connected Android device with an Expo development build.

### Requirements

- Node.js `^22.13.0 || ^24.3.0 || ^26.0.0 || >=27.0.0`
- npm `>=9.0.0`
- Android Studio with the Android SDK
- An Android emulator or a device connected with USB debugging enabled

### Start

From the project directory:

```sh
npm install
npm run android
```

This builds and installs the Android app and starts the Expo development server as needed. On first launch, grant **Usage Access** and **Overlay** permissions when prompted so Android can detect blocked apps and show the blocker screen.

## npm scripts

| Script | Description |
| --- | --- |
| `npm start` | Start the Expo development server. |
| `npm run android` | Build and run the app on an Android emulator or connected device. |
| `npm run ios` | Build and run the app on an iOS simulator or connected device. |
| `npm run web` | Start the Expo development server for web. |
| `npm run logs` | Stream Android log messages tagged `AppBlocker` (requires `adb`). |
| `npm run lint` | Run the Expo linter. |

## Implemented features

- Select installed Android apps to block during a focus session.
- Create, switch between, and delete multiple focus profiles, each with its own blocked apps, session length, and linked NFC tags. Profiles are saved locally.
- Choose a timed session or keep apps blocked until manually unlocked.
- Scan NFC tags on Android to link them to profiles and unlock active sessions.
- Use the 60-second Emergency Unlock when a session is active.

## Upcoming features

- [ ] Add iOS app-blocking and NFC support.
- [ ] Improve the user interface.
- [ ] Add stronger OS-level safeguards against ending focus sessions before the timer expires.
- [ ] Add configurable friction to early unlocks while keeping emergency services and essential apps accessible.
