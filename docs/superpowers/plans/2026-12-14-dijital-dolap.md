# Dijital Dolap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A personal, iPhone-first PWA that turns mirror selfies and shop photos into cut-out PNG wardrobe items, lets the user compose outfits on a canvas, and logs/plans outfits on a calendar.

**Architecture:** React SPA, all data on-device in IndexedDB (Dexie). Image models run in a Web Worker via transformers.js behind a `Segmenter` interface so UI and tests never touch the real model. Pure functions (masks, stats, dates, taxonomy) carry the logic and the tests; screens are thin.

**Tech Stack:** Vite 8, React 19, TypeScript, React Router, Dexie 4, @huggingface/transformers 4, react-konva 19, JSZip 3, vite-plugin-pwa 2, Vitest 5 + @testing-library/react + fake-indexeddb + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-14-dijital-dolap-design.md`

## Global Constraints

- All UI copy is Turkish.
- Photos never leave the device. No network calls except downloading model weights and static assets.
- iPhone Safari is the primary target; layouts are phone-first (≥ 360 px wide) and usable on desktop.
- Bottom nav, in order: `Dolabım | + Ekle | Kombin | Takvim`.
- Calendar dates are local `YYYY-MM-DD` strings (user is in Türkiye, UTC+3) — never `toISOString().slice(0,10)`.
- Past calendar entries store item id lists by copy; editing an outfit never changes past days.
- Items are archived, never hard-deleted.

## Review Focus

1. **Full-size iPhone photos (12–48 MP).** Expect: images are downscaled to longest side 1024 px before the model and to 800 px for stored cutouts, without freezing the UI. → test in Task 4.
2. **Photo where nothing is detected** (bad light, only face). Expect: "Parça bulunamadı" message and a direct path to manual selection, not an empty screen. → test in Task 6.
3. **Deleting a category that still has items.** Expect: blocked with a message naming the item count; never orphaned items. → test in Task 3.
4. **Late-night use around midnight.** Expect: "today" is the local day, so an outfit logged at 01:00 lands on the correct date and planned→worn flips at local midnight. → test in Task 2.
5. **Importing a broken or foreign zip.** Expect: error message, existing wardrobe untouched. → test in Task 9.

---

### Task 1: Project scaffold, PWA shell, bottom nav

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/components/BottomNav.tsx`, `src/styles.css`, `src/test/setup.ts`, `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/apple-touch-icon.png`
- Test: `src/App.test.tsx`

**Interfaces:**
- Produces: routes `/dolap`, `/ekle`, `/kombin`, `/takvim` (default redirect `/` → `/dolap`), each rendering a placeholder page component from `src/pages/{Wardrobe,Add,Outfits,Calendar}Page.tsx`.

- [ ] **Step 1:** `npm create vite@latest . -- --template react-ts`; add deps listed in Tech Stack; Vitest env `jsdom`, setup file imports `fake-indexeddb/auto` and `@testing-library/jest-dom`.
- [ ] **Step 2: Failing test** `App.test.tsx › renders four nav links in order` — asserts link texts `["Dolabım","+ Ekle","Kombin","Takvim"]` and that `/` shows the Dolabım page heading.
- [ ] **Step 3:** Run `npx vitest run src/App.test.tsx` → FAIL.
- [ ] **Step 4:** Implement App with `BrowserRouter`, fixed bottom nav respecting `env(safe-area-inset-bottom)`. `vite-plugin-pwa` manifest: `name: "Dolabım"`, `display: "standalone"`, `lang: "tr"`, icons above; `index.html` has `apple-mobile-web-app-capable` and `apple-touch-icon`.
- [ ] **Step 5:** Run tests → PASS; `npm run build` succeeds.
- [ ] **Step 6:** Commit `feat: uygulama iskeleti ve alt menü`.

### Task 2: Data model, database, dates

**Files:**
- Create: `src/data/types.ts`, `src/data/db.ts`, `src/data/defaultCategories.ts`, `src/lib/dates.ts`
- Test: `src/data/db.test.ts`, `src/lib/dates.test.ts`

**Interfaces:**
- Produces (`types.ts`):
  ```ts
  type Category = { id: string; name: string; parentId: string | null; order: number }
  type Item = { id: string; categoryId: string; image: Blob; original: Blob | null; color: string; createdAt: number; archived: boolean }
  type OutfitPiece = { itemId: string; x: number; y: number; scale: number; rotation: number; z: number }
  type Outfit = { id: string; name: string; pieces: OutfitPiece[]; thumbnail: Blob; createdAt: number }
  type WearEntry = { id: string; date: string; outfitId: string | null; itemIds: string[]; thumbnail: Blob | null; createdAt: number }
  ```
