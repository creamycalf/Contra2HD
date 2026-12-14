import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const dir='public/hdpack/scenes/side-depth-j/';
for(const stage of [4,5,7,8]){
 const screens=JSON.parse(fs.readFileSync('public/hdpack/scenes/stage-'+stage+'-preview-b/manifest.json')).screens;
 const count=stage===5?8:screens.length;
 const frames=execFileSync('ffmpeg',['-v','error','-start_number','0','-i','assets/candidates/rom-foreground/stage-'+stage+'/screen-%03d-rom.png','-frames:v',String(count),'-f','rawvideo','-pix_fmt','rgb24','-'],{maxBuffer:8000000});
 const masks=Buffer.alloc(240*224*count);
 if(frames.length!==3*masks.length)throw Error('Registration mismatch');
 for(let i=0;i<masks.length;i++){
  const p=frames.readUIntBE(i*3,3),r=frames[3*i],g=frames[3*i+1],b=frames[3*i+2];
  const on=stage===4?b===180||g===103||g===136||p===0xf8f8f8:
   stage===5?g>0&&b<=r||p===0x00ab00||p===0x2bf403:
   stage===7?p!==0&&p!==0x004212:
   p===0x690074||p===0x9f00d7||p===0xf248ff;
  if(on)masks[i]=255;
 }
 // Preserve native tile ownership in diagonal cuts. A small dilation
 // includes the hand painted bevels just outside the original silhouette.
 const cols=5,rows=Math.ceil(count/cols),atlas=Buffer.alloc(240*cols*224*rows);
 for(let n=0;n<count;n++)for(let y=0;y<224;y++)for(let x=0;x<240;x++){
  let hit=false;
  const rad=stage===4?2:stage===8?4:3;
  for(let j=Math.max(0,y-rad);j<=Math.min(223,y+rad)&&!hit;j++)
   for(let k=Math.max(0,x-rad);k<=Math.min(239,x+rad);k++)
    if(masks[(n*224+j)*240+k]){hit=true;break}
  if(hit)atlas[(Math.floor(n/cols)*224+y)*240*cols+n%cols*240+x]=255;
 }
 execFileSync('ffmpeg',['-v','error','-n','-f','rawvideo','-pix_fmt','gray','-s',1200+'x'+(rows*224),'-i','-','-frames:v','1',dir+'matte-'+stage+'.png'],{input:atlas});
}