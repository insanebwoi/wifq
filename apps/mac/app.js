// Wifq for Mac: the Wifq website in its own window, plus what a page cannot do by itself (see public/theme.js).
// Written in JavaScript for Automation, which is part of macOS, so it builds without Xcode.
// It cannot call Objective-C blocks, so everything here uses only delegate methods that need none.
ObjC.import('Cocoa'); ObjC.import('WebKit');
const info = $.NSBundle.mainBundle, SITE = ObjC.unwrap(info.objectForInfoDictionaryKey('WifqURL')), saved = $.NSUserDefaults.standardUserDefaults;
const me = Application.currentApplication(); me.includeStandardAdditions = true;
let win, web, helper, failed = false;
const js = (s) => ObjC.unwrap(s), str = (s) => $(String(s)), tell = (code) => web.evaluateJavaScriptCompletionHandler(str(code), () => {});

// Our own screen when the site cannot be reached.
const OFFLINE = `<!doctype html><meta charset="utf-8"><meta name="color-scheme" content="light dark"><style>
body{margin:0;height:100vh;display:grid;place-content:center;justify-items:center;text-align:center;font:17px/1.5 -apple-system;background:light-dark(#fff,#07140f);color:light-dark(#0b2a20,#f2f8f4);-webkit-user-select:none;cursor:default}
svg{width:84px}h1{font:700 30px/1.2 ui-rounded,-apple-system;margin:22px 0 6px}p{margin:0 0 26px;color:light-dark(#4f665c,#a8bcb2)}
button{font:600 17px -apple-system;padding:13px 34px;border:0;border-radius:99px;background:light-dark(#007052,#5fe3b1);color:light-dark(#fff,#00291c)}</style>
<svg viewBox="28 52 200 152"><path fill="light-dark(#007052,#5fe3b1)" style="fill:light-dark(#007052,#5fe3b1)" d="M40 52H87A59 59 0 0 1 139.81 84.69A67 67 0 0 0 102 145V162A8 8 0 0 1 94 170H87A59 59 0 0 1 28 111V64A12 12 0 0 1 40 52Z"/><path style="fill:light-dark(#e0245e,#ff86a8)" d="M169 86H216A12 12 0 0 1 228 98V145A59 59 0 0 1 169 204H122A12 12 0 0 1 110 192V145A59 59 0 0 1 169 86Z"/></svg>
<h1>Wifq could not open</h1><p>Please check your internet and try again.</p><button onclick="webkit.messageHandlers.mac.postMessage('{&quot;do&quot;:&quot;retry&quot;}')">Try again</button>`;

// Runs in every page before it is drawn. It gives the page the same bridge the Android app has,
// sends links to other sites to the browser, and looks for news while the app is open.
const BRIDGE = `(()=>{const tell=(m)=>webkit.messageHandlers.mac.postMessage(typeof m==='string'?m:JSON.stringify(m));
if(location.origin!==${JSON.stringify(SITE)})return;
window.WifqAndroid={post:tell};
const css=new CSSStyleSheet();css.replaceSync('section:has(#lock){display:none}');document.adoptedStyleSheets=[css];
addEventListener('click',(e)=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a||a.hasAttribute('download')||a.origin===location.origin)return;e.preventDefault();e.stopPropagation();tell({do:'open',url:a.href});},true);
window.wifqNews=()=>fetch('/api/news').then((r)=>r.ok?r.json():null).then((r)=>{if(r)tell({do:'news',news:r.news??null})}).catch(()=>{});
})()`;

function load() { failed = false; web.loadRequest($.NSURLRequest.requestWithURLCachePolicyTimeoutInterval($.NSURL.URLWithString(str(SITE + '/')), 1, 20)); }
function offline(error) { if (failed || error && error.code === -999) return; failed = true; web.loadHTMLStringBaseURL(str(OFFLINE), $.NSURL.URLWithString('about:blank')); }
// No names, codes or results: someone else may be looking at the screen.
function note(text) { me.displayNotification(text, { withTitle: 'Wifq', soundName: 'Glass' }); }

const ACTIONS = {
  theme(m) { win.appearance = $.NSAppearance.appearanceNamed(m.dark ? $.NSAppearanceNameDarkAqua : $.NSAppearanceNameAqua); paint(m.dark); return {}; },
  failed() { offline(); return {}; },
  retry() { load(); return {}; },
  open(m) { if (/^(https:|mailto:|tel:)/.test(m.url)) $.NSWorkspace.sharedWorkspace.openURL($.NSURL.URLWithString(str(m.url))); return {}; },
  seen(m) { saved.setObjectForKey(str(JSON.stringify(m.ids ?? [])), 'seen'); saved.setBoolForKey(true, 'in'); return {}; },
  status() { return { alerts: !!saved.boolForKey('alerts'), lock: false, canLock: false }; },
  alerts(m) { saved.setBoolForKey(!!m.on, 'alerts'); if (m.on) note('Notifications are on. Keep Wifq open to get them.'); return { alerts: !!m.on }; },
  lock() { return { error: 'App lock is not in the Mac app. Your Mac’s own password protects it.' }; },
  save(m) {
    const box = $.NSSavePanel.savePanel; box.nameFieldStringValue = 'my-wifq-data.json';
    if (box.runModal !== 1) return { saved: false };
    return str(m.text ?? '').writeToURLAtomicallyEncodingError(box.URL, true, $.NSUTF8StringEncoding, null) ? { saved: true } : { error: 'The file could not be saved.' };
  },
  news(m) {
    if (!saved.boolForKey('alerts')) return {};
    if (!m.news) { if (saved.boolForKey('in')) { saved.setBoolForKey(false, 'in'); note('Open Wifq and sign in to keep getting notifications.'); } return {}; }
    const old = JSON.parse(js(saved.stringForKey('seen')) || '[]'), fresh = m.news.some((x) => !old.includes(x));
    saved.setObjectForKey(str(JSON.stringify(m.news)), 'seen');
    if (fresh) note('There is something new on your page.');
    return {};
  },
};
function paint(dark) { win.backgroundColor = $.NSColor.colorWithSRGBRedGreenBlueAlpha(...(dark ? [7, 20, 15] : [255, 255, 255]).map((n) => n / 255), 1); }

