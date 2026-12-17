<img src="favicon.svg" alt="Mapsmith icon" width="96" height="96" align="right">

# Mapsmith: Map print and Map export

Run it in the browser: **https://agheysari.github.io/mapsmith/**

Two browser tools for making maps from online tile sources. They share one list of sources (`sources.js`), and `index.html` links to both.

- **Map print** (`print.html`): place a paper-sized sheet on the map at a set scale and export it for printing.
- **Map export** (`export.html`): download an area at one tile zoom level as a georeferenced file for offline map apps (e.g., Avenza Maps, OruxMaps) or GIS.

## Map print

- Sheet sizes: ISO A4 to A0, Letter to ANSI E, ratios (16:9, 4:3, 3:2, 1:1, 2:1) or a free size.
- Drag the sheet's border to move it, a corner to resize it and the round top handle to rotate it. Dragging inside the sheet pans the map. You can also type the centre, scale (1:N, can be locked), ground width and rotation.
- Formats: PDF (page with margin and neatline, optionally georeferenced), PNG (optional `.pgw` world file and `.prj`) or GeoTIFF (georeferenced, including rotation).
- Coordinate system: UTM on WGS 84 (zone set from the sheet centre or by hand) or Web Mercator.
- Tile zoom: set from the dpi, shifted by −3 to +2 for larger or finer labels, or fixed. The panel estimates how tall the map's text will print.
- Text on ordinary map tiles is drawn for screens, about 12 px tall. At 300 dpi that prints about 1 mm tall, and enlarging it with a lower tile zoom makes it soft, so a higher dpi alone does not help. Two ways around it:
  - **Drawn sources** (OpenFreeMap topo, Liberty, Bright, Positron, and two over Esri World Imagery): the map is drawn in the browser from vector data with MapLibre GL, at the sheet's dpi. Text and lines are sharp at any dpi; you set the text size in millimetres (1.8 to 3.5 mm for ordinary labels; everything else scales with it). Road names and numbers and trails show from lower zooms than on screen, since a print is read up close. The imagery styles draw roads, road numbers, place and peak names (and, in one, contours) over Esri World Imagery, fetched at the print's resolution. The topo style adds hillshade and contours (20 m at 1:50 000, index every 100 m) computed in the browser from Mapterhorn elevation tiles, and peak names with heights. The sheet is drawn in blocks of 6 × 6 tiles with a margin, so labels near a block edge match on both sides. OpenFreeMap allows up to 3 000 of its tiles per download; the panel shows the count and stops above it.
  - **High-DPI tiles** for Google (labels 2× or 4×, with 2× or 4× the pixels) and MapTiler (@2x) with your key: the tile zoom is matched to the larger tiles, so text prints larger and stays sharp.
- Layout (PDF and PNG): title, north arrow, scale bar, attribution and legend box. Each goes in a corner, and items in the same corner are stacked. One setting sets the size of all of them.
  - Scale bar: five styles; metric, imperial or both; in a bottom or top corner or bottom centre; optional ratio line underneath.
  - Legend: a title; entries with a point, line or area symbol, a colour and a label; optional lines for the coordinate system, scale, basemap and date; free notes.
- Coordinate grid (PDF, PNG and GeoTIFF): edge ticks and labels, optionally with grid lines, in easting/northing or latitude/longitude. The interval is set automatically or typed in. In a PDF with a wide enough margin, the labels go in the margin as text; otherwise they go just inside the map edge.
- Preview sheet shows the whole page at screen resolution before you export.
- The frame colour on the map can be changed (orange by default).
- The sheet starts over Calgary: A3 portrait at 1:125 000.

## Map export

