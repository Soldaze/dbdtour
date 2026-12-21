import { WORKER_API_URL } from '../config'

export const BBD_BASE = 'https://balancedbydaylight.com/'

let cachedPromise = null

export function loadDbdrData() {
  if (!cachedPromise) {
    cachedPromise = Promise.all([
      fetch('./data/dbdr.json').then((r) => r.json()),
      fetch('./data/dbdperks.json').then((r) => r.json()),
      fetch('./data/killers.json').then((r) => r.json()),
      fetch('./data/maps.json').then((r) => r.json()),
      fetch('./data/addons.json').then((r) => r.json()).catch(() => []),
      fetch('./data/items.json').then((r) => r.json()).catch(() => ({ ItemTypes: [], Items: [] })),
      fetch('./data/offerings.json').then((r) => r.json()).catch(() => ({ Survivor: [], Killer: [] })),
      fetch('./data/ru-localization.json')
        .then((r) => r.json())
        .catch(() => ({ killers: {}, perks: {} })),
    ]).then(([dbdr, perks, killers, maps, addons, items, offerings, ruLoc]) => ({
      dbdr,
      perks,
      killers,
      maps,
      addons,
      items,
      offerings,
      ruLoc,
    }))
  }
  return cachedPromise
}

export function getKillerLabel(name, lang, ruLoc) {
  if (lang === 'ru' && ruLoc?.killers?.[name]) return ruLoc.killers[name]
  return name
}

export function getPerkLabel(perkOrName, lang, ruLoc) {
  const en = typeof perkOrName === 'string' ? perkOrName : perkOrName?.name || ''
  if (lang === 'ru' && ruLoc?.perks?.[en]) return ruLoc.perks[en]
  return en
}

export function getCharacterLabel(character, lang, ruLoc, fallback = '') {
  if (!character) return fallback
  if (lang === 'ru') {
    if (ruLoc?.killers?.[character]) return ruLoc.killers[character]
    if (ruLoc?.survivors?.[character]) return ruLoc.survivors[character]
  }
  return character
}

function getLocalizedFrom(map, name, lang) {
  if (lang === 'ru' && map?.[name]) return map[name]
  return name
}

function comboKey(pair) {
  return pair.map((id) => String(id)).sort().join('+')
}

export function getBbdImgUrl(relativePath, { forCanvas = false } = {}) {
  if (!relativePath || typeof relativePath !== 'string') return null
  if (relativePath.includes('..') || /^[a-z]+:/i.test(relativePath)) return null
  const clean = relativePath.replace(/^\/+/, '')
  if (forCanvas && WORKER_API_URL) {
    return `${WORKER_API_URL}/api/bbd-img?path=${encodeURIComponent(clean)}`
  }
  return `${BBD_BASE}${clean}`
}

