from PIL import Image
import numpy as np,json
from pathlib import Path
root=Path('assets/candidates/stage-1-slope-local')
a=np.array(Image.open(root/'redraw-small.png').convert('RGBA'));h,w=a.shape[:2]
rgb=a[:,:,:3].astype(float);neutral=(rgb.max(2)-rgb.min(2)<85)&(rgb.mean(2)>70)&(a[:,:,3]>=200)
points=[]
for x in range(210,560):
    nominal=909-599*x/1254
    ys=[y for y in range(int(nominal-18),int(nominal+18)) if neutral[y:y+6,x].all()]
    if ys: points.append([x,min(ys)])
p=np.array(points);slope,intercept=np.polyfit(p[:,0],p[:,1],1)
# Target source raster maps160 native px wide, with ROM contact600→520.
height=-80/slope;y0=600-intercept/w*height
errors=(p[:,1]-(slope*p[:,0]+intercept))*height/h
report=dict(status='候选',actualSize=[w,h],sampledColumns=len(points),sourceLine=dict(slope=float(slope),intercept=float(intercept)),registration=dict(x=1920,y=float(y0),w=160,h=float(height)),density=float(min(w/160,h/height)),maxMeasuredContourError=float(abs(errors).max()),targetLine=[[1920,600],[2080,520]],scope='Measured neutral opaque ramp edge in independent empty-sky columns210..559; excludes upper building and trace fragments. Unmeasured building-overlap columns need visual review.')
Path('verification/hd-kit/stage-1-slope-edit.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print(json.dumps(report,indent=2))
anchors=[]
for px,py in points[::10]:
    wx=1920+px/w*160;wy=y0+py/h*height
    anchors.append(dict(pixel=[float(wx),float(wy)],native=[float(wx),float(1560-.5*wx)],origin=[0,0],scale=1))
gate=dict(assets=[dict(id='stage-1-slope-local-round-2',image=str(root/'redraw-small.png'),nativeSize=[160,float(height)],requiresAnchors=True,anchors=anchors,anchorUnits='Measured source-edge pixels projected with declared registration to native world units; not image-internal points assumed correct.')])
(root/'gate-spec.json').write_text(json.dumps(gate,indent=2),encoding='utf8')
spec=dict(status='候选',image='/hdpack/candidates/alignment/slope-small.png',registration=report['registration'],measuredColumnsAccepted=report['density']>=4.5 and report['maxMeasuredContourError']<=1)
Path('public/hdpack/candidates/alignment/manifest.json').write_text(json.dumps(spec,indent=2),encoding='utf8')
