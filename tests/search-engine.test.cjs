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

const filters = loadTs('src/lib/catalog-filters.ts');
const utils = loadTs('src/lib/utils.ts', {
  clsx: (...args) => args.filter(Boolean).join(' '),
  'tailwind-merge': { twMerge: (v) => v },
});
const search = loadTs('src/lib/search-utils.ts', {
  './catalog-filters': filters,
  './utils': utils,
});

const sampleCatalog = {
  podcasts: [
    {
      id: 'p1',
      slug: 'business-expertiz',
      name: 'Business Expertiz',
      description: 'Conseils pratiques pour les entrepreneurs au Mali',
      primaryLanguageCode: 'fr',
      categories: [{ category: { id: 'c1', slug: 'business', name: 'Business & Économie' } }],
      _count: { episodes: 42 },
    },
    {
      id: 'p2',
      slug: 'lafter-afrique',
      name: 'L&apos;After Afrique',
      description: 'Débats culturels et société à Bamako',
      primaryLanguageCode: 'fr',
      categories: [{ category: { id: 'c2', slug: 'culture', name: 'Culture & Société' } }],
      _count: { episodes: 18 },
    },
    {
      id: 'p3',
      slug: 'bamako-tech-talk',
      name: 'Bamako Tech Talk',
      description: 'Innovation, startups and digital economy in West Africa',
      primaryLanguageCode: 'en',
      categories: [{ category: { id: 'c3', slug: 'tech', name: 'Tech & Innovation' } }],
      _count: { episodes: 12 },
    },
  ],
  episodes: [
    {
      id: 'e1',
      slug: 'lancer-son-business-a-bamako',
      title: 'Comment lancer son business à Bamako',
      durationSeconds: 2100,
      languageCode: 'fr',
      podcast: { id: 'p1', slug: 'business-expertiz', name: 'Business Expertiz' },
    },
    {
      id: 'e2',
      slug: 'economie-numerique-mali',
      title: 'L’économie numérique au cœur de la croissance',
      durationSeconds: 1500,
      languageCode: 'fr',
      podcast: { id: 'p1', slug: 'business-expertiz', name: 'Business Expertiz' },
    },
    {
      id: 'e3',
      slug: 'building-startups-in-bamako',
      title: 'Building resilient business startups in Bamako',
      durationSeconds: 1800,
      languageCode: 'en',
      podcast: { id: 'p3', slug: 'bamako-tech-talk', name: 'Bamako Tech Talk' },
    },
  ],
  topics: [
    { id: 'c1', slug: 'business', name: 'Business & Économie', kind: 'category' },
    { id: 'c2', slug: 'culture', name: 'Culture & Société', kind: 'category' },
    { id: 't1', slug: 'entrepreneuriat', name: 'Entrepreneuriat', kind: 'topic' },
    { id: 't2', slug: 'religion', name: 'Religion', kind: 'topic' },
  ],
};

test('accent, case, HTML entities, and typo-tolerant search across podcasts, episodes, and topics', () => {
  // Accent & case tolerance: "eco" matches "Économie"
  const eco = search.buildGroupedSearchResults('eco', { localCatalog: sampleCatalog, language: 'ALL' });
  assert.ok(eco.topics.some((t) => t.slug === 'business'), 'eco should match Business & Économie topic');
  assert.ok(eco.episodes.some((e) => e.id === 'e2'), 'eco should match L’économie numérique episode');

  // Accented query "éco" matches too
  const ecoAccented = search.buildGroupedSearchResults('éco', { localCatalog: sampleCatalog, language: 'ALL' });
  assert.ok(ecoAccented.episodes.some((e) => e.id === 'e2'));

  // Typo tolerance: "busines", "busienss", "bamko", "entreprenariat"
  const typo1 = search.buildGroupedSearchResults('busines', { localCatalog: sampleCatalog, language: 'ALL' });
  assert.equal(typo1.podcasts[0].slug, 'business-expertiz');
  assert.ok(typo1.episodes.length >= 2);
  assert.ok(typo1.topics.some((t) => t.slug === 'business'));

  const typoTransposition = search.buildGroupedSearchResults('busienss', { localCatalog: sampleCatalog, language: 'ALL' });
  assert.equal(typoTransposition.podcasts[0].slug, 'business-expertiz');

  const typoCity = search.buildGroupedSearchResults('bamko', { localCatalog: sampleCatalog, language: 'ALL' });
  assert.ok(typoCity.podcasts.some((p) => p.slug === 'bamako-tech-talk'));
  assert.ok(typoCity.episodes.some((e) => e.id === 'e1'));

  const typoTopic = search.buildGroupedSearchResults('entreprenariat', { localCatalog: sampleCatalog, language: 'ALL' });
  assert.ok(typoTopic.topics.some((t) => t.slug === 'entrepreneuriat'));

  // HTML entity normalization: "after" matches "L&apos;After Afrique"
  const htmlEntity = search.buildGroupedSearchResults("l'after", { localCatalog: sampleCatalog, language: 'ALL' });
  assert.equal(htmlEntity.podcasts[0].slug, 'lafter-afrique');
});

test('Q02 fix: Business + Tous/Tout/ALL never drops results or emits lang=ALL', () => {
  assert.equal(search.buildExploreSearchUrl({ query: 'Business', lang: 'ALL' }), '/explore?q=Business');
  assert.equal(search.buildExploreSearchUrl({ query: 'Business', lang: 'Tous' }), '/explore?q=Business');
  assert.equal(search.buildExploreSearchUrl({ query: 'Business', lang: 'Tout' }), '/explore?q=Business');
  assert.equal(search.buildExploreSearchUrl({ query: 'Business', lang: 'fr' }), '/explore?q=Business&lang=fr');
  assert.equal(
    search.buildExploreSearchUrl({ query: 'Business', baseParams: 'lang=ALL&view=podcasts' }),
    '/explore?view=podcasts&q=Business'
  );

  const resAll = search.buildGroupedSearchResults('Business', { localCatalog: sampleCatalog, language: 'ALL' });
  const resTous = search.buildGroupedSearchResults('Business', { localCatalog: sampleCatalog, language: 'Tous' });
  const resEmpty = search.buildGroupedSearchResults('Business', { localCatalog: sampleCatalog, language: '' });
  const resEn = search.buildGroupedSearchResults('Business', { localCatalog: sampleCatalog, language: 'en' });

  assert.deepEqual(
    resAll.episodes.map((e) => e.id),
    resEmpty.episodes.map((e) => e.id)
  );
  assert.deepEqual(
    resTous.episodes.map((e) => e.id),
    resEmpty.episodes.map((e) => e.id)
  );
  assert.ok(resAll.episodes.length >= 2, 'Business + ALL must include FR and EN episodes');
  assert.deepEqual(
    resEn.episodes.map((e) => e.id),
    ['e3'],
    'Language filter en should narrow to English results only'
  );
});
