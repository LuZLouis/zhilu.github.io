/* Our Atlas 的云端：登录、足迹表、照片存储（Supabase）。
   下面的地址和 publishable key 按设计就是公开的；真正的门锁是登录口令 + 数据库的行级权限。 */
(() => {
  const BASE = 'https://fcjcixzqlpvswjdbyiqn.supabase.co'
  const KEY = 'sb_publishable_cAzpr2N0nROmGl_N6zjtTg_YJ56Eh4L'
  const EMAIL = 'atlas@lu-zhi.com'
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
  const write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch {} }
  let sess = read('atlas-session', null), urls = read('atlas-urls', {}), refreshing

  async function auth(grant, body) {
    const r = await fetch(BASE + '/auth/v1/token?grant_type=' + grant, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw Object.assign(Error(j.error_description || j.msg || 'auth'), { status: r.status })
    sess = { a: j.access_token, r: j.refresh_token, x: Date.now() + j.expires_in * 1000 }; write('atlas-session', sess)
  }
  function forget() { sess = null; urls = {}; write('atlas-session'); write('atlas-urls'); write('atlas-cache') }
  async function token() {
    if (!sess) throw Object.assign(Error('locked'), { status: 401 })
    if (Date.now() > sess.x - 60000) {
      refreshing = refreshing || auth('refresh_token', { refresh_token: sess.r })
        .catch(e => { if (e.status >= 400 && e.status < 500) forget(); throw e })
        .finally(() => { refreshing = null })
      await refreshing
    }
    return sess.a
  }
  async function call(path, opt = {}) {
    const t = await token()
    const r = await fetch(BASE + path, { method: opt.method, headers: { apikey: KEY, Authorization: 'Bearer ' + t, ...(opt.json ? { 'Content-Type': 'application/json' } : {}), ...opt.headers }, body: opt.json ? JSON.stringify(opt.json) : opt.body })
    if (r.status === 401) forget()
    if (!r.ok) throw Object.assign(Error((await r.text()).slice(0, 200)), { status: r.status })
    return r.status === 204 ? null : r.json().catch(() => null)
  }
  const local = row => ({ id: row.id, r: [row.name, row.cc, row.region, row.lon, row.lat, row.en || ''], day: row.day || '', note: row.note || '', manual: !!row.manual, wish: !!row.wish, photos: Array.isArray(row.photos) ? row.photos : [] })
  const remote = t => ({ name: t.r[0], cc: t.r[1], region: t.r[2] || '', lon: t.r[3], lat: t.r[4], en: t.r[5] || '', day: t.day || '', note: t.note || '', manual: !!t.manual, wish: !!t.wish, photos: t.photos || [] })
  const back = { Prefer: 'return=representation' }

  window.Cloud = {
    get open() { return !!sess },
    unlock: password => auth('password', { email: EMAIL, password }),
    lock() { const t = sess?.a; forget(); if (t) fetch(BASE + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + t } }).catch(() => {}) },
    async list() { return (await call('/rest/v1/trips?select=*&order=created_at.desc')).map(local) },
    async add(t) { return local((await call('/rest/v1/trips', { method: 'POST', json: remote(t), headers: back }))[0]) },
    async update(id, t) { return local((await call('/rest/v1/trips?id=eq.' + id, { method: 'PATCH', json: { ...remote(t), updated_at: new Date().toISOString() }, headers: back }))[0]) },
    remove: id => call('/rest/v1/trips?id=eq.' + id, { method: 'DELETE' }),
    upload: (path, blob) => call('/storage/v1/object/photos/' + path, { method: 'POST', body: blob, headers: { 'Content-Type': blob.type, 'x-upsert': 'true', 'cache-control': 'max-age=31536000' } }),
    erase: paths => paths.length ? call('/storage/v1/object/photos', { method: 'DELETE', json: { prefixes: paths } }) : null,
    // 私有照片要带签名的地址才能显示；一周有效，缓存起来让浏览器能复用图片缓存
    async sign(paths) {
      const now = Date.now(), need = [...new Set(paths)].filter(p => !(urls[p] && urls[p][1] > now + 864e5))
      for (let i = 0; i < need.length; i += 200) {
        const got = await call('/storage/v1/object/sign/photos', { method: 'POST', json: { expiresIn: 604800, paths: need.slice(i, i + 200) } })
        for (const g of got || []) if (g.signedURL) urls[g.path] = [BASE + '/storage/v1' + g.signedURL, now + 6048e5]
      }
      for (const p in urls) if (urls[p][1] < now) delete urls[p]
      write('atlas-urls', urls)
    },
    url: p => urls[p]?.[0] || ''
  }
})()
