// Geometry for TanzaniaMap: border, lakes and islands as [longitude, latitude] points, one projection, and the SVG paths built from them.
// Usage: import { project, LAND_PATH, … } from './tanzania-geo'. Points are traced by hand from real coordinates and are for illustration, not navigation.

export type LonLat = readonly [number, number];

export const MAP_SIZE = 720;

const ORIGIN_LON = 28.75;
const ORIGIN_LAT = -0.35;
const SCALE = 60; // viewBox units per degree of latitude
const LON_SQUEEZE = Math.cos((6.3 * Math.PI) / 180); // a degree of longitude is slightly shorter at Tanzania's latitude

/** Longitude/latitude (decimal degrees) to viewBox x/y. The only projection used anywhere on the map. */
export function project(lon: number, lat: number): { x: number; y: number } {
  return {
    x: Math.round((lon - ORIGIN_LON) * LON_SQUEEZE * SCALE * 10) / 10,
    y: Math.round((ORIGIN_LAT - lat) * SCALE * 10) / 10,
  };
}

/** True when a point falls inside the drawn area (with a small margin), so a bad coordinate never lands off the map. */
export function isOnMap(lon: number, lat: number): boolean {
  const { x, y } = project(lon, lat);
  return x >= 12 && x <= MAP_SIZE - 12 && y >= 12 && y <= MAP_SIZE - 12;
}

// Mainland, clockwise from the Uganda/Rwanda corner. Lake shores are followed so the lakes read as water.
const LAND: LonLat[] = [
  // 1°S border with Uganda
  [30.47, -1.06], [30.75, -1.0], [31.3, -1.0], [31.8, -1.0],
  // Lake Victoria shore: Bukoba, Emin Pasha Gulf, Mwanza Gulf, Speke Gulf, Musoma
  [31.82, -1.33], [31.72, -1.75], [31.66, -2.1], [31.76, -2.45], [31.95, -2.72], [32.22, -2.6], [32.5, -2.48],
  [32.76, -2.56], [32.8, -2.9], [32.9, -3.05], [33.0, -2.88], [32.96, -2.55], [33.2, -2.5], [33.5, -2.58], [33.78, -2.4], [33.95, -2.2],
  [33.6, -2.14], [33.35, -2.08], [33.45, -1.85], [33.62, -1.68], [33.82, -1.5], [33.97, -1.52], [33.93, -1.3],
  [34.0, -1.13], [34.07, -1.0],
  // Kenya border: straight to Namanga, around Kilimanjaro, Lake Jipe, down to the coast
  [35.0, -1.52], [36.0, -2.1], [36.79, -2.55], [37.5, -2.93], [37.7, -3.05], [37.72, -3.3], [37.66, -3.45],
  [37.78, -3.65], [38.5, -4.15], [39.2, -4.68],
  // Coast: Tanga, Pangani, Saadani, Bagamoyo, Dar es Salaam, Rufiji delta, Kilwa, Lindi, Mtwara, Ruvuma mouth
  [39.12, -5.07], [38.98, -5.43], [38.8, -6.02], [38.9, -6.42], [39.28, -6.82], [39.55, -7.0], [39.45, -7.4],
  [39.3, -7.8], [39.4, -8.3], [39.3, -8.6], [39.5, -8.95], [39.6, -9.4], [39.72, -10.0], [40.0, -10.15],
  [40.18, -10.27], [40.44, -10.47],
  // Ruvuma river, border with Mozambique
  [40.0, -10.78], [39.3, -11.12], [38.5, -11.38], [37.9, -11.52], [37.4, -11.72], [36.8, -11.58], [36.2, -11.62],
  [35.8, -11.45], [35.5, -11.58], [34.96, -11.57],
  // Lake Nyasa shore, north to Matema
  [34.8, -11.3], [34.68, -10.9], [34.6, -10.5], [34.55, -10.05], [34.35, -9.75], [34.05, -9.5], [33.93, -9.62],
  // Songwe river (Malawi), then Zambia to the Kalambo mouth
  [33.5, -9.6], [33.2, -9.5], [32.95, -9.4], [32.77, -9.3], [32.4, -9.13], [31.95, -9.05], [31.55, -8.78], [31.18, -8.6],
  // Lake Tanganyika shore: Kasanga, Kipili, Karema, Mahale, Kigoma
  [31.14, -8.46], [30.95, -8.15], [30.75, -7.8], [30.6, -7.43], [30.55, -7.15], [30.44, -6.82], [30.2, -6.7],
  [29.95, -6.5], [29.75, -6.2], [29.8, -5.95], [29.95, -5.6], [29.84, -5.2], [29.62, -4.88], [29.63, -4.62], [29.66, -4.45],
  // Burundi, then Rwanda along the Kagera
  [30.0, -4.3], [30.3, -3.9], [30.5, -3.55], [30.83, -3.25], [30.74, -3.0], [30.5, -2.92], [30.42, -2.65], [30.57, -2.4],
  [30.83, -2.35], [30.88, -2.05], [30.82, -1.65], [30.83, -1.33], [30.6, -1.07],
];

