"""Deterministic 2K/30fps film with six supplied stills and licensed real-world SFX."""
import argparse
import asyncio
import json
import os
from pathlib import Path
import subprocess
import time
import wave

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw
from playwright.async_api import async_playwright

ROOT=Path(__file__).resolve().parent
OUTPUT=ROOT/'output-hook'
FINAL_NAME='seat23-rules-3min-2k-hook.mp4'
OUTPUT.mkdir(exist_ok=True)
FFMPEG=imageio_ffmpeg.get_ffmpeg_exe()
# Set CHROME_PATH to use an existing Chrome executable. With no override,
# Playwright uses the Chromium installed by `python -m playwright install chromium`.
CHROME=os.environ.get('CHROME_PATH') or None
FPS=30
DURATION=180
WIDTH,HEIGHT=2560,1440


from sound import make_sound,add_opening_hook


async def open_page(browser,url):
    page=await browser.new_page(viewport={'width':WIDTH,'height':HEIGHT},device_scale_factor=1)
    await page.goto(url)
    await page.evaluate("Promise.all([document.fonts.load('20px QQPixelUI'),document.fonts.load('24px QQPixelChat')])")
    await page.evaluate('document.fonts.ready')
    await page.evaluate('window.sceneReady')
    state=await page.evaluate('''() => ({fonts:[...document.fonts].filter(f=>f.family.startsWith('QQ')).map(f=>f.status),broken:[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src)})''')
    assert state['fonts']==['loaded','loaded'], state
    assert not state['broken'],state
    return page


async def preview(browser,url):
    page=await open_page(browser,url)
    times=[.2,.8,1.4,2.6,2.95,3,8,11,25,37,45,55,70,78,85,89.7,99,104,114,121,131.7,133.5,143,151,158,165,172,176]
    tiles=[]
    report=[]
    for i,t in enumerate(times):
        state=await page.evaluate('(t)=>window.renderFrame(t)',t)
        image_expectations={3:(None,1),11:(3,None),37:(4,None),45:(None,2),89.7:(6,None),131.7:(5,None),165:(None,2)}
        if t in image_expectations:
            physical,monitor=image_expectations[t]
            assert state['physicalImage']==physical and state['monitorImage']==monitor,state
        path=OUTPUT/f'preview-{i:02d}.png'
        await page.screenshot(path=str(path))
        tiles.append(path)
        bounds=await page.evaluate('''() => [...document.querySelectorAll('.message-body')].map(e=>({text:e.textContent,right:e.getBoundingClientRect().right,historyRight:document.getElementById('history').getBoundingClientRect().right,ownWidth:e.scrollWidth,available:e.clientWidth}))''')
        assert all(b['ownWidth']<=b['available'] for b in bounds),bounds
        report.append({'seconds':t,'state':state,'textBounds':bounds})
    grid=Image.new('RGB',(1280,((len(times)+1)//2)*385),'#111')
    draw=ImageDraw.Draw(grid)
    for i,path in enumerate(tiles):
        im=Image.open(path);im.thumbnail((640,360))
        x,y=i%2*640,i//2*385
        grid.paste(im,(x,y));draw.text((x+10,y+365),f'{times[i]:04.1f}s',fill='white')
    grid.save(OUTPUT/'storyboard.jpg',quality=95)
    (OUTPUT/'preview-checks.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    await page.close()
    print(f'{len(times)} 2K keyframes and six-image mapping verified.',flush=True)


async def render(browser,url,sound):
    start=time.monotonic()
    workers=6
    done=0
    lock=asyncio.Lock()
    async def worker(index):
        nonlocal done
        page=await open_page(browser,url)
        first=index*900;last=first+900
        target=OUTPUT/f'part-{index}.mp4'
        log=(OUTPUT/f'encode-{index}.log').open('wb')
        cmd=[FFMPEG,'-y','-hide_banner','-loglevel','warning','-f','image2pipe','-framerate',str(FPS),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-threads','2','-r',str(FPS),'-frames:v','900','-movflags','+faststart',str(target)]
        proc=await asyncio.create_subprocess_exec(*cmd,stdin=asyncio.subprocess.PIPE,stderr=log,stdout=asyncio.subprocess.DEVNULL)
        try:
            for frame in range(first,last):
                await page.evaluate('(t)=>window.renderFrame(t)',frame/FPS)
                jpg=await page.screenshot(type='jpeg',quality=96,animations='disabled')
                proc.stdin.write(jpg)
                await proc.stdin.drain()
                async with lock:
                    done+=1
                    if done%180==0:print(f'Captured {done}/5400 frames ({100*done/5400:.0f}%), {time.monotonic()-start:.0f}s elapsed',flush=True)
            proc.stdin.close()
            await proc.stdin.wait_closed()
            code=await proc.wait()
            assert code==0, f'FFmpeg part {index}: exit {code}'
        finally:
            await page.close();log.close()
    await asyncio.gather(*(worker(i) for i in range(workers)))
    listing=OUTPUT/'concat.txt'
    listing.write_text('\n'.join(f"file 'part-{i}.mp4'" for i in range(workers)),encoding='utf-8')
    final=OUTPUT/FINAL_NAME
    subprocess.run([FFMPEG,'-y','-hide_banner','-loglevel','warning','-f','concat','-safe','0','-i',str(listing),'-i',str(sound),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-t','180','-movflags','+faststart',str(final)],check=True)
    print(f'Final MP4: {final} ({final.stat().st_size/1024/1024:.1f} MiB)',flush=True)


def verify():
    final=OUTPUT/FINAL_NAME
    result=subprocess.run([FFMPEG,'-hide_banner','-i',str(final),'-map','0:v:0','-map','0:a:0','-f','null','-','-progress','pipe:1'],capture_output=True,text=True,encoding='utf-8',errors='replace')
    (OUTPUT/'decode-check.txt').write_text(result.stderr+'\n'+result.stdout,encoding='utf-8')
    assert result.returncode==0,result.stderr
    assert '2560x1440' in result.stderr and '30 fps' in result.stderr,result.stderr
    assert 'frame=5400' in result.stdout,result.stdout[-2000:]
    assert 'Audio: aac' in result.stderr and '48000 Hz, stereo' in result.stderr,result.stderr
    assert 'Duration: 00:03:00.00' in result.stderr,result.stderr
    for i,t in enumerate([.2,1.4,2.6,3,11,37,45,70,89.7,104,121,131.7,151,158,165,172,176]):
        subprocess.run([FFMPEG,'-y','-hide_banner','-loglevel','error','-ss',str(t),'-i',str(final),'-frames:v','1',str(OUTPUT/f'delivered-{i}.png')],check=True)
    print('Verified: 2560x1440, 30fps, 5400 decoded frames, 180.00s, H.264 + 48kHz AAC stereo.',flush=True)


async def main():
    parser=argparse.ArgumentParser();parser.add_argument('--preview',action='store_true');args=parser.parse_args()
    url=(ROOT/'scene.html').as_uri()+'?render=1'
    try:
        async with async_playwright() as p:
            browser=await p.chromium.launch(executable_path=CHROME,headless=True)
            await preview(browser,url)
            if not args.preview:
                sound=make_sound(OUTPUT)
                sound=add_opening_hook(sound,OUTPUT)
                await render(browser,url,sound)
                verify()
            await browser.close()
    finally:pass


if __name__=='__main__':asyncio.run(main())
