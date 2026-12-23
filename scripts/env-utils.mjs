/**
 * Parse the configuration subset used by this repository's .env files.
 * Supports blank lines, comments, optional `export`, quoted values, and
 * unquoted inline comments. It intentionally does not expand variables.
 */
export function parseEnvText(contents) {
  const values = {};
  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const match = line.match(/^(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (!match) continue;

    const [, key, rawValue] = match;
    let value = rawValue.trim();
    const quote = value[0];
    if (quote === '"' || quote === "'" || quote === '`') {
      const closing = value.lastIndexOf(quote);
      if (closing > 0) value = value.slice(1, closing);
      else value = value.slice(1);
    } else {
      value = value.replace(/\s+#.*$/, '').trim();
    }
    values[key] = value;
  }
  return values;
}

export function isPlaceholder(value) {
  return /^(?:change-this|replace-with|your_|todo|example)(?:[-_]|$)/i.test(String(value ?? '').trim());
}

export function isValidHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidMysqlUrl(value) {
  try {
    const url = new URL(value);
    if (!['mysql:', 'mysql2:'].includes(url.protocol)) return false;
    let password;
    try {
      password = decodeURIComponent(url.password);
    } catch {
      return false;
    }
    return Boolean(password) && !/(?:change-this|replace-with|password|example)/i.test(password);
  } catch {
    return false;
  }
}
