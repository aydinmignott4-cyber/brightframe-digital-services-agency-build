# AnchorBoost

A client-side Fabric mod for Minecraft Java 1.21.11 that makes respawn anchor PvP faster and smoother to play.

## What it does

- **Instant clear.** When you set off an anchor, it leaves your screen right away instead of after a full round trip to the server. You can hit an opponent behind it or place the next one in the same spot without waiting. If the server disagrees, the game puts the anchor back.
- **Steady hand.** Anchors and glowstone skip the lower-and-raise animation when you switch to them or place them. Your attack cooldown doesn't change.
- **Select keys.** One key goes to your anchors and one to your glowstone, wherever they are on your hotbar.
- **HUD.** Shows how many anchors and glowstone you carry, which slot each is in, and your selected slot. If an item isn't on the hotbar, it says "Inv" (in your inventory), "Off" (off hand), or "None".
- **Slot marks.** A violet line under hotbar slots with anchors, amber under glowstone.
- **Settings menu.** Everything saves automatically, and the HUD can be dragged, resized, and recolored.

## Install

1. Install [Fabric Loader](https://fabricmc.net/use/installer/) for Minecraft 1.21.11.
2. Put these two files in your `mods` folder:
   - [Fabric API](https://modrinth.com/mod/fabric-api) for 1.21.11
   - `anchorboost-1.0.0+mc1.21.11.jar`, from the `dist` folder here
3. Start the game with the Fabric profile, join a world, and press Right Shift.

On Windows the folder is `%appdata%\.minecraft\mods`. On a Mac it's `~/Library/Application Support/minecraft/mods`.

## Keys

| Action | Default |
| --- | --- |
| Select anchor | V |
| Select glowstone | B |
| Show or hide the HUD | H |
| Open settings | Right Shift |

Change them on the Keybinds page or in Minecraft's own Controls menu. Side mouse buttons work too. The Keybinds page warns you when another control uses the same key.

A select key picks a slot in this order:

1. The slot you locked on the Hotbar page, if the item is in it
2. The slot you're on, if it already holds the item
3. The slot you last held the item in
4. The first slot that has it

If the item isn't on your hotbar, nothing moves and the HUD flashes.

## Fair play

One key press does one thing, the same as pressing a number key yourself. AnchorBoost doesn't place, charge, or detonate anchors for you, doesn't move items out of your inventory, and doesn't send, change, or hold back packets.

Servers set their own rules, though. Rule lists usually call mods like Instant clear "anchor optimizers". Check that your server allows them before you join. You can turn Instant clear and Steady hand off on the Anchors page and still use the HUD and keys.

## Works with

Tested in game together with Sodium 0.8.15, Iris 1.10.8, Lithium 0.21.4, FerriteCore 8.2.0, ImmediatelyFast 1.14.5, Entity Culling 1.12.3, AppleSkin 3.0.8, Marlow's Crystal Optimizer 2.0.0, and Mod Menu 17.0.1. With Mod Menu installed, AnchorBoost also gets a settings button there.

Hero's Anchor Optimizer does the same job as Instant clear. The two run side by side, but you only need one.

## Settings file

Settings are in `config/anchorboost.json`, next to your `mods` folder. If the file can't be read, AnchorBoost keeps a copy ending in `.broken` and starts with the defaults. Keys are saved with Minecraft's own options.

## Building it yourself

You need JDK 21.

```
./gradlew build                 # the JAR ends up in build/libs
./gradlew test                  # quick unit tests
./gradlew runClientGameTest     # plays through every feature in the real game
```

The last one saves screenshots in `build/run/clientGameTest/screenshots`. On Linux without a screen, start it like this:

```
xvfb-run -a -s "-screen 0 1920x1080x24 +extension GLX" ./gradlew runClientGameTest
```

| Package | What's in it |
| --- | --- |
| `anchor`, `mixin` | Instant clear, Steady hand, and the two mixins they need |
| `hotbar` | Finding items and choosing slots |
| `input` | Keybinds and what they do |
| `hud` | The HUD, where it goes, and the slot marks |
| `gui` | The settings menu and the HUD editor |
| `render` | Text and shapes that stay sharp at every GUI scale |
| `config` | Settings and saving |

## Credits

Text is set in [Barlow](https://github.com/jpt/barlow) by Jeremy Tribby, under the SIL Open Font License. The license is in the JAR and in `src/main/resources/licenses`.
