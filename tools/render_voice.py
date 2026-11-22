#!/usr/bin/env python3
"""usage: python3 tools/render_voice.py build/boot-standalone.html  (needs: pip install playwright && playwright install chromium)"""
import asyncio, base64, sys, pathlib
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=await b.new_page(); logs=[]
    pg.on('pageerror',lambda e:logs.append('ERR '+str(e)))
    await pg.goto(pathlib.Path(sys.argv[1]).resolve().as_uri())
    await pg.wait_for_function("!document.querySelector('#gate').classList.contains('loading')",timeout=30000)
    b64=await pg.evaluate("""async()=>{
      const PRE=1.06, SR=48000, len=Math.ceil(28*SR);
      const off=new OfflineAudioContext(2,len,SR); const O=window.AudioContext; window.AudioContext=function(){return off}; window.webkitAudioContext=undefined;
      initAudio(); window.AudioContext=O; voice(PRE+T.voice);
      const buf=await off.startRendering(); const n=buf.length, Lc=buf.getChannelData(0), Rc=buf.getChannelData(1);
      const dv=new DataView(new ArrayBuffer(44+n*4)); const w=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};
      w(0,'RIFF');dv.setUint32(4,36+n*4,true);w(8,'WAVE');w(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);
      dv.setUint32(24,SR,true);dv.setUint32(28,SR*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,n*4,true);
      let o=44;for(let i=0;i<n;i++){for(const c of [Lc,Rc]){const v=Math.max(-1,Math.min(1,c[i]));dv.setInt16(o,v*32767,true);o+=2;}}
      const u=new Uint8Array(dv.buffer);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s);}""")
    pathlib.Path('render').mkdir(exist_ok=True); open('render/voice.wav','wb').write(base64.b64decode(b64)); print('voice ok',logs); await b.close()
asyncio.run(main())