// Water is drawn underneath the land, so the edges that sit inside Tanzania are only rough; the land covers them.
const LAKE_VICTORIA: LonLat[] = [
  [31.8, -1.0], [31.75, -0.7], [31.9, -0.45], [34.05, -0.45], [34.15, -0.78], [34.07, -1.0], [34.0, -2.4], [32.9, -3.1],
  [31.6, -2.8], [31.6, -1.2],
];
const LAKE_TANGANYIKA: LonLat[] = [
  [29.66, -4.45], [29.55, -4.2], [29.4, -3.9], [29.35, -3.42], [29.2, -3.35], [29.1, -3.7], [29.15, -4.3], [29.1, -4.9],
  [29.1, -5.5], [29.2, -5.95], [29.4, -6.5], [29.75, -7.05], [30.1, -7.5], [30.35, -7.95], [30.55, -8.35], [30.78, -8.7],
  [31.1, -8.8], [31.2, -8.65], [31.3, -8.4], [30.9, -7.6], [30.7, -7.0], [30.3, -6.55], [30.0, -6.2], [30.05, -5.6],
  [29.85, -4.9], [29.8, -4.5],
];
const LAKE_NYASA: LonLat[] = [
  [34.0, -9.48], [33.9, -9.75], [33.95, -10.0], [34.1, -10.5], [34.2, -11.0], [34.28, -11.6], [34.2, -12.0], [34.85, -12.0],
  [34.9, -11.8], [34.96, -11.57], [35.1, -11.3], [34.8, -10.5], [34.7, -9.9], [34.3, -9.45],
];

const SMALL_LAKES: LonLat[][] = [
  // Rukwa
  [[31.75, -7.45], [32.0, -7.55], [32.35, -7.95], [32.7, -8.35], [32.72, -8.6], [32.45, -8.45], [32.1, -8.05], [31.82, -7.7]],
  // Eyasi
  [[34.7, -3.82], [34.95, -3.55], [35.25, -3.38], [35.35, -3.45], [35.1, -3.7], [34.85, -3.9]],
  // Manyara
  [[35.75, -3.4], [35.88, -3.45], [35.92, -3.7], [35.83, -3.82], [35.74, -3.65]],
  // Natron
  [[35.95, -2.2], [36.08, -2.25], [36.1, -2.55], [36.0, -2.65], [35.93, -2.45]],
];

