# Jessica Interface – Root deployment readiness

This checklist and the current build behavior show what’s needed to deploy to the Root environment.

## Build status

- **Client:** Builds successfully (`tsc` + `vite build` → `client/dist`).
- **Server:** Builds if `networking/gen` exists (`tsc` → `server/dist`).
- **Networking (proto):** Fails when the project path **contains spaces** (e.g. `The Forge\Jessica Root`).  
  `rootsdk build proto` passes paths to `protoc` in a way that breaks on Windows when the path has spaces.

So: **the app is not fully buildable from the current folder path on Windows** until the proto step is fixed or run from a path without spaces.

---

## Before deploying to Root

### 1. Fix the proto build (path with spaces)

Either:

- **Option A (recommended):** Move or clone the repo to a path **without spaces**, e.g.  
  `C:\Dev\JessicaRoot` or `C:\Users\Phyrebug\jessica-root`, then run all builds from there.
- **Option B:** Run only the proto build from a path without spaces (e.g. a subshell with `cd C:\jessicadev\jessica-interface` or similar), then run the rest of the build from your current folder.

After the path is fixed, from `jessica-interface` run `npm run build:ordered` (or run `npm run build` and ensure networking builds first; `build:ordered` does networking → server → client in order).

### 2. Root app ID

The App ID in `root-manifest.json` is set to `AC1VULfciQmlW_TgzuoLdQ`. It must match the app in the Root developer portal; if you use a different app, update the manifest accordingly.

### 3. Configure environment variables for the Root server

The server **requires** these environment variables (see `server/src/config.ts` and `server/.env.example`):

| Variable | Description |
|----------|-------------|
| `NOTION_API_KEY` | Notion API key |
| `NOTION_DB_TASKS` | Notion DB ID for tasks |
| `NOTION_DB_CALENDAR` | Notion DB ID for calendar |
| `NOTION_DB_HEALTH` | Notion DB ID for health |
| `NOTION_DB_EMPIRE_STATUS` | Notion DB ID for empire status |
| `NOTION_DB_COMMAND_LOG` | Notion DB ID for command log |
| `HEALTH_ACCESS_ROLE` | (optional) Role name for health access; default `HealthAccess` |

For **Root deployment**, these must be set in the Root app environment (e.g. app settings in the Root dashboard or deployment pipeline), not only in `server/.env` (which is for local/dev).

### 4. Build, package, and upload for Root

From `jessica-interface` (from a path **without spaces** so proto builds):

1. **Build**
   ```bash
   npm ci
   npm run build:ordered
   ```

2. **Package** – produce the deployable package using `root-manifest.json`:
   ```bash
   npx rootsdk package
   ```
   Or: `npm run package`

3. **Upload** – deploy to Root:
   ```bash
   npx rootsdk upload
   ```
   Or: `npm run deploy`

Run `build:ordered` before packaging; the Root CLI does not run the build for you.

---

## Summary

| Item | Status |
|------|--------|
| `root-manifest.json` deploy paths | OK (client/dist, server/dist, networking/gen/server) |
| Client build | OK |
| Server build | OK if gen exists |
| Proto build (path with spaces) | **Fails** – use path without spaces or run proto step from there |
| Root app ID in manifest | **Done** – set to AC1VULfciQmlW_TgzuoLdQ |
| Server env vars in Root | **You must set** in Root environment |

Once the project is built from a path without spaces and env vars are configured in Root, the code is ready for deployment to the Root environment.

---

## References

- [Root developer documentation](https://docs.rootapp.com/)
- [Root App developer guide](https://docs.rootapp.com/docs/app-docs/app-home/)
