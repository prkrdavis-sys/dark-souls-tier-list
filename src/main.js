import './style.css'
import './bonfire.js'
import './forge.js'
import bossData from './data/tiers.json'
import weaponsData from './data/weapons.json'

const TIER_LABELS = {
  S: 'S — Mythic',
  A: 'A — Excellent',
  B: 'B — Uneven',
  C: 'C — Rough',
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function renderTierBoard(root, payload, subtitleId = 'tier-category') {
  const { category, tierOrder, tiers } = payload

  const subtitle = document.getElementById(subtitleId)
  if (subtitle) subtitle.textContent = category

  root.replaceChildren()

  for (const tier of tierOrder) {
    const items = tiers[tier] ?? []
    if (!items.length) continue

    const band = document.createElement('section')
    band.className = 'tier-band'
    band.setAttribute('data-tier', tier)

    const rank = document.createElement('aside')
    rank.className = 'tier-rank'
    rank.setAttribute('aria-label', `${tier} tier`)
    rank.innerHTML = `<span class="tier-letter">${tier}</span><span class="tier-caption">${TIER_LABELS[tier] ?? ''}</span>`

    const entries = document.createElement('div')
    entries.className = 'tier-entries'

    const list = document.createElement('ul')
    list.className = 'tier-items'

    for (const item of items) {
      const li = document.createElement('li')
      li.className = item.image ? 'tier-item tier-item--with-image' : 'tier-item'

      const thumb = item.image
        ? `<div class="item-thumb"><img class="item-image" src="${escapeHtml(item.image)}" alt="" width="96" height="96" loading="lazy" decoding="async" /></div>`
        : ''

      li.innerHTML = `
        ${thumb}
        <div class="item-body">
          <h3 class="item-name">${escapeHtml(item.name)}</h3>
          <p class="item-note">${escapeHtml(item.note)}</p>
        </div>
      `
      list.appendChild(li)
    }

    entries.appendChild(list)
    band.appendChild(rank)
    band.appendChild(entries)
    root.appendChild(band)
  }
}

function initTabs() {
  const tabBosses = document.getElementById('tab-bosses')
  const tabWeapons = document.getElementById('tab-weapons')
  const panelBosses = document.getElementById('panel-bosses')
  const panelWeapons = document.getElementById('panel-weapons')

  if (!tabBosses || !tabWeapons || !panelBosses || !panelWeapons) return

  function activate(which) {
    const isBosses = which === 'bosses'
    tabBosses.setAttribute('aria-selected', isBosses ? 'true' : 'false')
    tabWeapons.setAttribute('aria-selected', !isBosses ? 'true' : 'false')
    tabBosses.tabIndex = isBosses ? 0 : -1
    tabWeapons.tabIndex = !isBosses ? 0 : -1

    panelBosses.toggleAttribute('hidden', !isBosses)
    panelWeapons.toggleAttribute('hidden', isBosses)
  }

  tabBosses.addEventListener('click', () => activate('bosses'))
  tabWeapons.addEventListener('click', () => activate('weapons'))

  tabBosses.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      tabWeapons.focus()
      activate('weapons')
    }
  })
  tabWeapons.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      tabBosses.focus()
      activate('bosses')
    }
  })
}

const tierRoot = document.getElementById('tier-root')
if (tierRoot) renderTierBoard(tierRoot, bossData)

const weaponsRoot = document.getElementById('weapons-root')
if (weaponsRoot) renderTierBoard(weaponsRoot, weaponsData, 'weapons-category')

initTabs()
