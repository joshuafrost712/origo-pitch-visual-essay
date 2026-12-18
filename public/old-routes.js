// Origo site W-03 Part B (D4): old hash links (origohub.org/#/story) land on the new pages.
// Loaded first in Home's <head> as a file, because the content security policy allows script-src
// 'self' and no inline script. It does nothing without a hash, and an unknown hash stays on Home.
// A detail hash (#/recommendations/<id>) maps by its first segment. The route list is the old app's
// full TABS at bc23193 (tag legacy-essay); tools/check-old-routes.mjs holds this map to it.
(function () {
  var MAP = {
    story: 'story/',
    work: 'how-it-works/',
    engine: 'under-the-hood/',
    quality: 'under-the-hood/',
    road: 'roadmap/',
    recommendations: 'endorsements/',
    together: 'contact/',
    about: 'story/'
  }
  var first = location.hash.replace(/^#\/?/, '').split('/')[0]
  if (!first || !Object.prototype.hasOwnProperty.call(MAP, first)) return
  var base = new URL('.', document.currentScript.src).pathname
  location.replace(base + MAP[first])
})()
