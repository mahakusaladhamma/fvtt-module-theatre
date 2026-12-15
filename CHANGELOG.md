## 3.8.3 – Hidden stage and Classic recovery

- Show a persistent hidden-stage indicator with the cast count, a local GM preview and an explicit action to show the scene to everyone. Mode changes respect the curtain.
- Retain saved world actors while Classic is still waiting for its initial docks. Never restore an explicitly cleared cast.
- Skip solo startup sync requests, ignore self replies and distinguish an empty Classic stage from a manual resync timeout.
- Focus the dialogue input when a blank line is submitted.

## 3.8.2 – Stage Interaction & Cinematic Polish

- Drop world actors from the Actors directory onto the GM toolbar in any mode. Cancel or drop outside to dismiss.
- Cinematic now retains portrait elements between updates. Enter in 450 ms, exit in 300 ms, reposition in 350 ms, change speaker brightness in 200 ms and fade the stage out in 400 ms. Reduced motion is respected.
- Use the correct v14 actor context menu callbacks and retain the v13 entries. Log both alignment changes at debug level.

## 3.8.1

- Carry active portraits and speaker focus between Classic and all four Director layouts.
- Use one GM toolbar for staging, removing, focusing and clearing. Hide the legacy chat controls when Director is ready.
- Treat duplicate Classic entry events as idempotent and wait for outgoing portraits before re-entry.
- Open the cast selector when switching to an empty layout. Mirror public GM in-character lines for staged actors.

## 3.8.0

Customize the cast or individual actors with Neutral and Gothic themes, cropping, zoom, alignment, shadows, text and panel controls. Reset an actor to inherit the current cast defaults.

## 3.7.0

Add the Director macro compendium and presentation snapshots. Includes 14 GM macros for staging, speaking, layout changes and controls. The original macro pack and API remain available.

## 3.6.0

Direct the cast from a collapsible GM toolbar. World settings synchronize mode, focus, visibility and dialogue, including on reconnect. Use the mask button to open the controls.

## 3.5.0

Add four live presentation modes and shared or individual dialogue. Classic remains the initial layout. Use the module API after ready to stage and speak.

## 3.4.0

Hide portrait labels by default and preserve transparent artwork. Adds fork update URLs and a version-gated release build for Foundry 14.

### 3.3.0
- Migrate to ApplicationV2 and remove all the deprecation warnings

### 3.2.0
- Add setting to move stage to the top when there are more than 5 actors

### 3.1.0
- Show emote on tooltip
- Support gif files

### 3.0.1
- Add compatibility for Foundry VTT 13.347

### 3.0.0
- Migrate to Foundry VTT 13.X
- Fix issue with Narrator Mode not changing font size


### 2.9.0

- Add integration with socketlib (as optional)
- Add better logger utility
- Add explicit api on the standard path game.modules.get("theatre").api
- Add explicit socket on the standard path game.modules.get("theatre").socket
- Add constanst file for constants (better practices)
- Separate static methods on the theatre class on a separate file for better readibility => TheatreHelpers
- Separate settings game methods on the theatre class on a separate file for better readibility => Settings
- Separate keybings game methods on the theatre class on a separate file for better readibility => Settings
- Update workflow github action with the new bundle option
- Clean up the code