- Draw the area on the map, drag its border to move it, drag a corner or edge to resize it, fill the view, or type its north, south, west and east edges.
- Shape: free, or fixed at 1:1, 4:3, 3:2, 16:9, 2:1, ISO A (1:√2), Letter or Tabloid, landscape or portrait.
- Pick the tile zoom level with − and +, or use the map's current zoom. The panel shows the pixel size on the ground, the image size, the tile count and an estimated file size.
- All formats are in Web Mercator (EPSG:3857), the projection of the tiles, so tiles are copied without resampling:
  - PDF: georeferenced (ISO 32000), JPEG at a chosen quality. Images over 8 192 px are stored in pieces of 32 × 32 tiles, overlapping by 0.6 px so no seams show.
  - GeoTIFF: lossless RGB, deflate compressed.
  - Zipped JPG: one JPEG with its world file (`.jgw`) and an ESRI `.prj`.
  - GeoPackage 1.3 and MBTiles 1.3: tiles at the chosen zoom and up to 10 lower zooms, each zoom fetched from the source so labels suit it. Tiles are JPEG or PNG. Layered sources (e.g., imagery with place names) are merged into each tile. The SQLite library (sql.js) loads from cdnjs only for these two formats.
- Which apps open which file (also shown under the format buttons):
  - Avenza Maps: PDF, GeoTIFF and zipped JPG; GeoPackage on a Pro plan. Avenza does not list MBTiles.
  - OruxMaps and Locus: MBTiles. For OruxMaps, copy it into the `oruxmaps/mapfiles` folder.
  - QGIS and ArcGIS: PDF, GeoTIFF, GeoPackage and MBTiles. QGIS reads the zipped JPG's world file but not its `.prj`, so set the layer to EPSG:3857 by hand.
- Drawn sources (see Map print) work here too. Each tile is drawn at the chosen zoom, so text stays sharp. Label size sets how many pixels the text takes: 1× looks like a desktop web map, 2× suits phones and tablets, and the detail is then that of one zoom lower, as with high-DPI tiles. The 3 000-tile OpenFreeMap rule applies to the whole download, all zoom levels included.
- An optional credit line can be drawn in the corner of the PDF, GeoTIFF and zipped JPG. The source and its attribution are written into the file's metadata in every case.
- Limits: 6 000 tiles per download over all zoom levels (400 for OpenTopoMap). The OpenStreetMap sources can't be downloaded here (see Both tools). GeoTIFF up to 32 767 px wide; zipped JPG up to 32 767 px a side and 268 megapixels; PDF up to 600 megapixels.
- API keys entered in Map print are used here too.
- The area starts over Calgary at zoom 14.

## Both tools

