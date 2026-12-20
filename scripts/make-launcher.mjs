import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

const dir='assets/launcher/';
const sizes=[16,24,32,48,64,96,128,256];
const head=Buffer.alloc(6+16*sizes.length);
head.writeUInt16LE(1,2);head.writeUInt16LE(sizes.length,4);
let offset=head.length;
const png=n=>execFileSync('ffmpeg',['-v','error','-i',dir+'master.png','-vf','scale='+n+':'+n+':flags=lanczos,format=rgba','-frames:v','1','-c:v','png','-f','image2pipe','-'],{windowsHide:true});
const images=sizes.map((n,i)=>{
 const data=png(n),p=6+16*i;
 head[p]=head[p+1]=n%256;head.writeUInt16LE(1,p+4);head.writeUInt16LE(32,p+6);
 head.writeUInt32LE(data.length,p+8);head.writeUInt32LE(offset,p+12);offset+=data.length;
 return data;
});
fs.writeFileSync(dir+'superc.ico',Buffer.concat([head,...images]));
for(const [i,dpi] of ['mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi'].entries()){
 const folder='android/res/mipmap-'+dpi;
 fs.mkdirSync(folder,{recursive:true});
 fs.writeFileSync(folder+'/ic_launcher.png',png([48,72,96,144,192][i]));
}
