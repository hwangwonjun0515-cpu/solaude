import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Next.js 공식 설정 (node_modules/next/dist/docs/app/api-reference/config/eslint.md)
// core-web-vitals: Next.js·React·React Hooks 규칙, typescript: TypeScript 규칙 (명시적 any 금지 등)
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // 빌드 결과물과 Next.js가 자동으로 만드는 파일만 제외 (소스 파일은 제외하지 않음)
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
