// Regenerate the Steam store and client artwork without loading a build or a save.
import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const out='output/store-art/';
const targets=[
  ['store/header.png',920,430,'wide'],
  ['store/main.png',1232,706,'main'],
  ['store/small.png',462,174,'small'],
  ['store/vertical.png',748,896,'vertical'],
  ['store/background.png',1438,810,'background'],
  ['library/capsule.png',600,900,'portrait'],
  ['library/header.png',920,430,'wide'],
  ['library/hero.png',3840,1240,'hero'],
  ['library/logo.png',1280,326,'logo'],
  ['icons/shortcut.png',512,512,'icon'],
  ['icons/app.jpg',184,184,'icon'],
];

// Each ICO entry is a complete PNG. A one-byte dimension of 0 encodes 256.
async function writeIcons(page){
  const sizes=[16,24,32,48,64,128,256];
  const frames=await page.evaluate(sizes=>sizes.map(size=>{
    const canvas=window.paint(size,size,'icon');
    return canvas.toDataURL().split(',')[1];
  }),sizes);
  const header=Buffer.alloc(6+16*sizes.length);
  header.writeUInt16LE(1,2);
  header.writeUInt16LE(sizes.length,4);
  let offset=header.length;
  const images=frames.map((data,i)=>{
    const image=Buffer.from(data,'base64');
    if(image.readUInt32BE(16)!==sizes[i]||image.readUInt32BE(20)!==sizes[i])
      throw Error('ICO size mismatch');
    const entry=6+16*i;
    header[entry]=header[entry+1]=sizes[i]%256;
    header.writeUInt16LE(1,entry+4);
    header.writeUInt16LE(32,entry+6);
    header.writeUInt32LE(image.length,entry+8);
    header.writeUInt32LE(offset,entry+12);
    offset+=image.length;
    return image;
  });
  writeFileSync('docs/store/Kitewake.ico',Buffer.concat([header,...images]));
  copyFileSync(out+'icons/shortcut.png','docs/store/Kitewake.png');
}
const {outputFiles}=await build({entryPoints:['docs/store/scene.js'],bundle:true,write:false,
  format:'iife',globalName:'Store',target:'es2022'});
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  await page.addScriptTag({content:outputFiles[0].text});
  await page.evaluate(async html=>{window.paint=await Store.prepare(html);},readFileSync('game/index.html','utf8'));
  for(const folder of ['store','library','icons'])mkdirSync(out+folder,{recursive:true});
  for(const [name,width,height,type] of [...targets,['preview.jpg',1500,1080,'preview']]){
    const url=await page.evaluate(async ({width,height,type,jpeg})=>{
      const canvas=window.paint(width,height,type);
      const ctx=canvas.getContext('2d');
      if(type==='logo' && ctx.getImageData(0,0,1,1).data[3]!==0)throw Error('Opaque logo');
      const data=canvas.toDataURL(jpeg?'image/jpeg':'image/png',.98);
      const proof=new Image();
      proof.src=data;
      await proof.decode();
      if(proof.width!==width||proof.height!==height)throw Error('Wrong size for '+type);
      return data;
    },{width,height,type,jpeg:name.endsWith('.jpg')});
    const bytes=Buffer.from(url.split(',')[1],'base64');
    if(bytes.length<3500 || errors.length)throw Error('Failed render of '+name+' '+errors.join(', '));
    writeFileSync(out+name,bytes);
    console.log(name,width+'x'+height,bytes.length+' bytes');
  }
  if(process.argv.includes('--refresh-icons'))await writeIcons(page);
  console.log('Review '+out+'preview.jpg before upload.');
} finally {
  await browser.close();
}
