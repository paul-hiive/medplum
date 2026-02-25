# Medplum Package Conventions

This document defines the standards all `@medplum/*` packages must follow.

## Monorepo Structure

- All packages live in `packages/` under the repository root
- The root `package.json` uses NPM workspaces: `"workspaces": ["packages/*", "examples/*"]`
- Turborepo (`turbo.json`) orchestrates build, test, and lint tasks
- Current monorepo version: **5.1.0** (check root `package.json` for latest)

## Package Naming

- NPM scope: `@medplum/`
- Package directory: `packages/<package-name>/`
- Use lowercase kebab-case: `wound-care`, `health-gorilla-core`

## Required Files Checklist

```
packages/<name>/
├── README.md
├── api-extractor.json      # extends ../../api-extractor.json
├── babel.config.json       # presets: @babel/preset-env + @babel/preset-typescript
├── esbuild.mjs             # dual CJS/ESM build
├── jest.config.json         # jest test runner config
├── package.json            # package metadata
├── tsdoc.json              # extends ../../tsdoc.json
├── tsconfig.json           # extends ../../tsconfig.json
└── src/
    ├── index.ts            # main entry, re-exports public API
    ├── *.ts                # source files
    └── *.test.ts           # colocated test files
```

React packages additionally need:
- `tsconfig.build.json` (for JSX compilation)
- `vite.config.ts` (for React-specific build/test)

## package.json Rules

### Identity
- `name`: `@medplum/<package-name>`
- `version`: Must match root `package.json` version exactly
- `license`: `Apache-2.0`
- `author`: `Medplum <hello@medplum.com>`

### Module System
- `type`: `module`
- `sideEffects`: `false`
- `exports`: Must define both `import` and `require` with `types` and `default`
  ```json
  {
    "import": { "types": "./dist/esm/index.d.ts", "default": "./dist/esm/index.mjs" },
    "require": { "types": "./dist/cjs/index.d.ts", "default": "./dist/cjs/index.cjs" }
  }
  ```
- `main`: `dist/cjs/index.cjs`
- `module`: `dist/esm/index.mjs`
- `types`: `dist/cjs/index.d.ts`
- `files`: `["dist/cjs", "dist/esm"]`

### Scripts (all required)
| Script | Command |
|--------|---------|
| `api-extractor` | `api-extractor run --local && shx cp dist/types.d.ts dist/cjs/index.d.ts && shx cp dist/types.d.ts dist/esm/index.d.ts` |
| `build` | `npm run clean && tsc && node esbuild.mjs && npm run api-extractor` |
| `clean` | `rimraf dist` |
| `lint` | `eslint .` |
| `lint:fix` | `eslint . --fix` |
| `test` | `jest` |

### Dependencies
- Use **exact versions only** (e.g. `"1.2.3"`, NOT `"^1.2.3"`)
- Exception: `peerDependencies` may use ranges (e.g. `"^17.0.2 || ^18.0.0"`)
- `@medplum/core` dependency version must match the monorepo version
- `@medplum/fhirtypes` goes in `devDependencies`
- All runtime dependencies must also be listed in `esbuild.mjs` `external` array

### Engine
- `engines.node`: `^22.18.0 || >=24.2.0`

## TypeScript Configuration

- Extends `../../tsconfig.json` (root strict config)
- `module`: `esnext`
- `outDir`: `dist/types`
- `emitDeclarationOnly`: `true`
- `include`: `["src/**/*.ts"]`
- Root tsconfig enforces: strict mode, no unused locals, no implicit returns, isolated modules

## Build System

### esbuild.mjs
- Entry point: `./src/index.ts`
- Platform: `node`
- Target: `es2021`
- Produces two outputs:
  - CJS: `./dist/cjs/index.cjs` (with `{"type": "commonjs"}` package.json)
  - ESM: `./dist/esm/index.mjs` (with `{"type": "module"}` package.json)
- All `dependencies` from package.json must be in the `external` array
- Minification and sourcemaps enabled

### API Extractor
- `api-extractor.json` extends `../../api-extractor.json`
- Rolls up `.d.ts` files into a single `dist/types.d.ts`
- Copies to both `dist/cjs/index.d.ts` and `dist/esm/index.d.ts`

## Testing

- Test framework: Jest
- Tests colocated with source: `src/*.test.ts`
- Environment: `jsdom`
- Transform: `babel-jest`
- Test timeout: 120000ms
- Coverage reporters: `json`, `text`

## Source Files

- SPDX license header on every `.ts` file:
  ```typescript
  // SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
  // SPDX-License-Identifier: Apache-2.0
  ```
- `src/index.ts` must export the public API
- Tests use `.test.ts` suffix

## Command Rules

- **Always run npm commands from the project root**, never from inside a package directory
- Use `npm ci` for clean installs
- Use `npm i --strict-peer-deps --prefer-dedupe` when adding dependencies
- Never use `--force` or `--legacy-peer-deps`
- Run `npm run sort-package-json` after modifying any package.json
