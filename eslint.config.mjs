import globals from "globals";
export default [
  {
    files: ["**/*.js", "**/*.mjs"],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node, Tempo: "readonly", Highlight: "readonly" },
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": "error",
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      "no-constant-condition": ["error", { checkLoops: false }],
      "no-eval": "error",
    },
  },
  { files: ["tests/*.mjs"], rules: { "no-eval": ["error", { allowIndirect: true }] } },
];
