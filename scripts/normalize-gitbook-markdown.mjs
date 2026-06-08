/**
 * Normalize docs markdown for GitBook Git Sync parser compatibility.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..', 'docs');

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name === '.gitbook') continue;
      walk(p, files);
    } else if (name.endsWith('.md')) files.push(p);
  }
  return files;
}

function normalize(content) {
  let c = content;

  // Empty table header column
  c = c.replace(/^\| \| /gm, '| Icono | ');
  c = c.replace(/^\| \| Section /gm, '| Icon | Section ');

  // HTML center blocks -> inline markdown images
  c = c.replace(/<p align="center">\s*/gi, '');
  c = c.replace(/<\/p>\s*/gi, '\n');

  // Raw img tags -> markdown images
  c = c.replace(/<img src="([^"]+)"[^>]*alt="([^"]*)"[^>]*>/gi, '![$2]($1)');
  c = c.replace(/<img src="([^"]+)"[^>]*>/gi, '![]($1)');

  // HTML tables (simple strip to avoid parse errors)
  c = c.replace(/<table>\s*/gi, '');
  c = c.replace(/<\/table>\s*/gi, '\n');
  c = c.replace(/<tr>\s*/gi, '');
  c = c.replace(/<\/tr>\s*/gi, '\n');
  c = c.replace(/<td[^>]*>/gi, '');
  c = c.replace(/<\/td>\s*/gi, ' · ');
  c = c.replace(/<br\s*\/?>/gi, '\n');

  // Multi-image figures -> separate blocks
  c = c.replace(
    /<figure>([\s\S]*?)<\/figure>/gi,
    (_, inner) => {
      const cap = inner.match(/<figcaption>([\s\S]*?)<\/figcaption>/i);
      const imgs = [...inner.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)];
      if (!imgs.length) return inner;
      const lines = imgs.map((m) => `![${m[1]}](${m[2]})`);
      if (cap) lines.push('', cap[1].trim());
      return lines.join('\n\n');
    }
  );

  // Table cells with HTML img left -> already converted above

  // Cross-space relative links
  c = c.replace(
    /\[docs\/en\/\]\(\.\.\/en\/README\.md\)/g,
    '[Cripto Machine Manual (EN)](https://criptomachine.gitbook.io/criptomachine-docs/cripto-machine-manual-en)'
  );
  c = c.replace(
    /\[Español \(Spanish\)\]\(\.\.\/README\.md\)/g,
    '[Manual en español](https://criptomachine.gitbook.io/criptomachine-docs/)'
  );

  return c.replace(/\n{4,}/g, '\n\n\n');
}

for (const file of walk(ROOT)) {
  const before = readFileSync(file, 'utf8');
  const after = normalize(before);
  if (after !== before) {
    writeFileSync(file, after);
    console.log('normalized:', file.replace(ROOT + '\\', '').replace(ROOT + '/', ''));
  }
}

console.log('Done.');