- Produces (`db.ts`): `db` (Dexie, tables `categories`, `items` (index `categoryId`, `archived`), `outfits`, `wearEntries` (index `date`)); `seedDefaultCategories(): Promise<void>` (idempotent — only when `categories` is empty).
- Produces (`dates.ts`): `localDateKey(d: Date): string`, `todayKey(): string`, `isPlanned(dateKey: string, today: string): boolean` (true when `dateKey > today`).

- [ ] **Step 1: Failing tests**
  - `seedDefaultCategories creates spec taxonomy once` — after two calls, there are 7 roots named `Üst, Alt, Elbise / Tulum, Dış giyim, Ayakkabı, Çanta, Aksesuar`; `Üst` has children `Tişört, Uzun kollu tişört, Gömlek, Bluz, Kazak, Sweatshirt, Hırka`; total count unchanged by second call.
  - `localDateKey uses local time` — with `process.env.TZ = "Europe/Istanbul"`, `localDateKey(new Date("2026-12-14T22:30:00Z")) === "2026-12-15"`.
  - `isPlanned("2026-12-15","2026-12-14") === true`, same-day → `false`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; `defaultCategories.ts` holds the spec's full list verbatim (Alt: Pantolon, Jean, Etek, Şort; Dış giyim: Ceket, Mont, Kaban, Yelek; Ayakkabı: Spor ayakkabı, Bot, Topuklu, Sandalet, Babet; Aksesuar: Şapka, Kemer, Takı, Gözlük, Atkı; Elbise / Tulum and Çanta have no children). IDs via `crypto.randomUUID()`. Call seed from `main.tsx` before render, together with `navigator.storage?.persist?.()`.
- [ ] **Step 4:** Run → PASS. Set `TZ=Europe/Istanbul` in the vitest config `env`.
- [ ] **Step 5:** Commit `feat: veri modeli ve varsayılan kategoriler`.

### Task 3: Taxonomy editing and Dolabım screen

**Files:**
- Create: `src/data/categories.ts`, `src/pages/WardrobePage.tsx`, `src/components/ItemGrid.tsx`, `src/components/CategoryEditor.tsx`, `src/components/ItemDetail.tsx`
- Test: `src/data/categories.test.ts`, `src/pages/WardrobePage.test.tsx`

**Interfaces:**
- Consumes: `db`, types from Task 2.
- Produces (`categories.ts`): `addCategory(name: string, parentId: string | null): Promise<Category>`, `renameCategory(id: string, name: string): Promise<void>`, `deleteCategory(id: string): Promise<{ ok: true } | { ok: false; itemCount: number }>`, `getTree(): Promise<Array<Category & { children: Category[] }>>`, `archiveItem(id: string): Promise<void>`.
- Produces: `<ItemDetail itemId>` component (later extended by Task 8 with wear stats).

