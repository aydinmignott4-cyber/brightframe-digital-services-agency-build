# Anchor Speed

A Fabric mod for Minecraft Java Edition **1.21.11** that does one thing: while you hold the use
button, Respawn Anchors charge every **2 ticks** (0.1 s) instead of vanilla's 4 (0.2 s).

## Install

1. Install [Fabric Loader](https://fabricmc.net/use/) for Minecraft 1.21.11.
2. Put `anchor-speed-1.0.0+1.21.11.jar` and
   [Fabric API](https://modrinth.com/mod/fabric-api) for 1.21.11 in your `mods` folder.
3. Start the Fabric profile. Aim at an anchor with Glowstone in either hand and hold use.

For multiplayer, the server needs both jars in its `mods` folder as well.

## What changes

| | Vanilla | Anchor Speed |
|---|---|---|
| Delay between charges, use held | 4 ticks | 2 ticks |
| First charge to full (4 charges) | 12 ticks (0.6 s) | 6 ticks (0.3 s) |
| Glowstone per charge | 1 | 1 |
| Delay after the anchor becomes full | 4 ticks | 4 ticks |
| Every other block and item | - | unchanged |

- The delay after the final charge is deliberately vanilla: using a full anchor again sets your spawn
  or, outside the Nether, **explodes**. Release the button when it is full.
- Separate clicks, setting your spawn and exploding have no delay in vanilla, so there is nothing to speed up.
- You still have to hold the button yourself. The mod never clicks for you.

## Multiplayer and fair play

- **Side:** the delay is in the client, and that is what the mod changes. The server's anchor rules are untouched.
- **Single-player:** works.
- **Servers with the mod installed:** works for players who also have it. Others can join and play as usual.
- **Servers without it:** the mod does nothing and charging stays at vanilla speed. The client checks
  whether the server registered the `anchor-speed:allowed` channel, which only this mod does.
- A server's rules or anti-cheat may still forbid the mod or flag fast use, even where it is
  installed. It is not approved for every server; ask the staff and follow their rules. Nothing here
  hides the mod or bypasses any check.
- It collects no data, contacts no outside services and sends no packets of its own beyond Fabric
  API's standard channel registration.

## Build and test

Needs JDK 21.

    ./gradlew build                 # jar in build/libs
    ./gradlew runClientGameTest     # measures charge timing in the real client

The tests start a local Minecraft server, so `build.gradle` accepts the
[Minecraft EULA](https://aka.ms/MinecraftEULA) for them (`eula = true`).
