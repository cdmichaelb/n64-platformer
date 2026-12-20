// The book, toast and backpack use the same SVG. Keep each drawing self-contained
// so multiple copies can share a page or be loaded directly as a texture.
const ink='#152341', cream='#fff6d8', white='#fff', yellow='#ffdd39', orange='#ff8124';
const red='#ff4049', pink='#ff81ac', mint='#59f4c0', leaf='#8cdf43', aqua='#62eafa';
const blue='#208bff', violet='#ad87ff', brown='#9a452d', clear='none';

// A 48-unit face inside a 64-unit border. Rounded seams stay legible when small.
const shape=(fill,d,stroke=ink)=>`<path fill="${fill}" stroke="${stroke}" d="${d}"/>`;
const line=(d,color=ink,width=2.5)=>`<path fill="none" stroke="${color}" stroke-width="${width}" d="${d}"/>`;
const disk=(x,y,r,fill,stroke=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}"/>`;
const spot=(x,y,r,fill=ink)=>disk(x,y,r,fill,clear);
const place=(art,x,y,size=1,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size}) translate(-24 -24)">${art}</g>`;
const radial=(count,art)=>Array.from({length:count},(_,i)=>place(art,24,24,1,i*360/count)).join('');
const glint=(x,y,r,color=cream)=>place(shape(color,'M24 12Q26 22 35 24Q26 26 24 36Q22 26 13 24Q22 22 24 12Z',clear),x,y,r/12);
const star=shape(yellow,'M24 3 30 16 45 18 34 28 37 43 24 36 11 43 14 28 3 18 18 16Z');
const paw=shape(yellow,'M10 35C10 30 18 20 24 20S38 30 38 35C38 44 29 40 24 40S10 44 10 35Z')+
  disk(8,21,5,yellow)+disk(18,12,5,yellow)+disk(30,12,5,yellow)+disk(40,21,5,yellow);
const coin=disk(24,24,19,orange)+disk(24,24,15,yellow,'#e98517')+
  line('M15 19Q17 15 21 14',cream,3)+line('M25 18V30','#e6830e',5);
const kite=shape(red,'M24 3 43 18 24 45 5 18Z')+
  shape(yellow,'M24 4 24 18 42 18ZM6 18 24 18 24 44Z',clear)+line('M24 5V43M7 18H41',ink,1.7);
const wing=shape(white,'M24 22Q15 13 3 12Q2 18 9 21Q3 23 12 28Q10 33 23 34Z')+
  line('M9 21 15 23M12 28 16 29','#6ac6f9',2);
const wings=wing+`<g transform="translate(48 0) scale(-1 1)">${wing}</g>`;
const speed=line('M7 16H18M3 24H14M9 32H20',cream,3);
const cloud=shape(white,'M11 35C0 35 0 20 11 20C10 6 30 3 34 17C47 15 50 35 37 35Z');
const ghost=shape(aqua,'M8 38V22C8 1 39 1 39 22V38Q38 43 32 37Q28 34 25 39Q22 43 17 38Q14 35 11 39Q8 41 8 38Z')+
  line('M17 21V25M29 21V25',ink,4)+line('M12 18Q14 12 20 11',white,2.5);
const clock=disk(24,24,19,orange)+disk(24,24,15,cream)+
  radial(4,line('M24 12V14'))+line('M24 16V24L31 29',ink,3.5)+spot(24,24,3,red);
const bolt=shape(yellow,'M27 3 8 28H21L18 46 40 18H27L33 3Z');
const bee=shape(white,'M20 20C0 19 8 -3 23 14C31 -2 46 12 28 20Z')+
  shape(yellow,'M11 23C15 13 41 12 41 27C41 42 17 40 11 31L4 27Z')+
  line('M20 19Q16 26 20 35M28 18Q24 26 28 37',ink,4)+spot(34,25,2);