const ISLANDS: LonLat[][] = [
  // Pemba
  [[39.68, -4.88], [39.8, -4.92], [39.87, -5.1], [39.84, -5.3], [39.75, -5.47], [39.65, -5.4], [39.63, -5.15], [39.66, -4.98]],
  // Unguja (Zanzibar): Nungwi, the east coast, Makunduchi, Kizimkazi, Menai Bay, Fumba, Stone Town
  [[39.3, -5.72], [39.4, -5.85], [39.5, -6.0], [39.57, -6.15], [39.56, -6.4], [39.47, -6.47], [39.4, -6.38], [39.36, -6.28],
   [39.28, -6.32], [39.21, -6.18], [39.2, -5.97], [39.24, -5.85]],
  // Mafia
  [[39.82, -7.63], [39.92, -7.68], [39.88, -7.85], [39.75, -7.98], [39.62, -8.0], [39.6, -7.9], [39.7, -7.78]],
  // Ukerewe, in Lake Victoria
  [[32.85, -2.0], [33.1, -1.93], [33.25, -2.03], [33.1, -2.12], [32.9, -2.1]],
];

/** High ground, drawn as contour rings: [lon, lat, radius in viewBox units, tilt in degrees]. */
export const HIGH_GROUND: ReadonlyArray<readonly [number, number, number, number]> = [
  [37.355, -3.067, 20, -20], // Kilimanjaro
  [36.75, -3.25, 11, 15], // Meru
  [35.58, -3.2, 15, 30], // Ngorongoro highlands
  [38.4, -4.8, 13, -35], // Usambara
  [37.65, -7.1, 11, 20], // Uluguru
  [36.6, -7.8, 17, 40], // Udzungwa
  [33.67, -9.13, 15, -15], // Rungwe and the Southern Highlands
  [29.92, -6.15, 9, 10], // Mahale
  [35.4, -8.7, 20, 55], // Kipengere / Njombe uplands
  [33.0, -5.2, 22, -30], // central plateau
];

type Point = { x: number; y: number };

/** A closed, gently rounded path through the points. Handles are kept short so straight borders stay straight. */
function closedPath(points: LonLat[], roundness = 0.14): string {
  const p: Point[] = points.map(([lon, lat]) => project(lon, lat));
  const n = p.length;
  const at = (i: number) => p[(i + n) % n];
  const fmt = (v: number) => (Math.round(v * 10) / 10).toString();

  const handle = (from: Point, a: Point, b: Point, limit: number, sign: 1 | -1): Point => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy) || 1;
    const reach = Math.min(length * roundness, limit / 3);
    return { x: from.x + (sign * dx * reach) / length, y: from.y + (sign * dy * reach) / length };
  };

  let d = `M${fmt(p[0].x)} ${fmt(p[0].y)}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const span = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const c1 = handle(p1, p0, p2, span, 1);
    const c2 = handle(p2, p1, p3, span, -1);
    d += `C${fmt(c1.x)} ${fmt(c1.y)} ${fmt(c2.x)} ${fmt(c2.y)} ${fmt(p2.x)} ${fmt(p2.y)}`;
  }
  return `${d}Z`;
}

export const LAND_PATH = closedPath(LAND);
export const LAKE_VICTORIA_PATH = closedPath(LAKE_VICTORIA, 0.08);
export const LAKE_TANGANYIKA_PATH = closedPath(LAKE_TANGANYIKA);
export const LAKE_NYASA_PATH = closedPath(LAKE_NYASA);
export const SMALL_LAKE_PATHS = SMALL_LAKES.map((lake) => closedPath(lake, 0.2));
export const ISLAND_PATHS = ISLANDS.map((island) => closedPath(island, 0.2));

/** Graticule every two degrees, with the label for each line. */
export const MERIDIANS = [30, 32, 34, 36, 38, 40].map((lon) => ({ label: `${lon}°E`, x: project(lon, 0).x }));
export const PARALLELS = [-2, -4, -6, -8, -10].map((lat) => ({ label: `${-lat}°S`, y: project(0, lat).y }));

/** Length of 200 km on the map, in viewBox units (one degree of latitude is about 111 km). */
export const SCALE_200KM = Math.round((200 / 111.32) * SCALE * 10) / 10;
