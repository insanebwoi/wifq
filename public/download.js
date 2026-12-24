// Language choice (the same setting as the app), and the main button for the device in hand. The page works without it, in Malayalam.
const root = document.documentElement, speak = (l) => { root.lang = l; root.dataset.lang = l; };
try { if (localStorage.getItem('lang') === 'en') speak('en'); } catch {}
addEventListener('DOMContentLoaded', () => {
  document.getElementById('lang').addEventListener('click', () => { const l = root.dataset.lang === 'en' ? 'ml' : 'en'; speak(l); try { localStorage.setItem('lang', l); } catch {} });
  const ua = navigator.userAgent, touchMac = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1; // an iPad says it is a Mac
  const mine = /Android/.test(ua) ? 'android' : /iPhone|iPad|iPod/.test(ua) || touchMac ? 'ios' : /Macintosh/.test(ua) ? 'mac' : null, row = mine && document.getElementById(mine);
  if (!row) return;
  row.classList.add('mine'); row.parentElement.prepend(row);
  if (!row.dataset.link) return;
  const best = document.getElementById('best'), name = row.querySelector('h2').textContent;
  const other = document.getElementById('other'); other.href = '/'; other.innerHTML = best.innerHTML;
  best.href = row.dataset.link; if (mine !== 'ios') best.download = '';
  best.querySelector('[lang=ml]').textContent = `${name} ആപ്പ് ഡൗൺലോഡ്`; best.querySelector('[lang=en]').textContent = `Download for ${name}`;
});
