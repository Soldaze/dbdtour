import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Check,
  Download,
  Hexagon,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import {
  BBD_BASE,
  findComboViolations,
  getBbdImgUrl,
  loadDbdrData,
  resolveKillerBalance,
} from '../utils/dbdranked'
import { KillerSelect } from './KillerSelect'

const RESERVE_IDX = 4

const RARITY_STYLES = {
  0: {
    border: 'border-[#9e7454]/55',
    bg: 'bg-[#1a130e]',
    stroke: 'rgba(176,128,88,0.82)',
    fill: '#1c140e',
  },
  1: {
    border: 'border-[#53b888]/55',
    bg: 'bg-[#0e1a14]',
    stroke: 'rgba(83,184,136,0.82)',
    fill: '#0e1d15',
  },
  2: {
    border: 'border-[#5b97e2]/55',
    bg: 'bg-[#0e1622]',
    stroke: 'rgba(91,151,226,0.84)',
    fill: '#0e1726',
  },
  3: {
    border: 'border-[#9e64db]/60',
    bg: 'bg-[#191024]',
    stroke: 'rgba(158,100,219,0.86)',
    fill: '#1a1026',
  },
  4: {
    border: 'border-[#e03a58]/65',
    bg: 'bg-[#220e15]',
    stroke: 'rgba(224,58,88,0.88)',
    fill: '#240e16',
  },
}

function getRarityStyle(rarity) {
  return RARITY_STYLES[rarity] || RARITY_STYLES[2]
}

function loadImage(url, { crossOrigin = true } = {}) {
  return new Promise((resolve) => {
    if (!url) return resolve(null)
    const img = new Image()
    if (crossOrigin) img.crossOrigin = 'anonymous'
    img.referrerPolicy = 'no-referrer'
    const timer = setTimeout(() => resolve(null), 5000)
    img.onload = () => {
      clearTimeout(timer)
      resolve(img)
    }
    img.onerror = () => {
      clearTimeout(timer)
      resolve(null)
    }
    img.src = url
  })
}

async function ensureFonts() {
  try {
    await Promise.all([
      document.fonts.load('400 32px "DotGothic16"'),
      document.fonts.load('800 32px "Manrope"'),
      document.fonts.load('700 24px "Manrope"'),
      document.fonts.load('600 16px "Manrope"'),
      document.fonts.load('500 13px "JetBrains Mono"'),
    ])
    await document.fonts.ready
  } catch {

  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
  const words = (text || '').split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  const fitLine = (str) => {
    let s = str
    while (s.length > 2 && ctx.measureText(s).width > maxWidth) {
      s = `${s.slice(0, -2).trimEnd()}…`
    }
    return s
  }
  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(fitLine(line))
      if (lines.length === maxLines - 1) {
        lines.push(fitLine(words.slice(i).join(' ')))
        line = ''
        break
      }
      line = word
    } else {
      line = test
    }
  }
  if (line && lines.length < maxLines) lines.push(fitLine(line))
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight))
}

