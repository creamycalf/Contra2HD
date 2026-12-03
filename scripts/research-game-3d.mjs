import fs from 'node:fs';
const root='output/research/game-3d';fs.mkdirSync(root,{recursive:true});
async function json(url){let error;for(let attempt=0;attempt<3;attempt++){try{const r=await fetch(url,{headers:{'User-Agent':'SuperC-HD-research','Accept':'application/vnd.github+json'},signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(`${r.status} ${url}`);return await r.json();}catch(e){error=e;}}throw error;}
const repos=['nixxou/zaxnes','jxghhyy/2Dto3D','BlueSkyDefender/Depth3D','SifuInTheShell/Effigy'];
const results=await Promise.all(repos.map(async repo=>{try{
 const api=`https://api.github.com/repos/${repo}`,info=await json(api),commit=await json(`${api}/commits/${info.default_branch}`),tree=await json(`${api}/git/trees/${commit.sha}?recursive=1`),files=tree.tree.filter(e=>e.type==='blob').map(e=>e.path),read=files.find(p=>/^readme\.md$/i.test(p)),doc=await json(`${api}/contents/${read}?ref=${commit.sha}`),id=repo.replace('/','--');
 fs.writeFileSync(`${root}/${id}-README.md`,Buffer.from(doc.content,'base64'));
 const record={repository:repo,commit:commit.sha,license:info.license?.spdx_id,files};fs.writeFileSync(`${root}/${id}-tree.json`,JSON.stringify(record,null,2));
 return{repo,commit:commit.sha,license:record.license,relatedFiles:files.filter(p=>/profile|voxel|stereo|depth|rig|sprite|mesh/i.test(p)).slice(0,30)};
 }catch(e){return{repo,error:String(e)};}}));
fs.writeFileSync(`${root}/repositories.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
