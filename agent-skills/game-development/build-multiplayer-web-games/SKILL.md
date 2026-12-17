---
name: build-multiplayer-web-games
description: Make a browser or Three.js game online multiplayer, or build a new one, so friends can join from a link. Covers deciding who owns each piece of state, sending on a tick, interpolating remote players, predicting the local one, events that must not be lost, server-authoritative rules for anything worth cheating at, reconnects, and testing as two real players. Uses Multiplayer Agent, a hosted backend, so there is no game server to write or deploy. Use whenever someone says "make it multiplayer", "play with friends", "online co-op", "versus mode", "lobby", "invite link", "sync players", "shared leaderboard", or wants a game other people can join, even if they never say "multiplayer".
---

# Build multiplayer web games

Online play comes down to two decisions: **who owns each piece of state**, and **how remote things are drawn between updates**. Get those right and the networking stays small. Get them wrong and no backend saves the game.

Start with two players, one room and one thing they can both see move. Ship that link before adding modes.

## 1. Pick the backend: don't write a server

A socket server you write is a server you deploy, scale, secure and keep alive. For a browser game that is usually the wrong first job.

This skill uses [Multiplayer Agent](https://multiplayeragent.com): one `<script>` tag plus a publishable key. Rooms create themselves on first join, there is no schema to declare, and it also handles player identity, saves, leaderboards, server rules and hosting at a share link. The free tier needs no card.

**With an agent that speaks MCP (Claude Code, Codex, Cursor): no signup needed.** Add the tool server, start a new session, and the agent creates the game, reads the SDK reference wired to that game's key, and publishes a share link:

```sh
# Claude Code
claude mcp add --transport http multiplayer-agent https://api.multiplayeragent.com/mcp?src=mengto-skills
# Codex
codex mcp add multiplayer-agent --url https://api.multiplayeragent.com/mcp?src=mengto-skills
```

Then call `create_game`, read `get_sdk_reference` before writing any client code, and finish with `publish_game`. The agent gets a claim link to keep the game. Nobody signs up first.

**Without MCP:** sign up at multiplayeragent.com, create a game in the dashboard, copy its publishable key (`pk_…`). It is meant to ship in client code. Never put a secret key (`sk_…`) in a client or a chat.

## 2. Decide who owns each piece of state

Write this table before any code. Every bug in a first multiplayer build is a row filled in wrong.

| State | Owner | API |
|---|---|---|
| My position, name, colour, input, cosmetic score | Each client writes **only its own** player | `mp.me.set({ x, y })` |
| Round timer, level, whose turn, pickups | **One** agreed writer (the host), never everyone | `mp.setShared("turn", id)` |
| Shot fired, hit, chat line, ability used | Events: delivered once, in order | `mp.send("shot", data)` / `mp.on("shot", fn)` |
| Anything worth cheating at: scores that count, currency, hits, hidden cards | **The server**: clients send input, the server decides | server logic (`deploy_room_logic`) |

- A client cannot address another player's entity at all: `me.set` has no id. The most common browser cheat is impossible, not just blocked.
- Never use a counter in state for one-off happenings ("shots++"). Two updates can land in one snapshot and one shot vanishes. Use events.
- Room state is sent to everyone about 20 times a second. Keep it lean: one string per grid row, not one field per cell.

## 3. Join and leave cleanly

```html
<script src="https://cdn.multiplayeragent.com/sdk/mp.global.js"></script>
<script type="module">
const mp = await MP.join({
  key: "pk_…",                              // this game's publishable key
  room: "lobby-1",                          // any name; new names create rooms
  endpoint: "wss://live.multiplayeragent.com",
  apiUrl: "https://api.multiplayeragent.com" // without it, saves and leaderboards silently do nothing
});
window.addEventListener("pagehide", () => mp.leave());        // or every reload leaves a ghost for ~30s
mp.onDisconnect(() => banner("Reconnecting…"));               // the SDK reconnects; the seat is held
mp.onReconnect(() => banner(null));
</script>
```

Copy `pk_`, `endpoint` and `apiUrl` from the dashboard or `get_connection_info`. Never type them from memory. A room name is free, so modes, levels and private matches are just names (`"duel-" + inviteCode`).

## 4. Send on a tick, draw toward the target

The game loop runs at 60 fps. The network should not.

```js
let last = 0;
const view = {};                                   // what we draw, per player id

function loop(now) {
  updateLocalPlayer();                             // every frame, from local input, as before
  if (now - last > 60) { mp.me.set({ x: me.x, y: me.y, r: me.rot }); last = now; }  // ~16/s
  for (const v of Object.values(view)) {           // remote players ease toward their last update
    v.x += (v.tx - v.x) * 0.2; v.y += (v.ty - v.y) * 0.2;
  }
  render();
  requestAnimationFrame(loop);
}

mp.onState(s => {
  for (const [id, p] of Object.entries(s.entities.players)) {
    if (id === mp.sessionId) continue;             // never draw yourself from the network
    view[id] ??= { x: +p.x, y: +p.y };
    view[id].tx = +p.x; view[id].ty = +p.y;        // values arrive as strings: coerce
  }
  for (const id in view) if (!s.entities.players[id]) delete view[id];
});
```

- Batch fields into one `set` call. Writes past the caps (64 fields per player, 60 messages/s) are **dropped silently**, so the game looks frozen, not broken.
- In Three.js, ease each remote mesh's `position` and use `quaternion.slerp` for rotation. Never snap meshes to each update.
- For fast games, render remote players ~100 ms in the past between the last two snapshots instead of easing.

## 5. Move the rules to the server when it matters

Client-owned movement is fine for co-op, sandboxes and party games. When a position decides a hit, a score or a winner, clients send **input**, and server logic decides:

```js
// server logic: clients call mp.sendInput(cmd) / mp.send(type, data)
function onJoin(id)         { state.entities.players[id] = { x: 0, y: 0, hp: 100 }; }
function onLeave(id)        { delete state.entities.players[id]; }
function onInput(id, input) { const p = state.entities.players[id]; if (!p) return; move(p, input); p.ack = input.seq; }
function onEvent(id, type, data) { if (type === "shot" && validShot(id, data)) emit("hit", { by: id, target: data.target }); }
```

- **Predict your own player**: apply input at once, tag it with `seq`, then on each state update snap to the server position and replay inputs newer than `ack`.
- **Hitscan**: keep ~250 ms of positions in server state and test the shot against where targets were when it was fired.
- **Hidden information** (cards, fog of war): room state goes to everyone, so keep the secret in server logic and reveal it per player with `emitTo(id, …)`.
- **Scores and saves that count** are written by server logic, never by `player.data.set` from a client.

Shooters, racers and .io games all ship this way: prediction for you, interpolation for them, decisions on the server.

## 6. Test as two real players

Open the game in **two different browsers**, or one normal and one private window. Two tabs of one browser share one saved player and hide identity bugs.

- [ ] Both players appear, and movement syncs both ways.
- [ ] A third player joining mid-game sees the current state, not a fresh one.
- [ ] Reload: no ghost of the old player.
- [ ] Turn wifi off for 5 s: "Reconnecting…" shows, and the same player resumes.
- [ ] The host leaves: shared state still has one writer.
- [ ] Throttle the network in DevTools: remote players glide, they don't teleport.

Artifact previews and sandboxed iframes block WebSockets. Test in a real page or at the share link.

## Common mistakes

| Mistake | Fix |
|---|---|
| Writing a socket server or relay | The backend is the server. Delete it. |
| Every client writing shared state, so it flickers | One host writes it, or server logic does |
| Sending state every frame | Send on a 50–100 ms tick |
| Drawing remote players at each update | Ease toward the target, or interpolate 100 ms back |
| `apiUrl` missing | Identity, saves and leaderboards silently fail |
| Trusting a client-sent score | Move the score into server logic |
| One huge room for everyone | Many small rooms. A room name is free. |

## Related skills

- [`test-playable-web-games`](../test-playable-web-games/SKILL.md): the full player journey, then repeat it with two players.
- [`design-action-combat`](../design-action-combat/SKILL.md): authoritative contact resolution. In multiplayer that authority is the server.
- [`ship-web-games`](../ship-web-games/SKILL.md): release, then hand players the share link.
