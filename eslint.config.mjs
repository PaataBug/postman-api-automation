import globals from "globals";
export default [
  {
    ignores: [
      "reports/**",
      "playwright-report/**",
      "test-results/**",
      ".lab/**",
      "evidence/**",
    ],
  },
  {
    files: ["**/*.{mjs,cjs}"],
    languageOptions: { globals: globals.node },
    rules: {
      "no-undef": "error",
      "no-unused-vars": "error",
      "no-empty": "error",
      "no-unreachable": "error",
      "no-constant-condition": "error",
    },
  },
];
