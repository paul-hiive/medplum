---
name: medplum-package
description: 'Scaffold, review, or fix a Medplum monorepo package or module. Use when creating a new @medplum/* package, auditing an existing package for compliance, or fixing build/lint/test configuration. Triggers: new package, new module, create package, create module, scaffold package, scaffold module, audit package, package review, add package, build module.'
license: Apache-2.0
metadata:
  author: medplum
  version: "1.0"
---

# Medplum Package Standards

Create and maintain packages in the Medplum monorepo that comply with project conventions.

## When to Use

- Creating a new `@medplum/*` package from scratch
- Reviewing an existing package for standards compliance
- Fixing build, lint, or test configuration in a package
- Adding a new dependency to a package

## Procedure: Create a New Package

### 1. Gather Requirements

Determine the package name (lowercase kebab-case), description, and type:
- **Library** (e.g. `hl7`, `ccda`): Node.js library with CJS + ESM dual output
- **React library** (e.g. `react`, `dosespot-react`): Adds React/JSX support, Vite config
- **Server/CLI** (e.g. `server`, `cli`): May have different entry point conventions

### 2. Create the Directory

```bash
mkdir -p packages/<package-name>/src
```

### 3. Create All Required Files

Every package MUST have these files. Use the templates in [assets/](assets/) as the starting point.

| File | Template |
|------|----------|
| `package.json` | [assets/package.json.template](assets/package.json.template) |
| `tsconfig.json` | [assets/tsconfig.json.template](assets/tsconfig.json.template) |
| `api-extractor.json` | [assets/api-extractor.json.template](assets/api-extractor.json.template) |
| `jest.config.json` | [assets/jest.config.json.template](assets/jest.config.json.template) |
| `esbuild.mjs` | [assets/esbuild.mjs.template](assets/esbuild.mjs.template) |
| `babel.config.json` | [assets/babel.config.json.template](assets/babel.config.json.template) |
| `tsdoc.json` | [assets/tsdoc.json.template](assets/tsdoc.json.template) |
| `README.md` | [assets/README.md.template](assets/README.md.template) |
| `src/index.ts` | [assets/index.ts.template](assets/index.ts.template) |

Replace all `{{PACKAGE_NAME}}` and `{{DESCRIPTION}}` placeholders in templates with actual values.

### 4. Apply Configuration Rules

Read and follow ALL rules in [references/conventions.md](references/conventions.md). Key points:

- **Version**: Must match the root `package.json` version (currently `5.1.0`)
- **Dependencies**: Use exact versions only (no `^` or `~`), except `peerDependencies`
- **Naming**: Package name format is `@medplum/<package-name>`
- **Dual output**: Every package ships both CJS (`dist/cjs/`) and ESM (`dist/esm/`)
- **Scripts**: Must include `build`, `clean`, `lint`, `lint:fix`, `test`, `api-extractor`
- **License**: Apache-2.0
- **Node engines**: `^22.18.0 || >=24.2.0`

### 5. Validate

Run all commands from the **project root** (never from inside a package directory):

```bash
npm i --strict-peer-deps --prefer-dedupe
npm run build --workspace=@medplum/<package-name>
npm run lint --workspace=@medplum/<package-name>
npm test --workspace=@medplum/<package-name>
npm run sort-package-json
```

## Procedure: Audit an Existing Package

### 1. Check Required Files

Verify all nine files from the table above exist. Flag any missing files.

### 2. Validate package.json

Check against [references/conventions.md](references/conventions.md):
- [ ] `name` follows `@medplum/<name>` format
- [ ] `version` matches root package.json
- [ ] `license` is `Apache-2.0`
- [ ] `type` is `module`
- [ ] `sideEffects` is `false`
- [ ] `exports` has both `import` and `require` entries with `types` and `default`
- [ ] `main` points to `dist/cjs/index.cjs`
- [ ] `module` points to `dist/esm/index.mjs`
- [ ] `files` includes `["dist/cjs", "dist/esm"]`
- [ ] All scripts present: `build`, `clean`, `lint`, `lint:fix`, `test`, `api-extractor`
- [ ] Dependencies use exact versions (no ranges)
- [ ] `engines.node` is `^22.18.0 || >=24.2.0`
- [ ] `@medplum/core` dependency version matches root version

### 3. Validate tsconfig.json

- [ ] Extends `../../tsconfig.json`
- [ ] `outDir` is `dist/types`
- [ ] `emitDeclarationOnly` is `true`
- [ ] `include` covers `src/**/*.ts`

### 4. Validate Build Output

- [ ] `esbuild.mjs` produces both CJS and ESM bundles
- [ ] External dependencies are listed in the `external` array
- [ ] `api-extractor.json` extends `../../api-extractor.json`

### 5. Report Findings

List each non-compliant item with:
- The file and field that is wrong
- The current (incorrect) value
- The expected (correct) value

## Examples

### Input: Create a new package

> "Create a new medplum package called wound-care"

Expected output: A complete `packages/wound-care/` directory with all nine required files, `@medplum/wound-care` naming, version `5.1.0`, and passing build/lint/test.

### Input: Audit an existing package

> "Audit the hl7 package"

Expected output: A checklist report showing pass/fail for each convention, with specific fixes for any failures.

## Edge Cases

- **React packages** need additional files: `tsconfig.build.json` and `vite.config.ts`. Reference existing packages like `packages/react/` or `packages/dosespot-react/` for the pattern.
- **Packages with no runtime dependencies** other than `@medplum/core`: The `external` array in `esbuild.mjs` still must list `@medplum/core`.
- **Version drift**: Always read the *current* version from root `package.json` rather than hardcoding — the monorepo version changes with each release.
- **Adding dependencies**: Never run `npm install` from inside a package directory. Edit the package.json manually, then run `npm i --strict-peer-deps --prefer-dedupe` from the project root.
