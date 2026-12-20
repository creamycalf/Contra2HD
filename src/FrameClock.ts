export const STEP_MS=1000/60;

// Allow a presentation deadline to arrive 1 ms early. The signed remainder
// stays on the clock, so this cannot accelerate unusual refresh rates.
// Defer a third step after an isolated stall. If the backlog persists, keep
// the original throughput for slower devices instead of losing game time.
export function frameBudget(elapsed:number){
 const due=Math.floor((elapsed+1)/STEP_MS);
 return due>=4?3:Math.max(0,Math.min(2,due));
}
