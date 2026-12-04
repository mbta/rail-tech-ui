import { StyleDictionary } from "style-dictionary-utils";
import { isSource } from "style-dictionary-utils/filter/isSource.js";
import { format } from "prettier";

import type {
  ParserOptions,
  DesignTokens,
  TransformedToken,
} from "style-dictionary/types";

// heavily inspired by github.com/mbta/mbta_metro/blob/main/assets/process-figma-tokens.js
// logic modified for glorbit figma tokens

interface TokenValue {
  value?: number | string;
  unit?: string;
  [key: string]: any;
}

interface Token {
  $type?: string;
  $value?: string | number | TokenValue;
  path?: string[];
  name?: string;
  [key: string]: any;
}

interface FormatArgs {
  dictionary: {
    allTokens: Token[];
    [key: string]: any;
  };
  [key: string]: any;
}

const SRC_DIR = "./assets/figma-tokens";
const buildPath = "./assets/";

function isLeaf(token: Record<string, any>): boolean {
  return Object.keys(token).includes("$type");
}

function parseLeaf(token: Token): Token {
  const tokenValue = token.$value;
  if (
    typeof tokenValue === "object" &&
    tokenValue !== null &&
    "unit" in tokenValue
  ) {
    const { value, unit } = tokenValue as TokenValue;
    return {
      $type: token.$type,
      $value: `${value}${unit}`,
    };
  }
  return token;
}

function kebabCase(str: string): string {
  return str
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .toLowerCase();
}

function normalizeComponentKeys(
  dict: Record<string, any>,
): Record<string, any> {
  return Object.entries(dict).reduce<Record<string, any>>(
    (acc, [key, value]) => {
      const normalizedKey = kebabCase(key);
      acc[normalizedKey] = isLeaf(value)
        ? value
        : normalizeComponentKeys(value);
      return acc;
    },
    {},
  );
}

function traverseTree(
  dict: Record<string, any>,
  theme: "light" | "dark" | null = null,
): Record<string, any> {
  const output: Record<string, any> = {};
  const themeSuffix = theme === "light" || theme === "dark" ? `-${theme}` : "";

  for (const key in dict) {
    if (key === "spacing") {
      const spacingVals = dict[key];
      output[key] = {};
      for (const spacingKey in spacingVals) {
        const val = spacingVals[spacingKey];
        if (val.$type === "number") {
          output[key][spacingKey] = {
            $value: `${val.$value}px`,
            $type: "dimension",
          };
        } else if (val.$value?.unit === "px") {
          output[key][spacingKey] = `${val.$value.value}px`;
        } else {
          output[key][spacingKey] = val;
        }
      }
    } else {
      const val = dict[key];
      if (isLeaf(val)) {
        output[`${key}${themeSuffix}`] = parseLeaf(val);
      } else {
        output[key] = traverseTree(val, theme);
      }
    }
  }
  return output;
}

StyleDictionary.registerParser({
  name: "custom-parser",
  pattern: /\.json$/,
  parser: ({ filePath, contents }: ParserOptions): DesignTokens => {
    try {
      // Design uses native tailwind colors for component theming so they are present in
      // the Figma export. Translate uses of native colors with instructions to use
      // theme() so that we retain the ability to modify opacity and also avoid breaking
      // other functionality by clashing with native tailwind colors.
      const modifiedContents = contents
        // {tailwind-colors.blue.300.20%} -> theme('colors.blue.300 / 20%')
        .replace(
          /\{tailwind-colors\.([a-z]+\.[0-9]+)\.(\d+%)\}/g,
          "theme('colors.$1 / $2')",
        )
        // {tailwind-colors.blue.300} -> theme('colors.blue.300')
        .replace(
          /\{tailwind-colors\.([a-z]+\.[0-9]+)\}/g,
          "theme('colors.$1')",
        );

      const theme =
        filePath && filePath.includes("Light Mode")
          ? "light"
          : filePath && filePath.includes("Dark Mode")
            ? "dark"
            : null;
      const isComponentStyles =
        filePath !== undefined &&
        (filePath.includes("Components Light Mode.json") ||
          filePath.includes("Components Dark Mode.json"));

      const parsed = JSON.parse(modifiedContents);
      const normalizedParsed = isComponentStyles
        ? normalizeComponentKeys(parsed)
        : parsed;
      return traverseTree(normalizedParsed, theme) as DesignTokens;
    } catch (error) {
      console.log(error);
      return {} as DesignTokens;
    }
  },
});

