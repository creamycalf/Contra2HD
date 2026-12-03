import fs from 'node:fs';import {spawnSync} from 'node:child_process';
const root='output/controller-validation';let input=process.argv[2]||`${root}/coop-stage-1-clear.fm2`,cleared=Number(process.argv[3]||1);
function run(script,args,label){const log=fs.openSync(`${root}/${label}.log`,'w'),r=spawnSync(process.execPath,[`scripts/${script}`,...args],{stdio:['ignore',log,log],windowsHide:true});fs.closeSync(log);if(r.status!==0)throw Error(`${label} failed; inspect log`);}
for(let next=cleared+1;next<=8;next++){
 const rawEntry=`${root}/coop-through-stage-${next-1}.fm2`,entry=`${root}/coop-stage-${next}-aligned.fm2`;run('extend-controller-transition.mjs',[input,rawEntry],`coop-transition-${next-1}`);run('align-coop-entry.mjs',[rawEntry,entry],`coop-align-${next}`);const prefix=fs.readFileSync(entry,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).length;console.log(JSON.stringify({stage:next,prefix,event:'planning'}));
 run('plan-controller-route.mjs',[entry,String(prefix),'1500','coop'],`coop-search-stage-${next}`);
 const source=`${root}/planned-coop-route.fm2`,planned=JSON.parse(fs.readFileSync(source+'.json')),last=planned.log.at(-1),out=`${root}/coop-stage-${next}-attempt.fm2`;fs.copyFileSync(source,out);fs.copyFileSync(source+'.json',out+'.json');
 if(last?.state?.routine!==4){console.log(JSON.stringify({stage:next,event:'not-cleared',last}));process.exit(2);}
 input=`${root}/coop-stage-${next}-clear.fm2`;fs.copyFileSync(source,input);console.log(JSON.stringify({stage:next,event:'native-clear-observed',frame:last.frame}));
}
run('extend-controller-transition.mjs',[input,`${root}/coop-eight-stages-fullcredits.fm2`],'coop-ending');console.log('All stages planned; independent replay remains required.');
