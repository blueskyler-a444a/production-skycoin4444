import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

const highSeverityRules = {
  "react-hooks/rules-of-hooks": "error",
  "react-hooks/exhaustive-deps": "off",
  "no-undef": "error",
  "no-unreachable": "error",
  "no-cond-assign": "error",
  "no-case-declarations": "error",
  "no-constant-condition": "error",
  "no-dupe-keys": "error",
  "no-duplicate-case": "error",
  "no-unsafe-finally": "error",
  "no-func-assign": "error",
  "no-import-assign": "error",
  "no-const-assign": "error",
  "no-class-assign": "error",
  "no-unused-vars": "off",
  "no-empty": ["error", { allowEmptyCatch: true }],
  "no-extra-boolean-cast": "off",
  "no-useless-escape": "off",
  "no-useless-assignment": "off",
  "preserve-caught-error": "off",
  "prefer-const": "off",
  "@typescript-eslint/no-unused-vars": "off",
  "@typescript-eslint/no-explicit-any": "off",
  "@typescript-eslint/no-require-imports": "off",
  "@typescript-eslint/ban-ts-comment": "off",
  "@typescript-eslint/no-empty-object-type": "off",
  "@typescript-eslint/no-unsafe-function-type": "off",
  "@typescript-eslint/no-unused-expressions": "off",
  "@typescript-eslint/no-namespace": "off",
};

export default tseslint.config(
  {
    ignores: [
      "dist/**",
      "node_modules/**",
      "drizzle/meta/**",
      "client/public/**",
      "server/generated/**",
      "**/*.min.js",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    linterOptions: {
      reportUnusedDisableDirectives: "off",
    },
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      "react-hooks": reactHooks,
    },
    rules: highSeverityRules,
  },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      "react-hooks": reactHooks,
    },
    rules: {
      ...highSeverityRules,
      // TypeScript already reports undefined identifiers.
      "no-undef": "off",
    },
  }
);