// transforms hex values of exported figma variables into r g b channels to allow
// tailwind opacity modifications
StyleDictionary.registerTransform({
  type: "value",
  name: "color/rgb-channels",
  transitive: true,
  filter: (token: Token) => token.$type === "color",
  transform: (token: Token) => {
    // only target "#{6 digits}" hex strings i.e ignore colors with additional alpha channel already
    if (
      typeof token.$value === "string" &&
      token.$value.startsWith("#") &&
      token.$value.length === 7
    ) {
      const hexParseResult = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(
        token.$value,
      );
      if (hexParseResult === null) {
        return token.$value;
      }
      const [, rHex, gHex, bHex] = hexParseResult;
      const r = parseInt(rHex, 16);
      const g = parseInt(gHex, 16);
      const b = parseInt(bHex, 16);
      return `${r} ${g} ${b}`;
    }
    return token.$value;
  },
});

StyleDictionary.registerTransform({
  type: "value",
  name: "typography/font-size",
  transitive: true,
  filter: (token: Token) => token.$type === "typography",
  transform: (token: Token) => {
    const tokenValue = token.$value as Record<string, any>;
    const fontSize = tokenValue?.fontSize;

    return `${fontSize.value / 16}rem`;
  },
});

// Define a filter to omit hover-specific color tokens.
//
// This is because design has defined hover states in Figma that specify opacity changes for
// pre-existing colors. We prefer to implement these by applying those same opacity changes,
// and do not want them instead to be exported as new colors.
//
// Note also that StyleDictionary provides a way for us to register the function as a named
// filter, so that it can be referenced by name in the file-specific configs below. But since
// some files already use the `isSource` filter, and since the named filter API doesn't allow us
// to combine multiple filters, it is easier to just pass in a function directly.
const isNotHoverColor = (token: TransformedToken): boolean => {
  const isHoverColor =
    token.$type === "color" &&
    token.path?.some(
      (key: string) =>
        key === "hover-light" || key === "hover-dark" || key === "hover",
    );
  return !isHoverColor;
};

const baseConfig = {
  parsers: ["custom-parser"],
  source: [`${SRC_DIR}/Base Mode 1.json`, `${SRC_DIR}/Text Styles.json`],
  platforms: {
    base: {
      transformGroup: "web",
      transforms: [
        "time/seconds",
        "dimension/pixelToRem",
        "color/rgb-channels",
        "typography/font-size",
      ],
      outputUnit: "rem",
      buildPath,
      files: [
        {
          destination: "css/variables.base.css",
          format: "css/variables",
          options: { outputReferences: true },
          filter: isNotHoverColor,
        },
      ],
      options: {
        basePxFontSize: 16,
      },
    },
  },
};

const opsConfig = {
  parsers: ["custom-parser"],
  source: [`${SRC_DIR}/Ops Mode 1.json`],
  platforms: {
    base: {
      transformGroup: "web",
      transforms: [
        "time/seconds",
        "dimension/pixelToRem",
        "color/rgb-channels",
      ],
      outputUnit: "rem",
      buildPath,
      files: [
        {
          destination: "css/variables.ops.css",
          format: "css/variables",
          options: { outputReferences: true },
          filter: isNotHoverColor,
        },
      ],
      options: {
        basePxFontSize: 16,
      },
    },
  },
};

const themeConfigs = ["Light", "Dark"].map((theme) => ({
  parsers: ["custom-parser"],
  source: [
    `${SRC_DIR}/Semantic ${theme} Mode.json`,
    `${SRC_DIR}/Components ${theme} Mode.json`,
  ],
  include: [`${SRC_DIR}/Base Mode 1.json`, `${SRC_DIR}/Ops Mode 1.json`],
  platforms: {
    css: {
      transformGroup: "web",
      transforms: ["color/rgb-channels"],
      buildPath,
      files: [
        {
          destination: `css/variables.${theme.toLowerCase()}.css`,
          format: "css/variables",
          filter: (token: TransformedToken) =>
            isSource(token) && isNotHoverColor(token),
          options: {
            outputReferences: true,
          },
        },
      ],
    },
  },
}));

const tailwindConfig = {
  parsers: ["custom-parser"],
  source: [
    `${SRC_DIR}/Base Mode 1.json`,
    `${SRC_DIR}/Ops Mode 1.json`,
    `${SRC_DIR}/Semantic Dark Mode.json`,
    `${SRC_DIR}/Semantic Light Mode.json`,
    `${SRC_DIR}/Components Light Mode.json`,
    `${SRC_DIR}/Components Dark Mode.json`,
    `${SRC_DIR}/Text Styles.json`,
  ],
  platforms: {
    tw: {
      transforms: [
        "attribute/cti",
        "name/kebab",
        "color/rgb-channels",
        "typography/font-size",
      ],
      buildPath,
      files: [
        {
          destination: "js/tokens.ts",
          format: "typescript/tailwind",
          options: {
            outputReferences: true,
          },
          filter: isNotHoverColor,
        },
        {
          destination: "css/theme.colors.css",
          format: "css/tailwind-colors",
          filter: isNotHoverColor,
        },
      ],
    },
  },
};