export function resolveKillerBalance(data, selectedKillerName, lang = 'ru') {
  if (!data) return null
  const { dbdr, perks, killers, maps, addons = [], items = { ItemTypes: [], Items: [] }, offerings = { Survivor: [], Killer: [] }, ruLoc } = data

  const perkById = new Map(perks.map((p) => [String(p.id), p]))
  const mapById = new Map(maps.map((m) => [String(m.ID), m]))
  const killerMetaByName = new Map(killers.map((k) => [k.Name, k]))

  const killerList = (dbdr.KillerOverride || [])
    .filter((k) => !k.IsDisabled)
    .map((override) => {
      const meta = killerMetaByName.get(override.Name)
      return {
        name: override.Name,
        displayName: getKillerLabel(override.Name, lang, ruLoc),
        portraitPath: meta?.Portrait || null,
        portrait: meta?.Portrait ? `${BBD_BASE}${meta.Portrait}` : null,
        powerIconPath: meta?.PowerIcon || null,
        powerIcon: meta?.PowerIcon ? `${BBD_BASE}${meta.PowerIcon}` : null,
        override,
      }
    })

  const activeKiller =
    killerList.find((k) => k.name === selectedKillerName) || killerList[0]

  if (!activeKiller) return null

  const ov = activeKiller.override
  const tiers = dbdr.Tiers || []

  const survBanned = new Set()
  const survComboMap = new Map()
  for (const tierIdx of ov.SurvivorBalanceTiers || [0]) {
    const t = tiers[tierIdx]
    if (!t) continue
    for (const id of t.SurvivorIndvPerkBans || []) survBanned.add(String(id))
    for (const pair of t.SurvivorComboPerkBans || []) {
      survComboMap.set(comboKey(pair), pair.map(String))
    }
  }
  for (const id of ov.SurvivorIndvPerkBans || []) survBanned.add(String(id))
  for (const pair of ov.SurvivorComboPerkBans || []) {
    survComboMap.set(comboKey(pair), pair.map(String))
  }
  for (const id of ov.SurvivorWhitelistedPerks || []) survBanned.delete(String(id))
  for (const pair of ov.SurvivorWhitelistedComboPerks || []) {
    survComboMap.delete(comboKey(pair))
  }

  const killerBanned = new Set()
  const killerComboMap = new Map()
  for (const tierIdx of ov.BalanceTiers || [0]) {
    const t = tiers[tierIdx]
    if (!t) continue
    for (const id of t.KillerIndvPerkBans || []) killerBanned.add(String(id))
    for (const pair of t.KillerComboPerkBans || []) {
      killerComboMap.set(comboKey(pair), pair.map(String))
    }
  }
  for (const id of ov.KillerIndvPerkBans || []) killerBanned.add(String(id))
  for (const pair of ov.KillerComboPerkBans || []) {
    killerComboMap.set(comboKey(pair), pair.map(String))
  }
  for (const id of ov.KillerWhitelistedPerks || []) killerBanned.delete(String(id))
  for (const pair of ov.KillerWhitelistedComboPerks || []) {
    killerComboMap.delete(comboKey(pair))
  }

  const enrichPerk = (p) => ({
    ...p,
    displayName: getPerkLabel(p.name, lang, ruLoc),
    displayCharacter: getCharacterLabel(p.character, lang, ruLoc, ''),
  })

  const byDisplayName = (a, b) => a.displayName.localeCompare(b.displayName, lang)
  const survPerks = perks.filter((p) => p.survivorPerk).map(enrichPerk).sort(byDisplayName)
  const killerPerks = perks.filter((p) => !p.survivorPerk).map(enrichPerk).sort(byDisplayName)

  const survAllowedList = survPerks.filter((p) => !survBanned.has(String(p.id)))
  const survBannedList = survPerks.filter((p) => survBanned.has(String(p.id)))
  const killerAllowedList = killerPerks.filter((p) => !killerBanned.has(String(p.id)))
  const killerBannedList = killerPerks.filter((p) => killerBanned.has(String(p.id)))

  const resolveCombos = (map) =>
    Array.from(map.values())
      .map((ids) => ids.map((id) => perkById.get(id)).filter(Boolean).map(enrichPerk))
      .filter((pair) => pair.length >= 2)

  const survCombos = resolveCombos(survComboMap)
  const killerCombos = resolveCombos(killerComboMap)

  const requiredMaps = (ov.Map || [])
    .map((id) => mapById.get(String(id)))
    .filter(Boolean)
    .map((m) => {
      const realm = getLocalizedFrom(ruLoc?.realms, m.Realm, lang)
      const name = getLocalizedFrom(ruLoc?.maps, m.Name, lang)
      return `${realm} — ${name}`
    })

  const tierNames = (ov.BalanceTiers || [])
    .map((idx) => tiers[idx]?.Name)
    .filter((n) => n && n !== 'General')

  const survTierNames = (ov.SurvivorBalanceTiers || [])
    .map((idx) => tiers[idx]?.Name)
    .filter((n) => n && n !== 'General')

  const bannedAddonTiers = new Set((ov.AddonTiersBanned || []).map(Number))
  const bannedKillerAddonIds = new Set((ov.IndividualAddonBans || []).map(String))
  const killerAddonGroup = addons.find((a) => a.Name === activeKiller.name)
  const killerAddonsAllowed = (killerAddonGroup?.Addons || [])
    .filter(
      (a) =>
        !bannedAddonTiers.has(Number(a.Rarity)) &&
        !bannedKillerAddonIds.has(String(a.globalID))
    )
    .map((a) => ({
      id: a.globalID,
      localId: a.id,
      name: a.Name,
      displayName: getLocalizedFrom(ruLoc?.killerAddons, a.Name, lang),
      icon: a.addonIcon,
      rarity: Number(a.Rarity) || 0,
    }))
    .sort((a, b) => a.rarity - b.rarity || a.displayName.localeCompare(b.displayName, lang))

  const killerOfferingAllowSet = new Set((ov.KillerOfferings || []).map(String))
  const killerOfferingsAllowed = (offerings.Killer || [])
    .filter((o) => killerOfferingAllowSet.has(String(o.id)))
    .map((o) => ({
      id: o.id,
      name: o.name,
      displayName: getLocalizedFrom(ruLoc?.offerings, o.name, lang),
      icon: o.icon,
    }))
    .sort(byDisplayName)

  const survOfferingAllowSet = new Set((ov.SurvivorOfferings || []).map(String))
  const survOfferingsAllowed = (offerings.Survivor || [])
    .filter((o) => survOfferingAllowSet.has(String(o.id)))
    .map((o) => ({
      id: o.id,
      name: o.name,
      displayName: getLocalizedFrom(ruLoc?.offerings, o.name, lang),
      icon: o.icon,
    }))
    .sort(byDisplayName)

  const itemAllowSet = new Set((ov.ItemWhitelist || []).map(String))
  const survItemsAllowed = (items.Items || [])
    .filter((it) => itemAllowSet.has(String(it.id)))
    .map((it) => ({
      id: it.id,
      name: it.Name,
      displayName: getLocalizedFrom(ruLoc?.items, it.Name, lang),
      type: it.Type,
      displayType: getLocalizedFrom(ruLoc?.itemTypes, it.Type, lang),
      icon: it.icon,
    }))
    .sort(byDisplayName)

  const survItemAddonsByType = {}
  for (const itemType of items.ItemTypes || []) {
    const allowedIds = new Set(
      (ov.AddonWhitelist?.[itemType.Name]?.Addons || []).map(String)
    )
    survItemAddonsByType[itemType.Name] = (itemType.Addons || [])
      .filter((a) => allowedIds.has(String(a.id)))
      .map((a) => ({
        id: a.id,
        name: a.Name,
        displayName: getLocalizedFrom(ruLoc?.itemAddons, a.Name, lang),
        icon: a.icon,
        itemType: itemType.Name,
      }))
      .sort(byDisplayName)
  }

  return {
    ruLoc,
    killerList,
    activeKiller,
    requiredMaps,
    tierNames,
    survTierNames,
    isSurvPerkless: (ov.SurvivorBalanceTiers || []).includes(6) || survAllowedList.length < 4,
    maxRepetition: dbdr.MaxPerkRepetition ?? 1,
    antiFacecamp: Boolean(ov.AntiFacecampPermitted),
    presetVersion: dbdr.Version,
    survAllowedList,
    survBannedList,
    killerAllowedList,
    killerBannedList,
    survCombos,
    killerCombos,
    killerAddonsAllowed,
    killerOfferingsAllowed,
    survItemsAllowed,
    survItemAddonsByType,
    survOfferingsAllowed,
  }
}

export function findComboViolations(selectedPerks, combos) {
  const chosenIds = new Set(selectedPerks.filter(Boolean).map((p) => String(p.id)))
  return (combos || []).filter((pair) =>
    pair.every((p) => chosenIds.has(String(p.id)))
  )
}
