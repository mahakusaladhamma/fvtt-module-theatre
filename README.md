# Theatre — cinematic direction

This fork keeps the module ID `theatre`. Use only one installation. Back up your world before testing. The manifest targets Foundry 14. Live multiplayer validation is pending.

After the first successful [release](https://github.com/mahakusaladhamma/fvtt-module-theatre/releases), install from [module.json](https://github.com/mahakusaladhamma/fvtt-module-theatre/releases/latest/download/module.json) and enable libWrapper and socketlib. For a manual install, extract module.zip directly into Data/modules/theatre so module.json sits at the top level.

## Directing a scene

1. Use the GM toolbar at the top of the screen. The masks button collapses it. Switch between Classic and the four new modes with the cast in place. The old chat menu is hidden.
2. Select Cinematic or Profile for silent scenes. Visual Novel shows the focused actor's line. Profile Dialogue keeps each actor's last line beside their portrait.
3. Drag a world actor from the Actors directory onto the drop area below the toolbar. Alternatively, open the people button, choose a world actor, then add, remove or focus them. Type a line and press Ctrl+Enter. Sending from this panel enables dialogue. The API respects the current mode.
4. The signature toggles labels for the entire directed cast, including previous reveal overrides. Classic has a separate world setting for portrait names. Neither control masks chat, actor permissions, file paths or other modules. Use neutral filenames for secret NPCs.
5. The eye hides the presentation without clearing it. The broom clears the directed cast and lines. Settings and cast persist for reconnects. Coordinate between GMs to avoid concurrent changes.
6. Use the gear to apply global or actor-specific appearance changes. Reset removes the selected scope's overrides. Use transparent PNG or WebP art in the Theatre base insert or actor portrait.

## GM macros

Use the Theatre • Director pack or run this after Foundry is ready. Actor references accept world actor IDs, unique names or actor documents.

```js
const t = game.modules.get("theatre").api;
await t.setMode("visual-novel");
await t.setNamesVisible(false);
await t.setDialogueVisible(true);
await t.stageActor("Guest");
await t.focusActor("Guest");
await t.speak("Guest", {text: "Welcome.", revealName: false});
await t.setAppearance({theme: "Gothic", opacity: 85});
await t.setAppearance({zoom: 120, x: 50, y: 30, crop: true}, "Guest");
```

Other methods include `getPresentation()`, `setHighlight(bool)`, `setVisible(bool)`, `clearDialogue()`, `unstageActor(ref)`, `clearCast()` and `setAppearance(null, ref)`. For the GM, `clearStage()` also clears the current cast.

## Release checks

Run `node --test utils/director.test.mjs`. On a staging world check the GM and a player without actor ownership, switching layouts, reconnecting, revealing and hiding names, and returning to Classic. Verify installation and updating from a previous fork release before promoting 4.0.

The Theatre release workflow publishes the current build first, verifies the downloaded assets and restores missing historical milestones without changing Latest. Enable Actions on the fork and run it manually on master for recovery. For future releases bump both version fields, update the versioned download URL, prepend changelog notes and use a commit subject starting with `Release `. Development commits do not publish.

---

## Upstream documentation

# Theatre

![Latest Release Download Count](https://img.shields.io/github/downloads/League-of-Foundry-Developers/fvtt-module-theatre/latest/module.zip?color=2b82fc&label=DOWNLOADS&style=for-the-badge) [![Forge Installs](https://img.shields.io/badge/dynamic/json?label=Forge%20Installs&query=package.installs&suffix=%25&url=https%3A%2F%2Fforge-vtt.com%2Fapi%2Fbazaar%2Fpackage%2Ftheatre&colorB=006400&style=for-the-badge)](https://forge-vtt.com/bazaar#package=theatre) ![Foundry Core Compatible Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2FLeague-of-Foundry-Developers%2Ffvtt-module-theatre%2Fmaster%2Fsrc%2Fmodule.json&label=Foundry%20Version&query=$.compatibility.verified&colorB=orange&style=for-the-badge) ![Latest Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2FLeague-of-Foundry-Developers%2Ffvtt-module-theatre%2Fmaster%2Fsrc%2Fmodule.json&label=Latest%20Release&prefix=v&query=$.version&colorB=red&style=for-the-badge) [![Foundry Hub Endorsements](https://img.shields.io/endpoint?logoColor=white&url=https%3A%2F%2Fwww.foundryvtt-hub.com%2Fwp-json%2Fhubapi%2Fv1%2Fpackage%2Ftheatre%2Fshield%2Fendorsements&style=for-the-badge)](https://www.foundryvtt-hub.com/package/theatre/) ![GitHub all releases](https://img.shields.io/github/downloads/League-of-Foundry-Developers/fvtt-module-theatre/total?style=for-the-badge)


Theatre is a mod for Foundry VTT that allows for a visual novel style RP experience for text, and text-voice hybrid games. The primary function of Theatre is to allow for graphical 'theatre-inserts' or 'standin-graphics' to appear on screen with an accompanying area for text beneath them. This follows the style of visual novels, and even provides a means to animate or decorate the text as it appears in the below box. It also provides an emote system to allow users to configure different graphics for the various emotive expressions. Most of the emotes additionally have a built in 'emote animation' that occurs when the emote is selected, which can be toggled off globally if undesired.

# Installation For FVTT

It's always better and easier to install modules through in in app browser. Just search for "Theatre Inserts"

To install this module manually:
1. Inside the Foundry "Configuration and Setup" screen, click "Add-on Modules"
2. Click "Install Module"
3. In the "Manifest URL" field, paste the following url:
`https://github.com/League-of-Foundry-Developers/fvtt-module-theatre/releases/latest/download/module.json`
4. Click 'Install' and wait for installation to complete
5. Don't forget to enable the module in game using the "Manage Module" button

### libWrapper

This module uses the [libWrapper](https://github.com/ruipin/fvtt-lib-wrapper) library for wrapping core methods. It is a hard dependency and it is recommended for the best experience and compatibility with other modules.

### socketlib

This module uses the [socketlib](https://github.com/manuelVo/foundryvtt-socketlib) library for wrapping core methods. It is a hard dependency and it is recommended for the best experience and compatibility with other modules.

### Key Binds
Theatre inserts now supports keybinds through the keybind API. The default keybinds are as follows (on windows):

- **Add OWNED Actors to Stage**: ALT+ Enter
- **Add SELECTED Tokens to Stage**: Shift + Enter
- **Toggle Narrator Mode**: Control + N
- **Flip Portrait**: ALT+R
- **Nudge Portrait**: Alt + Z/C/S/X
- **Activate Staged Actor Number 1/2/3...**: Control + 1/2/3...
- **Remove Staged Actor Number 1/2/3...**: Control + Alt + 1/2/3...


### Usage

Right-click an Actor in the list, and select "Add to stage." The Character will now appear in the small bar at the bottom of the Chat window.

![img](/wiki/images/0aUQcD9.png)

![img](/wiki/images/8KKAY0G.png)

Right-Clicking that actor tile will cause the actor's image and name to appear in the bottom-left of the screen. You can apply Emotes to them via the Emote Selector button, just above the chat box.

While the actor is selected in the small box, anything that is typed into Chat will be written as the Actor, and will also appear below the Actor insert on the left side.

Another button next to chat, the Megaphone, causes a black box to appear in the middle of the screen. Anything that the GM types to chat will appear in this box. This is good for describing a scene.

## For a detailed list of instructions, checkout the [WIKI](/wiki/instructions/home.md)

# Build

## Install all packages

```bash
npm install
```
## npm build scripts

### build

will build the code and copy all necessary assets into the dist folder and make a symlink to install the result into your foundry data; create a
`foundryconfig.json` file with your Foundry Data path.

```json
{
  "dataPath": "~/.local/share/FoundryVTT/"
}
```

`build` will build and set up a symlink between `dist` and your `dataPath`.

```bash
npm run build
```

### NOTE:

You don't need to build the `foundryconfig.json` file you can just copy the content of the `dist` folder on the module folder under `modules` of Foundry

### build:watch

`build:watch` will build and watch for changes, rebuilding automatically.

```bash
npm run build:watch
```

### clean

`clean` will remove all contents in the dist folder (but keeps the link from build:install).

```bash
npm run clean
```

### prettier-format

`prettier-format` launch the prettier plugin based on the configuration [here](./.prettierrc)

```bash
npm run prettier-format
```

### package

`package` generates a zip file containing the contents of the dist folder generated previously with the `build` command. Useful for those who want to manually load the module or want to create their own release

```bash
npm run package
```

## [Changelog](./Changelog.md)

## Issues

Any issues, bugs, or feature requests are always welcome to be reported directly to the [Issue Tracker](https://github.com/League-of-Foundry-Developers/fvtt-module-theatre/issues ), or using the [Bug Reporter Module](https://foundryvtt.com/packages/bug-reporter/).

### License

- **[Theatre](https://gitlab.com/Ayanzo/theatre/)**: [GPLv3](https://gitlab.com/Ayanzo/theatre/-/blob/master/LICENSE.txt)
- **[ffontsloader](https://github.com/MurDaD/ffontsloader/)**: [GPLv3](https://github.com/MurDaD/ffontsloader/blob/master/LICENSE)
- **[webfontloader](https://github.com/typekit/webfontloader)**: [GPLv3](https://github.com/typekit/webfontloader/blob/master/LICENSE)
- **[face-api.js](https://github.com/justadudewhohacks/face-api.js)**: [MIT](https://github.com/justadudewhohacks/face-api.js/blob/master/LICENSE)

This package is under an [GPLv3](LICENSE) and the [Foundry Virtual Tabletop Limited License Agreement for module development](https://foundryvtt.com/article/license/).

### Credits/Contributors

The original and immense work is from `Ken L`, Theatre Inserts was then be picked up by `NoahZorbaugh`, and then by `U~Man` who maintained the day to day updates. `Brother Sharp` commissioned on behalf of the Japanese TRPG community the port of the module to Foundry VTT 0.7.7, done by `KaKaRoTo`. Update (0.8.6) by `elizeuangelo`. Latest Update (v9) by  `enso#0361`, Thanks!

The Japanese community will be placing bounties for maintaining theatre inserts through major updates. If you wish to contribute to the cause of keeping this module alive, please consider joining our Patreon. You won't be getting any perks, but your money will be used on this module. (https://www.patreon.com/onsekobo)

Contributions are most welcome, please do one Pull Request per feature.

- [Ken L](https://gitlab.com/Ayanzo) for the module [Theatre](https://gitlab.com/Ayanzo/theatre/)
- [MurDaD](https://github.com/MurDaD) for the project [ffontsloader](https://github.com/MurDaD/ffontsloader/)
- [justadudewhohacks](https://github.com/justadudewhohacks) for the project [face-api.js](https://github.com/justadudewhohacks/face-api.js)