const cupcake=shape(yellow,'M8 23H40L35 42H13Z')+line('M18 29 19 37M29 37 30 29',orange,3)+
  shape(pink,'M11 25C3 26 3 16 11 15C10 2 38 4 37 15C46 17 43 28 36 25Q30 30 24 25Q17 30 11 25Z')+
  line('M14 18 17 16M25 15 27 18M33 20 35 18',white,2.6)+disk(24,7,5,red);

// Each metal has its own outline as well as its own thread color.
const round='M32 5A27 27 0 1 1 32 59A27 27 0 1 1 32 5Z';
const hex='M24 7Q32 3 40 7L52 14Q58 18 58 24V40Q58 46 52 50L40 57Q32 61 24 57L12 50Q6 46 6 40V24Q6 18 12 14Z';
const shield='M32 5Q43 5 54 10Q59 12 59 17V27Q59 48 36 58Q32 60 28 58Q5 48 5 27V17Q5 12 10 10Q21 5 32 5Z';
const rainbow=['#fe564b','#ff9339','#ffdc45','#b8ef33','#46e99b','#33d4fc','#6e92ff','#c083ff','#ff76bf']
  .map((color,i)=>`<path transform="rotate(${40*i} 32 32)" d="M32 5A27 27 0 0 1 49.71 11.62" fill="none" stroke="${color}" stroke-linecap="butt" stroke-width="6"/>`).join('');
