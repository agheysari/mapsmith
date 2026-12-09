/* Mapsmith: maps drawn in the browser from vector data with MapLibre GL, so text and lines are sharp at any dpi.
   Map data: OpenFreeMap (OpenStreetMap). Elevation for hillshade and contours: Mapterhorn.
   The libraries load only when a drawn source is chosen. Load after sources.js. */
const VLIB={
  css:'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/5.24.1/maplibre-gl.css',
  gl:'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/5.24.1/maplibre-gl.js',
  leaf:'https://cdn.jsdelivr.net/npm/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js',
  contour:'https://cdn.jsdelivr.net/npm/maplibre-contour@0.2.0/dist/index.min.js'
};
const DEM_URL='https://tiles.mapterhorn.com/{z}/{x}/{y}.webp',DEM_MAX=12;
/* Contour interval and index interval (m) by the zoom of the contour tiles. */
const CONTOURS={8:[500,2500],9:[200,1000],10:[100,500],11:[50,250],12:[20,100],14:[10,50]};
const loadScript=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('could not load '+u.split('/').pop()));document.head.appendChild(s)});
let VL=null,DEM=null;
function vecLoad(){
  if(!VL)VL=(async()=>{
    const l=document.createElement('link');l.rel='stylesheet';l.href=VLIB.css;document.head.appendChild(l);
    await loadScript(VLIB.gl);await Promise.all([loadScript(VLIB.leaf),loadScript(VLIB.contour)]);
    DEM=new mlcontour.DemSource({url:DEM_URL,encoding:'terrarium',maxzoom:DEM_MAX,worker:true,cacheSize:200});
    DEM.setupMaplibre(maplibregl);
  })().catch(e=>{VL=null;throw new Error('the map drawing library did not load ('+e.message+')')});
  return VL;
}
/* Style for a drawn source, from an OpenFreeMap style without 3-D buildings. Road names and trails show from lower zooms
   than on screen, since a printed sheet is read closer. Flags: hs hillshade, ct contours, pk peaks, sat Esri imagery
   underneath instead of the land fills. it: imagery tile size for MapLibre; 256/pixel ratio keeps imagery as sharp as the print. */