ObjC.registerSubclass({
  name: 'WifqHelper', superclass: 'NSObject', protocols: ['WKScriptMessageHandler', 'WKNavigationDelegate', 'NSWindowDelegate'],
  methods: {
    'userContentController:didReceiveScriptMessage:': { types: ['void', ['id', 'id']], implementation(_c, message) {
      try {
        const from = message.frameInfo.securityOrigin, port = Number(from.port), at = `${js(from.protocol)}://${js(from.host)}${port ? `:${port}` : ''}`, m = JSON.parse(js(message.body));
        if (!message.frameInfo.isMainFrame || (at !== SITE && m.do !== 'retry')) return;
        const reply = Object.hasOwn(ACTIONS, m.do) ? ACTIONS[m.do](m) : { error: 'Not known' };
        if (m.id) tell(`window.phoneReply(${Number(m.id)},${JSON.stringify(reply)})`);
      } catch (e) { console.log('Wifq: ' + e.message); }
    } },
    'webView:didFailProvisionalNavigation:withError:': { types: ['void', ['id', 'id', 'id']], implementation(_w, _n, error) { offline(error); } },
    'webView:didFailNavigation:withError:': { types: ['void', ['id', 'id', 'id']], implementation(_w, _n, error) { offline(error); } },
    'webViewWebContentProcessDidTerminate:': { types: ['void', ['id']], implementation() { load(); } },
    'windowShouldClose:': { types: ['bool', ['id']], implementation() { $.NSApp.hide(null); return false; } }, // stays open, so notifications still come
    'reload:': { types: ['void', ['id']], implementation() { failed ? load() : web.reload(null); } },
    'back:': { types: ['void', ['id']], implementation() { tell(`document.getElementById('prev')?.click()`); } },
  },
});

// The usual Mac menus. Without an Edit menu, copy and paste would not work.
function menus() {
  const bar = $.NSMenu.alloc.init, add = (title, items) => {
    const top = $.NSMenuItem.alloc.init, menu = $.NSMenu.alloc.initWithTitle(title);
    for (const i of items) {
      if (!i) { menu.addItem($.NSMenuItem.separatorItem); continue; }
      const [name, act, key, mine, mask] = i, item = menu.addItemWithTitleActionKeyEquivalent(name, act, key);
      if (mine) item.target = helper; if (mask) item.keyEquivalentModifierMask = mask;
    }
    top.submenu = menu; bar.addItem(top); return menu;
  };
  add('Wifq', [['About Wifq', 'orderFrontStandardAboutPanel:', ''], null, ['Hide Wifq', 'hide:', 'h'], ['Hide Others', 'hideOtherApplications:', 'h', false, 1 << 20 | 1 << 19], ['Show All', 'unhideAllApplications:', ''], null, ['Quit Wifq', 'terminate:', 'q']]);
  add('Edit', [['Undo', 'undo:', 'z'], ['Redo', 'redo:', 'Z'], null, ['Cut', 'cut:', 'x'], ['Copy', 'copy:', 'c'], ['Paste', 'paste:', 'v'], ['Select All', 'selectAll:', 'a']]);
  add('View', [['Back', 'back:', '[', true], ['Reload', 'reload:', 'r', true], null, ['Enter Full Screen', 'toggleFullScreen:', 'f', false, 1 << 20 | 1 << 18]]);
  $.NSApp.windowsMenu = add('Window', [['Close', 'performClose:', 'w'], ['Minimise', 'performMiniaturize:', 'm'], ['Zoom', 'performZoom:', '']]);
  $.NSApp.mainMenu = bar;
}

this.run = () => {
  helper = $.WifqHelper.alloc.init;
  $.NSApp.setActivationPolicy(0);
  const setup = $.WKWebViewConfiguration.alloc.init, page = setup.userContentController;
  page.addScriptMessageHandlerName(helper, 'mac');
  page.addUserScript($.WKUserScript.alloc.initWithSourceInjectionTimeForMainFrameOnly(str(BRIDGE), 0, true));
  win = $.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer($.NSMakeRect(0, 0, 1060, 780), 1 | 2 | 4 | 8, 2, false);
  win.title = 'Wifq'; win.titlebarAppearsTransparent = true; win.titleVisibility = 1; win.releasedWhenClosed = false; win.tabbingMode = 2;
  win.contentMinSize = $.NSMakeSize(390, 620); win.collectionBehavior = 1 << 7;
  web = $.WKWebView.alloc.initWithFrameConfiguration($.NSMakeRect(0, 0, 1060, 780), setup);
  web.autoresizingMask = 2 | 16; web.navigationDelegate = helper; web.setValueForKey(false, 'drawsBackground');
  win.contentView = web; win.delegate = helper;
  paint(js($.NSApp.effectiveAppearance.name).includes('Dark'));
  menus(); win.center; if (!win.setFrameUsingName('main')) win.center; win.setFrameAutosaveName('main');
  load(); win.makeKeyAndOrderFront(null); $.NSApp.activateIgnoringOtherApps(true);
};
this.reopen = () => { win.makeKeyAndOrderFront(null); };
// Every five minutes, also while the window is hidden.
this.idle = () => { try { if (web && !failed && saved.boolForKey('alerts')) tell('window.wifqNews&&window.wifqNews()'); } catch {} return 300; };
