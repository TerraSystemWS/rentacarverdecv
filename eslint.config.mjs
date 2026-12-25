import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  // Código gerado e bibliotecas prontas: não é nosso para corrigir
  { ignores: [".next/**", "node_modules/**", "public/**", "next-env.d.ts", "html/**"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // As fotos já saem da API em WebP e no tamanho certo (ver lib/utils/media.ts)
      "@next/next/no-img-element": "off",
    },
  },
  {
    // Os CSS do modelo têm de entrar por <link>, nesta ordem
    files: ["app/(front)/layout.tsx"],
    rules: { "@next/next/no-css-tags": "off" },
  },
];

export default eslintConfig;