function getInitials(label) {
  return (label || '')
    .split(/[\s:-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

function drawDiamondPerk(ctx, { cx, cy, half, iconSize, perk, img, stroke, fill, locked }) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(Math.PI / 4)
  roundRect(ctx, -half, -half, half * 2, half * 2, Math.max(7, half * 0.18))
  ctx.fillStyle = perk ? fill : 'rgba(255,255,255,0.025)'
  ctx.fill()
  ctx.strokeStyle = perk ? stroke : 'rgba(255,255,255,0.15)'
  ctx.lineWidth = perk ? 2 : 1.2
  ctx.stroke()
  ctx.restore()

  if (perk && img) {
    ctx.drawImage(img, cx - iconSize / 2, cy - iconSize / 2, iconSize, iconSize)
  } else if (perk) {
    ctx.fillStyle = '#ffffff'
    ctx.font = `700 ${Math.round(half * 0.42)}px "Manrope", system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(getInitials(perk.displayName || perk.name), cx, cy)
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.22)'
    ctx.font = `500 ${Math.round(half * 0.34)}px "JetBrains Mono", monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(locked ? '×' : '+', cx, cy)
  }
}

function drawSquareSlot(ctx, { cx, cy, size, iconSize, item, img, stroke, fill, showPlus = false }) {
  const half = size / 2
  roundRect(ctx, cx - half, cy - half, size, size, Math.max(8, size * 0.16))
  ctx.fillStyle = item ? fill : 'rgba(255,255,255,0.025)'
  ctx.fill()
  ctx.strokeStyle = item ? stroke : 'rgba(255,255,255,0.14)'
  ctx.lineWidth = item ? 1.8 : 1.1
  ctx.stroke()

  if (item && img) {
    ctx.drawImage(img, cx - iconSize / 2, cy - iconSize / 2, iconSize, iconSize)
  } else if (item) {
    ctx.fillStyle = '#ffffff'
    ctx.font = `700 ${Math.round(size * 0.25)}px "Manrope", system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(getInitials(item.displayName || item.name), cx, cy)
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.2)'
    ctx.font = `500 ${Math.round(size * 0.24)}px "JetBrains Mono", monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('—', cx, cy)
  }

  if (showPlus && item) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.font = `700 ${Math.round(size * 0.24)}px "JetBrains Mono", monospace`
    ctx.textAlign = 'right'
    ctx.textBaseline = 'top'
    ctx.fillText('+', cx + half - 5, cy - half + 2)
  }
}

function drawHexSlot(ctx, { cx, cy, radius, iconSize, item, img, stroke, fill }) {
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 2
    const px = cx + radius * Math.cos(angle)
    const py = cy + radius * Math.sin(angle)
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = item ? fill : 'rgba(255,255,255,0.025)'
  ctx.fill()
  ctx.strokeStyle = item ? stroke : 'rgba(255,255,255,0.16)'
  ctx.lineWidth = item ? 2 : 1.2
  ctx.stroke()

  if (item && img) {
    ctx.drawImage(img, cx - iconSize / 2, cy - iconSize / 2, iconSize, iconSize)
  } else if (item) {
    ctx.fillStyle = '#ffffff'
    ctx.font = `700 ${Math.round(radius * 0.42)}px "Manrope", system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(getInitials(item.displayName || item.name), cx, cy)
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.22)'
    ctx.font = `500 ${Math.round(radius * 0.36)}px "JetBrains Mono", monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('—', cx, cy)
  }
}

async function renderKillerPng({
  killerName,
  killerPortraitPath,
  killerPowerPath,
  playerName,
  tierLabel,
  requiredMap,
  selectedPerks,
  selectedAddons,
  selectedOffering,
  hasViolation,
  maxRepetition,
  lang,
  t,
}) {
  await ensureFonts()
  const W = 1360
  const H = 880
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  const [logoImg, portraitImg, powerImg, offeringImg, ...restImgs] = await Promise.all([
    loadImage('./images/dbd-logo.png', { crossOrigin: false }),
    loadImage(getBbdImgUrl(killerPortraitPath, { forCanvas: true })),
    loadImage(getBbdImgUrl(killerPowerPath, { forCanvas: true })),
    selectedOffering
      ? loadImage(getBbdImgUrl(selectedOffering.icon, { forCanvas: true }))
      : Promise.resolve(null),
    ...selectedPerks.map((p) =>
      p ? loadImage(getBbdImgUrl(p.icon, { forCanvas: true })) : Promise.resolve(null)
    ),
    ...selectedAddons.map((a) =>
      a ? loadImage(getBbdImgUrl(a.icon, { forCanvas: true })) : Promise.resolve(null)
    ),
  ])
  const perkImgs = restImgs.slice(0, 4)
  const addonImgs = restImgs.slice(4, 6)

  ctx.fillStyle = '#050507'
  ctx.fillRect(0, 0, W, H)

  const g1 = ctx.createRadialGradient(220, 420, 20, 220, 420, 620)
  g1.addColorStop(0, hasViolation ? 'rgba(224,58,72,0.30)' : 'rgba(224,58,72,0.18)')
  g1.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g1
  ctx.fillRect(0, 0, W, H)

  const g2 = ctx.createRadialGradient(1120, 260, 10, 1120, 260, 520)
  g2.addColorStop(0, 'rgba(158,100,219,0.13)')
  g2.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g2
  ctx.fillRect(0, 0, W, H)

  roundRect(ctx, 20, 20, W - 40, H - 40, 26)
  ctx.fillStyle = 'rgba(11, 11, 15, 0.94)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.11)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  if (logoImg) ctx.drawImage(logoImg, 44, 42, 52, 52)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillStyle = 'rgba(255,255,255,0.58)'
  ctx.font = '400 22px "DotGothic16", "Manrope", monospace'
  ctx.fillText(t.builderPngTitle, logoImg ? 110 : 44, 54)

  ctx.fillStyle = '#ffffff'
  ctx.font = '800 34px "Manrope", system-ui, sans-serif'
  const killerHeadline = playerName?.trim()
    ? `${killerName}  ·  ${playerName.trim()}`
    : killerName
  ctx.fillText(killerHeadline, logoImg ? 110 : 44, 88)

  const pillText = hasViolation ? t.builderPngBan : t.builderPngValid
  const pillColor = hasViolation ? '#e03a48' : '#53b888'
  const pillBg = hasViolation ? 'rgba(224,58,72,0.16)' : 'rgba(83,184,136,0.14)'
  roundRect(ctx, W - 242, 46, 198, 44, 22)
  ctx.fillStyle = pillBg
  ctx.fill()
  ctx.strokeStyle = pillColor
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = pillColor
  ctx.font = '700 15px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.fillText(pillText, W - 143, 68)

  ctx.strokeStyle = 'rgba(255,255,255,0.08)'
  ctx.beginPath()
  ctx.moveTo(44, 118)
  ctx.lineTo(W - 44, 118)
  ctx.stroke()

  roundRect(ctx, 44, 134, 286, 634, 22)
  ctx.fillStyle = '#08080b'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'
  ctx.lineWidth = 1.2
  ctx.stroke()

  if (portraitImg) {
    ctx.save()
    roundRect(ctx, 54, 144, 266, 486, 16)
    ctx.clip()
    const scale = Math.max(266 / portraitImg.width, 486 / portraitImg.height)
    const dw = portraitImg.width * scale
    const dh = portraitImg.height * scale
    ctx.drawImage(portraitImg, 54 + (266 - dw) / 2, 144 + (486 - dh) / 2, dw, dh)
    ctx.restore()
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.font = '800 26px "Manrope", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(killerName.replace(/^The\s+/i, '').toUpperCase(), 187, 380)
  }

  const capGrad = ctx.createLinearGradient(0, 480, 0, 634)
  capGrad.addColorStop(0, 'rgba(8,8,11,0)')
  capGrad.addColorStop(1, 'rgba(8,8,11,0.98)')
  ctx.fillStyle = capGrad
  roundRect(ctx, 54, 480, 266, 152, 16)
  ctx.fill()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#ff8a93'
  ctx.font = '700 13px "JetBrains Mono", monospace'
  ctx.fillText(
    `${t.builderPngKillerRole}${tierLabel ? ` · ${tierLabel.toUpperCase()}` : ''}`,
    70,
    654
  )

  ctx.fillStyle = '#ffffff'
  ctx.font = '800 32px "Manrope", system-ui, sans-serif'
  ctx.fillText(killerName, 70, 694)

  if (playerName?.trim()) {
    ctx.fillStyle = 'rgba(255,255,255,0.62)'
    ctx.font = '700 17px "Manrope", system-ui, sans-serif'
    ctx.fillText(playerName.trim(), 70, 734)
  }

  roundRect(ctx, 346, 134, 540, 634, 22)
  ctx.fillStyle = 'rgba(255,255,255,0.02)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.09)'
  ctx.lineWidth = 1.2
  ctx.stroke()

  const perkCoords = [
    { cx: 482, cy: 266 },
    { cx: 750, cy: 266 },
    { cx: 482, cy: 568 },
    { cx: 750, cy: 568 },
  ]
  for (let i = 0; i < 4; i++) {
    const { cx, cy } = perkCoords[i]
    const perk = selectedPerks[i]
    drawDiamondPerk(ctx, {
      cx,
      cy,
      half: 76,
      iconSize: 132,
      perk,
      img: perkImgs[i],
      stroke: 'rgba(224,58,72,0.85)',
      fill: '#211015',
      locked: false,
    })

    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillStyle = perk ? '#ffffff' : 'rgba(255,255,255,0.32)'
    ctx.font = perk ? '800 20px "Manrope", system-ui, sans-serif' : '600 15px "JetBrains Mono", monospace'
    if (perk) {
      wrapText(ctx, perk.displayName || perk.name, cx, cy + 114, 250, 24, 2)
    } else {
      ctx.fillText(t.builderSlot(i + 1), cx, cy + 118)
    }
  }

  roundRect(ctx, 902, 134, 414, 294, 22)
  ctx.fillStyle = 'rgba(158,100,219,0.05)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'
  ctx.lineWidth = 1.2
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = 'rgba(255,255,255,0.52)'
  ctx.font = '700 13px "JetBrains Mono", monospace'
  ctx.fillText(t.builderPngOffering, 924, 160)

  drawHexSlot(ctx, {
    cx: 1109,
    cy: 266,
    radius: 80,
    iconSize: 112,
    item: selectedOffering,
    img: offeringImg,
    stroke: 'rgba(176,120,235,0.9)',
    fill: '#1e122b',
  })

  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillStyle = selectedOffering ? '#ffffff' : 'rgba(255,255,255,0.32)'
  ctx.font = selectedOffering
    ? '800 20px "Manrope", system-ui, sans-serif'
    : '600 15px "JetBrains Mono", monospace'
  if (selectedOffering) {
    wrapText(ctx, selectedOffering.displayName || selectedOffering.name, 1109, 358, 376, 24, 2)
  } else {
    ctx.fillText(t.builderPngEmpty, 1109, 362)
  }

  roundRect(ctx, 902, 444, 414, 324, 22)
  ctx.fillStyle = 'rgba(255,255,255,0.02)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'
  ctx.lineWidth = 1.2
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = 'rgba(255,255,255,0.52)'
  ctx.font = '700 13px "JetBrains Mono", monospace'
  ctx.fillText(t.builderPngPowerAddons, 924, 470)

  drawSquareSlot(ctx, {
    cx: 976,
    cy: 584,
    size: 118,
    iconSize: 100,
    item: { name: killerName, displayName: killerName },
    img: powerImg,
    stroke: 'rgba(255,255,255,0.24)',
    fill: '#111116',
  })

  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillStyle = 'rgba(255,255,255,0.52)'
  ctx.font = '700 14px "JetBrains Mono", monospace'
  ctx.fillText(t.builderPowerLabel.toUpperCase(), 976, 658)

  const addonCenters = [1110, 1244]
  for (let i = 0; i < 2; i++) {
    const addon = selectedAddons[i]
    const st = addon ? getRarityStyle(addon.rarity) : null
    drawSquareSlot(ctx, {
      cx: addonCenters[i],
      cy: 584,
      size: 118,
      iconSize: 98,
      item: addon,
      img: addonImgs[i],
      stroke: st ? st.stroke : 'rgba(255,255,255,0.16)',
      fill: st ? st.fill : 'rgba(255,255,255,0.03)',
      showPlus: true,
    })

    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillStyle = addon ? '#ffffff' : 'rgba(255,255,255,0.32)'
    ctx.font = addon
      ? '700 15px "Manrope", system-ui, sans-serif'
      : '600 13px "JetBrains Mono", monospace'
    if (addon) {
      wrapText(ctx, addon.displayName || addon.name, addonCenters[i], 656, 128, 19, 2)
    } else {
      ctx.fillText(`${t.builderAddonLabel} ${i + 1}`, addonCenters[i], 660)
    }
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.08)'
  ctx.beginPath()
  ctx.moveTo(44, 788)
  ctx.lineTo(W - 44, 788)
  ctx.stroke()

  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillStyle = 'rgba(255,255,255,0.48)'
  ctx.font = '600 14px "JetBrains Mono", monospace'
  ctx.fillText(`${t.builderPngMapLabel}: `, 44, 822)
  const mapLabelW = ctx.measureText(`${t.builderPngMapLabel}: `).width
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 20px "Manrope", system-ui, sans-serif'
  ctx.fillText(requiredMap || t.builderPngMapFallback, 44 + mapLabelW, 822)

  ctx.textAlign = 'right'
  ctx.fillStyle = 'rgba(255,255,255,0.48)'
  ctx.font = '600 13px "JetBrains Mono", monospace'
  ctx.fillText(
    t.builderPngFooterMeta(maxRepetition, new Date().toLocaleDateString(lang === 'en' ? 'en-US' : 'ru-RU')),
    W - 44,
    822
  )

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

async function renderSurvivorSquadPng({
  killerName,
  killerPortraitPath,
  teamName,
  survTierLabel,
  isSurvPerkless,
  requiredMap,
  survivors,
  reservePerks,
  hasViolation,
  maxRepetition,
  lang,
  t,
}) {
  await ensureFonts()
  const W = 1440
  const H = 1780
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  const flatPerks = survivors.flatMap((s) => s.perks)
  const flatItems = survivors.map((s) => s.item)
  const flatAddons = survivors.flatMap((s) => s.addons)
  const flatOfferings = survivors.map((s) => s.offering)
  const safeReserve = reservePerks || [null, null, null, null, null, null]

  const loadSlotList = (list) =>
    list.map((el) =>
      el ? loadImage(getBbdImgUrl(el.icon, { forCanvas: true })) : Promise.resolve(null)
    )

  const [logoImg, portraitImg, ...allImgs] = await Promise.all([
    loadImage('./images/dbd-logo.png', { crossOrigin: false }),
    loadImage(getBbdImgUrl(killerPortraitPath, { forCanvas: true })),
    ...loadSlotList(flatPerks),
    ...loadSlotList(flatItems),
    ...loadSlotList(flatAddons),
    ...loadSlotList(flatOfferings),
    ...loadSlotList(safeReserve),
  ])

  const perkImgs = allImgs.slice(0, 16)
  const itemImgs = allImgs.slice(16, 20)
  const addonImgs = allImgs.slice(20, 28)
  const offeringImgs = allImgs.slice(28, 32)
  const reserveImgs = allImgs.slice(32, 38)

  ctx.fillStyle = '#050507'
  ctx.fillRect(0, 0, W, H)

  const g1 = ctx.createRadialGradient(280, 200, 30, 280, 200, 760)
  g1.addColorStop(0, 'rgba(83,184,136,0.16)')
  g1.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g1
  ctx.fillRect(0, 0, W, H)

  const g2 = ctx.createRadialGradient(1220, 1520, 30, 1220, 1520, 680)
  g2.addColorStop(0, 'rgba(226,147,75,0.13)')
  g2.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g2
  ctx.fillRect(0, 0, W, H)

  roundRect(ctx, 20, 20, W - 40, H - 40, 28)
  ctx.fillStyle = 'rgba(11, 11, 15, 0.94)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.11)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  if (portraitImg) {
    ctx.save()
    roundRect(ctx, 42, 40, 86, 102, 16)
    ctx.clip()
    const sc = Math.max(86 / portraitImg.width, 102 / portraitImg.height)
    ctx.drawImage(
      portraitImg,
      42 + (86 - portraitImg.width * sc) / 2,
      40 + (102 - portraitImg.height * sc) / 2,
      portraitImg.width * sc,
      portraitImg.height * sc
    )
    ctx.restore()
    roundRect(ctx, 42, 40, 86, 102, 16)
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  const headX = portraitImg ? 148 : 44
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'

  if (logoImg) ctx.drawImage(logoImg, headX, 42, 26, 26)
  ctx.fillStyle = 'rgba(255,255,255,0.62)'
  ctx.font = '400 22px "DotGothic16", "Manrope", monospace'
  ctx.fillText(t.builderPngTitle, logoImg ? headX + 34 : headX, 55)

  ctx.fillStyle = '#ff8a93'
  ctx.font = '800 36px "Manrope", system-ui, sans-serif'
  const vsPrefix = 'VS '
  ctx.fillText(vsPrefix, headX, 96)
  const vsW = ctx.measureText(vsPrefix).width
  ctx.fillStyle = '#ffffff'
  ctx.fillText(killerName, headX + vsW, 96)

  ctx.fillStyle = 'rgba(255,255,255,0.65)'
  ctx.font = '700 17px "Manrope", system-ui, sans-serif'
  const subParts = []
  if (teamName?.trim()) subParts.push(teamName.trim())
  subParts.push('DBDRANKED')
  if (survTierLabel) subParts.push(survTierLabel)
  ctx.fillText(subParts.join('  ·  '), headX, 132)

  const pillText = hasViolation ? t.builderPngBan : t.builderPngValid
  const pillColor = hasViolation ? '#e03a48' : '#53b888'
  const pillBg = hasViolation ? 'rgba(224,58,72,0.16)' : 'rgba(83,184,136,0.15)'
  roundRect(ctx, W - 252, 66, 208, 46, 23)
  ctx.fillStyle = pillBg
  ctx.fill()
  ctx.strokeStyle = pillColor
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = pillColor
  ctx.font = '700 16px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.fillText(pillText, W - 148, 89)

  ctx.strokeStyle = 'rgba(255,255,255,0.08)'
  ctx.beginPath()
  ctx.moveTo(42, 160)
  ctx.lineTo(W - 42, 160)
  ctx.stroke()

  const startY = 176
  const rowH = 292
  const rowGap = 14

  for (let sIdx = 0; sIdx < 4; sIdx++) {
    const surv = survivors[sIdx]
    const ry = startY + sIdx * (rowH + rowGap)

    roundRect(ctx, 42, ry, W - 84, rowH, 22)
    ctx.fillStyle = 'rgba(255,255,255,0.025)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.09)'
    ctx.lineWidth = 1.2
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#8ae0b5'
    ctx.font = '700 14px "JetBrains Mono", monospace'
    const tagTxt = `SURVIVOR ${sIdx + 1}`
    ctx.fillText(tagTxt, 68, ry + 28)

    if (surv.name?.trim()) {
      const tagW = ctx.measureText(tagTxt).width
      ctx.fillStyle = '#ffffff'
      ctx.font = '800 20px "Manrope", system-ui, sans-serif'
      ctx.fillText(`·  ${surv.name.trim()}`, 68 + tagW + 14, ry + 28)
    }

    const iconY = ry + 132

    for (let pIdx = 0; pIdx < 4; pIdx++) {
      const perk = surv.perks[pIdx]
      const img = perkImgs[sIdx * 4 + pIdx]
      const cx = 136 + pIdx * 176

      drawDiamondPerk(ctx, {
        cx,
        cy: iconY,
        half: 56,
        iconSize: 98,
        perk,
        img,
        stroke: 'rgba(83,184,136,0.85)',
        fill: '#0f1f18',
        locked: isSurvPerkless && pIdx >= 2,
      })

      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillStyle = perk ? '#ffffff' : 'rgba(255,255,255,0.32)'
      ctx.font = perk ? '800 18px "Manrope", system-ui, sans-serif' : '600 14px "JetBrains Mono", monospace'
      if (perk) {
        wrapText(ctx, perk.displayName || perk.name, cx, ry + 220, 166, 22, 2)
      } else {
        ctx.fillText(
          isSurvPerkless && pIdx >= 2 ? t.builderPngLocked : t.builderSlot(pIdx + 1),
          cx,
          ry + 224
        )
      }
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.09)'
    ctx.beginPath()
    ctx.moveTo(762, ry + 54)
    ctx.lineTo(762, ry + rowH - 22)
    ctx.stroke()

    const item = surv.item
    drawSquareSlot(ctx, {
      cx: 846,
      cy: iconY,
      size: 118,
      iconSize: 98,
      item,
      img: itemImgs[sIdx],
      stroke: 'rgba(91,151,226,0.88)',
      fill: '#101928',
    })
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillStyle = item ? '#d8e8ff' : 'rgba(255,255,255,0.32)'
    ctx.font = item ? '800 16px "Manrope", system-ui, sans-serif' : '600 13px "JetBrains Mono", monospace'
    if (item) {
      wrapText(ctx, item.displayName || item.name, 846, ry + 216, 144, 20, 2)
    } else {
      ctx.fillText(t.builderItemLabel, 846, ry + 222)
    }

    const survAddonCx = [988, 1122]
    for (let aIdx = 0; aIdx < 2; aIdx++) {
      const addon = surv.addons[aIdx]
      drawSquareSlot(ctx, {
        cx: survAddonCx[aIdx],
        cy: iconY,
        size: 112,
        iconSize: 92,
        item: addon,
        img: addonImgs[sIdx * 2 + aIdx],
        stroke: 'rgba(226,147,75,0.85)',
        fill: '#1d150d',
        showPlus: true,
      })
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillStyle = addon ? '#ffffff' : 'rgba(255,255,255,0.30)'
      ctx.font = addon ? '700 15px "Manrope", system-ui, sans-serif' : '600 13px "JetBrains Mono", monospace'
      if (addon) {
        wrapText(ctx, addon.displayName || addon.name, survAddonCx[aIdx], ry + 216, 126, 19, 2)
      } else {
        ctx.fillText(`${t.builderAddonLabel} ${aIdx + 1}`, survAddonCx[aIdx], ry + 222)
      }
    }

    const off = surv.offering
    drawHexSlot(ctx, {
      cx: 1296,
      cy: iconY,
      radius: 64,
      iconSize: 88,
      item: off,
      img: offeringImgs[sIdx],
      stroke: 'rgba(176,120,235,0.9)',
      fill: '#1e122b',
    })
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillStyle = off ? '#e8d6ff' : 'rgba(255,255,255,0.32)'
    ctx.font = off ? '800 16px "Manrope", system-ui, sans-serif' : '600 13px "JetBrains Mono", monospace'
    if (off) {
      wrapText(ctx, off.displayName || off.name, 1296, ry + 216, 168, 20, 2)
    } else {
      ctx.fillText(t.builderOfferingLabel, 1296, ry + 222)
    }
  }

  const reserveY = startY + 4 * (rowH + rowGap) + 4
  const reserveH = 276
  roundRect(ctx, 42, reserveY, W - 84, reserveH, 22)
  ctx.fillStyle = 'rgba(226, 147, 75, 0.055)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(226, 147, 75, 0.34)'
  ctx.lineWidth = 1.4
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#f6ba80'
  ctx.font = '700 15px "JetBrains Mono", monospace'
  ctx.fillText(t.builderPngReserveTitle, 68, reserveY + 28)

  ctx.textAlign = 'right'
  ctx.fillStyle = 'rgba(255,255,255,0.52)'
  ctx.fillText(`${safeReserve.filter(Boolean).length}/6`, W - 68, reserveY + 28)

  for (let rIdx = 0; rIdx < 6; rIdx++) {
    const perk = safeReserve[rIdx]
    const img = reserveImgs[rIdx]
    const cx = 155 + rIdx * 226
    const cy = reserveY + 124
    const locked = isSurvPerkless && rIdx >= 2

    drawDiamondPerk(ctx, {
      cx,
      cy,
      half: 52,
      iconSize: 92,
      perk,
      img,
      stroke: 'rgba(226,147,75,0.88)',
      fill: '#1e160d',
      locked,
    })

    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillStyle = perk ? '#ffffff' : 'rgba(255,255,255,0.32)'
    ctx.font = perk ? '800 17px "Manrope", system-ui, sans-serif' : '600 14px "JetBrains Mono", monospace'
    if (perk) {
      wrapText(ctx, perk.displayName || perk.name, cx, reserveY + 206, 212, 21, 2)
    } else {
      ctx.fillText(locked ? t.builderPngLocked : t.builderSlot(rIdx + 1), cx, reserveY + 212)
    }
  }

  const fy = H - 54
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'
  ctx.beginPath()
  ctx.moveTo(42, fy - 34)
  ctx.lineTo(W - 42, fy - 34)
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = 'rgba(255,255,255,0.48)'
  ctx.font = '600 14px "JetBrains Mono", monospace'
  ctx.fillText(`${t.builderPngMapLabel}: `, 42, fy)
  const labelW = ctx.measureText(`${t.builderPngMapLabel}: `).width
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 20px "Manrope", system-ui, sans-serif'
  ctx.fillText(requiredMap || t.builderPngMapFallback, 42 + labelW, fy)

  ctx.textAlign = 'right'
  ctx.fillStyle = 'rgba(255,255,255,0.48)'
  ctx.font = '600 13px "JetBrains Mono", monospace'
  ctx.fillText(
    t.builderPngFooterMeta(maxRepetition, new Date().toLocaleDateString(lang === 'en' ? 'en-US' : 'ru-RU')),
    W - 42,
    fy
  )

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

const makeEmptySquad = () => [
  { name: '', perks: [null, null, null, null], item: null, addons: [null, null], offering: null },
  { name: '', perks: [null, null, null, null], item: null, addons: [null, null], offering: null },
  { name: '', perks: [null, null, null, null], item: null, addons: [null, null], offering: null },
  { name: '', perks: [null, null, null, null], item: null, addons: [null, null], offering: null },
]

const makeEmptyReserve = () => [null, null, null, null, null, null]

export function BuildCreator({ lang, t }) {
  const [data, setData] = useState(null)
  const [selectedKillerName, setSelectedKillerName] = useState('The Onryo')
  const [side, setSide] = useState('survivor')
  const [pickerTab, setPickerTab] = useState('perks')
  const [teamName, setTeamName] = useState('')
  const [killerSlots, setKillerSlots] = useState([null, null, null, null])
  const [killerAddons, setKillerAddons] = useState([null, null])
  const [killerOffering, setKillerOffering] = useState(null)
  const [squad, setSquad] = useState(makeEmptySquad)
  const [reservePerks, setReservePerks] = useState(makeEmptyReserve)
  const [activeSurvIdx, setActiveSurvIdx] = useState(0)
  const [activeSlot, setActiveSlot] = useState(0)
  const [activeAddonSlot, setActiveAddonSlot] = useState(0)
  const [query, setQuery] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportNote, setExportNote] = useState('')

  useEffect(() => {
    let active = true
    loadDbdrData()
      .then((res) => {
        if (active) setData(res)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const computed = useMemo(
    () => resolveKillerBalance(data, selectedKillerName, lang),
    [data, selectedKillerName, lang]
  )

  const maxSlotsPerSurv =
    computed ? Math.min(4, computed.survAllowedList.length) : 4
  const maxReserveSlots =
    computed ? Math.min(6, computed.survAllowedList.length) : 6
  const isReserveActive = activeSurvIdx === RESERVE_IDX
  const activeSurv = !isReserveActive ? squad[activeSurvIdx] : null

  useEffect(() => {
    if (side === 'killer' && pickerTab === 'item') {
      setPickerTab('addons')
    }
  }, [side, pickerTab])

  useEffect(() => {
    if (!computed) return
    const kById = new Map(computed.killerAllowedList.map((p) => [String(p.id), p]))
    const sById = new Map(computed.survAllowedList.map((p) => [String(p.id), p]))
    const kAddonById = new Map(computed.killerAddonsAllowed.map((a) => [String(a.id), a]))
    const kOffById = new Map(computed.killerOfferingsAllowed.map((o) => [String(o.id), o]))
    const sItemById = new Map(computed.survItemsAllowed.map((it) => [String(it.id), it]))
    const sOffById = new Map(computed.survOfferingsAllowed.map((o) => [String(o.id), o]))

    setKillerSlots((prev) =>
      prev.map((p) => (p ? kById.get(String(p.id)) || null : null))
    )
    setKillerAddons((prev) =>
      prev.map((a) => (a ? kAddonById.get(String(a.id)) || null : null))
    )
    setKillerOffering((prev) => (prev ? kOffById.get(String(prev.id)) || null : null))

    setSquad((prev) =>
      prev.map((s) => {
        const nextItem = s.item ? sItemById.get(String(s.item.id)) || null : null
        const allowedTypeAddons = nextItem
          ? new Map(
              (computed.survItemAddonsByType[nextItem.type] || []).map((a) => [
                String(a.id),
                a,
              ])
            )
          : new Map()
        return {
          ...s,
          perks: s.perks.map((p, idx) =>
            idx < maxSlotsPerSurv && p ? sById.get(String(p.id)) || null : null
          ),
          item: nextItem,
          addons: nextItem
            ? s.addons.map((a) => (a ? allowedTypeAddons.get(String(a.id)) || null : null))
            : [null, null],
          offering: s.offering ? sOffById.get(String(s.offering.id)) || null : null,
        }
      })
    )
    setReservePerks((prev) =>
      prev.map((p, idx) =>
        idx < maxReserveSlots && p ? sById.get(String(p.id)) || null : null
      )
    )
    setActiveSlot((prev) => {
      if (side === 'killer') return Math.min(prev, 3)
      const limit = isReserveActive ? maxReserveSlots : maxSlotsPerSurv
      return Math.min(prev, Math.max(0, limit - 1))
    })
  }, [computed, maxSlotsPerSurv, maxReserveSlots, isReserveActive, side])

  const usedBySurvivor = useMemo(() => {
    const map = new Map()
    squad.forEach((s, sIdx) => {
      s.perks.forEach((p) => {
        if (p) map.set(String(p.id), sIdx)
      })
    })
    reservePerks.forEach((p) => {
      if (p) map.set(String(p.id), RESERVE_IDX)
    })
    return map
  }, [squad, reservePerks])

  const killerComboViolations = useMemo(
    () => findComboViolations(killerSlots, computed?.killerCombos || []),
    [killerSlots, computed]
  )

  const squadComboViolations = useMemo(
    () =>
      squad.flatMap((s, idx) =>
        findComboViolations(s.perks, computed?.survCombos || []).map((pair) => ({
          survIdx: idx,
          pair,
        }))
      ),
    [squad, computed]
  )

  const hasViolation =
    side === 'killer' ? killerComboViolations.length > 0 : squadComboViolations.length > 0

  const currentSurvAllowedAddons = useMemo(() => {
    if (!computed || !activeSurv?.item) return []
    return computed.survItemAddonsByType[activeSurv.item.type] || []
  }, [computed, activeSurv])

  const activePool = useMemo(() => {
    if (!computed) return []
    if (pickerTab === 'perks') {
      return side === 'killer' ? computed.killerAllowedList : computed.survAllowedList
    }
    if (pickerTab === 'item') {
      return computed.survItemsAllowed
    }
    if (pickerTab === 'addons') {
      return side === 'killer' ? computed.killerAddonsAllowed : currentSurvAllowedAddons
    }
    if (pickerTab === 'offering') {
      return side === 'killer' ? computed.killerOfferingsAllowed : computed.survOfferingsAllowed
    }
    return []
  }, [computed, pickerTab, side, currentSurvAllowedAddons])

  const filteredPool = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return activePool
    return activePool.filter(
      (el) =>
        (el.displayName || '').toLowerCase().includes(q) ||
        (el.name || '').toLowerCase().includes(q) ||
        (el.displayCharacter || '').toLowerCase().includes(q) ||
        (el.character || '').toLowerCase().includes(q) ||
        (el.displayType || '').toLowerCase().includes(q)
    )
  }, [activePool, query])

  const switchSide = (nextSide) => {
    setSide(nextSide)
    setQuery('')
    if (nextSide === 'killer' && pickerTab === 'item') {
      setPickerTab('perks')
    }
  }

  const pickPerk = (perk) => {
    const perkId = String(perk.id)

    if (side === 'killer') {
      const existingIdx = killerSlots.findIndex((p) => p && String(p.id) === perkId)
      if (existingIdx !== -1) {
        setKillerSlots((prev) => prev.map((p, i) => (i === existingIdx ? null : p)))
        setActiveSlot(existingIdx)
        return
      }
      const targetIdx =
        !killerSlots[activeSlot]
          ? activeSlot
          : killerSlots.findIndex((p) => !p)
      const finalIdx = targetIdx !== -1 ? targetIdx : activeSlot
      const next = killerSlots.map((p, i) => (i === finalIdx ? perk : p))
      setKillerSlots(next)
      const nextEmpty = next.findIndex((p) => !p)
      if (nextEmpty !== -1) setActiveSlot(nextEmpty)
      return
    }

    const ownerIdx = usedBySurvivor.get(perkId)
    if (ownerIdx !== undefined) {
      if (ownerIdx === activeSurvIdx) {
        if (isReserveActive) {
          setReservePerks((prev) =>
            prev.map((p) => (p && String(p.id) === perkId ? null : p))
          )
        } else {
          setSquad((prev) =>
            prev.map((s, sIdx) =>
              sIdx === activeSurvIdx
                ? { ...s, perks: s.perks.map((p) => (p && String(p.id) === perkId ? null : p)) }
                : s
            )
          )
        }
      } else {
        setActiveSurvIdx(ownerIdx)
      }
      return
    }

    if (isReserveActive) {
      const targetIdx =
        activeSlot < maxReserveSlots && !reservePerks[activeSlot]
          ? activeSlot
          : reservePerks.findIndex((p, idx) => idx < maxReserveSlots && !p)
      const finalIdx =
        targetIdx !== -1 ? targetIdx : Math.min(activeSlot, Math.max(0, maxReserveSlots - 1))
      const nextReserve = reservePerks.map((p, i) => (i === finalIdx ? perk : p))
      setReservePerks(nextReserve)
      const nextEmpty = nextReserve.findIndex((p, idx) => idx < maxReserveSlots && !p)
      if (nextEmpty !== -1) setActiveSlot(nextEmpty)
      return
    }

    const cur = squad[activeSurvIdx].perks
    const targetIdx =
      activeSlot < maxSlotsPerSurv && !cur[activeSlot]
        ? activeSlot
        : cur.findIndex((p, idx) => idx < maxSlotsPerSurv && !p)
    const finalIdx = targetIdx !== -1 ? targetIdx : Math.min(activeSlot, maxSlotsPerSurv - 1)
    const nextPerks = cur.map((p, i) => (i === finalIdx ? perk : p))

    setSquad((prev) =>
      prev.map((s, sIdx) => (sIdx === activeSurvIdx ? { ...s, perks: nextPerks } : s))
    )

    const nextEmpty = nextPerks.findIndex((p, idx) => idx < maxSlotsPerSurv && !p)
    if (nextEmpty !== -1) setActiveSlot(nextEmpty)
  }

  const pickItem = (item) => {
    const targetSurvIdx = isReserveActive ? 0 : activeSurvIdx
    if (isReserveActive) setActiveSurvIdx(0)
    const current = squad[targetSurvIdx].item
    const isSame = current && String(current.id) === String(item.id)
    setSquad((prev) =>
      prev.map((s, idx) => {
        if (idx !== targetSurvIdx) return s
        if (isSame) return { ...s, item: null, addons: [null, null] }
        const sameType = s.item && s.item.type === item.type
        return {
          ...s,
          item,
          addons: sameType ? s.addons : [null, null],
        }
      })
    )
    if (!isSame && (computed?.survItemAddonsByType?.[item.type]?.length || 0) > 0) {
      setActiveAddonSlot(0)
    }
  }

  const pickAddon = (addon) => {
    const addonId = String(addon.id)

    if (side === 'killer') {
      const existingIdx = killerAddons.findIndex((a) => a && String(a.id) === addonId)
      if (existingIdx !== -1) {
        setKillerAddons((prev) => prev.map((a, i) => (i === existingIdx ? null : a)))
        setActiveAddonSlot(existingIdx)
        return
      }
      const targetIdx = !killerAddons[activeAddonSlot]
        ? activeAddonSlot
        : killerAddons.findIndex((a) => !a)
      const finalIdx = targetIdx !== -1 ? targetIdx : activeAddonSlot
      const next = killerAddons.map((a, i) => (i === finalIdx ? addon : a))
      setKillerAddons(next)
      const nextEmpty = next.findIndex((a) => !a)
      if (nextEmpty !== -1) setActiveAddonSlot(nextEmpty)
      return
    }

    if (isReserveActive || !activeSurv?.item) return
    const cur = activeSurv.addons
    const existingIdx = cur.findIndex((a) => a && String(a.id) === addonId)
    if (existingIdx !== -1) {
      setSquad((prev) =>
        prev.map((s, sIdx) =>
          sIdx === activeSurvIdx
            ? { ...s, addons: s.addons.map((a, i) => (i === existingIdx ? null : a)) }
            : s
        )
      )
      setActiveAddonSlot(existingIdx)
      return
    }
    const targetIdx = !cur[activeAddonSlot] ? activeAddonSlot : cur.findIndex((a) => !a)
    const finalIdx = targetIdx !== -1 ? targetIdx : activeAddonSlot
    const nextAddons = cur.map((a, i) => (i === finalIdx ? addon : a))
    setSquad((prev) =>
      prev.map((s, sIdx) => (sIdx === activeSurvIdx ? { ...s, addons: nextAddons } : s))
    )
    const nextEmpty = nextAddons.findIndex((a) => !a)
    if (nextEmpty !== -1) setActiveAddonSlot(nextEmpty)
  }

  const pickOffering = (offering) => {
    const offId = String(offering.id)
    if (side === 'killer') {
      setKillerOffering((prev) => (prev && String(prev.id) === offId ? null : offering))
      return
    }
    const targetSurvIdx = isReserveActive ? 0 : activeSurvIdx
    if (isReserveActive) setActiveSurvIdx(0)
    setSquad((prev) =>
      prev.map((s, sIdx) =>
        sIdx === targetSurvIdx
          ? { ...s, offering: s.offering && String(s.offering.id) === offId ? null : offering }
          : s
      )
    )
  }

  const clearKillerSlot = (idx) => {
    setKillerSlots((prev) => prev.map((p, i) => (i === idx ? null : p)))
    setActiveSlot(idx)
    setPickerTab('perks')
  }

  const clearAll = () => {
    if (side === 'killer') {
      setKillerSlots([null, null, null, null])
      setKillerAddons([null, null])
      setKillerOffering(null)
    } else {
      setSquad(makeEmptySquad())
      setReservePerks(makeEmptyReserve())
      setActiveSurvIdx(0)
    }
    setActiveSlot(0)
    setActiveAddonSlot(0)
  }

  const handleExportPng = async () => {
    if (!computed) return
    setExporting(true)
    setExportNote('')
    try {
      const blob =
        side === 'killer'
          ? await renderKillerPng({
              killerName: computed.activeKiller.displayName,
              killerPortraitPath: computed.activeKiller.portraitPath,
              killerPowerPath: computed.activeKiller.powerIconPath,
              playerName: teamName,
              tierLabel: computed.tierNames.join(' · '),
              requiredMap: computed.requiredMaps.join(' / '),
              selectedPerks: killerSlots,
              selectedAddons: killerAddons,
              selectedOffering: killerOffering,
              hasViolation: killerComboViolations.length > 0,
              maxRepetition: computed.maxRepetition,
              lang,
              t,
            })
          : await renderSurvivorSquadPng({
              killerName: computed.activeKiller.displayName,
              killerPortraitPath: computed.activeKiller.portraitPath,
              teamName,
              survTierLabel: computed.survTierNames.join(' · '),
              isSurvPerkless: computed.isSurvPerkless,
              requiredMap: computed.requiredMaps.join(' / '),
              survivors: squad,
              reservePerks,
              hasViolation: squadComboViolations.length > 0,
              maxRepetition: computed.maxRepetition,
              lang,
              t,
            })

      if (!blob) {
        setExportNote(t.builderExportError)
        return
      }
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const safeName = computed.activeKiller.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      a.href = url
      a.download =
        side === 'killer'
          ? `dvizhniki-killer-${safeName}.png`
          : `dvizhniki-4surv-vs-${safeName}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      setExportNote(t.builderSavedPng)
      setTimeout(() => setExportNote(''), 2500)
    } catch {
      setExportNote(t.builderExportError)
    } finally {
      setExporting(false)
    }
  }

  const totalSquadPerks = squad.reduce(
    (sum, s) => sum + s.perks.filter(Boolean).length,
    0
  )
  const totalReservePerks = reservePerks.filter(Boolean).length

  const pickerTabs = useMemo(() => {
    if (!computed) return []
    if (side === 'killer') {
      return [
        { id: 'perks', label: t.builderTabPerks, count: computed.killerAllowedList.length },
        { id: 'addons', label: t.builderTabAddons, count: computed.killerAddonsAllowed.length },
        {
          id: 'offering',
          label: t.builderTabOffering,
          count: computed.killerOfferingsAllowed.length,
        },
      ]
    }
    return [
      { id: 'perks', label: t.builderTabPerks, count: computed.survAllowedList.length },
      { id: 'item', label: t.builderTabItem, count: computed.survItemsAllowed.length },
      { id: 'addons', label: t.builderTabAddons, count: currentSurvAllowedAddons.length },
      { id: 'offering', label: t.builderTabOffering, count: computed.survOfferingsAllowed.length },
    ]
  }, [computed, side, t, currentSurvAllowedAddons])

  return (
    <section id="builds" className="scroll-mt-16 py-12 sm:py-20 pb-20 sm:pb-28">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-dot text-3xl sm:text-5xl text-white lowercase">
            {t.builderHeading}
          </h2>
          <p className="mt-2.5 text-sm text-white/65 lowercase max-w-2xl">
            {t.builderSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={clearAll}
          className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/14 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white/80 hover:text-white transition-colors cursor-pointer lowercase"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {t.builderClearAll}
        </button>
      </div>

      {!computed ? (
        <div className="mt-10 lane-card p-8 text-sm text-white/55 lowercase">
          {t.builderLoading}
        </div>
      ) : (
        <div
          className={`mt-10 grid grid-cols-1 gap-6 items-stretch builder-spring-grid ${
            side === 'survivor'
              ? 'lg:grid-cols-[1.46fr_1fr]'
              : 'lg:grid-cols-[1.02fr_1.12fr]'
          }`}
        >
          <div
            className={`min-w-0 lane-card p-4 sm:p-6 flex flex-col gap-4 builder-spring-panel ${
              side === 'survivor' ? 'lg:h-[940px]' : 'lg:h-[680px]'
            }`}
          >
            <div className="grid grid-cols-2 gap-1.5 rounded-full border border-white/12 bg-black/60 p-1">
              {[
                { id: 'survivor', label: t.builderSurvSide },
                { id: 'killer', label: t.builderKillerSide },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => switchSide(s.id)}
                  className={`min-h-[40px] sm:min-h-0 rounded-full py-2 text-xs font-semibold transition-colors cursor-pointer lowercase ${
                    side === s.id
                      ? s.id === 'killer'
                        ? 'bg-[#e03a48] text-white'
                        : 'bg-[#53b888] text-black'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-white/45 lowercase">
                  {t.builderMatchKiller}
                </span>
                <KillerSelect
                  killers={computed.killerList}
                  value={computed.activeKiller.name}
                  onChange={setSelectedKillerName}
                  placeholder={lang === 'en' ? 'search killer...' : 'поиск мана...'}
                  emptyText={t.builderNotFound}
                  compact={true}
                />
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-white/45 lowercase">
                  {t.builderTeamOrNick}
                </span>
                <input
                  type="text"
                  maxLength={32}
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder={t.builderNickPlaceholder}
                  className="rounded-xl border border-white/16 bg-black/80 px-3 py-2 text-xs text-white placeholder:text-white/30 outline-none focus:border-white/45"
                />
              </label>
            </div>

            <div
              className={`rounded-2xl border border-white/10 p-4 flex-1 min-h-0 flex flex-col gap-3.5 overflow-y-auto ${
                side === 'killer'
                  ? 'bg-[radial-gradient(ellipse_at_top_left,rgba(224,58,72,0.11),transparent_55%),#08080b]'
                  : 'bg-[radial-gradient(ellipse_at_top_left,rgba(83,184,136,0.09),transparent_55%),#08080b]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {computed.activeKiller.portrait && (
                    <img
                      src={computed.activeKiller.portrait}
                      alt={computed.activeKiller.displayName}
                      referrerPolicy="no-referrer"
                      className="h-12 w-10 rounded-xl border border-white/15 bg-black object-cover shrink-0 shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                      {side === 'killer'
                        ? t.builderKillerSide
                        : `${t.builderSurvSide} vs ${computed.activeKiller.displayName}`}{' '}
                      · dbdranked
                    </div>
                    <div className="text-base sm:text-lg font-bold tracking-tight text-white truncate">
                      {teamName.trim() || computed.activeKiller.displayName}
                    </div>
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-mono shrink-0 ${
                    hasViolation
                      ? 'border-[#e03a48]/50 bg-[#e03a48]/15 text-[#ff8a93]'
                      : 'border-[#53b888]/40 bg-[#53b888]/12 text-[#8ae0b5]'
                  }`}
                >
                  {hasViolation
                    ? 'BAN'
                    : side === 'killer'
                      ? `${killerSlots.filter(Boolean).length}/4`
                      : `${totalSquadPerks}/${maxSlotsPerSurv * 4} · +${totalReservePerks}/${maxReserveSlots}`}
                </span>
              </div>

              {computed.isSurvPerkless && side === 'survivor' && (
                <div className="rounded-xl border border-[#e2934b]/35 bg-[#e2934b]/10 px-3 py-2 text-[11px] text-[#f6ba80] lowercase">
                  {t.builderPerklessWarning(
                    computed.activeKiller.displayName,
                    computed.survAllowedList.length
                  )}
                </div>
              )}

              {side === 'killer' ? (
                <div key="killer-loadout" className="spring-item my-auto flex flex-col gap-3.5 py-1">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {killerSlots.map((perk, idx) => {
                      const isActive = pickerTab === 'perks' && activeSlot === idx
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setPickerTab('perks')
                            if (perk) clearKillerSlot(idx)
                            else setActiveSlot(idx)
                          }}
                          className={`group relative flex flex-col items-center justify-center rounded-xl border p-2.5 min-h-[104px] transition-colors cursor-pointer ${
                            isActive
                              ? 'border-white/60 bg-white/[0.07]'
                              : perk
                                ? 'border-[#e03a48]/45 bg-[#190c10]'
                                : 'border-dashed border-white/15 bg-black/50 hover:border-white/30'
                          }`}
                        >
                          {perk ? (
                            <>
                              <span className="absolute right-1.5 top-1.5 flex sm:hidden sm:group-hover:flex h-4 w-4 items-center justify-center rounded-full bg-black/85 text-white/75">
                                <X className="h-3 w-3" />
                              </span>
                              <img
                                src={`${BBD_BASE}${perk.icon}`}
                                alt={perk.displayName}
                                referrerPolicy="no-referrer"
                                className="h-11 w-11 object-contain"
                              />
                              <span className="mt-1.5 text-[10px] leading-tight text-center text-white font-medium line-clamp-2">
                                {perk.displayName}
                              </span>
                            </>
                          ) : (
                            <span className="text-[11px] font-mono text-white/35">
                              {t.builderSlot(idx + 1)}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[1.45fr_0.95fr] gap-2.5">
                    <div className="rounded-xl border border-white/[0.08] bg-black/45 p-2.5 flex flex-col gap-2">
                      <div className="flex items-center justify-between text-[10px] font-mono text-white/45 lowercase">
                        <span>{t.builderPowerLabel} + {t.builderTabAddons}</span>
                        <span>{killerAddons.filter(Boolean).length}/2</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="flex flex-col items-center justify-center rounded-lg border border-white/10 bg-[#0d0d12] p-1.5 min-h-[82px]">
                          {computed.activeKiller.powerIcon ? (
                            <img
                              src={computed.activeKiller.powerIcon}
                              alt={computed.activeKiller.displayName}
                              referrerPolicy="no-referrer"
                              className="h-10 w-10 object-contain"
                            />
                          ) : (
                            <Sparkles className="h-5 w-5 text-white/30" />
                          )}
                          <span className="mt-1 text-[9px] font-mono text-white/45 lowercase">
                            {t.builderPowerLabel}
                          </span>
                        </div>

                        {killerAddons.map((addon, aIdx) => {
                          const isFocused = pickerTab === 'addons' && activeAddonSlot === aIdx
                          const raritySt = addon ? getRarityStyle(addon.rarity) : null
                          return (
                            <button
                              key={aIdx}
                              type="button"
                              onClick={() => {
                                setPickerTab('addons')
                                setActiveAddonSlot(aIdx)
                                if (addon) {
                                  setKillerAddons((prev) =>
                                    prev.map((a, i) => (i === aIdx ? null : a))
                                  )
                                }
                              }}
                              className={`group relative flex flex-col items-center justify-center rounded-lg border p-1.5 min-h-[82px] transition-colors cursor-pointer ${
                                isFocused
                                  ? 'border-white/60 bg-white/[0.08]'
                                  : addon
                                    ? `${raritySt.border} ${raritySt.bg}`
                                    : 'border-dashed border-white/15 bg-black/50 hover:border-white/30'
                              }`}
                            >
                              {addon ? (
                                <>
                                  <span className="absolute right-1 top-1 flex sm:hidden sm:group-hover:flex h-3.5 w-3.5 items-center justify-center rounded-full bg-black/85 text-white/75">
                                    <X className="h-2.5 w-2.5" />
                                  </span>
                                  <img
                                    src={`${BBD_BASE}${addon.icon}`}
                                    alt={addon.displayName}
                                    referrerPolicy="no-referrer"
                                    className="h-9 w-9 object-contain"
                                  />
                                  <span className="mt-1 text-[9px] leading-tight text-center text-white/90 line-clamp-2">
                                    {addon.displayName}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Plus className="h-3.5 w-3.5 text-white/25" />
                                  <span className="mt-1 text-[9px] font-mono text-white/35 lowercase">
                                    {t.builderAddonLabel} {aIdx + 1}
                                  </span>
                                </>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/[0.08] bg-black/45 p-2.5 flex flex-col gap-2">
                      <div className="flex items-center justify-between text-[10px] font-mono text-white/45 lowercase">
                        <span>{t.builderTabOffering}</span>
                        <span>{killerOffering ? '1/1' : '0/1'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPickerTab('offering')
                          if (killerOffering) setKillerOffering(null)
                        }}
                        className={`group relative flex-1 flex flex-col items-center justify-center rounded-lg border p-2 min-h-[82px] transition-colors cursor-pointer ${
                          pickerTab === 'offering'
                            ? 'border-[#b278eb]/70 bg-[#b278eb]/14'
                            : killerOffering
                              ? 'border-[#9e64db]/50 bg-[#1a1124]'
                              : 'border-dashed border-white/15 bg-black/50 hover:border-white/30'
                        }`}
                      >
                        {killerOffering ? (
                          <>
                            <span className="absolute right-1.5 top-1.5 flex sm:hidden sm:group-hover:flex h-4 w-4 items-center justify-center rounded-full bg-black/85 text-white/75">
                              <X className="h-2.5 w-2.5" />
                            </span>
                            <img
                              src={`${BBD_BASE}${killerOffering.icon}`}
                              alt={killerOffering.displayName}
                              referrerPolicy="no-referrer"
                              className="h-10 w-10 object-contain"
                            />
                            <span className="mt-1 text-[10px] leading-tight text-center text-white/90 line-clamp-2">
                              {killerOffering.displayName}
                            </span>
                          </>
                        ) : (
                          <>
                            <Hexagon className="h-4 w-4 text-white/25" />
                            <span className="mt-1 text-[10px] font-mono text-white/35 lowercase">
                              {t.builderOfferingLabel}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div key="survivor-squad" className="flex flex-col gap-2">
                  {squad.map((surv, sIdx) => {
                    const isActiveRow = activeSurvIdx === sIdx
                    return (
                      <div
                        key={sIdx}
                        onClick={() => setActiveSurvIdx(sIdx)}
                        style={{ animationDelay: `${sIdx * 45}ms` }}
                        className={`spring-item rounded-xl border p-2 transition-colors cursor-pointer ${
                          isActiveRow
                            ? 'border-[#53b888]/60 bg-[#53b888]/[0.07]'
                            : 'border-white/[0.08] bg-black/45 hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <input
                            type="text"
                            maxLength={24}
                            value={surv.name}
                            onFocus={() => setActiveSurvIdx(sIdx)}
                            onChange={(e) =>
                              setSquad((prev) =>
                                prev.map((s, idx) =>
                                  idx === sIdx ? { ...s, name: e.target.value } : s
                                )
                              )
                            }
                            placeholder={t.builderSurvNickPlaceholder(sIdx + 1)}
                            className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-white placeholder:text-white/35 outline-none"
                          />
                          <span className="text-[10px] font-mono text-white/45 shrink-0">
                            {surv.perks.filter(Boolean).length}/{maxSlotsPerSurv}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-1.5 items-stretch">
                          <div className="grid grid-cols-4 gap-1.5">
                            {surv.perks.map((perk, pIdx) => {
                              const locked = pIdx >= maxSlotsPerSurv
                              const isSlotFocused =
                                isActiveRow &&
                                pickerTab === 'perks' &&
                                activeSlot === pIdx &&
                                !locked
                              return (
                                <button
                                  key={pIdx}
                                  type="button"
                                  disabled={locked}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setActiveSurvIdx(sIdx)
                                    setPickerTab('perks')
                                    if (perk) {
                                      setSquad((prev) =>
                                        prev.map((s, idx) =>
                                          idx === sIdx
                                            ? {
                                                ...s,
                                                perks: s.perks.map((p, i) =>
                                                  i === pIdx ? null : p
                                                ),
                                              }
                                            : s
                                        )
                                      )
                                    }
                                    setActiveSlot(pIdx)
                                  }}
                                  className={`group relative flex flex-col items-center justify-center rounded-lg border p-1 min-h-[56px] transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                                    isSlotFocused
                                      ? 'border-white/60 bg-white/[0.08]'
                                      : perk
                                        ? 'border-[#53b888]/40 bg-[#0c1713]'
                                        : 'border-dashed border-white/14 bg-black/50 hover:border-white/30'
                                  }`}
                                >
                                  {perk ? (
                                    <>
                                      <span className="absolute right-0.5 top-0.5 flex sm:hidden sm:group-hover:flex h-3.5 w-3.5 items-center justify-center rounded-full bg-black/85 text-white/75">
                                        <X className="h-2.5 w-2.5" />
                                      </span>
                                      <img
                                        src={`${BBD_BASE}${perk.icon}`}
                                        alt={perk.displayName}
                                        referrerPolicy="no-referrer"
                                        className="h-7 w-7 object-contain"
                                      />
                                      <span className="mt-0.5 text-[9px] leading-tight text-center text-white/90 line-clamp-1">
                                        {perk.displayName}
                                      </span>
                                    </>
                                  ) : (
                                    <span className="text-[10px] font-mono text-white/30">
                                      {locked ? '×' : pIdx + 1}
                                    </span>
                                  )}
                                </button>
                              )
                            })}
                          </div>

                          <div className="grid grid-cols-4 gap-1 sm:border-l sm:border-white/[0.08] sm:pl-1.5">
                            <button
                              type="button"
                              title={surv.item?.displayName || t.builderItemLabel}
                              onClick={(e) => {
                                e.stopPropagation()
                                setActiveSurvIdx(sIdx)
                                setPickerTab('item')
                                if (surv.item) {
                                  setSquad((prev) =>
                                    prev.map((s, idx) =>
                                      idx === sIdx
                                        ? { ...s, item: null, addons: [null, null] }
                                        : s
                                    )
                                  )
                                }
                              }}
                              className={`group relative flex flex-col items-center justify-center rounded-lg border p-1 min-h-[56px] sm:w-[46px] transition-colors cursor-pointer ${
                                isActiveRow && pickerTab === 'item'
                                  ? 'border-[#5b97e2]/75 bg-[#5b97e2]/16'
                                  : surv.item
                                    ? 'border-[#5b97e2]/45 bg-[#0e1622]'
                                    : 'border-dashed border-white/14 bg-black/45 hover:border-white/30'
                              }`}
                            >
                              {surv.item ? (
                                <>
                                  <span className="absolute right-0.5 top-0.5 flex sm:hidden sm:group-hover:flex h-3 w-3 items-center justify-center rounded-full bg-black/85 text-white/75">
                                    <X className="h-2 w-2" />
                                  </span>
                                  <img
                                    src={`${BBD_BASE}${surv.item.icon}`}
                                    alt={surv.item.displayName}
                                    referrerPolicy="no-referrer"
                                    className="h-6 w-6 object-contain"
                                  />
                                  <span className="mt-0.5 text-[8px] leading-tight text-center text-[#c7dfff] line-clamp-1">
                                    {surv.item.displayName}
                                  </span>
                                </>
                              ) : (
                                <Package className="h-3.5 w-3.5 text-white/25" />
                              )}
                            </button>

                            {surv.addons.map((addon, aIdx) => {
                              const noItem = !surv.item
                              const isAddonFocused =
                                isActiveRow &&
                                pickerTab === 'addons' &&
                                activeAddonSlot === aIdx &&
                                !noItem
                              return (
                                <button
                                  key={aIdx}
                                  type="button"
                                  title={addon?.displayName || `${t.builderAddonLabel} ${aIdx + 1}`}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setActiveSurvIdx(sIdx)
                                    setActiveAddonSlot(aIdx)
                                    setPickerTab(noItem ? 'item' : 'addons')
                                    if (addon) {
                                      setSquad((prev) =>
                                        prev.map((s, idx) =>
                                          idx === sIdx
                                            ? {
                                                ...s,
                                                addons: s.addons.map((a, i) =>
                                                  i === aIdx ? null : a
                                                ),
                                              }
                                            : s
                                        )
                                      )
                                    }
                                  }}
                                  className={`group relative flex flex-col items-center justify-center rounded-lg border p-1 min-h-[56px] sm:w-[42px] transition-colors cursor-pointer ${
                                    noItem
                                      ? 'opacity-35 border-dashed border-white/10 bg-black/30 hover:opacity-60'
                                      : isAddonFocused
                                        ? 'border-[#e2934b]/75 bg-[#e2934b]/16'
                                        : addon
                                          ? 'border-[#e2934b]/45 bg-[#1b140d]'
                                          : 'border-dashed border-white/14 bg-black/45 hover:border-white/30'
                                  }`}
                                >
                                  {addon ? (
                                    <>
                                      <span className="absolute right-0.5 top-0.5 flex sm:hidden sm:group-hover:flex h-3 w-3 items-center justify-center rounded-full bg-black/85 text-white/75">
                                        <X className="h-2 w-2" />
                                      </span>
                                      <img
                                        src={`${BBD_BASE}${addon.icon}`}
                                        alt={addon.displayName}
                                        referrerPolicy="no-referrer"
                                        className="h-6 w-6 object-contain"
                                      />
                                      <span className="mt-0.5 text-[8px] leading-tight text-center text-white/85 line-clamp-1">
                                        {addon.displayName}
                                      </span>
                                    </>
                                  ) : (
                                    <Plus className="h-3 w-3 text-white/25" />
                                  )}
                                </button>
                              )
                            })}

                            <button
                              type="button"
                              title={surv.offering?.displayName || t.builderOfferingLabel}
                              onClick={(e) => {
                                e.stopPropagation()
                                setActiveSurvIdx(sIdx)
                                setPickerTab('offering')
                                if (surv.offering) {
                                  setSquad((prev) =>
                                    prev.map((s, idx) =>
                                      idx === sIdx ? { ...s, offering: null } : s
                                    )
                                  )
                                }
                              }}
                              className={`group relative flex flex-col items-center justify-center rounded-lg border p-1 min-h-[56px] sm:w-[46px] transition-colors cursor-pointer ${
                                isActiveRow && pickerTab === 'offering'
                                  ? 'border-[#b278eb]/75 bg-[#b278eb]/16'
                                  : surv.offering
                                    ? 'border-[#9e64db]/45 bg-[#191024]'
                                    : 'border-dashed border-white/14 bg-black/45 hover:border-white/30'
                              }`}
                            >
                              {surv.offering ? (
                                <>
                                  <span className="absolute right-0.5 top-0.5 flex sm:hidden sm:group-hover:flex h-3 w-3 items-center justify-center rounded-full bg-black/85 text-white/75">
                                    <X className="h-2 w-2" />
                                  </span>
                                  <img
                                    src={`${BBD_BASE}${surv.offering.icon}`}
                                    alt={surv.offering.displayName}
                                    referrerPolicy="no-referrer"
                                    className="h-6 w-6 object-contain"
                                  />
                                  <span className="mt-0.5 text-[8px] leading-tight text-center text-[#e3ccff] line-clamp-1">
                                    {surv.offering.displayName}
                                  </span>
                                </>
                              ) : (
                                <Hexagon className="h-3.5 w-3.5 text-white/25" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}

                  <div
                    onClick={() => {
                      setActiveSurvIdx(RESERVE_IDX)
                      setPickerTab('perks')
                    }}
                    style={{ animationDelay: '180ms' }}
                    className={`spring-item rounded-xl border p-2 transition-colors cursor-pointer ${
                      isReserveActive
                        ? 'border-[#e2934b]/65 bg-[#e2934b]/[0.08]'
                        : 'border-white/[0.08] bg-black/45 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-semibold text-[#f6ba80] lowercase">
                        {t.builderReserveTitle}
                      </span>
                      <span className="text-[10px] font-mono text-white/45 shrink-0">
                        {totalReservePerks}/{maxReserveSlots}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {reservePerks.map((perk, rIdx) => {
                        const locked = rIdx >= maxReserveSlots
                        const isSlotFocused =
                          isReserveActive && pickerTab === 'perks' && activeSlot === rIdx && !locked
                        return (
                          <button
                            key={rIdx}
                            type="button"
                            disabled={locked}
                            onClick={(e) => {
                              e.stopPropagation()
                              setActiveSurvIdx(RESERVE_IDX)
                              setPickerTab('perks')
                              if (perk) {
                                setReservePerks((prev) =>
                                  prev.map((p, i) => (i === rIdx ? null : p))
                                )
                              }
                              setActiveSlot(rIdx)
                            }}
                            className={`group relative flex flex-col items-center justify-center rounded-lg border p-1 min-h-[58px] transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                              isSlotFocused
                                ? 'border-white/60 bg-white/[0.08]'
                                : perk
                                  ? 'border-[#e2934b]/45 bg-[#1b140d]'
                                  : 'border-dashed border-white/14 bg-black/50 hover:border-white/30'
                            }`}
                          >
                            {perk ? (
                              <>
                                <span className="absolute right-0.5 top-0.5 flex sm:hidden sm:group-hover:flex h-3.5 w-3.5 items-center justify-center rounded-full bg-black/85 text-white/75">
                                  <X className="h-2.5 w-2.5" />
                                </span>
                                <img
                                  src={`${BBD_BASE}${perk.icon}`}
                                  alt={perk.displayName}
                                  referrerPolicy="no-referrer"
                                  className="h-7 w-7 object-contain"
                                />
                                <span className="mt-0.5 text-[9px] leading-tight text-center text-white/90 line-clamp-1">
                                  {perk.displayName}
                                </span>
                              </>
                            ) : (
                              <span className="text-[10px] font-mono text-white/30">
                                {locked ? '×' : rIdx + 1}
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="text-[10px] font-mono text-white/45 lowercase pt-0.5">
                    {t.builderUniqueNote(computed.maxRepetition)}
                  </div>
                </div>
              )}

              {hasViolation && (
                <div className="rounded-xl border border-[#e03a48]/40 bg-[#e03a48]/12 px-3 py-2 text-xs text-[#ff9ca4] flex items-start gap-2 lowercase">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    {t.builderComboBan}{' '}
                    {side === 'killer'
                      ? killerComboViolations
                          .map((pair) => pair.map((p) => p.displayName).join(' + '))
                          .join(', ')
                      : squadComboViolations
                          .map(
                            (v) =>
                              `${t.builderSurvTab(v.survIdx + 1)}: ${v.pair
                                .map((p) => p.displayName)
                                .join(' + ')}`
                          )
                          .join(', ')}
                  </span>
                </div>
              )}

              {computed.requiredMaps.length > 0 && (
                <div className="mt-auto flex items-center gap-2 text-[11px] text-white/65 border-t border-white/[0.07] pt-3">
                  <MapPin className="h-3.5 w-3.5 text-[#e03a48] shrink-0" />
                  <span className="truncate">{computed.requiredMaps.join(' / ')}</span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportPng}
                disabled={exporting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-black hover:bg-white/90 disabled:opacity-50 transition-colors cursor-pointer lowercase"
              >
                <Download className="h-4 w-4" />
                {exporting
                  ? t.builderGenerating
                  : side === 'survivor'
                    ? t.builderDownloadTeamPng
                    : t.builderDownloadPng}
              </button>
              {exportNote && (
                <div className="inline-flex items-center justify-center gap-1.5 text-xs text-[#8ae0b5] lowercase">
                  <Check className="h-3.5 w-3.5" />
                  {exportNote}
                </div>
              )}
            </div>
          </div>

          <div
            className={`min-w-0 lane-card p-4 sm:p-6 flex flex-col gap-4 builder-spring-panel ${
              side === 'survivor' ? 'lg:h-[940px]' : 'lg:h-[680px]'
            }`}
          >
            <div className="flex flex-col gap-3 shrink-0">
              <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap sm:overflow-visible no-scrollbar">
                {pickerTabs.map((tab) => {
                  const active = pickerTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setPickerTab(tab.id)
                        setQuery('')
                        if (side === 'survivor' && tab.id !== 'perks' && isReserveActive) {
                          setActiveSurvIdx(0)
                        }
                      }}
                      className={`shrink-0 rounded-full px-3 py-2 sm:py-1.5 text-xs font-semibold transition-colors cursor-pointer lowercase ${
                        active
                          ? 'bg-white text-black'
                          : 'border border-white/12 bg-white/[0.03] text-white/65 hover:text-white'
                      }`}
                    >
                      {tab.label}{' '}
                      <span className={active ? 'text-black/60' : 'text-white/40'}>
                        ({tab.count})
                      </span>
                    </button>
                  )
                })}
              </div>

              <label className="relative flex items-center w-full">
                <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-white/40" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    pickerTab === 'perks'
                      ? t.builderSearch
                      : lang === 'en'
                        ? 'search...'
                        : 'поиск...'
                  }
                  className="w-full rounded-full border border-white/14 bg-black/70 py-2.5 sm:py-1.5 pl-8 pr-3.5 text-xs text-white placeholder:text-white/35 outline-none focus:border-white/40"
                />
              </label>
            </div>

            {side === 'survivor' && pickerTab === 'addons' && !activeSurv?.item ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 py-12 text-center">
                <p className="text-xs text-white/55 lowercase max-w-xs">
                  {t.builderPickItemFirst}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (isReserveActive) setActiveSurvIdx(0)
                    setPickerTab('item')
                  }}
                  className="rounded-full border border-white/20 bg-white/[0.06] px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.12] transition-colors cursor-pointer lowercase"
                >
                  {t.builderGoToItems}
                </button>
              </div>
            ) : filteredPool.length === 0 ? (
              <div className="flex-1 flex items-center justify-center py-12 text-center text-sm text-white/45 lowercase">
                {activePool.length === 0 ? t.builderNoneAllowed : t.builderNotFound}
              </div>
            ) : (
              <div
                className={`grid gap-2 content-start flex-1 min-h-0 max-h-[460px] lg:max-h-none overflow-y-auto pr-1 ${
                  side === 'survivor'
                    ? 'grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-2 xl:grid-cols-2'
                    : 'grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3'
                }`}
              >
                {pickerTab === 'perks' &&
                  filteredPool.map((perk) => {
                    const perkId = String(perk.id)
                    const killerSlotIdx =
                      side === 'killer'
                        ? killerSlots.findIndex((p) => p && String(p.id) === perkId)
                        : -1
                    const chosenByCurrent =
                      side === 'killer'
                        ? killerSlotIdx !== -1
                        : isReserveActive
                          ? reservePerks.some((p) => p && String(p.id) === perkId)
                          : squad[activeSurvIdx].perks.some((p) => p && String(p.id) === perkId)
                    const ownerIdx =
                      side === 'survivor' ? usedBySurvivor.get(perkId) : undefined
                    const takenByOther = ownerIdx !== undefined && ownerIdx !== activeSurvIdx
                    const ownerLabel =
                      ownerIdx === RESERVE_IDX
                        ? t.builderReserveTag
                        : ownerIdx !== undefined
                          ? squad[ownerIdx]?.name?.trim() || t.builderTakenBy(ownerIdx + 1)
                          : null

                    return (
                      <button
                        key={perk.id}
                        type="button"
                        onClick={() => pickPerk(perk)}
                        className={`relative lane-inset p-2.5 flex items-center gap-2 text-left transition-colors cursor-pointer ${
                          chosenByCurrent
                            ? side === 'killer'
                              ? 'border-[#e03a48]/70 bg-[#e03a48]/18'
                              : isReserveActive
                                ? 'border-[#e2934b]/75 bg-[#e2934b]/18'
                                : 'border-[#53b888]/75 bg-[#53b888]/18'
                            : takenByOther
                              ? 'opacity-50 border-white/10 hover:opacity-80'
                              : 'hover:border-white/30'
                        }`}
                      >
                        {side === 'killer' && chosenByCurrent && (
                          <span className="absolute right-1.5 top-1 rounded border border-[#e03a48]/50 bg-[#e03a48]/25 px-1.5 py-0.5 text-[9px] font-mono text-[#ff9ca4]">
                            #{killerSlotIdx + 1}
                          </span>
                        )}
                        {side === 'survivor' && ownerIdx !== undefined && (
                          <span
                            className={`absolute right-1.5 top-1 max-w-[78px] truncate rounded px-1.5 py-0.5 text-[9px] font-mono lowercase ${
                              ownerIdx === RESERVE_IDX
                                ? chosenByCurrent
                                  ? 'border border-[#e2934b]/55 bg-[#e2934b]/28 text-[#ffd0a1]'
                                  : 'bg-[#e2934b]/20 text-[#f6ba80]'
                                : chosenByCurrent
                                  ? 'border border-[#53b888]/55 bg-[#53b888]/28 text-[#a6f0cb]'
                                  : 'bg-white/12 text-white/80'
                            }`}
                          >
                            {ownerLabel}
                          </span>
                        )}
                        <img
                          src={`${BBD_BASE}${perk.icon}`}
                          alt={perk.displayName}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="h-10 w-10 shrink-0 object-contain"
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-white leading-tight line-clamp-2">
                            {perk.displayName}
                          </div>
                          <div className="mt-0.5 text-[10px] text-white/45 truncate">
                            {perk.displayCharacter || t.perksCommon}
                          </div>
                        </div>
                      </button>
                    )
                  })}

                {pickerTab === 'item' &&
                  filteredPool.map((item) => {
                    const selected =
                      activeSurv?.item && String(activeSurv.item.id) === String(item.id)
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => pickItem(item)}
                        className={`relative lane-inset p-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#5b97e2]/75 bg-[#5b97e2]/18'
                            : 'hover:border-white/30'
                        }`}
                      >
                        {selected && (
                          <span className="absolute right-1.5 top-1 rounded border border-[#5b97e2]/55 bg-[#5b97e2]/25 px-1.5 py-0.5 text-[9px] font-mono text-[#c7dfff] lowercase">
                            {activeSurv?.name?.trim() || t.builderTakenBy(activeSurvIdx + 1)}
                          </span>
                        )}
                        <img
                          src={`${BBD_BASE}${item.icon}`}
                          alt={item.displayName}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="h-10 w-10 shrink-0 object-contain"
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-white leading-tight line-clamp-2">
                            {item.displayName}
                          </div>
                          <div className="mt-0.5 text-[10px] text-white/45 truncate">
                            {item.displayType}
                          </div>
                        </div>
                      </button>
                    )
                  })}

                {pickerTab === 'addons' &&
                  filteredPool.map((addon) => {
                    const addonId = String(addon.id)
                    const slotIdx =
                      side === 'killer'
                        ? killerAddons.findIndex((a) => a && String(a.id) === addonId)
                        : activeSurv?.addons.findIndex((a) => a && String(a.id) === addonId) ?? -1
                    const selected = slotIdx !== -1
                    const raritySt = side === 'killer' ? getRarityStyle(addon.rarity) : null

                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() => pickAddon(addon)}
                        className={`relative lane-inset p-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? side === 'killer'
                              ? 'border-[#e03a48]/75 bg-[#e03a48]/18'
                              : 'border-[#e2934b]/75 bg-[#e2934b]/18'
                            : raritySt
                              ? `${raritySt.border} hover:border-white/40`
                              : 'hover:border-white/30'
                        }`}
                      >
                        {selected && (
                          <span
                            className={`absolute right-1.5 top-1 rounded px-1.5 py-0.5 text-[9px] font-mono ${
                              side === 'killer'
                                ? 'border border-[#e03a48]/50 bg-[#e03a48]/25 text-[#ff9ca4]'
                                : 'border border-[#e2934b]/55 bg-[#e2934b]/25 text-[#ffd0a1]'
                            }`}
                          >
                            #{slotIdx + 1}
                          </span>
                        )}
                        <img
                          src={`${BBD_BASE}${addon.icon}`}
                          alt={addon.displayName}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="h-10 w-10 shrink-0 object-contain"
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-white leading-tight line-clamp-2">
                            {addon.displayName}
                          </div>
                          {side === 'survivor' && activeSurv?.item && (
                            <div className="mt-0.5 text-[10px] text-white/45 truncate">
                              {activeSurv.item.displayType}
                            </div>
                          )}
                        </div>
                      </button>
                    )
                  })}

                {pickerTab === 'offering' &&
                  filteredPool.map((off) => {
                    const offId = String(off.id)
                    const selected =
                      side === 'killer'
                        ? killerOffering && String(killerOffering.id) === offId
                        : activeSurv?.offering && String(activeSurv.offering.id) === offId
                    return (
                      <button
                        key={off.id}
                        type="button"
                        onClick={() => pickOffering(off)}
                        className={`relative lane-inset p-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#b278eb]/75 bg-[#b278eb]/18'
                            : 'hover:border-white/30'
                        }`}
                      >
                        {selected && (
                          <span className="absolute right-1.5 top-1 rounded border border-[#b278eb]/55 bg-[#b278eb]/25 px-1.5 py-0.5 text-[9px] font-mono text-[#e8d6ff] lowercase">
                            {side === 'killer'
                              ? '✓'
                              : activeSurv?.name?.trim() || t.builderTakenBy(activeSurvIdx + 1)}
                          </span>
                        )}
                        <img
                          src={`${BBD_BASE}${off.icon}`}
                          alt={off.displayName}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="h-10 w-10 shrink-0 object-contain"
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-white leading-tight line-clamp-2">
                            {off.displayName}
                          </div>
                        </div>
                      </button>
                    )
                  })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