function border(outline,color,seam,trim=''){
  return line(outline,ink,9)+line(outline,color,6)+trim+
    `<path d="${outline}" fill="none" stroke="${seam}" stroke-width="1.6" stroke-dasharray="3 3"/>`;
}
const borders={
  bronze:border(round,'#ed955a','#8d4125'),
  silver:border(hex,'#d9eeff','#6687af'),
  gold:border(shield,'#ffd82d','#c77508'),
  rainbow:border(round,white,white,rainbow),
  secret:border(round,'#577088','#a0b6c9')
};
const question=line('M13 16C13 2 36 2 35 16C34 24 24 22 24 30','#ceddea',6)+spot(24,39,3.7,'#ceddea');
const sea='#0c6689', pine='#087563', sky='#2655af', dusk='#633c9b', jam='#982c5c', night='#303479';
const wave=line('M7 35Q11 31 15 35T23 35T31 35T39 35',aqua,4);
const die=shape(cream,'M12 5H36Q43 5 43 12V36Q43 43 36 43H12Q5 43 5 36V12Q5 5 12 5Z');
const candle=shape(yellow,'M24 2Q35 14 24 15Q14 13 24 2Z')+line('M24 16V23',mint,4);
const motifs={
  // Adventure
  flight:[sea,line('M18 30C10 26 4 34 14 39Q25 43 29 38',cream,2)+
    place(kite,26,18,.85,29)+glint(35,35,7)+glint(8,13,5,yellow)],
  hopper:[sky,spot(33,16,9,yellow)+shape(yellow,'M4 34Q19 20 40 31L44 35H6Z')+
    shape(brown,'M18 31Q24 23 20 14L24 12Q30 22 24 31Z')+
    shape(leaf,'M20 15Q9 14 7 23Q6 11 16 11Q13 6 9 7Q15 1 22 9Q31 2 36 10Q30 8 27 13Q37 13 33 22Q30 16 23 17Z')+
    line('M9 37Q13 34 17 37T25 37T33 37T41 37',aqua,4)],
  world:[dusk,disk(24,24,19,blue)+
    shape(leaf,'M6 18Q9 9 19 6L21 13 16 16 19 21 26 22 29 29 22 35 21 41 16 37 16 29 10 25 11 21Z',clear)+
    shape(mint,'M32 8Q40 12 42 20L37 26 32 24 30 18 35 16Z',clear)+glint(12,13,6)+glint(36,34,9,yellow)],
  sky:[night,radial(6,line('M24 3V8',pink,3)+line('M32 9 34 6',aqua,3))+
    place(kite,24,24,.71)+glint(10,14,5,white)+glint(37,32,6)],
  circle:[pine,line('M36 14A16 16 0 1 0 40 27',cream,4)+
    shape(yellow,'M26 14 39 21 41 6Z')+place(kite,22,24,.57,-15)],
  radio:[jam,line('M14 18 33 5',cream,3)+
    shape(red,'M10 14H38Q44 14 44 20V33Q44 40 38 40H10Q4 40 4 33V20Q4 14 10 14Z')+
    disk(17,27,9,ink)+disk(17,27,5,aqua)+line('M31 21H38',cream,3)+disk(34,31,4,yellow)],
  weather:[sky,place(radial(8,line('M24 12V8',yellow,3))+disk(24,24,8,yellow),29,17,.92)+
    place(cloud,21,24,.89)+line('M15 36 13 40M24 36 21 43M33 36 31 40',aqua,3)],

  // Movement and collecting
  'dry-socks':[sky,line('M7 10Q24 16 41 10',cream,2)+
    shape(red,'M10 11 21 13 18 31Q17 40 9 37L4 34Q0 27 10 27Z')+
    shape(yellow,'M27 13 38 11 37 27Q46 27 44 34L39 37Q30 41 29 32Z')+
    line('M12 17 18 18M30 18 36 17',cream,3)+glint(24,6,4)],
  'frequent-flyer':[dusk,wings+place(paw,24,24,.67)+glint(24,6,4)],
  net:[sea,shape(mint,'M6 25Q24 31 42 25Q37 42 24 43Q11 42 6 25Z')+
    line('M10 29 32 39M21 30 36 35M37 29 16 39M25 30 12 35','#037e84',1.8)+
    place(kite,12,19,.55,-29)+place(kite,36,19,.55,29)+place(kite,24,14,.65)+
    line('M5 25Q24 31 43 25',cream,3)],
  'no-paws':[sky,shape(aqua,'M3 31H45L36 40H13Z')+line('M10 33H37',white,2.5)+
    [11,24,37].map(x=>place(coin,x,21,.35)).join('')+line('M10 11H23M19 6H31',cream,2.6)],
  lava:[jam,shape(orange,'M6 33 18 11H30L43 33 37 39H12Z')+
    shape('#493657','M7 33 15 21 17 30 23 20 26 30 32 20 42 33 37 39H12Z')+
    line('M18 12H30M24 7V3M14 9 11 6M34 9 37 6',yellow,3)],
  blue:[night,disk(16,17,10,clear,aqua)+disk(31,30,11,clear,aqua)+
    line('M10 17Q10 12 15 11M25 29Q26 25 30 24',white,3)+glint(35,10,6)+glint(12,34,5)],
  needle:[dusk,place(kite,27,24,.98,10)+line('M4 28 38 20',ink,7)+
    shape(white,'M3 27 45 18 6 32Z',clear)+line('M7 20 14 19M12 36 19 34',aqua,3)],
  untouchable:[sky,shape(mint,'M24 4Q30 10 41 11Q42 34 24 43Q6 34 7 11Q18 10 24 4Z')+
    shape('#057d87','M24 10Q29 15 36 15Q34 30 24 37Z',clear)+place(star,24,23,.61)+glint(39,11,7)],

  // Ghost racing
  copy:[night,place(ghost,17,20,.83,-12)+place(ghost,31,27,.85,14)],
  yesterday:[sea,line('M24 6V11M20 5H28M36 13 39 10',cream,4)+disk(24,27,15,yellow)+
    disk(24,27,11,cream)+line('M24 27 31 20',red,3.6)+spot(24,27,2.8)+speed],
  photo:[jam,shape(cream,'M5 16H14L18 10H30L34 16H43V37H5Z')+
    shape('#32528c','M6 21H42V31H6Z',clear)+disk(24,26,10,blue)+disk(24,26,6,aqua)+
    spot(22,24,2.6,white)+glint(38,12,8,yellow)],
  odds:[pine,place(die+spot(15,15,3.6)+spot(33,33,3.6)+spot(15,33,3.6)+
    spot(33,15,3.6)+spot(24,24,4.1,red),24,24,.84,21)+glint(37,11,6,yellow)],
  comeback:[sky,line('M12 8V40',yellow,4)+shape(cream,'M13 8H40V26H13Z')+
    shape(ink,'M13 8H22V17H13ZM31 8H40V17H31ZM22 17H31V26H22Z',clear)+
    line('M19 35H37M31 30 37 35 31 40',mint,4)],
  haunted:[night,shape(yellow,'M30 5A18 18 0 1 0 42 32Q17 36 30 5Z')+
    place(ghost,30,26,.88,12)+glint(10,10,5)+glint(38,9,4)],
  double:[dusk,place(star,17,19,.74,-14)+place(star,31,30,.75,16)+glint(34,10,6)+glint(12,35,4)],
  blink:[sea,shape(cream,'M4 24Q24 1 44 24Q24 47 4 24Z')+disk(24,24,10,aqua)+
    spot(24,24,6)+spot(26,21,2.6,cream)+line('M8 12H18M30 36H38',yellow,3)],

  // Island souvenirs
  mushroom:[pine,radial(5,disk(24,5,3.8,violet))+
    shape(cream,'M19 22H29L32 34Q24 39 16 34Z')+
    shape(red,'M9 24C9 7 39 7 39 24Q32 29 9 24Z')+spot(23,17,4,cream)+spot(14,21,2,cream)+spot(33,21,2.5,cream)],
  afterburner:[dusk,shape(pink,'M4 13H11L19 24 11 35H4L12 24Z')+
    shape(aqua,'M16 10H23L32 24 23 38H16L24 24Z')+shape(mint,'M29 11H36L45 24 36 37H29L37 24Z')],
  snowball:[jam,shape(orange,'M13 39Q1 32 9 14L15 21Q21 13 20 3Q33 10 33 20L39 14Q47 36 31 41Z')+
    disk(24,28,13,aqua)+place(radial(6,line('M24 24V14',white,3)),24,28)],
  flowers:[pine,radial(6,shape(pink,'M19 18C7 -4 41 -4 29 18Z'))+
    disk(24,24,11,cream)+place(paw,24,24,.46)],
  wish:[dusk,candle+shape(yellow,'M8 22H40V39H8Z')+line('M10 33H38',red,3)+
    shape(pink,'M7 21Q24 17 41 21V26Q37 32 32 26Q27 33 22 26Q18 31 14 26Q10 32 7 27Z')+
    glint(12,13,5)+glint(35,9,4)],
  'ground-control':[night,place(disk(24,24,14,orange)+
    line('M14 20H34M17 32H31',pink,3)+line('M10 20Q-4 22 4 26Q24 34 44 26Q52 22 38 20',cream,4),24,24,1,-23)+
    glint(10,10,5)+glint(35,38,4)],
  second:[sea,clock+glint(36,10,7)],
  bees:[pine,place(bee,24,24,1.07,-13)+line('M5 21 9 22M4 28H8M7 35 12 34',cream,2.5)],
  dragon:[jam,shape(yellow,'M21 17 25 3 29 14 40 6 37 21Z')+
    shape(leaf,'M40 36 32 41 22 33 10 35Q4 34 6 25L15 21Q21 8 32 15L43 13 37 20 44 23 37 26Z')+
    shape(cream,'M15 34 20 33 17 39Z')+line('M20 18 27 21',ink,3)+spot(23,22,2.6)+spot(11,28,1.7)],

  // Secrets
  quality:[jam,place(paw,24,25,.95,-16)+
    shape(pink,'M11 33Q10 27 15 26Q17 20 23 22Q28 17 32 24Q37 23 36 32Q32 39 27 32Q22 38 19 32Q15 37 11 33Z')+
    line('M18 28 21 27M26 26 29 28',cream,2.5)+glint(34,8,5)],
  nap:[night,shape(yellow,'M25 5A18 18 0 1 0 42 29Q17 34 25 5Z')+
    line('M13 22Q15 26 18 23',ink,2.6)+line('M30 10H39L30 21H39',white,3)+glint(11,9,5,cream)],
  meant:[sky,place(kite,26,22,.78,-151)+line('M9 29 6 24M36 30 41 25M17 10 14 5',cream,3)+wave],
  occupational:[dusk,place(cupcake,24,26,.87,-12)+
    line('M7 11 10 14M14 5 15 9M32 7 31 11M39 11 36 15',yellow,3)],
  kidding:[sea,place(bee,24,19,.89,137)+wave+line('M8 25 11 29M40 25 37 29',cream,3)],
  late:[jam,shape(cream,'M11 8H37Q37 18 28 24Q37 29 37 40H11Q11 30 20 24Q11 17 11 8Z')+
    shape(orange,'M15 37 24 28 33 37ZM16 15H32L24 23Z',clear)+line('M10 8H38M10 40H38',yellow,4)],
  'wrong-way':[pine,shape(brown,'M21 7H27V43H21Z')+
    shape(red,'M4 22 15 10H42V33H15Z')+line('M34 22H14L21 16M14 22 21 28',cream,4)],
  hello:[sky,shape(yellow,'M6 22H16L33 10V39L16 29H6Z')+
    line('M15 31Q15 42 24 37L25 34',orange,4)+line('M31 12V36',orange,3)+
    line('M38 17 41 14M39 24H44M38 31 41 34',cream,3)],
  retry:[dusk,line('M12 13A16 16 0 1 1 8 29',mint,5)+
    shape(cream,'M9 6 5 20 20 19Z')+shape(yellow,'M20 16 33 24 20 32Z')],
  gale:[jam,shape(red,'M21 6Q24 1 27 6L44 35Q45 39 40 39H8Q3 39 4 35Z')+
    line('M24 15V25',white,5)+spot(24,32,2.8,white)],

  // Prestige
  'golden-paws':[pine,coin+place(paw,24,24,.62)+glint(10,10,6)+glint(37,35,5)],
  perfect:[sky,wings+place(kite,24,24,.87)+place(star,24,21,.36)+glint(12,8,4)+glint(36,8,4)],
  fashion:[dusk,shape(red,'M30 22Q31 29 42 31L34 34 36 40Q22 40 20 24Z')+
    shape(pink,'M7 16Q24 14 36 19L31 29Q15 31 7 26Z')+
    shape(red,'M31 24Q22 23 19 41L11 37 6 39Q12 17 26 16Z')+
    line('M12 31 19 34M29 33 34 30',yellow,3)+disk(23,21,6,yellow)+glint(33,9,6)],
  storm:[night,place(cloud,24,17,.96)+place(bolt,23,29,.78)+line('M10 28 7 33M37 28 34 35',aqua,3)],
  faster:[sea,speed+shape(mint,'M16 9H31V25Q43 25 43 36H17Z')+line('M18 35H41',yellow,4)+
    place(wing,23,21,.99,12)+disk(24,25,5,yellow)],
  flawless:[night,shape(orange,'M6 6 17 13H31L42 6 40 24 45 29 24 42 3 29 8 24Z')+
    shape(cream,'M5 29Q15 25 24 33Q33 25 43 29L24 41Z',clear)+
    disk(16,20,7,yellow)+disk(32,20,7,yellow)+spot(16,20,4.5,aqua)+spot(32,20,4.5,aqua)+
    line('M16 29V31M32 29V31',ink,3)+shape(ink,'M21 34H27L24 37Z')+glint(34,17,4,white)],
  legend:[dusk,shape(yellow,'M5 14 17 22 24 7 31 22 43 14 38 37H10Z')+
    line('M12 32H36',orange,4)+shape(red,'M24 17 30 24 24 31 18 24Z')+
    disk(24,7,3,cream)+spot(6,14,3,cream)+spot(42,14,3,cream)+glint(14,11,5)+glint(36,10,4)],
};

export function patchArt(patch,hidden=false){
  const [cloth,art]=hidden?['#233954',question]:motifs[patch.id];
  const tier=hidden?'secret':patch.tier;
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="192" height="192" viewBox="0 0 64 64" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    ${shape(cloth,tier==='silver'?hex:tier==='gold'?shield:round,clear)}${borders[tier]}
    <g transform="translate(8 ${tier==='gold'?6:8})">${art}</g>
  </svg>`;
}
