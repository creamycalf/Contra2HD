import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';
// Reconstruct in an isolated diagnostic directory. Never overwrite the game ROM.
const reference=path.resolve('references/nes-super-c'),root=path.resolve('output/rom-audit/reference-build'),tools=path.resolve('output/tools/cc65/bin');
const inputFile=fs.existsSync('output/rom-audit/original-hack/superc.nes')?'output/rom-audit/original-hack/superc.nes':'public/roms/superc.nes';
const input=fs.readFileSync(inputFile);if(crypto.createHash('sha256').update(input).digest('hex')!=='8a32772433528b52c54018cb4a84d40156ff2ddd9d82035bbfbb60737765d8fd')throw Error('Unknown source ROM');
fs.mkdirSync(root,{recursive:true});fs.cpSync(path.join(reference,'src'),path.join(root,'src'),{recursive:true});fs.copyFileSync(path.join(reference,'superc.cfg'),path.join(root,'superc.cfg'));fs.mkdirSync(path.join(root,'obj'),{recursive:true});
const extracted=[];
for(const line of fs.readFileSync(path.join(reference,'assets.txt'),'utf8').split(/\r?\n/)){
 const match=line.trim().match(/^(.*?)\s+(\d+)\s+(\d+)$/);if(!match)continue;
 const [,name,start,length]=match,target=path.join(root,name.replaceAll('\\','/')),offset=Number(start),size=Number(length);if(offset+size>input.length)throw Error('Asset outside source ROM');
 let sourceOffset=offset;
 // The supplied hack moved the two bank-1 music streams 73 bytes earlier.
 // Both outside anchors were located independently in the initial diagnostic
 // build; check them before applying this source-only extraction relocation.
 if(offset>=9791&&offset<11093&&process.argv.includes('--relocate-audio')){
  const previous=fs.readFileSync(path.join(root,'restored.nes'));
  if(!input.subarray(9706,9718).equals(previous.subarray(9779,9791))||!input.subarray(11020,11032).equals(previous.subarray(11093,11105)))throw Error('Audio relocation anchors differ');
  sourceOffset-=73;
 }
 fs.mkdirSync(path.dirname(target),{recursive:true});const bytes=input.subarray(sourceOffset,sourceOffset+size);fs.writeFileSync(target,bytes);extracted.push({file:name,offset,sourceOffset,size,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});
}
const names=['ram','constants','ines_header',...Array.from({length:16},(_,i)=>'bank-'+i.toString(16)),'chr_rom'];
for(const name of names)execFileSync(path.join(tools,'ca65.exe'),['-D','Superc','--debug-info','-o',`obj/${name}.o`,`src/${name}.asm`],{cwd:root,stdio:'pipe'});
execFileSync(path.join(tools,'ld65.exe'),['-C','superc.cfg','--dbgfile','restored.dbg',...names.map(name=>`obj/${name}.o`),'-o','restored.nes'],{cwd:root,stdio:'pipe'});
const result=fs.readFileSync(path.join(root,'restored.nes')),md5=crypto.createHash('md5').update(result).digest('hex'),sha256=crypto.createHash('sha256').update(result).digest('hex');
const banks=[];for(let bank=0;bank<16;bank++){let differences=0;for(let i=0;i<8192;i++)if(result[16+bank*8192+i]!==input[16+bank*8192+i])differences++;banks.push({bank,differentBytes:differences});}
const prgSha1=crypto.createHash('sha1').update(result.subarray(16,131088)).digest('hex');
const report={method:'Unmodified pinned reference assembly + binary CHR/audio extracted from existing user-supplied ROM. This script writes only its isolated reconstruction output.',inputFile,referenceCommit:'be6ccce97a73ce1ea0d3ebace85e22fca01e4ed9',md5,sha256,prgSha1,verifiedOriginalPrg:prgSha1==='2653456c91031dfa73a50cab3835068a7bface8d',prgHashSource:'https://nesdir.github.io/305B4E62_USA.html',knownOriginalHash:['5fef80625f484fca06fdb58ebff9d8bb','78f97d58af93493976e810d02b40fa30'].includes(md5),size:result.length,banks,extracted};
fs.writeFileSync('output/rom-audit/reconstruction.json',JSON.stringify(report,null,2));console.log(JSON.stringify({md5,sha256,knownOriginalHash:report.knownOriginalHash,banks}));
