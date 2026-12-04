/**
 * Världskartan för globen. Laddas en gång från public/countries-50m.json (Natural Earth via world-atlas).
 * Varje land får sin ISO-kod (alfa-2) och en mittpunkt att snurra till.
 * Områden som saknar form i kartan får en punkt i stället, så att alla länder går att välja.
 */
import { geoArea, geoCentroid } from 'd3-geo'
import iso from 'i18n-iso-countries'
import { feature } from 'topojson-client'
import type { Feature, Geometry, MultiPolygon, Polygon } from 'geojson'

export interface WorldCountry {
  code: string
  feature?: Feature<Geometry>
  center: [number, number]
}

/** Mittpunkter (longitud, latitud) för områden som saknar form i kartan. */
const points: Record<string, [number, number]> = {
  BQ: [-68.26, 12.18],
  GF: [-53.1, 3.93],
  GI: [-5.35, 36.14],
  GP: [-61.55, 16.25],
  MQ: [-61.02, 14.64],
  RE: [55.53, -21.12],
  TV: [179.19, -8.52],
  YT: [45.17, -12.83],
  XK: [20.9, 42.6],
}

/** Mittpunkt i landets största del (så att t.ex. Frankrike inte hamnar i havet). */
function mainCenter(f: Feature<Geometry>): [number, number] {
  if (f.geometry.type !== 'MultiPolygon') return geoCentroid(f)
  const parts = (f.geometry as MultiPolygon).coordinates.map((c) => ({ type: 'Polygon', coordinates: c }) as Polygon)
  const biggest = parts.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a))
  return geoCentroid(biggest)
}

let cache: Promise<WorldCountry[]> | null = null

export function loadWorld(): Promise<WorldCountry[]> {
  if (!cache) {
    cache = fetch('/countries-50m.json')
      .then((r) => r.json())
      .then((topo) => {
        const fc = feature(topo, topo.objects.countries) as unknown as { features: Array<Feature<Geometry, { name: string }>> }
        const list: WorldCountry[] = []
        for (const f of fc.features) {
          const code = f.id ? iso.numericToAlpha2(String(f.id)) : f.properties.name === 'Kosovo' ? 'XK' : undefined
          if (!code || list.some((c) => c.code === code)) continue
          list.push({ code, feature: f, center: mainCenter(f) })
        }
        for (const [code, center] of Object.entries(points)) if (!list.some((c) => c.code === code)) list.push({ code, center })
        return list
      })
  }
  return cache
}
