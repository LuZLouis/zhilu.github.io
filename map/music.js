/* 《山海》 — Our Atlas 的原创配乐。
   全部由 Web Audio 实时合成，不含任何音频文件或第三方素材。
   D 大调，66 BPM：前奏 → A → A′ → B → A′ → 间奏，循环。 */
(() => {
  const BPM = 66, BEAT = 60 / BPM
  const hz = m => 440 * 2 ** ((m - 69) / 12)

  // 和弦：[低音, 琶音音符…, 长音铺底]
  const CH = {
    D:    { bass: 38, arp: [50, 57, 62, 66, 69, 66, 62, 57], pad: [62, 66, 69, 76] },
    Dv:   { bass: 42, arp: [54, 57, 62, 66, 69, 66, 62, 57], pad: [62, 66, 69] },        // D/F#
    Bm:   { bass: 35, arp: [47, 54, 59, 62, 66, 62, 59, 54], pad: [59, 62, 66, 69] },
    G:    { bass: 43, arp: [43, 50, 55, 59, 62, 59, 55, 50], pad: [59, 62, 67, 66] },
    A:    { bass: 45, arp: [45, 52, 57, 61, 64, 61, 57, 52], pad: [57, 61, 64] },
    As:   { bass: 45, arp: [45, 52, 57, 62, 64, 62, 57, 52], pad: [57, 62, 64] },        // Asus4
    Em:   { bass: 40, arp: [40, 47, 52, 55, 59, 62, 59, 55], pad: [55, 59, 62, 64] },
    Fm:   { bass: 42, arp: [42, 49, 54, 57, 61, 64, 61, 57], pad: [57, 61, 64, 66] }     // F#m7
  }
  // 旋律：[音高, 拍数]，0 为休止
  const A = [
    [78, 1.5], [76, .5], [74, 2],
    [71, 1], [74, 1], [69, 2],
    [71, 1.5], [69, .5], [67, 1], [71, 1],
    [69, 3], [0, 1],
    [78, 1.5], [76, .5], [74, 1], [81, 1],
    [79, 1], [78, 1], [74, 2],
    [76, 1.5], [74, .5], [71, 1], [74, 1]
  ]
  const SECTIONS = {
    intro: { chords: ['D', 'G', 'D', 'As'], melody: [[0, 12], [69, 1], [74, 1], [76, 2]], thin: true },
    a:     { chords: ['D', 'Bm', 'G', 'A', 'Dv', 'G', 'Em', 'A'], melody: [...A, [76, 3], [0, 1]] },
    a2:    { chords: ['D', 'Bm', 'G', 'A', 'Dv', 'G', 'Em', 'D'], melody: [...A.slice(0, -4), [76, 1], [74, 1], [71, 1], [73, 1], [74, 4]] },
    b:     { chords: ['G', 'A', 'Fm', 'Bm', 'G', 'Dv', 'Em', 'As'], melody: [
      [71, 1], [74, 1], [79, 2],
      [81, 1.5], [79, .5], [76, 2],
      [78, 1], [76, 1], [73, 1], [69, 1],
      [71, 3], [0, 1],
      [71, 1], [74, 1], [79, 1.5], [78, .5],
      [78, 2], [74, 1], [69, 1],
      [67, 1], [71, 1], [76, 1.5], [74, .5],
      [73, 2], [76, 2]
    ], lift: true },
    rest:  { chords: ['D', 'Bm', 'G', 'As'], melody: [[0, 2], [81, 2], [0, 2], [78, 2], [0, 2], [79, 2], [0, 2], [76, 2]], thin: true, echo: true }
  }
  const FORM = ['intro', 'a', 'a2', 'b', 'a2', 'rest'], LOOP_FROM = 1

  // 把曲式展开为事件表（单位：拍）
  function build(names) {
    const ev = []; let t = 0
    for (const name of names) {
      const s = SECTIONS[name]
      s.chords.forEach((c, bar) => {
        const ch = CH[c], t0 = t + bar * 4
        ev.push({ t: t0, k: 'pad', notes: ch.pad, d: 4.4 })
        ev.push({ t: t0, k: 'bass', m: ch.bass, d: 3.8 })
        ch.arp.forEach((m, i) => {
          if (s.thin && i % 2 && i !== 3) return
          ev.push({ t: t0 + i * .5, k: 'arp', m: m + (s.lift && i > 2 ? 12 : 0), v: i === 0 ? .9 : i === 4 ? .7 : .52 })
        })
      })
      let mt = t
      for (const [m, d] of s.melody) {
        if (m) ev.push({ t: mt, k: s.echo ? 'bell' : 'lead', m, d, v: d >= 2 ? .85 : .72 })
        mt += d
      }
      t += s.chords.length * 4
    }
    return { ev: ev.sort((a, b) => a.t - b.t), len: t }
  }
  const HEAD = build(FORM.slice(0, LOOP_FROM)), BODY = build(FORM.slice(LOOP_FROM))

  function Engine(ctx) {
    const out = ctx.createGain(); out.gain.value = 0
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .02; comp.release.value = .4
    out.connect(comp).connect(ctx.destination)
    const dry = ctx.createGain(); dry.gain.value = .9; dry.connect(out)
    // 混响：程序生成的衰减噪声脉冲
    const verb = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 3.6), ir = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let lp = 0
      for (let i = 0; i < len; i++) {
        const x = i / len
        lp += ((Math.random() * 2 - 1) - lp) * (.55 - .45 * x)        // 尾音逐渐变暗
        d[i] = lp * (1 - x) ** 2.6 * (i < 900 ? i / 900 : 1)
      }
    }
    verb.buffer = ir
    const wet = ctx.createGain(); wet.gain.value = .5; verb.connect(wet).connect(out)
    // 旋律回声
    const delay = ctx.createDelay(2), fb = ctx.createGain(), dl = ctx.createBiquadFilter()
    delay.delayTime.value = BEAT * .75; fb.gain.value = .3; dl.type = 'lowpass'; dl.frequency.value = 2200
    delay.connect(dl).connect(fb).connect(delay); dl.connect(verb)
    const dmix = ctx.createGain(); dmix.gain.value = .22; dl.connect(dmix).connect(out)

    function voice(t, f, dur, gain, parts, send, pan = 0, echo = 0) {
      const g = ctx.createGain(), p = ctx.createStereoPanner(); p.pan.value = pan
      g.connect(p); p.connect(dry)
      const s = ctx.createGain(); s.gain.value = send; p.connect(s).connect(verb)
      if (echo) { const e = ctx.createGain(); e.gain.value = echo; p.connect(e).connect(delay) }
      for (const [mult, amp, type, decay] of parts) {
        const o = ctx.createOscillator(), og = ctx.createGain()
        o.type = type; o.frequency.value = f * mult
        og.gain.setValueAtTime(amp, t)
        if (decay) og.gain.exponentialRampToValueAtTime(amp * .001, t + decay)
        o.connect(og).connect(g); o.start(t); o.stop(t + dur + .1)
      }
      return g.gain
    }
    const pluck = (t, m, v = .6, pan = 0) => {          // 琶音：柔和的拨弦
      const f = hz(m), dur = 2.4, g = voice(t, f, dur, 1, [[1, 1, 'sine'], [2, .32, 'sine', .5], [3, .1, 'sine', .22], [1.003, .3, 'triangle', .9]], .32, pan)
      const a = .085 * v * Math.min(1, 300 / f + .45)
      g.setValueAtTime(0, t); g.linearRampToValueAtTime(a, t + .008); g.exponentialRampToValueAtTime(a * .32, t + .32); g.exponentialRampToValueAtTime(.0001, t + dur)
    }
    const lead = (t, m, d, v = .8, bell = false) => {   // 旋律：八音盒 / 钟琴
      const f = hz(m), dur = Math.max(2.6, d * BEAT + 2.2)
      const g = voice(t, f, dur, 1, bell ? [[1, 1, 'sine'], [4, .1, 'sine', .35], [2.01, .2, 'sine', 1.2]] : [[1, 1, 'sine'], [2, .34, 'sine', 1.1], [4, .09, 'sine', .28], [.5, .16, 'sine', 1.6]], bell ? .6 : .4, bell ? .25 : -.08, .5)
      const a = (bell ? .075 : .115) * v
      g.setValueAtTime(0, t); g.linearRampToValueAtTime(a, t + .012); g.exponentialRampToValueAtTime(a * .42, t + .5); g.exponentialRampToValueAtTime(.0001, t + dur)
    }
    const bass = (t, m, d) => {
      const dur = d * BEAT, g = voice(t, hz(m), dur + .6, 1, [[1, 1, 'sine'], [2, .18, 'sine', 1.4]], .1)
      g.setValueAtTime(0, t); g.linearRampToValueAtTime(.13, t + .06); g.exponentialRampToValueAtTime(.05, t + dur * .7); g.linearRampToValueAtTime(0, t + dur + .5)
    }
    const pad = (t, notes, d) => {                       // 铺底：慢起的暖色长音
      const dur = d * BEAT
      notes.forEach((m, i) => {
        const g = voice(t, hz(m), dur + 1.6, 1, [[1, 1, 'sine'], [1.004, .6, 'triangle'], [.5, .35, 'sine']], .55, (i - 1.5) * .35)
        const a = .016
        g.setValueAtTime(0, t); g.linearRampToValueAtTime(a, t + dur * .45); g.linearRampToValueAtTime(a * .8, t + dur); g.linearRampToValueAtTime(0, t + dur + 1.5)
      })
    }
    function play(e, t) {
      if (e.k === 'arp') pluck(t + (Math.random() - .5) * .012, e.m, e.v * (.9 + Math.random() * .2), ((e.m % 7) - 3) * .09)
      else if (e.k === 'lead') lead(t, e.m, e.d, e.v)
      else if (e.k === 'bell') lead(t, e.m, e.d, e.v, true)
      else if (e.k === 'bass') bass(t, e.m, e.d)
      else pad(t, e.notes, e.d)
    }
    return { out, play, pluck, lead }
  }

  // 把事件排进时间轴；返回推进函数（供实时播放与离线渲染共用）
  function sequencer(engine, startAt) {
    let part = HEAD, base = startAt, i = 0
    return until => {
      for (;;) {
        if (i >= part.ev.length) { base += part.len * BEAT; part = BODY; i = 0 }
        const e = part.ev[i], t = base + e.t * BEAT
        if (t > until) return
        engine.play(e, t); i++
      }
    }
  }

  let ctx, engine, advance, timer, on = false
  const listeners = new Set()
  const emit = () => listeners.forEach(f => f(on))
  function tick() { if (ctx.state === 'running') advance(ctx.currentTime + 1.6) }
  const api = {
    get on() { return on },
    onchange(f) { listeners.add(f) },
    start() {
      try {
        if (!ctx) {
          ctx = new (window.AudioContext || window.webkitAudioContext)()
          engine = Engine(ctx); advance = sequencer(engine, ctx.currentTime + .35)
        }
        ctx.resume()
        const g = engine.out.gain, t = ctx.currentTime
        g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(2, t + 2.5)
        clearInterval(timer); timer = setInterval(tick, 250); tick()
        on = true; emit()
      } catch (e) { on = false; emit() }
    },
    stop() {
      if (!ctx) return
      const g = engine.out.gain, t = ctx.currentTime
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .9)
      clearInterval(timer); const c = ctx
      setTimeout(() => { if (!on) c.suspend() }, 1000)
      on = false; emit()
    },
    toggle() { on ? api.stop() : api.start(); try { localStorage.setItem('atlas-sound', on ? '1' : '0') } catch {} },
    // 点亮足迹时的一声轻响
    chime(n = 0) {
      if (!on || ctx.state !== 'running') return
      const scale = [74, 76, 78, 81, 83, 86]
      engine.lead(ctx.currentTime + .02, scale[Math.abs(n) % scale.length], 1, .5, true)
    },
    _offline: { Engine, sequencer, BEAT }
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !on) return
    if (document.hidden) ctx.suspend(); else ctx.resume()
  })
  window.AtlasMusic = api
})()