- [ ] **Step 1: Failing tests**
  - `deleteCategory refuses when items exist` — category with 2 non-archived items (directly or in a child) → `{ ok:false, itemCount:2 }`, category still present. Empty sub-category → `{ ok:true }`, removed. A root with children but no items → removes root and children.
  - `renameCategory rejects empty names` (trimmed) — throws, name unchanged.
  - `WardrobePage shows main tabs and sub-sections` — with seeded data and one item under `Uzun kollu tişört`, clicking tab `Üst` shows a section heading `Uzun kollu tişört` containing one image; archived items are not shown.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Main categories as horizontally scrollable tabs; each sub-category is a titled grid section (only sections with items, plus an "Diğer" section for items attached directly to the root). Color filter: row of swatches built from distinct `item.color` values, using `colorDistance < 40` (Task 4) to group. Edit mode (pencil icon) opens `CategoryEditor` for add/rename/delete; failed delete shows `"Bu başlıkta {n} parça var, önce taşı veya sil."`. Tapping an item opens `ItemDetail` with category change and "Dolaptan çıkar" (archive).
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: dolap ekranı ve kategori düzenleme`.

### Task 4: Image utilities

**Files:**
- Create: `src/lib/image.ts`
- Test: `src/lib/image.test.ts`

**Interfaces:**
- Produces:
  - `type Mask = { width: number; height: number; data: Uint8Array }` (1 = keep)
  - `fitSize(w: number, h: number, maxSide: number): { width: number; height: number }`
  - `loadImage(file: Blob, maxSide: number): Promise<ImageData>` — uses `createImageBitmap(file, { imageOrientation: "from-image" })`, draws to canvas at `fitSize`.
  - `maskBounds(mask: Mask, pad: number): { x: number; y: number; width: number; height: number } | null`
  - `cutout(image: ImageData, mask: Mask): ImageData` — RGBA with alpha 0 outside mask, cropped to `maskBounds(mask, 8)`.
  - `mergeMasks(a: Mask, b: Mask): Mask`, `subtractMask(a: Mask, b: Mask): Mask`
  - `dominantColor(image: ImageData): string` — hex, ignoring alpha < 128; median of a 4-bit-per-channel histogram's top bin.
  - `colorDistance(a: string, b: string): number` — Euclidean RGB.
  - `toPngBlob(image: ImageData): Promise<Blob>` (canvas `toBlob("image/png")`).
- Constants: `MODEL_MAX_SIDE = 1024`, `STORE_MAX_SIDE = 800`.

- [ ] **Step 1: Failing tests** (pure functions only; `loadImage`/`toPngBlob` are browser-checked in Task 6)
  - `fitSize(8064, 6048, 1024)` → `{ width:1024, height:768 }`; `fitSize(500, 300, 1024)` unchanged.
  - `maskBounds` of a 10×10 mask with ones in rows 2–4, cols 3–6, pad 1 → `{x:2,y:1,width:6,height:5}`; all-zero → `null`; padding clamps at edges.
  - `cutout` output is the bounded size; pixels outside mask have alpha 0, inside keep original RGBA.
  - `mergeMasks`/`subtractMask` element-wise OR / AND-NOT.
  - `dominantColor` of an image 70% `#1a2b8c`, 30% white → within distance 20 of `#1a2b8c`; fully transparent pixels ignored.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Use a minimal `ImageData` polyfill in `src/test/setup.ts` if jsdom lacks it.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: maske ve kesim yardımcıları`.

### Task 5: Segmenter (worker + label mapping)

**Files:**
- Create: `src/segment/types.ts`, `src/segment/labels.ts`, `src/segment/worker.ts`, `src/segment/client.ts`
- Test: `src/segment/labels.test.ts`

**Interfaces:**
- Consumes: `Mask` from Task 4.
- Produces:
  - `type Detection = { label: string; mainCategory: string; mask: Mask }`
  - `interface Segmenter { segmentClothes(img: ImageData): Promise<Detection[]>; removeBackground(img: ImageData): Promise<Mask>; onProgress(cb: (p: { status: string; progress: number }) => void): void }`
  - `toDetections(raw: Array<{ label: string; mask: Mask }>, minPixels: number): Detection[]`
  - `getSegmenter(): Segmenter` (singleton over the worker); `setSegmenterForTests(s: Segmenter)`.
- Models: clothes = `Xenova/segformer_b2_clothes` (pipeline `image-segmentation`); background = `briaai/RMBG-1.4` (pipeline `background-removal`; licence is non-commercial — fine for this personal app, revisit if it ever ships to others). Verify both IDs load in transformers.js 4 before wiring; if one doesn't, pick the closest ONNX equivalent and note it in the commit. `dtype: "q8"` (iPhone memory), `device: "webgpu"` if `navigator.gpu` else `"wasm"`.

- [ ] **Step 1: Failing tests** for `toDetections`:
  - Label mapping: `Upper-clothes→Üst`, `Pants→Alt`, `Skirt→Alt`, `Dress→Elbise / Tulum`, `Left-shoe`+`Right-shoe` merged into one `Ayakkabı` detection, `Bag→Çanta`, `Hat|Sunglasses|Belt|Scarf→Aksesuar`.
  - Body labels (`Background, Hair, Face, Left-arm, Right-arm, Left-leg, Right-leg`) dropped.
  - Detections smaller than `minPixels` dropped; empty input → `[]`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement `labels.ts`; `worker.ts` lazily creates the two pipelines, transfers `ImageData` in/out, posts download progress; `client.ts` wraps it with request ids and promises.
- [ ] **Step 4:** Run → PASS. Manual: `npm run dev`, call `getSegmenter().segmentClothes` from a scratch button on a sample photo, confirm masks come back (remove the button before commit).
- [ ] **Step 5:** Commit `feat: cihaz içi kıyafet tespiti`.

### Task 6: + Ekle screen and manual mask editor

**Files:**
- Create: `src/pages/AddPage.tsx`, `src/components/DetectionCard.tsx`, `src/components/MaskEditor.tsx`, `src/components/CategoryPicker.tsx`, `src/data/items.ts`
- Test: `src/pages/AddPage.test.tsx`, `src/data/items.test.ts`

