// After a deploy: tell IndexNow search engines (Bing, Yandex, ...; Bing feeds ChatGPT and Copilot search)
// which pages the site has, so new listings and guides get crawled within hours.
// Usage: node scripts/indexnow-ping.js [--dry]
// shortcut: sends the whole sitemap each run (~50 URLs, every 6 h); send only changed URLs if the site grows past a few thousand.
const SITE = "https://buyselltradesxm.com";
const KEY = "a6700768e77b4be1575f4f79a5b46422"; // public by design: the same value is served at /<key>.txt

function urlsFrom(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()).filter((u) => u.startsWith(SITE + "/"));
}

if (require.main === module) (async () => {
  const xml = await (await fetch(`${SITE}/sitemap.xml?indexnow=${Date.now()}`)).text();
  const urlList = urlsFrom(xml).slice(0, 10000); // IndexNow limit per request
  if (!urlList.length) throw new Error("no URLs found in the sitemap");
  const body = { host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList };
  if (process.argv.includes("--dry")) return console.log(`dry run: ${urlList.length} URLs, first ${urlList[0]}`);
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body: JSON.stringify(body)
  });
  console.log(`IndexNow: ${urlList.length} URLs, HTTP ${res.status}`);
  if (res.status >= 400) process.exit(1);
})();

module.exports = { urlsFrom };
