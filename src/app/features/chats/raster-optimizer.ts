/** Local-only, explicitly lossy photo optimization for the existing Spark
 * attachment limit. Reject oversized/unknown raster headers before decoding. */
export const SMALL_IMAGE_BYTES=600*1024;
const MAX_SOURCE=10*1024*1024;
const MAX_PIXELS=16_000_000;
export function rasterEligible(file:File){
  return ['image/jpeg','image/png','image/webp'].includes(file.type)&&file.size>SMALL_IMAGE_BYTES&&file.size<=MAX_SOURCE&&file.name.length<=120;
}
function dimensions(bytes:Uint8Array,type:string):[number,number]|undefined{
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const ascii=(start:number,end:number)=>String.fromCharCode(...bytes.slice(start,end));
  if(type==='image/png'&&bytes.length>=33&&ascii(1,4)==='PNG'&&bytes[0]===137&&ascii(12,16)==='IHDR')
    return [view.getUint32(16),view.getUint32(20)];
  if(type==='image/jpeg'&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255){
    let i=2;
    while(i+8<bytes.length){
      if(bytes[i++]!==255)return;
      while(bytes[i]===255&&i<bytes.length)i++;
      const marker=bytes[i++];
      if(marker===0xd9||marker===0xda||i+2>bytes.length)return;
      const length=view.getUint16(i);
      if(length<2||i+length>bytes.length)return;
      if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)&&length>=8)
        return [view.getUint16(i+5),view.getUint16(i+3)];
      i+=length;
    }
  }
  if(type==='image/webp'&&bytes.length>=30&&ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'){
    const chunk=ascii(12,16);
    if(chunk==='VP8X')return [1+(bytes[24]|bytes[25]<<8|bytes[26]<<16),1+(bytes[27]|bytes[28]<<8|bytes[29]<<16)];
    if(chunk==='VP8L'&&bytes[20]===0x2f){
      const n=view.getUint32(21,true);
      return [1+(n&0x3fff),1+((n>>>14)&0x3fff)];
    }
    if(chunk==='VP8 '&&bytes[23]===0x9d&&bytes[24]===1&&bytes[25]===0x2a)return [view.getUint16(26,true)&0x3fff,view.getUint16(28,true)&0x3fff];
  }
  return;
}
export async function optimizeRaster(file:File):Promise<File>{
  if(!rasterEligible(file)||typeof createImageBitmap==='undefined')throw Error('unsupported-image');
  // Bound metadata parsing (JPEG with very large metadata can be rejected).
  const size=dimensions(new Uint8Array(await file.slice(0,512*1024).arrayBuffer()),file.type);
  if(!size||size[0]<=0||size[1]<=0||size[0]*size[1]>MAX_PIXELS||Math.max(...size)>8192)throw Error('image-dimensions');
  const bitmap=await createImageBitmap(file);
  const canvas=document.createElement('canvas');
  try{
    if(bitmap.width*bitmap.height>MAX_PIXELS||Math.max(bitmap.width,bitmap.height)>8192)throw Error('image-dimensions');
    const context=canvas.getContext('2d',{alpha:false});
    if(!context)throw Error('canvas-unavailable');
    // White background for transparent input. Canvas export removes original metadata.
    for(const maxSide of [1600,1280,1024,800,640]){
      const scale=Math.min(1,maxSide/Math.max(bitmap.width,bitmap.height));
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(bitmap,0,0,canvas.width,canvas.height);
      for(const quality of [.86,.7,.52]){
        const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
        if(blob?.type==='image/jpeg'&&blob.size>0&&blob.size<=SMALL_IMAGE_BYTES){
          const stem=file.name.replace(/\.[^.]+$/,'').slice(0,100)||'image';
          return new File([blob],stem+'-optimized.jpg',{type:'image/jpeg'});
        }
      }
    }
    throw Error('image-limit');
  } finally{bitmap.close();canvas.width=canvas.height=1;}
}
