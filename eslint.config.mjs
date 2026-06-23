import coreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const config = [
  ...coreWebVitals,
  ...nextTypescript,
  {
    ignores: [
      ".next/**",
      ".next-build/**",
      "node_modules/**",
      ".npm-cache/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "public/sw.js"
    ]
  }
];

export default config;
