import fs from 'node:fs';import {execFileSync} from 'node:child_process';
const root='output/videos',p=`${root}/recording-report.json`,r=JSON.parse(fs.readFileSync(p));if(r.status!=='COMPLETE')throw Error('Recording incomplete');
fs.copyFileSync(p,`${root}/recording-report-before-audio-finalization.json`);
const chapters=[...r.chapters,{title:'ENDING',seconds:(r.frame-r.endingFrames)/60}],metadata=[';FFMETADATA1'];
chapters.forEach((c,i)=>metadata.push('[CHAPTER]','TIMEBASE=1/1000',`START=${Math.round(c.seconds*1000)}`,`END=${Math.round((chapters[i+1]?.seconds||r.durationSeconds)*1000)}`,`title=${c.title||'AREA '+c.stage}`));fs.writeFileSync(`${root}/chapters.ffmeta`,metadata.join('\n'));
const tempo=r.audioSamples/48000/r.durationSeconds;
execFileSync('ffmpeg',['-y','-hide_banner','-loglevel','warning','-i',`${root}/eight-stages-picture.mp4`,'-f','s16le','-ar','48000','-ac','2','-i',`${root}/eight-stages-original.pcm`,'-i',`${root}/chapters.ffmeta`,'-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2','-c:v','copy','-af',`atempo=${tempo}`,'-c:a','aac','-b:a','192k','-t',String(r.durationSeconds),'-movflags','+faststart',`${root}/SuperC-HD-eight-stages-full-run-final.mp4`],{stdio:'inherit'});
Object.assign(r,{video:`${root}/SuperC-HD-eight-stages-full-run-final.mp4`,audioSampleRate:48000,audioTempo:tempo,audio:'Original JSNES48kHz mixed APU, BGM and SFX together; pitch-preserving tiny duration adjustment.',chapters});fs.writeFileSync(p,JSON.stringify(r,null,2));console.log(r);
