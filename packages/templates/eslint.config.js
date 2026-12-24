import { config } from "@mongkolka/eslint-config/base.js";

/**
 * The apps lint with the Next and React rules; this package does not have those plugins. Its comments that switch one
 * of them off would still be errors ("rule not found"), so the names are declared here and check nothing.
 */
const checksNothing = { create: () => ({}) };

export default [
  ...config,
  {
    linterOptions: { reportUnusedDisableDirectives: "off" },
    plugins: {
      "@next/next": { rules: { "no-img-element": checksNothing } },
      "react-hooks": { rules: { "exhaustive-deps": checksNothing } },
    },
  },
];
