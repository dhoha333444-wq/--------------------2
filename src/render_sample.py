from pathlib import Path
import subprocess, shutil, json
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
HTML=ROOT/'sample/studio-sample.html'
AUDIO=ROOT/'audio/sample.wav'
FRAMES=ROOT/'sample/frames'
OUT=ROOT/'sample/identity-sample.mp4'
POSTER=ROOT/'sample/identity-sample-poster.png'
WIDTH,HEIGHT,FPS=1280,720,24

if not AUDIO.exists(): raise FileNotFoundError(AUDIO)
probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','json',str(AUDIO)],text=True))
audio_duration=float(probe['format']['duration'])
duration=audio_duration+0.8
frames=int(duration*FPS)
if FRAMES.exists(): shutil.rmtree(FRAMES)
FRAMES.mkdir(parents=True)

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':WIDTH,'height':HEIGHT},device_scale_factor=1)
    page.goto(HTML.as_uri(),wait_until='load')
    page.evaluate('document.fonts.ready')
    for i in range(frames):
        t=i/FPS
        page.evaluate('(args)=>window.renderAt(args[0],args[1])',[t,duration])
        page.screenshot(path=str(FRAMES/f'frame-{i:05d}.png'))
    page.evaluate('(args)=>window.renderAt(args[0],args[1])',[duration,duration])
    page.screenshot(path=str(POSTER))
    browser.close()

silent=ROOT/'sample/silent-preview.mp4'
subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-framerate',str(FPS),'-i',str(FRAMES/'frame-%05d.png'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',str(silent)],check=True)
subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(silent),'-i',str(AUDIO),'-filter_complex','[1:a]loudnorm=I=-17:TP=-1.5:LRA=11[a]','-map','0:v:0','-map','[a]','-t',f'{duration:.3f}','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(OUT)],check=True)
silent.unlink(missing_ok=True)
print(f'Created {OUT}; audio={audio_duration:.3f}s; video={duration:.3f}s; frames={frames}; size={OUT.stat().st_size}')
