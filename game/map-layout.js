export const pageSize=6;
export const pageOf=id=>Math.floor((id-1)/pageSize);

// Coordinates are fractions of the viewport, with one route per page.
// On the first page the trail doubles back to the southwest before the
// long crossing to Frostbell. Leave room below the lowest stops for the
// two-line nameplates and the row of launch controls.
const wide=[
  [[.12,.32],[.33,.485],[.155,.67],[.545,.567],[.714,.335],[.862,.666]],
  [[.12,.668],[.247,.321],[.436,.45],[.603,.64],[.747,.343],[.872,.637]],
  [[.14,.393],[.364,.64],[.606,.419],[.855,.616]],
];
const tall=[
  [[.214,.355],[.681,.43],[.269,.543],[.765,.591],[.218,.717],[.702,.756]],
  [[.26,.378],[.77,.357],[.592,.555],[.193,.58],[.32,.753],[.779,.725]],
  [[.224,.372],[.723,.482],[.265,.626],[.75,.759]],
];

export function chainLayout(w,h){
  const portrait=w<h;
  const unit=portrait?Math.min(w/28,h/64):Math.min(w/63,h/34);
  const inset=portrait?Math.max(5.5*unit,64):44;
  const anchors=(portrait?tall:wide).flat().map(([x,y])=>({
    x:Math.min(w-inset,Math.max(inset,w*x)),y:h*y,
  }));
  return {unit,anchors};
}
