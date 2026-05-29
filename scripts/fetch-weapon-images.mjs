import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const weaponsPath = path.join(root, 'src/data/weapons.json')
const outDir = path.join(root, 'public/weapons')

const WIKI_FILE_OVERRIDES = {
  "Beatrice's Catalyst": "Cata Beatrices Catalyst.png",
  "Demon's Catalyst": "Cata Demons Catalyst.png",
  "Izalith Catalyst": "Cata Izalith Catalyst.png",
  "Logan's Catalyst": "Cata Logans Catalyst.png",
  "Manus Catalyst": "Cata Manus Catalyst.png",
  "Oolacile Catalyst": "Cata Oolacile Catalyst.png",
  "Oolacile Ivory Catalyst": "Cata Oolacile Ivory Catalyst.png",
  "Sorcerer's Catalyst": "Wpn Sorcerers Catalyst.png",
  "Tin Banishment Catalyst": "Cata Tin Banishment Catalyst.png",
  "Tin Crystallization Catalyst": "Cata Tin Crystallization Catalyst.png",
  "Tin Darkmoon Catalyst": "Cata Tin Darkmoon Catalyst.png",
  "Canvas Talisman": "Canvas Talisman ig.png",
  "Darkmoon Talisman": "Darkmoon Talisman.png",
  "Ivory Talisman": "Reah Talisman.png",
  "Sunlight Talisman": "Sunbro Talisman.png",
  Talisman: "Talisman ig.png",
  "Thorolund Talisman": "Thorolund Talisman ig.png",
  "Velka's Talisman": "Velka's Talisman.jpg",
  "Pyromancy Flame": "Pyromancy Flame.png",
  "Ascended Pyromancy Flame": "Pyromancy Flame (ascended).png",
  "Quelaag's Furysword": "Wpn Queelag's Furysword.png",
  "Gough's Greatbow": "Wpn Goughs Greatbow.png",
  Claw: "Wpn Claws.png",
  "Four-pronged Plow": "Wpn Four-Pronged Plow.png",
  "Stone Greataxe": "Stone Greataxe.png",
  "Man-serpent Greatsword": "Wpn Man-Serpent Greatsword.png",
}

function weaponSlug(name) {
  return name
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/\(([^)]+)\)/g, '-$1')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function wikiFileForWeapon(name) {
  return WIKI_FILE_OVERRIDES[name] ?? `Wpn ${name}.png`
}

async function fetchWikiImageUrl(fileTitle) {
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

function collectWeaponNames(payload) {
  const names = new Set()
  for (const tier of payload.tierOrder) {
    for (const item of payload.tiers[tier] ?? []) {
      names.add(item.name)
    }
  }
  return [...names]
}

async function main() {
  const payload = JSON.parse(await fs.readFile(weaponsPath, 'utf8'))
  const names = collectWeaponNames(payload)

  await fs.mkdir(outDir, { recursive: true })

  const imageByName = {}
  const failures = []

  for (const name of names) {
    const wikiFile = wikiFileForWeapon(name)
    const slug = weaponSlug(name)

    try {
      const imageInfo = await fetchWikiImageUrl(wikiFile)
      if (!imageInfo) {
        failures.push({ name, wikiFile, reason: 'missing on wiki' })
        continue
      }

      const ext = extensionForMime(imageInfo.mime, imageInfo.url)
      const filename = `${slug}${ext}`
      const destPath = path.join(outDir, filename)
      await downloadImage(imageInfo.url, destPath)

      imageByName[name] = `/weapons/${filename}`
      process.stdout.write('.')
    } catch (err) {
      failures.push({ name, wikiFile, reason: err.message })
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

  await fs.writeFile(weaponsPath, `${JSON.stringify(payload, null, 2)}\n`)

  console.log(`Downloaded ${Object.keys(imageByName).length}/${names.length} weapon images`)
  if (failures.length) {
    console.log('Failures:')
    for (const f of failures) console.log(`  - ${f.name} (${f.wikiFile}): ${f.reason}`)
    process.exitCode = 1
  }
}

main()
