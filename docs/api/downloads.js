const releasesURL = 'https://api.github.com/repos/rpratap2111/portfind/releases';
const binaryAsset = /^portfind_(?:windows|linux|darwin)_[\w.-]+\.(?:zip|tar\.gz)$/;
const cacheSeconds = 30 * 60;

let cached;
let pending;

async function countDownloads() {
  const signal = AbortSignal.timeout(8000);
  let total = 0;

  for (let page = 1; ; page += 1) {
    const response = await fetch(`${releasesURL}?per_page=100&page=${page}`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal,
    });
    if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}`);

    const releases = await response.json();
    for (const release of releases) {
      if (release.draft) continue;
      for (const asset of release.assets) {
        if (!binaryAsset.test(asset.name)) continue;
        if (!Number.isSafeInteger(asset.download_count) || asset.download_count < 0) {
          throw new Error('Invalid GitHub download count');
        }
        total += asset.download_count;
      }
    }

    if (!/;\s*rel="next"/.test(response.headers.get('link') ?? '')) return total;
  }
}

async function getDownloads() {
  if (cached?.expiresAt > Date.now()) return cached;
  pending ??= countDownloads()
    .then(total => {
      cached = { total, expiresAt: Date.now() + cacheSeconds * 1000 };
      return cached;
    })
    .finally(() => { pending = undefined; });
  return pending;
}

export default async function downloads(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  try {
    const { total, expiresAt } = await getDownloads();
    const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
    res.setHeader('Cache-Control', `public, max-age=0, s-maxage=${remaining}, stale-while-revalidate=1800, stale-if-error=86400`);
    res.end(JSON.stringify({ total }));
  } catch {
    res.statusCode = 503;
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'Download count unavailable' }));
  }
}
