# rail-tech-ui

## Building and testing

```shell
npm install
npm run build # not actually needed for testing
npm test
```

## Development within Glorbit

```shell
npm run watch
```

The watcher copies CSS at startup. Restart it after changing files in
`assets/css/`.

## Using the Tailwind theme

For Tailwind CSS 4, import the shared theme after Tailwind in your app's CSS:

```css
@import "tailwindcss";
@import "rail-tech-ui/dist/css/theme.css";

/* Adjust this path relative to your stylesheet. */
@source "../node_modules/rail-tech-ui/dist/src";
```

The theme imports the base, ops, light, and dark Figma variables; remove any
separate imports of those files when migrating. `@source` ensures Tailwind
scans the library's bundled components, in addition to your app's own source.
App-specific variants and utilities must still be configured by the app.
For example, Orbit also defines its light/dark variants, branch-color
utilities, layout tokens, and plugins. Do not remove an app's existing
configuration until those app-specific settings have been migrated.

The `railTechUITheme` JavaScript export and `src/tailwind.config.ts` remain
available as the legacy preset for existing consumers. New Tailwind 4 consumers
should use the CSS import instead of loading that preset.

## Building Figma Tokens

### Downloading from Figma

1. From Figma settings, ensure your account has "Dev seat" listed
1. Open the "Glides/Orbit Design Library" in Figma
1. In the bottom toolbar, click "Dev Mode"
1. In the Figma right-hand sidebar, click "Plugins" and then "Prism Token Exporter - W3C Token JSON" (if the plugin has not been saved, open the [Prism Token Exporter community plugin](https://www.figma.com/community/plugin/1479197616943612145/prism-token-exporter-w3c-token-json) and click the bookmark icon)
1. Click "Download Tokens" and save

### Importing into rail-tech-ui

1. Unzip the `design-tokens.zip` file previously downloaded
1. Copy the contents above to `assets/figma-tokens/` (overwriting existing files)
1. Run `npm run process-tokens` to invoke `process-figma-tokens.ts`, which generates `variables.*.css` stylesheets in `assets/css/` and `assets/js/tokens.ts` (legacy)
1. Update `assets/css/theme.css` when theme mappings change. (If legacy consumers, i.e using Tailwind 3.4, must be supported then also update `src/tailwind.config.ts`). Preserve utility names and use the variables generated in `variables.*.css`.

When rail-tech-ui builds (`build.ts`) it copies CSS files to `dist/css` which makes styling available for consumer applications to use.

**Note**: Running `npm run process-tokens` may result in warnings complaining that "filtered out token references were found". These are generally safe to ignore.

### Important about `npm link`

If running a local copy within glides or orbit using `npm link`, make sure to ALSO run:

```sh
npm link ../glides/node_modules/react ../glides/node_modules/react-dom
```

within `rail-tech-ui` to ensure that they're using the same react. Otherwise, the ladder will error out on load!

This assumes that `rail-tech-ui` and `glides` share a parent directory. If developing against orbit, change `glides` to `orbit`.
