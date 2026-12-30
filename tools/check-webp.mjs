import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const port=9373, dir=path.join(os.tmpdir(),`wpchk2-${Date.now()}`);
fs.mkdirSync(path.join(dir,'prof'),{recursive:true});
const chrome=spawn(CHROME,[`--remote-debugging-port=${port}`,`--user-data-dir=${path.join(dir,'prof')}`,'--headless=new','--window-size=800,600','--no-first-run','--no-default-browser-check','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let id=0;
async function main(){
  let list;for(let i=0;i<60;i++){try{list=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json();if(list.length)break;}catch{}await sleep(250);}
  const target=list.find(t=>t.type==='page');
  const ws=new WebSocket(target.webSocketDebuggerUrl);
  const pending=new Map();
  const send=(m,p={})=>new Promise((res,rej)=>{const mid=++id;pending.set(mid,{res,rej});ws.send(JSON.stringify({id:mid,method:m,params:p}));});
  ws.onmessage=async ev=>{const msg=JSON.parse(ev.data);if(msg.id&&pending.has(msg.id)){const p=pending.get(msg.id);pending.delete(msg.id);msg.error?p.rej(new Error(JSON.stringify(msg.error))):p.res(msg.result);return;}};
  await new Promise(r=>{ws.onopen=r;});
  await send('Page.navigate',{url:'http://localhost:5173/overlay/skirmish'});
  await sleep(2000);
  const expr=`(async () => {
    try {
      const img = new Image();
      img.crossOrigin='anonymous';
      await new Promise((res,rej)=>{img.onload=res;img.onerror=()=>rej(new Error('loadfail'));img.src='http://localhost:5173/weapons/VandalKillfeed.webp';});
      const c=document.createElement('canvas'); c.width=img.naturalWidth; c.height=img.naturalHeight;
      const ctx=c.getContext('2d'); ctx.drawImage(img,0,0);
      const d=ctx.getImageData(0,0,c.width,c.height).data;
      let minX=c.width,maxX=0,leftCount=0,rightCount=0;
      for(let y=0;y<c.height;y++) for(let x=0;x<c.width;x++){
        const a=d[(y*c.width+x)*4+3];
        if(a>10){ if(x<minX)minX=x; if(x>maxX)maxX=x;
          if(x<c.width*0.25) leftCount++;
          if(x>c.width*0.75) rightCount++;
        }
      }
      return {w:c.width,h:c.height,minX,maxX,leftCount,rightCount};
    } catch(e){ return {error:e.message}; }
  })()`;
  const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true});
  console.log(JSON.stringify(r.result));
  console.log('exception:', JSON.stringify(r.exceptionDetails));
  ws.close();
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{chrome.kill();await sleep(500);});
