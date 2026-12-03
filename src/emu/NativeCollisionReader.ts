/** Read the ROM's get_bg_collision address calculation (bank 3), including
 * the 8-bit ADC wrap. This observes the DMA snapshot; it never writes gameplay. */
export function readNativeCollision(ram:ArrayLike<number>,x:number,y:number):{code:number;address:number|null;localX:number;localY:number;irq:boolean}{
 const irq=y>=ram[0x45]&&y<ram[0x49];
 const scrollX=ram[irq?0xfa:0xfd],scrollY=ram[irq?0xf9:0xfc];
 if(irq&&scrollY===255)return {code:0,address:null,localX:x,localY:y,irq};
 const sumY=scrollY+y,wrapped=sumY>=240;
 // ADC #$0f retains carry from the first ADC (overflow) or CMP #$f0.
 const localY=(sumY+(wrapped?16:0))&255,localX=(scrollX+x)&255;
 const table=(((scrollX+x>=256?1:0)|(wrapped?2:0))^ram[irq?0xfb:0xff]);
 const bank=ram[0x26]?(table>>1)&1:table&1;
 const address=0x400+bank*128+((localY&240)>>1)+(localX>>5);
 const byte=ram[address],code=localX&16?byte&15:byte>>4;
 return {code,address,localX,localY,irq};
}
