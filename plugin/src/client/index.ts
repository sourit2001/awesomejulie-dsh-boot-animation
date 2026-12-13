import type { Context } from '@deepseek-ai/cordis'
import * as React from 'react'
import BOOT_HTML from './boot-html'
import { CSS } from './styles'

export const name = 'farspace-boot'
// cordis 4.1 array form; the object form { required, optional } makes the install fail.
export const inject = ['slots', 'locale']

const SEEN = 'farspace_booted'
const NS = 'farspace-boot'
const h = React.createElement

/* ---------- music storage (IndexedDB, shared with the boot iframe: same origin) ---------- */
type Music = { blob?: Blob; url?: string; name: string; type?: string }
function db(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open('farspace-boot', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('kv')
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}
async function getMusic(): Promise<Music | null> {
  const d = await db()
  return new Promise(res => { const q = d.transaction('kv').objectStore('kv').get('music'); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null) })
}
async function setMusic(file: File) {
  const d = await db()
  return new Promise<void>(res => { const tx = d.transaction('kv', 'readwrite'); tx.objectStore('kv').put({ blob: file, name: file.name, type: file.type }, 'music'); tx.oncomplete = () => res(); tx.onerror = () => res() })
}
async function setMusicUrl(url: string, name: string) {
  const d = await db()
  return new Promise<void>(res => { const tx = d.transaction('kv', 'readwrite'); tx.objectStore('kv').put({ url, name }, 'music'); tx.oncomplete = () => res(); tx.onerror = () => res() })
}
// Resolves true if the browser can actually play this URL as audio.
function probeUrl(url: string): Promise<boolean> {
  return new Promise(res => {
    const a = new Audio(); let done = false
    const fin = (ok: boolean) => { if (done) return; done = true; a.removeAttribute('src'); a.load(); res(ok) }
    a.addEventListener('canplay', () => fin(true), { once: true }); a.addEventListener('error', () => fin(false), { once: true })
    setTimeout(() => fin(false), 10000); a.preload = 'auto'; a.src = url
  })
}
const nameFromUrl = (u: string) => { try { const x = new URL(u); return decodeURIComponent(x.pathname.split('/').pop() || '') || x.hostname } catch { return u } }
async function clearMusic() {
  const d = await db()
  return new Promise<void>(res => { const tx = d.transaction('kv', 'readwrite'); tx.objectStore('kv').delete('music'); tx.oncomplete = () => res(); tx.onerror = () => res() })
}
function normalizeUrl(raw: string): { url: string; name: string } | null {
  const s = String(raw || '').trim(); if (!/^https?:\/\//i.test(s)) return null
  const m = s.match(/music\.163\.com\/.*?[?&#]id=(\d+)/) || s.match(/music\.163\.com\/(?:#\/)?song\/(\d+)/)
  if (m && !/outer\/url/.test(s)) return { url: `https://music.163.com/song/media/outer/url?id=${m[1]}.mp3`, name: `网易云音乐 · ${m[1]}` }
  let name: string; try { const u = new URL(s); name = decodeURIComponent(u.pathname.split('/').pop() || u.hostname) || u.hostname } catch { name = s }
  return { url: s, name }
}
function canPlay(url: string): Promise<boolean> {
  return new Promise(res => {
    const a = new Audio(); let done = false
    const fin = (ok: boolean) => { if (done) return; done = true; a.removeAttribute('src'); try { a.load() } catch {} res(ok) }
    a.addEventListener('canplay', () => fin(true), { once: true }); a.addEventListener('error', () => fin(false), { once: true })
    setTimeout(() => fin(false), 10000); a.preload = 'auto'; a.src = url; a.load()
  })
}
async function setMusicUrl(url: string, name: string) {
  const d = await db()
  return new Promise<void>(res => { const tx = d.transaction('kv', 'readwrite'); tx.objectStore('kv').put({ url, name }, 'music'); tx.oncomplete = () => res(); tx.onerror = () => res() })
}
const isAudio = (f?: File) => !!f && (/^audio\//.test(f.type) || /\.(mp3|m4a|wav|aac|ogg|flac)$/i.test(f.name))
function pickFile(): Promise<File | undefined> {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*,.mp3,.m4a,.wav,.aac,.ogg,.flac'
    i.onchange = () => res(i.files?.[0]); i.click()
  })
}

/* ---------- locale ---------- */
const zh = {
  'title': '开机动画 · 背景音乐',
  'desc': '开机动画播放时的背景音乐。保存在本机浏览器里，不会上传；设置一次，以后每次开机自动播放。',
  'none': '未设置（静音）',
  'current': '当前：{name}',
  'pick': '选择音乐', 'change': '更换音乐', 'clear': '清除', 'preview': '预览开机动画', 'bad': '请选择音频文件（MP3 等）',
  'urlPh': '或粘贴音乐链接（MP3 直链 / 网易云歌曲链接）', 'useUrl': '使用链接', 'checking': '正在检查链接…', 'badUrl': '这个链接无法播放：需要能直接播放的音频链接（VIP 歌曲通常不行）', 'urlTag': '链接',
  'link': '使用链接', 'save': '保存', 'cancel': '取消', 'checking': '正在检查链接…', 'badlink': '链接无法播放：需要直接指向音频文件（如 .mp3）的链接', 'placeholder': '粘贴音频链接，例如 https://…/song.mp3',
}
const en = {
  'title': 'Boot animation · Music',
  'desc': 'Background music for the boot animation. Stored in this browser only; set it once and it plays on every boot.',
  'none': 'Not set (silent)',
  'current': 'Current: {name}',
  'pick': 'Choose music', 'change': 'Change music', 'clear': 'Clear', 'preview': 'Preview boot', 'bad': 'Please choose an audio file (MP3, etc.)',
  'urlPh': 'Or paste a music link (direct MP3 / NetEase song link)', 'useUrl': 'Use link', 'checking': 'Checking link…', 'badUrl': "This link can't be played: it must be a direct audio link", 'urlTag': 'Link',
  'link': 'Use a link', 'save': 'Save', 'cancel': 'Cancel', 'checking': 'Checking link…', 'badlink': 'This link can\'t be played: it must point directly to an audio file (e.g. .mp3)', 'placeholder': 'Paste an audio link, e.g. https://…/song.mp3',
}
const fmt = (s: string, v: Record<string, string> = {}) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '')
const fallbackT = (k: string, v?: Record<string, string>) => {
  const lang = (navigator.language || 'zh').toLowerCase().startsWith('zh') ? zh : en
  return fmt((lang as any)[k] ?? k, v)
}

/* ---------- settings row (Settings → General) ---------- */
function injectCss() {
  if (document.querySelector('style[data-plugin-css="farspace-boot"]')) return
  const s = document.createElement('style'); s.dataset.plugin = 'farspace-boot'; s.dataset.pluginCss = 'farspace-boot'; s.textContent = CSS
  document.head.appendChild(s)
}
function MusicSettingsRow(props: { t?: (k: string, v?: Record<string, string>) => string }) {
  const t = (k: string, v?: Record<string, string>) => {
    try { const r = props.t ? props.t(k, v) : undefined; if (r && r !== k && !r.endsWith('.' + k)) return fmt(r, v) } catch {}
    return fallbackT(k, v)
  }
  const [music, setM] = React.useState<string | null>(null)
  const [msg, setMsg] = React.useState('')
  const [url, setUrl] = React.useState('')
  const [isLink, setIsLink] = React.useState(false)
  React.useEffect(() => { getMusic().then(m => { setM(m ? m.name : null); setIsLink(!!m?.url) }).catch(() => {}) }, [])
  const choose = async () => {
    const f = await pickFile(); if (!f) return
    if (!isAudio(f)) { setMsg(t('bad')); return }
    await setMusic(f); setM(f.name); setIsLink(false); setMsg('')
  }
  const useLink = async () => {
    const n = normalizeUrl(url); if (!n) { setMsg(t('badUrl')); return }
    setMsg(t('checking'))
    if (!(await canPlay(n.url))) { setMsg(t('badUrl')); return }
    await setMusicUrl(n.url, n.name); setM(n.name); setIsLink(true); setUrl(''); setMsg('')
  }
  const clear = async () => { await clearMusic(); setM(null); setIsLink(false); setMsg('') }
  const [linkOpen, setLinkOpen] = React.useState(false)
  const [link, setLink] = React.useState('')
  const saveLink = async () => {
    const u = link.trim(); if (!/^https?:\/\//i.test(u)) { setMsg(t('badlink')); return }
    setMsg(t('checking'))
    if (!(await probeUrl(u))) { setMsg(t('badlink')); return }
    const n = nameFromUrl(u); await setMusicUrl(u, n); setM(n); setMsg(''); setLinkOpen(false); setLink('')
  }
  return h('div', { className: 'fsb_row' },
    h('div', { className: 'fsb_text' },
      h('div', { className: 'fsb_title' }, t('title')),
      h('div', { className: 'fsb_desc' }, t('desc')),
      h('div', { className: 'fsb_status' + (music ? ' fsb_on' : '') }, msg || (music ? t('current', { name: (isLink ? t('urlTag') + ' · ' : '') + music }) : t('none'))),
      h('div', { className: 'fsb_url' },
        h('input', { className: 'fsb_input', type: 'url', value: url, placeholder: t('urlPh'), onChange: (e: any) => setUrl(e.target.value), onKeyDown: (e: any) => { if (e.key === 'Enter') useLink() } }),
        h('button', { type: 'button', className: 'fsb_btn', disabled: !url.trim(), onClick: useLink }, t('useUrl')))),
    h('div', { className: 'fsb_btns' },
      h('button', { type: 'button', className: 'fsb_btn', onClick: choose }, music ? t('change') : t('pick')),
      h('button', { type: 'button', className: 'fsb_btn', onClick: () => { setLinkOpen(!linkOpen); setMsg('') } }, t('link')),
      music ? h('button', { type: 'button', className: 'fsb_btn', onClick: clear }, t('clear')) : null,
      h('button', { type: 'button', className: 'fsb_btn fsb_ghost', onClick: () => (window as any).farspaceBootReplay?.() }, t('preview'))),
    linkOpen ? h('div', { className: 'fsb_link' },
      h('input', { className: 'fsb_input', type: 'url', value: link, placeholder: t('placeholder'), onChange: (e: any) => setLink(e.target.value), onKeyDown: (e: any) => { if (e.key === 'Enter') saveLink() } }),
      h('button', { type: 'button', className: 'fsb_btn', onClick: saveLink }, t('save')),
      h('button', { type: 'button', className: 'fsb_btn fsb_ghost', onClick: () => { setLinkOpen(false); setMsg('') } }, t('cancel'))) : null)
}

/* ---------- plugin ---------- */
export function apply(ctx: Context & { slots?: any; locale?: any }) {
  let frame: HTMLIFrameElement | null = null

  const onMessage = (e: MessageEvent) => {
    if (e.data && e.data.farspaceBoot === 'done') close()
  }
  function close() {
    if (!frame) return
    const f = frame
    frame = null
    window.removeEventListener('message', onMessage)
    f.style.opacity = '0'
    setTimeout(() => f.remove(), 700)
  }
  function play() {
    if (frame) return
    frame = document.createElement('iframe')
    frame.srcdoc = BOOT_HTML
    frame.allow = 'autoplay; fullscreen'
    frame.title = 'boot animation'
    const f0 = frame
    f0.addEventListener('load', () => { try { f0.contentWindow && f0.contentWindow.focus() } catch {} })
    frame.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;border:0;z-index:2147483647;background:#050506;opacity:1;transition:opacity .7s ease'
    document.body.appendChild(frame)
    window.addEventListener('message', onMessage)
  }

  // Plays once per browser tab session. Replay: window.farspaceBootReplay()
  const w = window as any
  w.farspaceBootReplay = play
  // Console fallback for builds without the settings slot
  w.farspaceBootSetMusic = async () => { const f = await pickFile(); if (isAudio(f)) { await setMusic(f!); console.info('[farspace-boot] music set:', f!.name) } }
  w.farspaceBootSetMusicUrl = async (u: string) => { const n = normalizeUrl(u); if (!n) return console.warn('[farspace-boot] not a http(s) link'); if (!(await canPlay(n.url))) return console.warn('[farspace-boot] link cannot be played'); await setMusicUrl(n.url, n.name); console.info('[farspace-boot] music link set:', n.url) }
  w.farspaceBootClearMusic = async () => { await clearMusic(); console.info('[farspace-boot] music cleared') }

  let seen = false
  try { seen = !!sessionStorage.getItem(SEEN); sessionStorage.setItem(SEEN, '1') } catch {}
  if (!seen) {
    if (document.body) play()
    else window.addEventListener('DOMContentLoaded', play, { once: true })
  }

  // Settings → General row
  console.info(`[farspace-boot] loaded · settings slot: ${ctx.slots ? 'yes' : 'NO'} · react: ${React ? 'yes' : 'NO'} · locale: ${ctx.locale ? 'yes' : 'NO'}`)
  try {
    if (ctx.locale && ctx.effect) ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'farspace-boot: dictionaries')
  } catch (e) { console.warn('[farspace-boot] locale unavailable', e) }
  try {
    if (ctx.slots) {
      injectCss()
      ctx.slots.inject('settings.general.item', () => ctx.slots.register({
        name: 'settings.general.item', id: 'farspace-boot-music', order: 40, locale: NS,
      }, MusicSettingsRow))
      console.info('[farspace-boot] settings row registered → 设置 → 通用 → 开机动画 · 背景音乐')
    } else {
      console.info('[farspace-boot] settings slot unavailable — use farspaceBootSetMusic() / farspaceBootClearMusic() in the console')
    }
  } catch (e) { console.warn('[farspace-boot] could not add the settings row', e) }

  ctx.on('dispose', () => {
    close()
    delete w.farspaceBootReplay; delete w.farspaceBootSetMusic; delete w.farspaceBootSetMusicUrl; delete w.farspaceBootClearMusic
    document.querySelector('style[data-plugin-css="farspace-boot"]')?.remove()
  })
  return () => close()
}
