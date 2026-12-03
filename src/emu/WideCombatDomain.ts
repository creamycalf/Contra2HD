export interface WorldRect {x:number;y:number;w:number;h:number}
export interface WorldPoint {x:number;y:number}
export interface CombatCoverage {
 enemies:WorldRect;projectiles:WorldRect;terrainCollision:WorldRect;
 enemyCollision:WorldRect;players:WorldRect;
}
const right=(r:WorldRect)=>r.x+r.w,bottom=(r:WorldRect)=>r.y+r.h;
function valid(r:WorldRect):void {
 if(![r.x,r.y,r.w,r.h].every(Number.isFinite)||r.w<=0||r.h<=0)throw Error('Invalid world combat rectangle');
}
function contains(outer:WorldRect,inner:WorldRect):boolean {
 return outer.x<=inner.x&&outer.y<=inner.y&&right(outer)>=right(inner)&&bottom(outer)>=bottom(inner);
}
/** World coordinates for an independent widescreen combat implementation.
 * Never wrap positions through a native 8-bit screen coordinate. This module
 * does not widen, patch or replace the original NES simulation by itself. */
export class WideCombatDomain {
 public readonly view:Readonly<WorldRect>;
 constructor(view:WorldRect){valid(view);this.view=Object.freeze({...view});}
 static centered(nativeCamera:WorldPoint,aspect:number):WideCombatDomain {
  if(!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid combat aspect');
  const w=240*aspect;return new WideCombatDomain({x:nativeCamera.x+(256-w)/2,y:nativeCamera.y,w,h:240});
 }
 worldToView(p:WorldPoint):WorldPoint{return{x:p.x-this.view.x,y:p.y-this.view.y};}
 viewToWorld(p:WorldPoint):WorldPoint{return{x:p.x+this.view.x,y:p.y+this.view.y};}
 visible(r:WorldRect):boolean {
  valid(r);return right(r)>=this.view.x&&r.x<=right(this.view)&&bottom(r)>=this.view.y&&r.y<=bottom(this.view);
 }
 activationBounds(margin:number):WorldRect {
  if(!Number.isFinite(margin)||margin<0)throw Error('Invalid activation margin');
  return{x:this.view.x-margin,y:this.view.y-margin,w:this.view.w+margin*2,h:this.view.h+margin*2};
 }
 /** Fail closed: seeing a map is insufficient evidence of combat support. */
 missingCoverage(coverage:CombatCoverage):string[] {
  const keys:(keyof CombatCoverage)[]=['enemies','projectiles','terrainCollision','enemyCollision','players'];
  return keys.filter(key=>{valid(coverage[key]);return !contains(coverage[key],this.view);});
 }
 assertCoverage(coverage:CombatCoverage):void {
  const missing=this.missingCoverage(coverage);if(missing.length)throw Error('Incomplete widescreen combat coverage: '+missing.join(', '));
 }
 /** Lifetime/range remains a weapon rule; crossing X=256 is not expiry.
  * Caller evaluates terrain/enemy impact before retiring a fast projectile. */
 retireProjectile(bounds:WorldRect,age:number,maxAge:number|null,margin=0):'range'|'outside'|null {
  if(!Number.isFinite(age)||age<0||maxAge!==null&&(!Number.isFinite(maxAge)||maxAge<0))throw Error('Invalid projectile lifetime');
  if(maxAge!==null&&age>=maxAge)return 'range';
  const active=new WideCombatDomain(this.activationBounds(margin));return active.visible(bounds)?null:'outside';
 }
}
/** Earliest swept point impact against an expanded enemy/terrain rectangle.
 * Explicit world-space collision hook for fast projectiles; no 8-bit modulo.
 * Returns time in [0,1], including a hit exactly at the end of the segment. */
export function worldSegmentImpact(from:WorldPoint,to:WorldPoint,target:WorldRect,radius=0):number|null {
 valid(target);if(![from.x,from.y,to.x,to.y,radius].every(Number.isFinite)||radius<0)throw Error('Invalid world collision segment');
 let enter=0,exit=1;
 for(const [a,b,low,high] of [[from.x,to.x,target.x-radius,right(target)+radius],[from.y,to.y,target.y-radius,bottom(target)+radius]]){
  const d=b-a;if(d===0){if(a<low||a>high)return null;continue;}
  const t1=(low-a)/d,t2=(high-a)/d;enter=Math.max(enter,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));if(enter>exit)return null;
 }
 return enter;
}
