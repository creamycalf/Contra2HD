"""Record one completed screen and create original/current/new offline comparison."""
import json,sys,subprocess
from pathlib import Path
from PIL import Image,ImageDraw
stage=int(sys.argv[1]);sid=sys.argv[2];root=Path(f'assets/candidates/rom-foreground/stage-{stage}');p=root/f'{sid}.json';m=json.loads(p.read_text(encoding='utf-8'))
checks=m.get('checks',[]);result=json.loads(Path(checks[-1]).read_text(encoding='utf-8')) if checks else {}
passed=result.get('passed',False)
if not passed and m['attempts']<2:raise SystemExit('First failure must receive at most one retry before finalizing')
chosen=root/f'{sid}-aligned.png' if passed else Path(m['current'])
m.update(status='候选' if passed else '保留底图',selected=str(chosen),previewEligible=False,defaultEnabled=False,visualReview='Fixed enemies removed from generated candidate; original geometry unchanged when falling back. No game-flow check run.')
p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
comparison=root/f'{sid}-comparison.png';canvas=Image.new('RGB',(1080,360),(15,20,30));draw=ImageDraw.Draw(canvas)
for k,(label,impath) in enumerate([('ROM',m['original']),('CURRENT',m['current']),('NEW CANDIDATE' if passed else 'FALLBACK CURRENT',chosen)]):
 im=Image.open(impath).convert('RGB').resize((360,336),Image.Resampling.LANCZOS);canvas.paste(im,(k*360,24));draw.text((k*360+8,6),label,fill='white')
canvas.save(comparison)
completed=[]
for q in sorted(root.glob('screen-???.json')):
 z=json.loads(q.read_text(encoding='utf-8'))
 if z.get('selected'):completed.append(z)
nextpath=Path('docs/NEXT.md');lines=nextpath.read_text(encoding='utf-8').splitlines();lines=[l for l in lines if not l.startswith('当前：')]
lines.insert(5,f"当前：第{stage}关已处理{len(completed)}屏（{sum(z['status']=='候选' for z in completed)}候选，{sum(z['status']=='保留底图' for z in completed)}保留底图）；最近{sid}，尝试{m['attempts']}次；逐屏清单assets/candidates/rom-foreground/stage-{stage}。");nextpath.write_text('\n'.join(lines)+'\n',encoding='utf-8')
review=Path('docs/REVIEW_SUMMARY.md');text=review.read_text(encoding='utf-8');rows=text.splitlines()
for i,line in enumerate(rows):
 if line.startswith(f'| {stage} |'):
  rows[i]=f"| {stage} | 候选：室内基地，饱和钴蓝/橄榄绿地板、暖象牙亮边、深蓝阴影；已处理{len(completed)}屏，{sum(z['status']=='候选' for z in completed)}屏结构检查候选。000~003旧回退作废，按原版遮罩校正及边缘带局部重绘；俯视界线p95≤2/最大≤3，整关未完成，默认关闭 | [原版](../{m['original']}) / [现有](../{m['current']}) / [新版](../{chosen.as_posix()})；[三联图](../{comparison.as_posix()}) |"
review.write_text('\n'.join(rows)+'\n',encoding='utf-8')
paths=[str(p),*checks,str(root/f'{sid}-provenance.json'),'docs/NEXT.md','docs/REVIEW_SUMMARY.md']
paths=[s for s in dict.fromkeys(paths) if Path(s).exists()]
paths += [str(q) for q in Path('scripts').glob('*rom*foreground*') if q.is_file()]
paths += [str(q) for q in Path('scripts').glob('*rom*mask*') if q.is_file()]
paths += ['scripts/finish-rom-wall-edge.py']
subprocess.run(['git','-c','core.fsmonitor=false','add','--',*paths],check=True)
subprocess.run(['git','-c','core.fsmonitor=false','commit','-m',f'art: stage {stage} {sid} '+('foreground candidate' if passed else 'retain base after two geometry failures')],check=True)
print(m['status'],p)
