const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function loadTs(file, overrides = {}) {
  const module = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  new Function('require', 'module', 'exports', source)(
    (name) => overrides[name] || require(name),
    module,
    module.exports
  );
  return module.exports;
}

const utils = loadTs('src/lib/utils.ts', {
  clsx: (...args) => args.filter(Boolean).join(' '),
  'tailwind-merge': { twMerge: (v) => v },
});

test('decodeHtmlEntities decodes named, numeric, hex and double-encoded entities', () => {
  assert.equal(utils.decodeHtmlEntities("L&apos;After Afrique"), "L'After Afrique");
  assert.equal(utils.decodeHtmlEntities("Les auditeurs de L&apos;After Afrique &amp; Co"), "Les auditeurs de L'After Afrique & Co");
  assert.equal(utils.decodeHtmlEntities("L&#39;heure du d&eacute;bat &quot;Mali&quot;"), 'L\'heure du débat "Mali"');
  assert.equal(utils.decodeHtmlEntities("L&#x27;Histoire &amp;apos;Orale"), "L'Histoire 'Orale");
});

test('formatDisplayTitle cleans glued pipe separators and decodes entities', () => {
  assert.equal(utils.formatDisplayTitle("Lesson 42|Sheikh Mohammad Jallow"), "Lesson 42 | Sheikh Mohammad Jallow");
  assert.equal(utils.formatDisplayTitle("6|Introductions: L&apos;essentiel"), "6 | Introductions: L'essentiel");
  assert.equal(utils.formatDisplayTitle("Déjà  propre  |  sans   excès"), "Déjà propre | sans excès");
});

test('normalizeHomeCopy unifies tutoiement on home headings and subtitles', () => {
  assert.equal(
    utils.normalizeHomeCopy("Du nouveau dans vos émissions"),
    "Du nouveau dans tes émissions"
  );
  assert.equal(
    utils.normalizeHomeCopy("Les derniers épisodes des podcasts que vous suivez"),
    "Les derniers épisodes des podcasts que tu suis"
  );
  assert.equal(
    utils.normalizeHomeCopy("Reprenez exactement là où vous vous êtes arrêté"),
    "Reprends exactement là où tu t'es arrêté"
  );
});
