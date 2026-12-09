/* Mapsmith: tile sources shared by print.html (Map print) and export.html (Map export).
   Plain globals: load this before either page's own script. */
const E='https://server.arcgisonline.com/ArcGIS/rest/services/',EA='Tiles © Esri and its data providers',EI='Imagery © Esri, Maxar, Earthstar Geographics, GIS User Community',OA='© OpenStreetMap contributors',US='https://basemap.nationalmap.gov/arcgis/rest/services/';
const MT='https://api.maptiler.com/maps/',MA='© MapTiler © OpenStreetMap contributors',KG='With your API key';
const OSMNO='OpenStreetMap’s tile policy allows these tiles for viewing only, not for saving. To export, pick another source, e.g. OpenTopoMap or Esri World Street Map.';
const FRNO='OSM France allows its maps for paper prints and screenshots, but its terms don’t cover offline downloads. Use Map print, or pick another source, e.g. OpenTopoMap.';
const IMG=E+'World_Imagery/MapServer/tile/{z}/{y}/{x}',PLC=E+'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
/* Largest canvas the browser draws: Chrome allows 32 767 px a side but only 16 384² pixels in all;
   past that the canvas is blank, with no error. */
const CMAX=32767,CAREA=16384*16384;
const OFM='https://tiles.openfreemap.org/styles/',OFA='OpenFreeMap © OpenMapTiles, data © OpenStreetMap contributors',VG='Drawn in the browser, sharp at any dpi (Map print)';
const SRC={
  esri_img:{g:'Imagery',n:'Esri World Imagery',l:[IMG],max:19,a:EI},
  esri_hyb:{g:'Imagery',n:'Esri Imagery with place names',l:[IMG,PLC],max:19,a:EI},
  esri_hyb2:{g:'Imagery',n:'Esri Imagery with roads and place names',l:[IMG,E+'Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',PLC],max:19,a:EI},
  esri_clarity:{g:'Imagery',n:'Esri World Imagery, Clarity (sharper, older in places)',l:['https://clarity.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],max:19,a:EI},
  s2:{g:'Imagery',n:'Sentinel-2 cloudless 2016 (EOX)',l:['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],max:14,a:'Sentinel-2 cloudless by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016)'},
  s2_23:{g:'Imagery',n:'Sentinel-2 cloudless 2023 (EOX, non-commercial licence)',l:['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2023_3857/default/g/{z}/{y}/{x}.jpg'],max:15,a:'Sentinel-2 cloudless 2023 by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2023)'},
  usgs_img:{g:'Imagery',n:'USGS Imagery (United States)',l:[US+'USGSImageryOnly/MapServer/tile/{z}/{y}/{x}'],max:16,a:'USGS The National Map'},
  ofm_topo:{g:VG,n:'OpenFreeMap topo: contours and hillshade',vec:{style:OFM+'liberty',hs:1,ct:1,pk:1},l:[],ts:512,max:20,a:OFA+'; elevation © Mapterhorn and its sources (mapterhorn.com/attribution)'},
  ofm_sat:{g:VG,n:'Esri imagery with OpenFreeMap roads and labels',vec:{style:OFM+'liberty',sat:1,pk:1},l:[],ts:512,max:20,a:EI+'; '+OFA},
  ofm_sat_topo:{g:VG,n:'Esri imagery with roads, labels and contours',vec:{style:OFM+'liberty',sat:1,ct:1,pk:1},l:[],ts:512,max:20,a:EI+'; '+OFA+'; elevation © Mapterhorn and its sources (mapterhorn.com/attribution)'},
  ofm_liberty:{g:VG,n:'OpenFreeMap Liberty',vec:{style:OFM+'liberty'},l:[],ts:512,max:20,a:OFA},
  ofm_bright:{g:VG,n:'OpenFreeMap Bright',vec:{style:OFM+'bright'},l:[],ts:512,max:20,a:OFA},
  ofm_positron:{g:VG,n:'OpenFreeMap Positron (light)',vec:{style:OFM+'positron'},l:[],ts:512,max:20,a:OFA},
  esri_topo:{g:'Topographic',n:'Esri World Topographic',l:[E+'World_Topo_Map/MapServer/tile/{z}/{y}/{x}'],max:19,a:EA},
  otm:{g:'Topographic',n:'OpenTopoMap (contours)',l:['https://a.tile.opentopomap.org/{z}/{x}/{y}.png'],max:17,a:OA+', SRTM; style © OpenTopoMap (CC-BY-SA)',cap:400},
  esri_natgeo:{g:'Topographic',n:'Esri National Geographic style',l:[E+'NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}'],max:16,a:'© Esri, National Geographic and data providers'},
  usgs_topo:{g:'Topographic',n:'USGS Topo (United States)',l:[US+'USGSTopo/MapServer/tile/{z}/{y}/{x}'],max:16,a:'USGS The National Map'},
  esri_usatopo:{g:'Topographic',n:'Esri USA Topo Maps (scanned USGS quads)',l:[E+'USA_Topo_Maps/MapServer/tile/{z}/{y}/{x}'],max:15,a:'© Esri, USGS, National Geographic'},
  esri_terrain:{g:'Relief',n:'Esri World Terrain',l:[E+'World_Terrain_Base/MapServer/tile/{z}/{y}/{x}'],max:13,a:EA},
  esri_shade:{g:'Relief',n:'Esri World Hillshade',l:[E+'Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}'],max:16,a:'Hillshade © Esri and its data providers'},
  esri_relief:{g:'Relief',n:'Esri World Shaded Relief',l:[E+'World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}'],max:13,a:EA},
  esri_phys:{g:'Relief',n:'Esri World Physical (small scales)',l:[E+'World_Physical_Map/MapServer/tile/{z}/{y}/{x}'],max:8,a:'© Esri, US National Park Service'},
  esri_ocean:{g:'Relief',n:'Esri Ocean (bathymetry)',l:[E+'Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}',E+'Ocean/World_Ocean_Reference/MapServer/tile/{z}/{y}/{x}'],max:16,a:'© Esri, GEBCO, NOAA, National Geographic and data providers'},
  usgs_shade:{g:'Relief',n:'USGS Shaded Relief (United States)',l:[US+'USGSShadedReliefOnly/MapServer/tile/{z}/{y}/{x}'],max:16,a:'USGS The National Map'},
  osm:{g:'Street and plain',n:'OpenStreetMap',l:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],max:19,a:OA,noprint:OSMNO,nodl:OSMNO},
  osm_hot:{g:'Street and plain',n:'OpenStreetMap Humanitarian',l:['https://a.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png'],max:19,a:OA+', Humanitarian OSM Team',cap:300,nodl:FRNO},
  osm_fr:{g:'Street and plain',n:'OpenStreetMap France style',l:['https://a.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png'],max:19,a:OA+', OSM France',cap:300,nodl:FRNO},
  esri_street:{g:'Street and plain',n:'Esri World Street Map',l:[E+'World_Street_Map/MapServer/tile/{z}/{y}/{x}'],max:19,a:EA},
  esri_grey:{g:'Street and plain',n:'Esri Light Grey Canvas',l:[E+'Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',E+'Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}'],max:16,a:EA},
  g_sat:{g:KG,n:'Google Satellite',key:'google',gc:{mapType:'satellite'},max:20,a:'Imagery © Google'},
  g_hyb:{g:KG,n:'Google Hybrid',key:'google',gc:{mapType:'satellite',layerTypes:['layerRoadmap']},max:20,a:'Imagery and map data © Google'},
  g_map:{g:KG,n:'Google Map',key:'google',gc:{mapType:'roadmap'},max:21,a:'Map data © Google'},
  g_ter:{g:KG,n:'Google Terrain',key:'google',gc:{mapType:'terrain',layerTypes:['layerRoadmap']},max:20,a:'Map data © Google'},
  mt_topo:{g:KG,n:'MapTiler Topo (contours)',key:'maptiler',l:[MT+'topo-v2/256/{z}/{x}/{y}.png?key={key}'],max:20,a:MA},
  mt_out:{g:KG,n:'MapTiler Outdoor (contours, trails)',key:'maptiler',l:[MT+'outdoor-v2/256/{z}/{x}/{y}.png?key={key}'],max:20,a:MA},
  mt_winter:{g:KG,n:'MapTiler Winter',key:'maptiler',l:[MT+'winter-v2/256/{z}/{x}/{y}.png?key={key}'],max:20,a:MA},
  mt_sat:{g:KG,n:'MapTiler Satellite',key:'maptiler',l:[MT+'satellite/256/{z}/{x}/{y}.jpg?key={key}'],max:20,a:MA},
  mt_hyb:{g:KG,n:'MapTiler Hybrid',key:'maptiler',l:[MT+'hybrid/256/{z}/{x}/{y}.jpg?key={key}'],max:20,a:MA},
  custom:{g:'Other',n:'Custom XYZ URL…'}
};

/* Keyed sources: RT[k] holds the URLs (and Google session) worked out from the user's key. */
const RT={};
const GS='mapframe.gsess';
/* hd 2 or 4: Google draws labels 2× or 4× larger (scale) and sends tiles with 2× or 4× the pixels (highDpi), so they print sharp. */
async function gSession(key,gc,hd=1){
  key=key.trim();const id=key.slice(-6)+'|'+gc.mapType+'|'+(gc.layerTypes||[]).join()+'|'+hd;
  let cache={};try{cache=JSON.parse(localStorage.getItem(GS)||'{}')}catch(e){}
  const c=cache[id];if(c&&c.exp*1000>Date.now()+3600e3)return c;
  const body={mapType:gc.mapType,language:'en-US',region:'US'};if(gc.layerTypes)body.layerTypes=gc.layerTypes;
  if(hd>1){body.scale='scaleFactor'+hd+'x';body.highDpi=true}
  const r=await fetch('https://tile.googleapis.com/v1/createSession?key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const js=await r.json().catch(()=>({}));
  if(!r.ok||!js.session)throw new Error('Google refused the key: '+((js.error&&js.error.message)||'HTTP '+r.status));
  cache[id]={session:js.session,exp:+js.expiry,ts:+js.tileWidth||256*hd};try{localStorage.setItem(GS,JSON.stringify(cache))}catch(e){}
  return cache[id];
}
/* ts: tile size in pixels; lab: height of ordinary map text in tile pixels (12 on a standard tile). */
async function prepareSrc(k,gkey,mtkey,hd=1){
  const s=SRC[k];if(!s||!s.key)return;
  try{
    if(s.key==='maptiler'){const key=(mtkey||'').trim();if(!key)throw new Error('Add your MapTiler API key to use this source.');const x=hd>1;RT[k]={l:s.l.map(u=>u.replace('{key}',encodeURIComponent(key)).replace(/(\{y\})(\.\w+\?)/,x?'$1@2x$2':'$1$2')),ts:x?512:256,lab:x?24:12}}
    else{const key=(gkey||'').trim();if(!key)throw new Error('Add your Google Maps Platform API key, with the Map Tiles API enabled, to use this source.');
      const g=await gSession(key,s.gc,hd),ses=g.session;RT[k]={ses,ts:g.ts,lab:12*hd*(g.ts/256),l:[`https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?session=${ses}&key=${encodeURIComponent(key)}`]}}
  }catch(e){RT[k]={err:e.message,l:[]}}
}