- Tile sources:
  - Imagery: Esri (plain, with place names, with roads and names, Clarity), Sentinel-2 cloudless 2016 and 2023 (EOX), USGS (US only).
  - Topographic: Esri World Topo, OpenTopoMap, Esri NatGeo style, USGS Topo (US only), Esri USA Topo Maps.
  - Relief: Esri World Terrain, Hillshade, Shaded Relief, Physical and Ocean; USGS Shaded Relief (US only).
  - Street and plain: OpenStreetMap (standard, Humanitarian, France), Esri Streets and Light Grey.
  - OpenStreetMap standard is for viewing only: its [tile policy](https://operations.osmfoundation.org/policies/tiles/) forbids bulk and offline downloads, so neither tool exports it. OSM France (Humanitarian and France style) [allows prints and screenshots](https://www.openstreetmap.fr/fonds-de-carte/) but its terms don't cover offline downloads, so Map print exports them (up to 300 tiles) and Map export doesn't.
  - With your API key: Google Satellite, Hybrid, Map and Terrain (Google Map Tiles API); MapTiler Topo, Outdoor, Winter, Satellite and Hybrid.
  - Any XYZ tile URL that allows cross-origin requests.
  - Drawn in the browser: OpenFreeMap topo (Liberty with hillshade, contours and peaks), Liberty, Bright and Positron; Esri imagery with OpenFreeMap roads and labels, with or without contours. Map data © OpenMapTiles and OpenStreetMap contributors through OpenFreeMap; elevation from [Mapterhorn](https://mapterhorn.com/attribution). The libraries (MapLibre GL 5 from cdnjs; maplibre-gl-leaflet and maplibre-contour from jsDelivr) load only when one of these sources is chosen.
- A tile missing at the chosen zoom is filled from up to 4 zoom levels above.
- Overlay (KML/KMZ): open or drop KML and KMZ files (e.g., from Google Earth) to show them over the map. Points use the file's icons; lines and areas use its colours. A tree lists each file's folders and places: tick or untick to show or hide them (a folder ticks all it holds), and click a name to zoom to it or open its description. Names can be shown next to points. Files are read in the browser and never uploaded. They are kept in the browser (IndexedDB) with the tree's state, and both tools share them. Ticked items are drawn into every export (Map print's PDF, PNG, GeoTIFF and preview; Map export's PDF, GeoTIFF, JPG, GeoPackage and MBTiles tiles), names too when "Names next to points" is on; untick "Draw in exports" to leave them out. Icons from a web server that doesn't allow it (no CORS) are drawn as dots. Network links, screen and photo overlays aren't shown, and image overlays are shown without rotation.
- Click a panel heading to collapse or expand that section. Drag the divider to resize the panel, double-click it to reset, or use the arrow keys when it has focus.
- Settings, including API keys, are saved in the browser's localStorage. Reset settings restores the defaults and keeps API keys.
- A Buy Me a Coffee button sits above the footer of each page. After a file is saved, a note under the export button shows the button again; × hides the note until the next save, and "Don't show this again" turns it off in that browser. The button image is loaded from Buy Me a Coffee.

## API keys

Google needs a Google Maps Platform key with the Map Tiles API enabled. MapTiler needs a MapTiler Cloud key. Keys are stored only in the browser's localStorage. Each exported tile counts against the key's quota. Google's terms limit saving or exporting its imagery outside Google products; check that your use is allowed.

## Run

1. **Online:** open https://agheysari.github.io/mapsmith/.
2. **Offline copy of the pages:** on GitHub, choose **Code → Download ZIP**, unzip it and double-click `index.html`. Keep the files in one folder.

Both need an internet connection for the map libraries (cdnjs, and jsDelivr for the drawn sources) and the tiles. Settings saved online and in the downloaded copy are separate.

The downloaded copy was tested in Chrome: the map, place search, saved settings and all export formats work as they do online.

To use a local web server instead, run this inside the folder and open http://127.0.0.1:7996:

```powershell
python -m http.server 7996 --bind 127.0.0.1
```

## Notes

- Add `#test` to a page address (e.g., `print.html#test`) to use a separate settings store for testing.
- A georeferenced PDF holds ISO 32000 geospatial data: the corner latitudes and longitudes of the map area and the coordinate system (EPSG code and WKT). Apps such as Avenza Maps, QGIS/GDAL and Acrobat read it. Compared with a GeoPDF written by GDAL for the same area: same corner points, point order, EPSG code and WKT.
- GDAL opens the GeoTIFF, zipped JPG, GeoPackage and MBTiles exports with the correct extent and zoom levels. The files have not yet been tested in Avenza Maps or OruxMaps.
- A Map print GeoTIFF is uncompressed RGB with the coordinate grid only (no north arrow, scale bar, title, legend or attribution). A rotated sheet is georeferenced with ModelTransformation; otherwise with a tie point and pixel scale.
- Map print exports are limited by the browser canvas to 32 767 px a side and 268 million pixels (16 384²); past that Chrome returns a blank canvas without an error. A1 at 300 dpi fits; for A0, use 200 dpi.
- Map print uses at most 2 500 tiles per export (300 for OSM Humanitarian and France, 400 for OpenTopoMap). Above that, the tile zoom is lowered and the panel says so.
- Map data and imagery belong to their providers, as credited on the map and in each file, and each provider's terms of use apply to exports. Please review them before any commercial use.

## Licence

Mapsmith is free software under the [GNU General Public License v3.0](LICENSE). You can use, change and share it; a changed version that you share or host must be released under the same licence, with its source. The map tiles are not covered by this licence and stay under each provider's terms.

---

If Mapsmith is useful to you, you can buy me a coffee:

<a href="https://buymeacoffee.com/agheysari"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee" height="45"></a>

© 2026 Ali Gheysari, PhD P.Eng. · Made with ❤️ in Canada 🇨🇦
