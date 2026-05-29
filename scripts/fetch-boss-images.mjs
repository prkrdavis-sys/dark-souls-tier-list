import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const tiersPath = path.join(root, 'src/data/tiers.json')
const outDir = path.join(root, 'public/bosses')

const WIKI_PAGE_OVERRIDES = {
  'Dragon Slayer Ornstein & Executioner Smough':
    'Dragon Slayer Ornstein and Executioner Smough',
  'Lord Gwyn, Lord of Cinder': 'Gwyn, Lord of Cinder',
  'The Four Kings': 'Four Kings',
  'Seath the Scaleless (crystal cave)': 'Seath the Scaleless',
  'Asylum Demon (tutorial)': 'Asylum Demon',
}

const WIKI_FILE_OVERRIDES = {
  'Hellkite Dragon (bridge wyvern)': 'Hellkite Wyvern Render.png',
  Hydra: 'Hydra Render.png',
  'Stray Demon': 'Stray_demon_concept.png',
}

function bossSlug(name) {
  return name
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/\(([^)]+)\)/g, '-$1')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function wikiPageForBoss(name) {
  return WIKI_PAGE_OVERRIDES[name] ?? name
}

async function fetchWikiFileUrl(fileTitle) {
  const params = new URLSearchParams({
    action: 'query',
    titles: `File:${fileTitle}`,
    prop: 'imageinfo',
    iiprop: 'url|mime',
    format: 'json',
  })

  const res = await fetch(`https://darksouls.fandom.com/api.php?${params}`)
  if (!res.ok) throw new Error(`Wiki API failed for ${fileTitle}: ${res.status}`)

  const data = await res.json()
  const page = Object.values(data.query.pages)[0]
  if (page.missing) return null

  const info = page.imageinfo?.[0]
  return info ? { url: info.url, mime: info.mime } : null
}

async function fetchWikiPageThumb(pageTitle) {
  const params = new URLSearchParams({
    action: 'query',
    titles: pageTitle,
    prop: 'pageimages',
    pithumbsize: 400,
    format: 'json',
  })

  const res = await fetch(`https://darksouls.fandom.com/api.php?${params}`)
  if (!res.ok) throw new Error(`Wiki API failed for page ${pageTitle}: ${res.status}`)

  const data = await res.json()
  const page = Object.values(data.query.pages)[0]
  if (page.missing || !page.thumbnail?.source) return null

  const url = page.thumbnail.source
  const mimeMatch = url.match(/\.(png|jpe?g|webp)(?:\/|$|\?)/i)
  const mime = mimeMatch
    ? mimeMatch[1].toLowerCase() === 'png'
      ? 'image/png'
      : mimeMatch[1].toLowerCase() === 'webp'
        ? 'image/webp'
        : 'image/jpeg'
    : 'image/jpeg'

  return { url, mime }
}

function extensionForMime(mime, fallbackUrl) {
  if (mime === 'image/jpeg') return '.jpg'
  if (mime === 'image/png') return '.png'
  if (mime === 'image/webp') return '.webp'
  const fromUrl = fallbackUrl.match(/\.(png|jpe?g|webp)(?:\?|$)/i)?.[1]
  if (!fromUrl) return '.png'
  return fromUrl.toLowerCase() === 'jpeg' ? '.jpg' : `.${fromUrl.toLowerCase()}`
}

async function downloadImage(url, destPath) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`)
  const buf = Buffer.from(await res.arrayBuffer())
  await fs.writeFile(destPath, buf)
}

function collectBossNames(payload) {
  const names = new Set()
  for (const tier of payload.tierOrder) {
    for (const item of payload.tiers[tier] ?? []) {
      names.add(item.name)
    }
  }
  return [...names]
}

async function resolveImage(name) {
  const fileOverride = WIKI_FILE_OVERRIDES[name]
  if (fileOverride) {
    const imageInfo = await fetchWikiFileUrl(fileOverride)
    if (!imageInfo) throw new Error(`missing file ${fileOverride}`)
    return { source: fileOverride, ...imageInfo }
  }

  const pageTitle = wikiPageForBoss(name)
  const imageInfo = await fetchWikiPageThumb(pageTitle)
  if (!imageInfo) throw new Error(`missing page thumbnail for ${pageTitle}`)
  return { source: pageTitle, ...imageInfo }
}

async function main() {
  const payload = JSON.parse(await fs.readFile(tiersPath, 'utf8'))
  const names = collectBossNames(payload)

  await fs.mkdir(outDir, { recursive: true })

  const imageByName = {}
  const failures = []

  for (const name of names) {
    const slug = bossSlug(name)

    try {
      const imageInfo = await resolveImage(name)
      const ext = extensionForMime(imageInfo.mime, imageInfo.url)
      const filename = `${slug}${ext}`
      const destPath = path.join(outDir, filename)
      await downloadImage(imageInfo.url, destPath)

      imageByName[name] = `/bosses/${filename}`
      process.stdout.write('.')
    } catch (err) {
      failures.push({ name, reason: err.message })
    }

    await new Promise((r) => setTimeout(r, 120))
  }

  process.stdout.write('\n')

  for (const tier of payload.tierOrder) {
    for (const item of payload.tiers[tier] ?? []) {
      if (imageByName[item.name]) {
        item.image = imageByName[item.name]
      }
    }
  }

  await fs.writeFile(tiersPath, `${JSON.stringify(payload, null, 2)}\n`)

  console.log(`Downloaded ${Object.keys(imageByName).length}/${names.length} boss images`)
  if (failures.length) {
    console.log('Failures:')
    for (const f of failures) console.log(`  - ${f.name}: ${f.reason}`)
    process.exitCode = 1
  }
}

main()
