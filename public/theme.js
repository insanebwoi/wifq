// Runs before the page is drawn, so a saved choice never flashes the other theme.
try { const t = localStorage.getItem('theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch {}
// Malayalam if they chose it, or if their phone is in Malayalam and they chose nothing.
try { if ((localStorage.getItem('lang') ?? navigator.language.slice(0, 2)) === 'ml') document.documentElement.lang = 'ml'; } catch {}

// Inside the phone apps (apps/), window.phone(message) asks the app to do something a page cannot:
// notifications, app lock, saving a file. In a browser it is not there.
{
  const ios = window.webkit?.messageHandlers?.wifq, android = window.WifqAndroid, open = new Map();
  if (ios) window.phone = (m) => ios.postMessage(m);
  else if (android) {
    let n = 0;
    window.phoneReply = (id, r) => { open.get(id)?.(r); open.delete(id); };
    window.phone = (m) => new Promise((done) => { open.set(++n, done); android.post(JSON.stringify({ ...m, id: n })); });
  }
  if (window.phone) {
    // The app colours the strip behind the clock to match the page.
    const night = matchMedia('(prefers-color-scheme: dark)'), tell = () => { const t = document.documentElement.dataset.theme; window.phone({ do: 'theme', dark: t ? t === 'dark' : night.matches }); };
    tell(); night.addEventListener('change', tell); new MutationObserver(tell).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  }
}
