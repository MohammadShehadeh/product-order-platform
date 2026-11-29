import { nextJsConfig } from "@package/eslint-config/next-js";

/** @type {import("eslint").Linter.Config[]} */
export default [
  ...nextJsConfig,
  {
    rules: { curly: ["error", "multi-line", "consistent"] },
  },
];
