// CSS handling: token-file copy, @font-face extraction, and the final
// styles.css writer (the styles entry point - an @import list, never inlined CSS).
// Storybook-only fallbacks live in css-fallback.mjs.

import { cpSync, existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { ls } from './common.mjs';

const URL_PARTS = /(url\(\s*['"]?)([^'")\s](?:[^'")]*[^'")\s])?)(['"]?\s*\))/gi;
const PLAIN_FONT = /\.(?:woff2?|ttf|otf)$/i; // no "?v=2" or "#x" after the extension
const NEEDS_NO_FILE = /^(?:https?|data):/i;
const HAS_INLINE = /url\(\s*['"]?data:/i;
const NEEDS_A_FILE = /url\((?!\s*['"]?(?:https?|data):)/i;
// Each font is read whole. This is far above what one uploaded file may be.
const FONT_MAX_BYTES = 64 * 1024 * 1024;
const familyOf = (face) => face.match(/font-family\s*:\s*['"]?([^;'"\n}]+)['"]?/)?.[1]?.trim().toLowerCase();
const squash = (family) => family.replace(/[\s_-]/g, '');
const isFont = (bytes) => /^(?:wOF[F2]|OTTO|true|\0\x01\0\0)/.test(bytes.toString('latin1', 0, 4));
const usersOf = (shipped, name) => shipped.files.filter((f) => f.name.toLowerCase() === name.toLowerCase());
const covers = (a, b) => a.cut === b?.cut && a.light <= b.light && b.heavy <= a.heavy;
// Same length as css, so that an index into one is an index into the other.
const blankComments = (css) => css.replace(/\\[^]|url\([^'")]*\)|"[^"\\\n]*(?:\\[^][^"\\\n]*)*"|'[^'\\\n]*(?:\\[^][^'\\\n]*)*'|\/\*[\s\S]*?\*\//gi,
  (c) => (c.startsWith('/*') ? ' '.repeat(c.length) : c));

// Parse @font-face blocks from `cssPath` -> resolve url() paths relative to
// `srcDir` -> copy .woff2/.woff/.ttf/.otf to fonts/ -> return rewritten rules.
// `roots` bounds the resolved path so a `url(../../etc/passwd)` can't escape -
// one or more directories the font file may legitimately be under.
// `shipped` is shared by all calls of one build and filled in for rewriteBundleFontFaces.
// After the last call, shipped.dead holds the returned rules to leave out of fonts.css.
// `isExtra` marks a cfg.extraFonts sheet. Those are read before the package's sheets.
export function extractFonts(cssPath, srcDir, { fontsOut, roots, shipped = { files: [], faces: new Map(), rules: [] }, isExtra = false }) {
  // Bounds and targets are REALPATHED (a font-named symlink inside the
  // workspace pointing outside must not smuggle an arbitrary file into the
  // uploadable fonts/ - same containment rule as cfg.extraFonts), and the
  // check is relative()-based, not a startsWith prefix: case-insensitive on
  // win32 where a pnpm junction can realpath to canonical D:\ while a
  // symlink-free root keeps user-typed d:\ (failure direction of the prefix
  // form is false-rejection - legit brand fonts silently skipped).
  const realOf = (p) => { try { return realpathSync(p); } catch { return null; } };
  const rootsReal = (Array.isArray(roots) ? roots : [roots]).map((r) => realOf(resolve(r)) ?? resolve(r));
  const insideRoots = (p) => rootsReal.some((root) => {
    const rel = relative(root, p);
    return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel);
  });
  if (!existsSync(cssPath)) return [];
  const css = blankComments(readFileSync(cssPath, 'utf8'));
  const extras = [...shipped.faces.values()].filter((f) => f.isExtra);
  // A url left as it is still loads if it names a font file that extraFonts lists directly.
  const loads = (f) => f.hasFont || f.urls.some((u) => !/^[\\/]/.test(u) && PLAIN_FONT.test(u) &&
    existsSync(join(fontsOut, u)) && !usersOf(shipped, basename(u)).length);
  const rules = [];
  for (const m of css.matchAll(/@font-face\s*\{([^}]+)\}/g)) {
    const body = m[1];
    const family = familyOf(body);
    if (!family) continue;
    const described = body.replace(URL_PARTS, '').toLowerCase();
    const [weight, ...rest] = ['font-weight', 'font-style', 'font-(?:stretch|width)', 'unicode-range'].map((d) =>
      ([...described.matchAll(d + '\\s*:([^;]*)')].at(-1)?.[1] ?? '').trim().replace(/\s+/g, ' ').replace(/, /g, ',').replace(/^(?:normal|100%)$/, ''));
    const [light, heavy = light] = (weight.replace(/^bold$/, '700') || '400').split(' ').map(Number);
    const span = { family, cut: rest.join(';'), light, heavy };
    const face = JSON.stringify(span);
    if (!shipped.faces.has(m[0])) shipped.faces.set(m[0], { ...span, face, names: new Map(), urls: [...body.matchAll(URL_PARTS)].map((u) => u[2]).filter((u) => !/^data:/i.test(u)) });
    const seen = shipped.faces.get(m[0]);
    const hasPlain = seen.urls.some((u) => PLAIN_FONT.test(u));
    const isInline = HAS_INLINE.test(body);
    // Of two rules for one face a browser takes the last and the artifact's layout the first, so one
    // must win in both: extraFonts' over a "?v=2" file, else the package's, by staying in the bundle.
    const twins = seen.isExtra ? [] : extras.filter((f) => f.face === face);
    if (!isExtra && twins.length) {
      seen.hasTwin = true;
      seen.twinLoads = twins.some(loads);
      seen.isReplaced = !hasPlain && !isInline && NEEDS_A_FILE.test(body) && seen.twinLoads;
      if (seen.isReplaced) continue;
    }
    let hasCopy = false;
    const rewritten = body.replace(URL_PARTS, (whole, open, u, close) => {
      if (seen.names.has(u)) { hasCopy = true; return `${open}./${seen.names.get(u)}${close}`; }
      const isPlain = PLAIN_FONT.test(u);
      const path = isPlain ? u : u.match(/^([^?#]+\.(?:woff2?|ttf|otf))[?#]/i)?.[1];
      // On Windows "//host/x" is a network share, and looking it up sends credentials.
      if (!path || NEEDS_NO_FILE.test(u) || /^[\\/]{2}/.test(u)) return whole;
      const src = resolve(srcDir, path);
      const real = realOf(src);
      if (!real || !insideRoots(real) || statSync(real).size > FONT_MAX_BYTES) return whole;
      const bytes = readFileSync(real);
      if (!isPlain && !isFont(bytes)) return whole;
      const ext = extname(src);
      mkdirSync(fontsOut, { recursive: true });
      // fonts/ is flat, so a second font of one name takes a number. It replaces a first that is no
      // font (a Git LFS pointer, say), and yields to an extraFonts file that covers the same face.
      let name, yields = false, isBare = false;
      for (let n = 1; ; n++) {
        name = basename(src, ext) + (n > 1 ? `-${n}` : '') + ext;
        let held;
        try { held = readFileSync(join(fontsOut, name)); } catch { break; }
        if (!isFont(held)) break;
        const users = usersOf(shipped, name);
        isBare = !users.length;
        if (held.equals(bytes)) break;
        if (isExtra) {
          if (!isBare && users.every((f) => f.cssPath !== cssPath && f.family === family && covers(span, f))) break;
        } else {
          yields = isBare || users.some((f) => f.isExtra && (!isFont(bytes) || (f.family === family && covers(f, span))));
          if (yields) break;
        }
        isBare = false;
      }
      if (!yields) cpSync(real, join(fontsOut, name));
      // A file that extraFonts lists directly belongs to no face, so any face may take it by name.
      if (!isBare) shipped.files.push({ ...span, name, cssPath, isExtra });
      seen.names.set(u, name);
      hasCopy = true;
      seen.hasFont ||= isFont(bytes);
      return `${open}./${name}${close}`;
    });
    seen.hasFont ||= isInline;
    // A plain url with no file is returned for validate to report. A "?v=2" url with no file is
    // not: inlineFontFacesFromStorybook would skip its family.
    if (!hasPlain && !hasCopy && !(isExtra && isInline)) continue;
    seen.isListed ||= hasCopy || isInline || !NEEDS_A_FILE.test(body);
    seen.isExtra ||= isExtra;
    rules.push(`@font-face{${rewritten}}`);
    shipped.rules.push({ seen, hasCopy, rule: rules.at(-1) });
  }
  // A rule with no file would take its weight away from the family's fonts that do load.
  const loading = new Set([...shipped.faces.values()].filter(loads).map((f) => f.family));
  shipped.dead = new Set(shipped.rules.filter(({ seen, hasCopy, rule }) => !hasCopy && loading.has(seen.family) &&
    !/local\(|url\(\s*['"]?(?:https?:|data:|\/\/)/i.test(rule) && (seen.twinLoads || !loads({ urls: seen.urls }))).map((r) => r.rule));
  // The artifact's layout writes an inline face after the listed files, where it would win over the package's.
  const own = new Set([...shipped.faces.values()].filter((f) => !f.isExtra && f.hasFont).map((f) => f.face));
  for (const r of shipped.rules) if (r.seen.isExtra && !r.hasCopy && own.has(r.seen.face)) shipped.dead.add(r.rule);
  for (const r of shipped.rules) if (r.hasCopy) shipped.dead.delete(r.rule);
  return rules;
}

// Copy a tokens package's shipped CSS verbatim into OUT/tokens/. tokensGlob
// supports a single trailing `**` segment for deep recursion.
export function copyTokens({ tokensPkg, tokensGlob, nodeModules, out }) {
  const tokenFiles = [];
  if (!tokensPkg) return tokenFiles;
  const tdir = join(nodeModules, tokensPkg);
  const tjson = JSON.parse(readFileSync(join(tdir, 'package.json'), 'utf8'));
  if (tokensGlob) {
    const parts = tokensGlob.split('/');
    const pat = parts.pop();
    const rx = new RegExp('^' + pat.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$');
    const deep = parts.includes('**');
    const base = join(tdir, ...parts.filter((p) => p !== '**'));
    (function collect(d, rel = '') {
      if (!existsSync(d)) return;
      for (const e of ls(d, { withFileTypes: true })) {
        const r = rel ? `${rel}/${e.name}` : e.name;
        if (e.isDirectory() && deep) collect(join(d, e.name), r);
        else if (e.isFile() && rx.test(e.name)) {
          // Preserve subdir structure so @import './sub/x.css' inside a
          // copied file keeps resolving.
          mkdirSync(dirname(join(out, 'tokens', r)), { recursive: true });
          cpSync(join(d, e.name), join(out, 'tokens', r));
          tokenFiles.push(r);
        }
      }
    })(base);
  } else {
    for (const sub of ['dist/css', 'css', 'dist', '.']) {
      const d = join(tdir, sub);
      if (!existsSync(d)) continue;
      for (const f of ls(d)) {
        if (f.endsWith('.css')) {
          cpSync(join(d, f), join(out, 'tokens', f));
          tokenFiles.push(f);
        }
      }
      if (tokenFiles.length) break;
    }
  }
  console.error(`  tokens: ${tokenFiles.length} files from ${tokensPkg}@${tjson.version}`);
  return tokenFiles;
}

// _ds_bundle.css loads after fonts/fonts.css, and the package's font paths don't exist in the
// build: a face that stays must name a file in fonts/, or need none.
export function rewriteBundleFontFaces({ out, bundleCss, shipped = { files: [], faces: new Map() } }) {
  const p = bundleCss ?? join(out, '_ds_bundle.css');
  let css;
  try { css = readFileSync(p, 'utf8'); } catch { return; }
  if (!/@font-face/i.test(css)) return;
  const faces = [...blankComments(css).matchAll(/@font-face\s*\{[^}]*\}/gi)];
  const declared = new Map();
  for (const block of new Set(faces.map((m) => m[0]))) {
    const face = shipped.faces.get(block)?.face;
    declared.set(face, (declared.get(face) ?? 0) + 1);
  }
  const stayed = new Set();
  let dropped = 0, moved = 0, rewrote = 0;
  const rewrite = (block) => {
    const seen = shipped.faces.get(block);
    const family = familyOf(block);
    // A face declared twice stays: fonts.css lacks the @media or @supports that picks between them.
    // So does one after a face of its family that stayed, since the last one declared wins.
    if (seen?.isReplaced || (seen?.isListed && !seen.hasTwin && declared.get(seen.face) === 1 && !stayed.has(family))) { moved++; return ''; }
    let found = 0;
    const b = block.replace(URL_PARTS, (whole, open, u, close) => {
      if (NEEDS_NO_FILE.test(u)) return whole;
      let name = seen?.names.get(u);
      if (!name) {
        name = basename(u.split(/[?#]/)[0]);
        if (!name || seen?.twinLoads || !existsSync(join(out, 'fonts', name))) return whole;
        // By name, a face takes only a file used for its weight, style and range. A family with no
        // file also takes one from extraFonts under a longer name ("Inter Variable" for "Inter").
        const users = usersOf(shipped, name);
        const hasOwn = shipped.files.some((f) => f.family === family);
        if (users.length && !users.some((f) => covers(f, seen) && (f.family === family || (f.isExtra && !hasOwn && squash(f.family).startsWith(squash(family)))))) return whole;
      }
      found++;
      return `${open}./fonts/${name}${close}`;
    });
    rewrote += found;
    if (found || HAS_INLINE.test(block) || !NEEDS_A_FILE.test(block)) { stayed.add(family); return b; }
    dropped++;
    return '';
  };
  let next = '', from = 0;
  for (const m of faces) {
    next += css.slice(from, m.index) + rewrite(m[0]);
    from = m.index + m[0].length;
  }
  next += css.slice(from);
  // package-validate reads @ds-font-face-moved.
  if (moved) next += '\n/* @ds-font-face-moved: fonts/fonts.css */\n';
  if (dropped) next += '\n/* @ds-font-face-dropped: unresolvable src */\n';
  if (next !== css) writeFileSync(p, next);
  if (rewrote || dropped) {
    console.error(`  _ds_bundle.css fonts: ${rewrote} url(s) rewritten to fonts/${dropped ? `, ${dropped} dead @font-face block(s) dropped` : ''}`);
  }
}

// styles.css - the styles entry point. The claude.ai/design app's
// contract: rendered designs consume ONLY this file's transitive @import
// closure (plus the JS bundle) - `_ds_bundle.css` is not loaded by anything
// app-side, so component CSS left out of this closure never reaches a design
// built with the DS (the DS-pane cards link it directly, which masks the
// gap). Import it LAST, after tokens/fonts. Token pollution: the app's
// scope filter is a permissive heuristic - :root/theme containers, but also
// single lowercase class selectors (`.btn { --btn-pad: ... }`) and data-attr
// selectors register as token scopes - so public component vars from the
// bundle DO enter the token list. That's tolerable (they're real, usable
// vars) and the price of designs actually receiving component CSS.
export function writeStylesCss({ out, tokenFiles, bundleCss, fontRules, remoteImports }) {
  let hasBundleCss = false;
  try {
    // The CSS-in-JS placeholder (@ds-css-runtime) isn't real CSS - importing
    // it would also suppress the [CSS_RUNTIME] message below.
    const css = readFileSync(bundleCss ?? join(out, '_ds_bundle.css'), 'utf8');
    hasBundleCss = css.trim().length > 0 && !css.startsWith('/* @ds-css-runtime');
  } catch { /* absent */ }
  const styleImports = [
    ...tokenFiles.map((f) => `@import "./tokens/${f}";`),
    ...(fontRules.length ? ['@import "./fonts/fonts.css";'] : []),
    ...remoteImports.map((u) => `@import url("${u}");`),
    ...(hasBundleCss ? ['@import "./_ds_bundle.css";'] : []),
  ];
  if (styleImports.length) {
    writeFileSync(join(out, 'styles.css'), styleImports.join('\n') + '\n');
    console.error(`  styles.css: ${styleImports.length} @import(s)${hasBundleCss ? ' (incl. _ds_bundle.css \u2014 component styles ship to designs via this closure)' : ''}`);
    return;
  }
  writeFileSync(
    join(out, 'styles.css'),
    '/* @ds-styles: runtime \u2014 this design system injects its styles at runtime (CSS-in-JS); no static stylesheet to import. */\n',
  );
  console.error('[CSS_RUNTIME] no static CSS found (tokens/component/fonts/remote all empty) \u2014 wrote a self-styling styles.css. Expected for CSS-in-JS DSes; if this DS does ship a stylesheet, set cfg.cssEntry to it. If cfg.cssEntry is ALREADY set and renders verify, this line refers only to the scrape \u2014 do not chase it.');
}