const capitalize = (str: string): string => {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
};

const camelCase = (str: string): string => {
  return str
    .split(/[\s-_\+]+/g)
    .map((part, index) => (index === 0 ? part : capitalize(part)))
    .join("");
};

function themeColorName(path: string[]): string {
  const [root, ...rest] = path.map((part) => part.toLowerCase());
  if (root === "custom-colors") return rest.join("-");
  if (root === "light-rail" && rest.length >= 2) {
    // For light-rail theme, if the first part of the name repeats the branch, remove it.
    // i.e in Ops Mode 1.json, a token with path light-rail/b/b-branch becomes light-rail/b/branch.
    const [branch, ...name] = rest;
    if (name[0].startsWith(`${branch}-`)) {
      name[0] = name[0].slice(branch.length + 1);
    }
    return [root, branch, ...name].join("-");
  }
  if (root === "orbit") {
    if (rest[0] === "orangeline") rest[0] = "orange-line";
    if (rest[0] === "blueline") rest[0] = "blue-line";
    return ["heavy-rail", ...rest].join("-");
  }
  if (root === "environment" && rest[0]?.startsWith("env-")) {
    rest[0] = rest[0].slice(4);
  }
  if (root === "input-field") return ["inputField", ...rest].join("-");
  if (root.startsWith("tps-bg-")) {
    return [root.replace("tps-bg-", "tps-background-"), ...rest].join("-");
  }
  return [root, ...rest].join("-");
}

function generateThemeColors(tokens: Token[]): string[] {
  const colors = new Map<string, string>();
  for (const token of tokens) {
    const path = token.path;
    // look specifically for color tokens, exclude native tailwind colors that are only used
    // in Figma to accurately represent colors available when using Tailwind CSS.
    if (token.$type !== "color" || !path || path[0] === "tailwind-colors") {
      continue;
    }
    const name = themeColorName(path);
    const variable = `--${path.map((part) => part.toLowerCase()).join("-")}`;
    const reference = `var(${variable})`;
    const value =
      typeof token.$value === "string" &&
      /^\d{1,3}\s\d{1,3}\s\d{1,3}$/.test(token.$value)
        ? `rgb(${reference})`
        : reference;
    if (colors.has(name)) {
      throw new Error(`Duplicate Tailwind color name: ${name}`);
    }
    colors.set(name, value);
  }
  return Array.from(colors, ([name, value]) => `  --color-${name}: ${value};`);
}

StyleDictionary.registerFormat({
  name: "css/tailwind-colors",
  format: ({ dictionary }: FormatArgs) =>
    format(
      `/**\n * Do not edit directly, this file was auto-generated.\n */\n\n@theme inline {\n${generateThemeColors(dictionary.allTokens).join("\n")}\n}\n`,
      { parser: "css" },
    ),
});

// Register a custom format to output tokens as a TypeScript module
StyleDictionary.registerFormat({
  name: "typescript/tailwind",
  format: function ({ dictionary }: FormatArgs) {
    const buildNestedObject = (tokens: Token[]) => {
      const result: Record<string, any> = {};

      tokens.forEach((token) => {
        const path = token.path || [];
        const $value = token.$value;
        let current = result;

        path.forEach((part: string, index: number) => {
          const partName = index === 0 ? camelCase(part) : part;
          if (index === path.length - 1) {
            const varName = `--${path.map((p: string) => p.toLowerCase()).join("-")}`;
            const isRgbChannels =
              typeof $value === "string" &&
              /^\d{1,3}\s\d{1,3}\s\d{1,3}$/.test($value);

            if (isRgbChannels) {
              // allows opacity modification like "bg-alt-blue-700/25"
              current[partName] = `rgb(var(${varName}) / <alpha-value>)`;
            } else {
              // must be alpha-modified already like glides-mustard-sheer
              current[partName] = `var(${varName})`;
            }
          } else {
            current[partName] = current[partName] || {};
            current = current[partName];
          }
        });
      });
      return result;
    };

    const tokens = buildNestedObject(dictionary.allTokens);

    return `/**\n* Do not edit directly, this file was auto-generated.\n*/\n\nexport default ${JSON.stringify(tokens, null, 2)};`;
  },
});

const buildTokens = async () => {
  const allConfigs = [baseConfig, opsConfig, ...themeConfigs, tailwindConfig];

  for (const config of allConfigs) {
    // Cast to 'any' when passing to SD to bypass internal configuration validation
    const sd = new StyleDictionary(config as any, { verbosity: "verbose" });
    await sd.cleanAllPlatforms();
    await sd.buildAllPlatforms();
  }

  console.log("\nBuild completed!");
};

await buildTokens();