**Interfaces:**
- Consumes: Tasks 2–5.
- Produces: `saveItem(input: { image: ImageData; original: Blob | null; categoryId: string }): Promise<Item>` — downsizes to `STORE_MAX_SIDE`, stores PNG, computes `color` via `dominantColor`.

- [ ] **Step 1: Failing tests** (fake `Segmenter` via `setSegmenterForTests`)
  - `mirror mode shows a card per detection with main category preselected` — fake returns Üst + Alt → two cards; Üst card's picker shows main `Üst`, sub unselected.
  - `saves only checked cards` — uncheck Alt, choose sub `Uzun kollu tişört`, tap `Kaydet` → one item in db under that category, `archived:false`, `color` set.
  - `nothing detected` — fake returns `[]` → text `Parça bulunamadı` and button `Elle seç` visible, which opens `MaskEditor`.
  - `product mode calls removeBackground once and shows one card`.
  - `Kaydet disabled until every checked card has a category`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Flow: choose `Ayna fotoğrafı` / `Ürün fotoğrafı` → `<input type="file" accept="image/*">` (iOS offers camera + library) → `loadImage(file, MODEL_MAX_SIDE)` → segment → cards. Product mode has a `Mankenli ürün` toggle that switches to the mirror pipeline (spec: mannequin photos use the mirror flow). First run shows model download progress (`Model indiriliyor %n — bir kez olur`). Each card: checkbox, cutout preview, `CategoryPicker` (main → sub), `Düzelt` (opens `MaskEditor` on that mask), `Orijinal kırpıyla kaydet` toggle (saves the bounded crop without alpha). Page-level `+ Elle parça ekle` opens `MaskEditor` with an empty mask.
  `MaskEditor`: full photo on a canvas with the mask tinted; tools `Boya` / `Sil` / `Çevir` (lasso: closed freehand path filled into the mask) and brush size slider; uses pointer events with `touch-action: none`; returns a `Mask` via `mergeMasks`/`subtractMask`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Manual on iPhone (or Safari responsive mode + a real iPhone photo): HEIC/portrait photo appears upright, a layered outfit can be split into jacket + shirt using `Çevir` and `Sil`.
- [ ] **Step 6:** Commit `feat: parça ekleme ve elle ayırma`.

### Task 7: Kombin canvas

**Files:**
- Create: `src/pages/OutfitsPage.tsx`, `src/components/OutfitCanvas.tsx`, `src/components/ItemDrawer.tsx`, `src/data/outfits.ts`
- Test: `src/data/outfits.test.ts`, `src/pages/OutfitsPage.test.tsx`

**Interfaces:**
- Consumes: `db`, `getTree`, item blobs.
- Produces: `saveOutfit(o: { id?: string; name: string; pieces: OutfitPiece[]; thumbnail: Blob }): Promise<Outfit>`, `deleteOutfit(id: string): Promise<void>`, `bringToFront(pieces: OutfitPiece[], itemId: string): OutfitPiece[]`, `sendToBack(...)` same signature; `<OutfitThumb outfitId>` for Task 8.

- [ ] **Step 1: Failing tests**
  - `bringToFront` sets the piece's `z` to max+1 and leaves others; `sendToBack` to min−1.
  - `saveOutfit with id updates in place` (same id, new name/pieces), without id creates.
  - `deleteOutfit does not touch wearEntries` — an entry referencing it keeps its `itemIds`.
  - `OutfitsPage lists saved outfits and opens editor` — `Yeni kombin` button opens canvas; list shows names.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement with react-konva: 3:4 stage fitted to width; tap item in bottom drawer (tabs by main category, filter by sub) adds it centred; `Transformer` for move/scale/rotate (pinch on touch); toolbar `Öne al`, `Arkaya al`, `Kaldır`; `Kaydet` asks name, exports `stage.toBlob({ pixelRatio: 1 })` (max 600 px) as thumbnail.
- [ ] **Step 4:** Run → PASS. Manual: drag and pinch work on iPhone without page scroll.
- [ ] **Step 5:** Commit `feat: kombin tuvali`.

### Task 8: Takvim and wear stats

**Files:**
- Create: `src/pages/CalendarPage.tsx`, `src/components/MonthGrid.tsx`, `src/components/DaySheet.tsx`, `src/data/wear.ts`
- Modify: `src/components/ItemDetail.tsx` (add stats)
- Test: `src/data/wear.test.ts`, `src/pages/CalendarPage.test.tsx`

