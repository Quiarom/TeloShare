# Releasing TeLoShare

## Current release line

The first public development release is `v0.1.0-alpha.0`. The app repository and `@teloshare/sdk` currently move together; use the same tag for the repository release even though only the SDK is intended for npm publication.

## Before tagging

1. Confirm `main` is green in CI.
2. Update `CHANGELOG.md` with user-visible changes and security impact.
3. Update `packages/sdk/package.json` only when the SDK version changes.
4. Confirm `pnpm check:sdk:package` passes.
5. Merge the release-preparation PR.

## Tagging

```bash
git checkout main
git pull --ff-only
git tag -a v0.1.0-alpha.0 -m "v0.1.0-alpha.0"
git push origin v0.1.0-alpha.0
```

Create the matching GitHub Release with the changelog notes. Mark pre-1.0 releases as pre-release.

## npm publication

Do not publish until the hosted/self-hosted smoke requirements in `docs/SDK_STABILITY.md` are satisfied.

The `Release SDK` workflow validates the package in dry-run mode by default. To publish:

1. Add an npm automation token as the `NPM_TOKEN` GitHub Actions secret.
2. Run `Release SDK` manually from the release tag with `publish=true`; the workflow refuses branch-based publication and verifies that the tag matches `packages/sdk/package.json`.
3. Verify install and types in a scratch consumer:

```bash
npm install @teloshare/sdk@alpha
node -e "import('@teloshare/sdk').then((sdk) => console.log(typeof sdk.TeloShareClient))"
```

## Rollback

Do not unpublish except for a serious security incident. Publish a patch release and deprecate the broken version when appropriate.
