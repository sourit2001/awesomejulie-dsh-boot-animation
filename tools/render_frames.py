#!/usr/bin/env python3
"""usage: python3 tools/render_frames.py build/boot-standalone.html  (needs: pip install playwright && playwright install chromium)"""
import asyncio, os, sys, pathlib
from playwright.async_api import async_playwright
FPS=30; PRE=1.06; TAIL=25.0
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    ctx=await b.new_context(viewport={'width':1920,'height':1080},device_scale_factor=1)
    pg=await ctx.new_page(); logs=[]
    pg.on('pageerror',lambda e:logs.append('ERR '+str(e)))
    await pg.goto(pathlib.Path(sys.argv[1]).resolve().as_uri())
    await pg.wait_for_function("!document.querySelector('#gate').classList.contains('loading')",timeout=30000)
    await pg.add_style_tag(content="#ctl,#bgmLabel{visibility:hidden!important}")
    await pg.mouse.move(1919,1079)
    await pg.evaluate("""()=>{
      window.requestAnimationFrame=()=>0;
      HTMLMediaElement.prototype.play=function(){return Promise.resolve()};
      window.VT=0; now=()=>window.VT;
      initAudio(); voiceBus.gain.value=0;
      window.seen=new Map(); window.started=false; window.loopAt=null;
      const _sl=startLoop; startLoop=function(){ if(window.loopAt==null) window.loopAt=window.VT; _sl(); };
      const seek=(v,x)=>new Promise(r=>{ if(Math.abs(v.currentTime-x)<1e-3) return r(); const to=setTimeout(r,1500); v.addEventListener('seeked',()=>{clearTimeout(to);r()},{once:true}); v.currentTime=x; });
      const anim=(V)=>{ for(const a of document.getAnimations()){ if(!seen.has(a)) seen.set(a,V); a.pause(); a.currentTime=(V-seen.get(a))*1000; } };
      window.rstep=async(V)=>{
        if(V<0){ if(V>=-0.26 && !$('#hold').classList.contains('press')) $('#hold').classList.add('press'); if(V>=-0.0001 && !gate.classList.contains('gone')) gate.classList.add('gone'); anim(V); drawGrain(); return; }
        if(!window.started){ window.started=true; gate.classList.add('gone'); await start(); }
        window.VT=V; step(V, 1/30);
        anim(V);
        const face=$('#face');
        if(face.classList.contains('on') && !face.classList.contains('looping')) await seek(fvid, Math.max(0,Math.min(V-T.hit2, fvid.duration-.04)));
        if(face.classList.contains('looping') && window.loopAt!=null) await seek(lvid, ((V-window.loopAt) % lvid.duration));
        drawGrain(); if(dust.classList.contains('on')) drawDust(1/30); if(dis.list.length) drawDis(1/30);
      };
    }""")
    n=int((TAIL+PRE)*FPS); os.makedirs('render/vf',exist_ok=True)
    for i in range(n):
      V=i/FPS-PRE
      await pg.evaluate(f"rstep({V:.5f})")
      await pg.screenshot(path=f'render/vf/f{i:05d}.jpg',type='jpeg',quality=93)
      if i%90==0: print(i,'/',n,flush=True)
    print('done',n,logs,flush=True); await b.close()
asyncio.run(main())
