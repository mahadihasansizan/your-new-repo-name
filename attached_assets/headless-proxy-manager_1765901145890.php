PS D:\test\next-app\Website\ecommerce> npm run build

> next-app@0.0.0 build
> next build

 ⚠ Warning: Next.js inferred your workspace root, but it may not be correct.
 We detected multiple lockfiles and selected the directory of D:\test\next-app\package-lock.json as the root directory.
 To silence this warning, set `turbopack.root` in your Next.js config, or consider removing one of the lockfiles if it's not needed.
   See https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopack#root-directory for more information.
 Detected additional lockfiles:
   * D:\test\next-app\Website\ecommerce\package-lock.json

   ▲ Next.js 16.0.10 (Turbopack)
   - Environments: .env

   Creating an optimized production build ...
 ✓ Compiled successfully in 8.3s
   Running TypeScript  ..Failed to compile.

./src/ssr/loaders.ts:79:28
Type error: Cannot find name 'getCategories'. Did you mean 'categories'?

  77 |   const sortBy = search.get('orderby') || 'date';
  78 |
> 79 |   const categories = await getCategories();
     |                            ^
  80 |   const categoryMatch = categories.find((c) => c.slug === categorySlug);
  81 |
  82 |   const sortOptions = (() => {
Next.js build worker exited with code: 1 and signal: null
PS D:\test\next-app\Website\ecommerce>