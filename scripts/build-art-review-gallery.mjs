import fs from 'node:fs';
for(const dir of process.argv.slice(2)){
 const report=JSON.parse(fs.readFileSync(`${dir}/samples.json`));
 const rows=report.samples.map(s=>`<section><h2>${s.mode} ${s.frame}</h2><div>${['off','on'].map((v,i)=>`<figure><figcaption>${i?'新版候选':'当前已安装'}</figcaption><a href="${s.mode}-${s.frame}-${v}.png"><img src="${s.mode}-${s.frame}-${v}.png"></a></figure>`).join('')}</div></section>`).join('');
 fs.writeFileSync(`${dir}/index.html`,`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>同帧美术对比</title><style>body{background:#172029;color:#eee;font:16px sans-serif;margin:24px}section div{display:flex;gap:12px}figure{margin:0;width:48%}img{width:100%}figcaption{padding:8px}h2{margin-top:28px}</style><h1>同帧美术对比 · 候选</h1><p>仅美术截图采样；整关验收和集中流程验证尚未完成。</p>${rows}</html>`);
 console.log(`${dir}/index.html`);
}