**Interfaces:**
- Consumes: `localDateKey`, `todayKey`, `isPlanned`, `Outfit`, `<OutfitThumb>`.
- Produces: `addWearFromOutfit(date: string, outfitId: string): Promise<WearEntry>` (copies `pieces.map(p => p.itemId)` and the thumbnail), `addWearFromItems(date: string, itemIds: string[]): Promise<WearEntry>`, `removeWear(id: string)`, `entriesForMonth(year: number, month: number): Promise<WearEntry[]>`, `wearStats(entries: WearEntry[], itemId: string, today: string): { count: number; lastWorn: string | null }`.

- [ ] **Step 1: Failing tests**
  - `wearStats counts only today and past` — entries on 12-10, 12-14 (today), 12-20 containing item → `{ count:2, lastWorn:"2026-12-14" }`; an item in two entries on the same day counts 2.
  - `addWearFromOutfit snapshots items` — after editing the outfit to remove a piece, the entry's `itemIds` still contain it.
  - `a day holds multiple entries` — two adds on one date → `entriesForMonth` returns both.
  - `CalendarPage marks future entries as planned` — with fake today `2026-12-14`, a 12-20 entry cell has `data-status="planned"`, 12-10 has `"worn"`.
  - `archived item in a past entry shows "Dolapta yok" badge` in `DaySheet`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Monday-first month grid with Turkish month/day names (`Intl.DateTimeFormat("tr-TR")`); each cell shows the first entry's thumbnail and a `+n` badge; planned cells are dimmed with a dashed border. Tapping a day opens `DaySheet`: list of entries (delete), `Kombin seç` (saved outfits list) and `Parça seç` (multi-select grid). Thumbnail for item-based entries: up to 4 cutouts tiled on a canvas. `ItemDetail` shows `Kaç kez giyildi: n` and `En son: 14 Aralık` (or `Henüz giyilmedi`).
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: takvim ve giyim istatistikleri`.

### Task 9: Backup, install onboarding, reminder

**Files:**
- Create: `src/data/backup.ts`, `src/components/InstallGuide.tsx`, `src/components/BackupReminder.tsx`, `src/pages/SettingsSheet.tsx`
- Test: `src/data/backup.test.ts`, `src/components/InstallGuide.test.tsx`

**Interfaces:**
- Produces: `exportAll(): Promise<Blob>` (zip: `data.json` with `{ version: 1, categories, items, outfits, wearEntries }` where blob fields are replaced by paths under `images/`), `importAll(zip: Blob): Promise<{ ok: true } | { ok: false; error: string }>` (replaces all data), `shouldRemindBackup(lastBackupAt: number | null, itemCount: number, now: number): boolean`.

- [ ] **Step 1: Failing tests**
  - `export → import round-trips` — counts and a sample image's bytes identical after clearing db and importing.
  - `import rejects bad input without touching data` — random bytes, zip without `data.json`, and `version: 2` → `{ ok:false }`, db contents unchanged (import runs in one Dexie transaction, validated before any write).
  - `shouldRemindBackup` — true when `lastBackupAt` null and ≥ 5 items, or older than 14 days; false otherwise.
  - `InstallGuide shows only on iOS Safari when not standalone` — mocks `navigator.userAgent` and `matchMedia("(display-mode: standalone)")`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. `InstallGuide`: full-screen card `Paylaş simgesine dokun → "Ana Ekrana Ekle"` with illustration; dismiss stored in `localStorage`. `BackupReminder`: banner `Dolabının yedeğini al` on Dolabım; export uses `navigator.share({ files })` when available (iOS saves to Files), else download link; stores `lastBackupAt` in `localStorage`. `SettingsSheet` (gear on Dolabım): export, import (with `Mevcut dolabın silinip yedekle değiştirilecek` confirmation).
- [ ] **Step 4:** Run → PASS; full `npx vitest run` and `npm run build` green.
- [ ] **Step 5:** Commit `feat: yedekleme ve ana ekrana ekleme rehberi`.

### Task 10: iPhone trial

- [ ] **Step 1:** Deploy the build to a static HTTPS host (builder's choice, e.g. GitHub Pages; set Vite `base` accordingly).
- [ ] **Step 2:** On the user's iPhone: install to home screen, add one mirror photo and one shop photo, build one outfit, log it today and plan one for tomorrow, export a backup.
- [ ] **Step 3:** Record model download size, time to first detection, and quality notes in `docs/superpowers/specs/2026-12-14-iphone-trial.md`. If detection is unusable (> ~15 s or crashes), stop and bring the cloud option back to the user.
