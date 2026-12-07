const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

// Run the actual TypeScript modules without adding a test framework dependency.
function load(file, overrides = {}) {
  const module = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  new Function('require', 'module', 'exports', source)(name => overrides[name] || require(name), module, module.exports);
  return module.exports;
}
const filters = load('src/lib/catalog-filters.ts');
const navigation = load('src/lib/auth-navigation.ts');

test('language aliases, All, explicit episode language, and secondary languages', () => {
  for (const [value, expected] of [['ALL','ALL'],['Tout','ALL'],['','ALL'],['Français','fr'],['fr-FR','fr'],['English','en'],['Bamanakan','bm'],['Bamanankan','bm']]) {
    assert.equal(filters.normalizeLanguage(value), expected);
  }
  assert.equal(filters.matchesLanguage({languageCode:'en',podcast:{primaryLanguageCode:'fr'}}, 'fr'), false);
  assert.equal(filters.matchesLanguage({language:{code:'bm'}}, 'Bamanakan'), true);
  assert.equal(filters.matchesLanguage({primaryLanguageCode:'fr',secondaryLanguages:[{languageCode:'en'}]}, 'en'), true);
  assert.equal(filters.matchesLanguage({}, 'ALL'), true);
  assert.equal(filters.matchesCategory({podcast:{categories:[{category:{slug:'culture'}}]}}, 'culture'), true);
  assert.equal(filters.matchesCategory({categories:[{category:{slug:'sport'}}]}, 'culture'), false);
});

test('pending action survives navigation, waits for auth/data, resumes exactly once, and cancels cleanly', async () => {
  const memory = new Map();
  global.sessionStorage = {getItem:key=>memory.get(key)||null, setItem:(key,value)=>memory.set(key,value), removeItem:key=>memory.delete(key)};
  global.window = { location:{pathname:'/explore',search:'?lang=fr&category=culture',hash:'#episodes'},scrollY:0, scrollTo:()=>{} };
  const scroller = { scrollTop:720,firstElementChild:null };
  global.document = {querySelector:()=>scroller};
  global.requestAnimationFrame = callback=>callback();
  const {useAuthPromptStore: store, readPendingAction} = load('src/store/authPromptStore.ts', {'@/lib/auth-navigation':navigation});
  let auth = {isAuthenticated:false,isLoading:false};
  let effects = [];
  const {useAuthActions} = load('src/hooks/useAuthActions.ts', {
    react:{useEffect:fn=>effects.push(fn),useRef:value=>({current:value})},
    'next/navigation':{usePathname:()=>window.location.pathname,useSearchParams:()=>new URLSearchParams(window.location.search)},
    '@/store/authStore':{useAuthStore:selector=>selector(auth)},
    '@/store/authPromptStore':{useAuthPromptStore:Object.assign(selector=>selector(store.getState()), {getState:store.getState})},
  });
  let calls = [];
  const render = (ready=true) => {
    effects=[];
    useAuthActions('explore', {like:id=>calls.push(id)}, ready);
    effects.forEach(fn=>fn());
  };
  store.getState().request('explore','like',['episode-42'],'aimer cet épisode');
  assert.equal(readPendingAction().scrollTop,720);
  assert.equal(readPendingAction().returnUrl,'/explore?lang=fr&category=culture#episodes');
  render(); assert.deepEqual(calls,[]);
  store.setState({open:false,pending:null}); store.getState().hydrate();
  auth.isAuthenticated=true;
  window.location.pathname='/login'; render(); assert.deepEqual(calls,[]);
  window.location.pathname='/explore'; render(false); assert.deepEqual(calls,[]);
  scroller.scrollTop=0;
  render(); effects.forEach(fn=>fn()); await Promise.resolve(); await Promise.resolve();
  assert.deepEqual(calls,['episode-42']);
  assert.equal(scroller.scrollTop,720);
  assert.equal(readPendingAction(),null);
  render(); await Promise.resolve(); assert.equal(calls.length,1);
  store.getState().request('explore','like',['cancelled'],'aimer'); store.getState().dismiss();
  assert.equal(store.getState().pending,null); assert.equal(readPendingAction(),null);
  memory.set('bko_pending_action',JSON.stringify({scope:'explore',action:'like',args:[],message:'aimer',returnUrl:'//outside.test',scrollTop:0,createdAt:Date.now()}));
  assert.equal(readPendingAction(),null);
  memory.set('bko_pending_action',JSON.stringify({scope:'explore',action:'like',args:[],message:'aimer',returnUrl:'/explore',scrollTop:0,createdAt:Date.now()-31*60*1000}));
  assert.equal(readPendingAction(),null);
});
