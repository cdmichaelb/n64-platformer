// Small illustrations for the rack. The fitting room uses the real 3D pieces.
function scarf(cloth,hem,detail){
  return `<path fill="${cloth}" d="M6 13q11 3 17-3c8-6 14-6 19-3v10q-6-2-13 4-10 8-23 3Z"/>
    <path fill="${cloth}" d="M27 13q-4 11-2 16l-9 13-11-7 10-10q1-9 12-12Z"/>
    <path stroke="${hem}" stroke-width="3" d="m11 31 7 5M35 7v9"/>
    <path fill="${cloth}" d="M13 12q5-4 12-1l1 11q-7 4-14 0Z"/>${detail}`;
}
function boot(cloth,trim,wing=''){
  return `<path fill="${cloth}" d="M11 10h18v14q15-1 15 13H11Z"/>
    <path fill="${trim}" d="M9 8h22v7H9Z"/><path fill="#fff4c6" d="M11 35h33v5H11Z"/>
    <path d="M24 27h6m-6 4h8" stroke="#fff9e0"/>${wing}`;
}
function suit(cloth,details){
  return `<path fill="${cloth}" d="M15 6 2 13l6 13 5-2-2 17h26l-2-17 5 2 6-13-13-7Q24 15 15 6Z"/>${details}`;
}
const originals={
  scarf:scarf('#ff3641','#ffcb34',''),
  hat:'<path fill="#5b3243" d="M2 18h44v12H2z"/><g fill="#29ddeb" stroke="#d87c10" stroke-width="4"><circle cx="14" cy="24" r="9"/><circle cx="34" cy="24" r="9"/></g><path d="m11 24 3-4m17 4 3-4" stroke="white"/>',
  boots:boot('#f93942','#1a4772'),
  outfit:suit('#00afad','<path d="m15 7 9 17 9-17" fill="#fff4cb"/><path stroke="#86422a" stroke-width="5" d="M34 10 13 32m1 3h21"/><circle fill="#ffca13" cx="24" cy="22" r="4"/>'),
  trail:'<path d="M9 15h16M3 24h17M9 33h15" stroke="#ff8920" stroke-width="4"/><path fill="#ffcd20" d="m22 9 6 15-6 15 21-15Z"/>',
};
const designs={
  patchwork:scarf('#0abdb3','#ffde27','<path fill="#f82957" d="m12 28 9 7 4-5-9-6M34 7l-5 2 1 10 5-2Z" stroke="none"/><path d="m16 16 5 1m-10 13 6 5M33 9l1 6" stroke="#fff3d1" stroke-dasharray="1 3"/>'),
  aviator:'<path fill="#ffdc3e" d="M14 20 1 11l2 10 9 8m22-9 13-9-2 10-9 8M9 20h30v6H9Z"/><g fill="#fb526b" stroke="#8e3733" stroke-width="3"><circle cx="14" cy="25" r="9"/><circle cx="34" cy="25" r="9"/></g><path stroke="#ffdd2b" d="M10 28h8m12 0h8"/><path stroke="white" d="m10 24 4-4m16 4 4-4"/>',
  crown:'<path fill="#ffdf23" d="M9 38 4 13l12 9 8-17 8 17 12-9-5 25Z"/><path fill="#f72557" d="m24 17 5 7-5 7-5-7Z"/><path d="M10 33h28" stroke="#ee8916"/><path stroke="#fb8231" fill="#fff9da" d="m36 4 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>',
  golden:boot('#ffd714','#ff9637','<path fill="#ff365d" d="m18 17 5 7-5 8-5-8Z"/>'),
  rainbow:'<path d="M3 31Q24 5 45 31" stroke="#6633cf" stroke-width="15" fill="none"/><path d="M3 28Q24 2 45 28" stroke="#ff395d" stroke-width="9" fill="none"/><path d="M3 29Q24 3 45 29" stroke="#ffdc36" stroke-width="5" fill="none"/><path d="M3 33Q24 7 45 33" stroke="#00dcbd" stroke-width="4" fill="none"/>',
  captain:suit('#20558e','<path fill="#fff" d="m14 7 10 17L34 7q-10 6-20 0Z"/><path stroke="#ffcd1b" stroke-width="4" d="m5 14 6-3m32 3-6-3M15 34h18m-15-9h.2m11.8 0h.2"/><circle cx="24" cy="21" r="4" fill="#3cedfd"/>'),
  legend:suit('#ffd520','<path fill="#75154d" d="m14 7 10 17L34 7q-10 6-20 0Z"/><path stroke="#fff6ba" stroke-width="4" d="m5 14 6-3m32 3-6-3M15 34h18"/><path fill="#ff2858" d="m24 15 6 7-6 8-6-8Z"/>'),
  gull:scarf('#149ef8','#ffdd44','<path stroke="white" fill="none" d="m16 16 3 3 4-4"/>'),
  sunset:scarf('#9f3ee8','#ff9f34','<path fill="#ff4d87" d="m12 28 8 6 4-5-9-4Zm20-18-4 3 1 6 3-2Z" stroke="none"/>'),
  cupcake:`<path fill="#ffbe24" d="M8 22h32l-4 20H12Z"/><path stroke="#d87415" d="m17 26 2 13m12-13-2 13"/>
    <path fill="#ff91bd" d="M8 26Q1 19 11 16q-1-8 13-9 14 1 13 9 10 4 3 10Q32 31 8 26Z"/>
    <path fill="none" stroke="#fff4eb" d="m12 21 3 1m5-5 2-2m8 7 1-3"/><circle fill="#ff3842" cx="24" cy="7" r="5"/>`,
  mushroom:`<ellipse fill="#ffeaca" cx="24" cy="33" rx="15" ry="6"/>
    <path fill="#ff3d44" d="M3 28C6 1 41 1 45 28Q45 37 3 31Z"/>
    <g fill="#fff8e4" stroke="none"><circle cx="21" cy="15" r="5"/><circle cx="11" cy="24" r="4"/><circle cx="34" cy="22" r="5"/></g>`,
  rain:boot('#ffca1a','#04c9bf'),
  wing:boot('#04c9bf','#ffcb20','<path fill="white" d="M18 26 3 15q-1 8 3 9-2 6 5 7l7-1Z"/><circle fill="#ffda35" cx="18" cy="28" r="4"/>'),
  sailor:suit('#fffcee','<path stroke="#1666bc" stroke-width="4" d="M14 26h20m-20 7h20"/><path fill="#1762a8" d="m12 9 12 13L36 9l-4-2q-8 5-16 0Z"/><path fill="#ff3a47" d="m24 19-6 12 6-3 6 3Z"/>'),
  astronaut:suit('#fcfdff','<path d="m7 20 4-2m30 2-4-2M14 34h20" stroke="#ff7321" stroke-width="5"/><rect fill="#61e0ff" x="17" y="16" width="14" height="12" rx="2"/><path d="M21 23h2m4 0h.1"/>'),
  bubble:'<g fill="#86eeff" stroke="#197cc2"><circle cx="11" cy="12" r="7"/><circle fill="#edbaff" cx="12" cy="36" r="6"/><circle cx="31" cy="24" r="14"/></g><path stroke="#fff" stroke-width="4" d="M24 21q1-4 5-4M9 11h.2"/>',
  comet:'<path fill="#ff7922" d="M2 36 30 9l11 18Z"/><path fill="#ffdc17" d="m32 3 4 10 10 3-9 6 1 10-9-6-11 5 4-11-7-7 12-1Z"/><path stroke="#ffa119" d="m8 21 5-4m2 24 10-6"/>',
};

export function pieceIcon(slot,id){
  return `<svg aria-hidden="true" viewBox="0 0 48 48" stroke="#143553" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    ${id==='original'?originals[slot]:designs[id]}</svg>`;
}