const VSTY={};
async function vecStyle(s,it=256){
  const v=s.vec,id=[v.style,v.hs,v.ct,v.pk,v.sat,v.sat?it:''].join('|');
  if(!VSTY[id])VSTY[id]=(async()=>{
    await vecLoad();
    const r=await fetch(v.style);if(!r.ok)throw new Error('the map style did not load (HTTP '+r.status+')');
    const st=await r.json();st.layers=st.layers.filter(l=>l.type!=='fill-extrusion');
    st.layers.forEach(l=>{
      if(l['source-layer']==='transportation_name')l.minzoom=Math.max(8,(l.minzoom||0)-3);
      else if(l['source-layer']==='transportation'&&(l.minzoom||0)>=13)l.minzoom-=2;
    });
    const at=(re,layer)=>{const i=st.layers.findIndex(l=>re.test(l.id));st.layers.splice(i<0?st.layers.length:i,0,layer)};
    if(v.sat){
      st.layers=st.layers.filter(l=>l.type!=='fill'&&l.type!=='raster'&&l.type!=='background'&&!/^park/.test(l.id));
      st.sources.img={type:'raster',tiles:[IMG],tileSize:it,maxzoom:19,attribution:EI};
      st.layers.unshift({id:'imagery',type:'raster',source:'img',paint:{'raster-fade-duration':0}});
      st.layers.unshift({id:'background',type:'background',paint:{'background-color':'#1d2a24'}});
    }
    if(v.hs||v.ct){st.sources.dem={type:'raster-dem',encoding:'terrarium',tiles:[DEM.sharedDemProtocolUrl],tileSize:512,maxzoom:DEM_MAX}}
    if(v.hs)at(/^waterway|^water$/,{id:'hillshade',type:'hillshade',source:'dem',paint:{'hillshade-exaggeration':0.4,'hillshade-shadow-color':'#4d4d4d','hillshade-highlight-color':'#ffffff','hillshade-accent-color':'#4d4d4d'}});
    if(v.ct){
      st.sources.contours={type:'vector',maxzoom:15,tiles:[DEM.contourProtocolUrl({multiplier:1,thresholds:CONTOURS,contourLayer:'contours',elevationKey:'ele',levelKey:'level',extent:4096,buffer:1})]};
      at(/^(tunnel|road|bridge)_/,{id:'contour_line',type:'line',source:'contours','source-layer':'contours',
        paint:{'line-color':v.sat?'#ffe08a':'#a0663a','line-opacity':v.sat?0.6:0.75,'line-width':['match',['get','level'],1,1,0.4]}});
      at(/^waterway_line_label/,{id:'contour_label',type:'symbol',source:'contours','source-layer':'contours',filter:['==',['get','level'],1],
        layout:{'symbol-placement':'line','symbol-spacing':250,'text-max-angle':80,'text-size':9,'text-field':['to-string',['get','ele']],'text-font':['Noto Sans Regular']},
        paint:v.sat?{'text-color':'#ffe8a8','text-halo-color':'rgba(0,0,0,0.75)','text-halo-width':1.2}:{'text-color':'#8a5530','text-halo-color':'rgba(255,255,255,0.85)','text-halo-width':1.2}});
    }
    if(v.pk)at(/^label_other/,{id:'peak',type:'symbol',source:'openmaptiles','source-layer':'mountain_peak',filter:['has','name'],
      layout:{'text-field':['concat','▲ ',['get','name'],['case',['has','ele'],['concat',String.fromCharCode(10),['to-string',['get','ele']],' m'],'']],'text-size':10,'text-font':['Noto Sans Italic'],'text-anchor':'top','text-offset':[0,-0.4],'text-max-width':8},
      paint:v.sat?{'text-color':'#ffffff','text-halo-color':'rgba(0,0,0,0.8)','text-halo-width':1.3}:{'text-color':'#5b3b1e','text-halo-color':'rgba(255,255,255,0.9)','text-halo-width':1.2}});
    return st;
  })().catch(e=>{delete VSTY[id];throw e});
  return VSTY[id];
}
/* On-screen layer for Leaflet. */
async function vecLeaflet(s,attr){const st=await vecStyle(s);return L.maplibreGL({style:st,interactive:false,attributionControl:false,attribution:attr})}
/* Off-screen renderer: shot() draws a view of given centre, MapLibre zoom, CSS size and pixel ratio and returns a 2-D canvas copy. */
async function vecRenderer(s,pr=1){
  const st=await vecStyle(s,Math.max(32,2**Math.floor(Math.log2(256/pr))));
  const box=document.createElement('div');box.style.cssText='position:fixed;left:-30000px;top:0;width:256px;height:256px';document.body.appendChild(box);
  const m=new maplibregl.Map({container:box,style:st,interactive:false,attributionControl:false,fadeDuration:0,pixelRatio:1,maxCanvasSize:[4096,4096],
    canvasContextAttributes:{preserveDrawingBuffer:true,antialias:true},preserveDrawingBuffer:true,center:[0,0],zoom:1});
  const wait=(ev,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('the map took too long to draw')),ms);m.once(ev,()=>{clearTimeout(t);ok()})});
  await wait('load',60000);
  return{
    async shot(lng,lat,zoom,css,pr){
      box.style.width=box.style.height=css+'px';m.setPixelRatio(pr);m.resize();
      const idle=wait('idle',120000);m.jumpTo({center:[lng,lat],zoom,bearing:0,pitch:0});m.triggerRepaint();await idle;
      const c=m.getCanvas(),o=document.createElement('canvas');o.width=c.width;o.height=c.height;o.getContext('2d').drawImage(c,0,0);return o;
    },
    remove(){m.remove();box.remove()}
  };
}
