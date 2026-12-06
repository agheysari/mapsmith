<img src="favicon.svg" alt="Mapsmith icon" width="96" height="96" align="right">

# Mapsmith: Map print and Map export

Run it in the browser: **https://agheysari.github.io/mapsmith/**

Two browser tools that share one list of tile sources (`sources.js`). `index.html` is a start page that links to both.

- **Map print** (`print.html`): a sheet at a paper size or ratio, placed on the map at a set scale and exported for plotting.
- **Map export** (`export.html`): an area at one tile zoom level, exported edge to edge with no sheet or map furniture. Made for Avenza Maps, OruxMaps and other offline map apps.

## Map print

- Place a sheet on the map with paper sizes (ISO A4–A0, Letter to ANSI E), figure ratios (16:9, 4:3, 3:2, 1:1, 2:1) or a free size.
- Move it by dragging its border (dragging inside it pans the map), resize it from the corners, rotate it, or type the centre, scale (1:N, can be locked), ground width and rotation.
- Export as PDF (page size with margin and neatline, optionally georeferenced for Avenza Maps), PNG (with optional .pgw world file and .prj) or GeoTIFF (georeferenced, rotation included).
- Export coordinate system: UTM WGS 84 (zone follows the centre, or set it by hand) or Web Mercator.
- Tile zoom is matched to the dpi automatically, can be offset (−3 to +2) for bigger or finer labels, or set to a fixed level.
- Sheet layout (PDF and PNG): title, north arrow, scale bar, attribution and a legend box stack inward from the corners, so they never overlap. One size setting scales them all.
  - Scale bar styles: alternating blocks, double-row checkerboard, subdivided left segment, line with ticks, plain bar. Units: metric, imperial, or both as two rows. Positions: any bottom or top corner, or bottom centre. The ratio line underneath is optional.
  - Legend box: a title; entries with a point, line or area symbol, a colour and a label; optional lines for the coordinate system, scale, basemap name and today's date; and free notes. It goes in any corner.
- Coordinate grid (PDF, PNG and GeoTIFF): edge ticks with labels, optionally with full grid lines, in easting/northing or latitude/longitude (DMS). The interval is automatic or typed in (metres, or minutes of arc). In a PDF whose margin is wide enough, the labels sit in the margin outside the neatline as vector text; otherwise they go just inside the frame edge, avoiding the north arrow, scale bar and title.
- Preview sheet renders the whole page at screen resolution (for a PDF, with margin, neatline and margin grid labels) before you export.
- The frame starts over the whole of Calgary: A3 portrait at 1:125 000, since the city is taller than it is wide. Reset settings returns everything to its default and keeps API keys.
- The frame outline colour on the map is adjustable (orange by default).

## Map export

