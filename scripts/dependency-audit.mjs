import { readFileSync } from 'node:fs';

export function auditDependencyMetadata(packageText, lockText) {
  const failures = [];
  let pkg;
  try {
    pkg = JSON.parse(packageText);
  } catch {
    return ['package.json is not valid JSON'];
  }

  if (!/^pnpm@10\.4\.1(?:\+|$)/.test(pkg.packageManager ?? '')) {
    failures.push('packageManager must pin pnpm@10.4.1');
  }
  if (!/^lockfileVersion: ['"]?9\.0['"]?$/m.test(lockText)) {
    failures.push('pnpm-lock.yaml must use lockfileVersion 9.0');
  }

  const importer = lockText.match(/^ {2}\.:\n([\s\S]*?)(?=^packages:)/m)?.[1] ?? '';
  for (const [section, deps] of Object.entries({
    dependencies: pkg.dependencies ?? {},
    devDependencies: pkg.devDependencies ?? {},
    optionalDependencies: pkg.optionalDependencies ?? {},
  })) {
    for (const [name, declaredRange] of Object.entries(deps)) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const entry = new RegExp(`^      (?:'${escaped}'|"${escaped}"|${escaped}):\\n        specifier: ([^\\n]+)`, 'm');
      const match = importer.match(entry);
      if (!match) {
        failures.push(`${section}.${name} is missing from pnpm-lock.yaml importer`);
      } else if (match[1].trim() !== String(declaredRange)) {
        failures.push(`${section}.${name} range mismatch: package.json declares ${declaredRange}, lockfile records ${match[1].trim()}`);
      }
    }
  }
  return failures;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  let packageText;
  let lockText;
  try {
    packageText = readFileSync('package.json', 'utf8');
    lockText = readFileSync('pnpm-lock.yaml', 'utf8');
  } catch (error) {
    console.error(`Dependency audit could not read required files: ${error.message}`);
    process.exit(1);
  }
  const failures = auditDependencyMetadata(packageText, lockText);
  if (failures.length) {
    console.error(`DEPENDENCY AUDIT BLOCKED (${failures.length} issue(s))`);
    for (const failure of failures) console.error(` - ${failure}`);
    process.exit(1);
  }
  console.log('Direct dependency metadata matches the pinned pnpm lockfile importer.');
}