- Draw the area on the map, move it by dragging its border (dragging inside it pans the map), pull its corners or edges, fill the view with it, or type its north, south, west and east edges.
- Shape: free size, or locked to 1:1, 4:3, 3:2, 16:9, 2:1, ISO A series (1:√2), Letter or Tabloid, landscape or portrait.
- Pick one tile zoom level (− and + buttons, or take the map's current zoom). The panel shows the ground pixel size, the image size in pixels, the tile count and a rough file size.
- Output, all in Web Mercator (EPSG:3857), the tiles' own projection, placed pixel for pixel with no resampling:
  - Georeferenced PDF: JPEG at a chosen quality, with ISO 32000 geospatial page data. Images larger than 8 192 px are split into pieces of 32 × 32 tiles that overlap by a hair to hide seams.
  - GeoTIFF: lossless RGB, deflate compressed in 256-row strips.
  - Zipped JPG: one JPEG (quality as for the PDF) with its world file (`.jgw`) and an ESRI-style `.prj`, in a zip. Avenza Maps takes the zip as it is.
  - GeoPackage (1.3 tile pyramid) and MBTiles (1.3): whole tiles at the chosen zoom and, optionally, at up to 10 lower zooms, fetched from the source so labels suit each zoom. Tiles are JPEG (quality as for the PDF) or PNG. Layered sources, such as imagery with place names, are combined into each tile. Written with sql.js (SQLite in the browser, loaded from cdnjs only when needed).
- Which app takes which file (the panel says so under the format buttons):
  - Avenza Maps: PDF, GeoTIFF and zipped JPG; GeoPackage on a Pro plan. MBTiles is not on Avenza's list.
  - OruxMaps: MBTiles. Copy it into the `oruxmaps/mapfiles` folder.
  - QGIS and ArcGIS read the PDF, GeoTIFF, GeoPackage and MBTiles. QGIS reads the zipped JPG's world file once unzipped but not its `.prj` (GDAL ignores `.prj` beside a JPEG), so the layer has to be set to EPSG:3857 by hand.
- Nothing is drawn on the map except an optional credit line in the corner (PDF, GeoTIFF and zipped JPG). The source and its attribution go in the file's metadata either way.
- Up to 6 000 tiles per download, all zoom levels together, (300 for OpenStreetMap tiles, 400 for OpenTopoMap). GeoTIFFs up to 32 767 px wide; zipped JPGs up to 16 384 px a side and 250 megapixels; PDFs up to 600 megapixels.
- API keys typed into Map print are picked up here.
- The area starts over the whole of Calgary at zoom 14.

## Both tools

- Tile sources, grouped in the list:
  - Imagery: Esri (plain, with place names, with roads and names, Clarity), Sentinel-2 cloudless 2016 and 2023 (EOX), USGS (US).
  - Topographic: Esri World Topo, OpenTopoMap, Esri NatGeo style, USGS Topo (US), Esri USA Topo Maps.
  - Relief: Esri World Terrain, Hillshade, Shaded Relief, Physical, Ocean; USGS Shaded Relief (US).
  - Street and plain: OpenStreetMap (standard, Humanitarian, France style), Esri Streets and Light Grey, CARTO Positron, Voyager and Dark Matter.
  - With your API key: Google Satellite, Hybrid, Map and Terrain (Google Map Tiles API), and MapTiler Topo, Outdoor, Winter, Satellite and Hybrid.
  - Any XYZ URL that allows cross-origin use.
- A tile that is missing at the chosen zoom is filled from a coarser zoom (up to 4 levels).
- Panel sections collapse and expand from their headings. The panel is resizable: drag the divider, double-click it to reset, or use the arrow keys when it has focus.
- Every setting, including API keys, is kept in this browser's localStorage between visits.
- After each saved file, a small note under the export button offers a Buy Me a Coffee button. × hides it until the next save; "Don't show this again" turns it off in that browser. Its image loads from Buy Me a Coffee only when the note first appears.

## API keys

Google needs a Google Maps Platform key with the Map Tiles API enabled. MapTiler needs a MapTiler Cloud key. Keys are stored in this browser's localStorage and nowhere else. Every exported tile counts against the key's quota. Google's terms limit saving or exporting its imagery outside Google products, so check that your use is allowed.

## Run

Nothing to install. Two ways:

1. **Online:** open https://agheysari.github.io/mapsmith/.
2. **From your computer:** on GitHub, choose **Code → Download ZIP**, unzip it, and double-click `index.html`. Keep the files together in one folder.

Both need an internet connection: the map libraries load from cdnjs and the map tiles come from each provider. Settings are kept in the browser, separately for the online copy and the copy on your computer.

Opening the pages straight from disk was tested in Chrome: the map, place search, saved settings and every export format (all five in Map export, all three in Map print) work the same as online.

If you prefer a local web server (optional), run this from inside the folder and open http://127.0.0.1:7996:

```powershell
python -m http.server 7996 --bind 127.0.0.1
```

## Notes

- Adding `#test` to a page address (for example `print.html#test`) uses a separate settings store, for testing without disturbing your own settings.
- A georeferenced PDF carries ISO 32000 geospatial data in the page: a viewport over the map area with its corner latitudes and longitudes, plus the coordinate system as EPSG code and WKT. Avenza Maps, QGIS/GDAL and Acrobat read this format. Checked against GDAL: a GeoPDF that GDAL wrote from the same area has the same corner points, point order, EPSG code and WKT. GDAL also opens the GeoTIFF, zipped JPG, GeoPackage and MBTiles exports with the right extent (and, for the packages, the right zoom levels). None of the files has been opened in Avenza Maps or OruxMaps yet. Avenza's list of import formats comes from a search summary, not from Avenza's own help pages, which block automated reading.
- A Map print GeoTIFF is uncompressed RGB. It gets the coordinate grid but no north arrow, scale bar, title, legend or attribution. Its georeferencing uses ModelTransformation when the frame is rotated, and tie point plus pixel scale when it is not.
- The largest Map print export is 16 384 px per side and 250 million pixels in total (browser canvas limits). A1 at 300 dpi fits; for A0, use 200 dpi.
- Each Map print export is capped at 2 500 tiles (300 for OpenStreetMap tiles, 400 for OpenTopoMap). Above that, the tile zoom is lowered and the panel says so.
- Check each provider's terms before using an export in client work.

## Licence

Mapsmith is free software under the [GNU General Public License v3.0](LICENSE): you can use, change and share it, and a changed version you share or host must be released under the same licence with its source. The map tiles are not covered by this licence: they stay under each provider's terms.

---

If Mapsmith is useful to you, you can buy me a coffee:

<a href="https://buymeacoffee.com/agheysari"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee" height="45"></a>

© 2026 Ali Gheysari, PhD P.Eng. · Made with ❤️ in Canada 🇨🇦
