from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess, json, shutil

ROOT=Path(__file__).resolve().parents[1]
TMP=ROOT/'tmp'; TMP.mkdir(exist_ok=True)
VIDEO=ROOT/'video'; SCENES=VIDEO/'scenes'; SCENES.mkdir(parents=True,exist_ok=True)
FPS=24; WIDTH=1280; HEIGHT=720

def run(cmd): subprocess.run(cmd,check=True)
def duration(path):
    return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(path)],text=True).strip())
def encode_mux(picture,audio,out,dur):
    run(['ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(picture),'-i',str(audio),'-t',f'{dur:.3f}','-map','0:v:0','-map','1:a:0','-vf','fps=24,format=yuv420p','-af','loudnorm=I=-17:TP=-1.5:LRA=8,aresample=48000,apad=pad_dur=2','-c:v','libx264','-preset','medium','-crf','21','-r','24','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ar','48000','-ac','1','-movflags','+faststart',str(out)])

scene_durations=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage'])
    for sid in range(1,11):
        audio=ROOT/f'audio/scene{sid:02d}.wav'
        if not audio.exists(): raise FileNotFoundError(audio)
        aud=duration(audio); d=aud+1.25
        recdir=TMP/f'record_scene{sid:02d}'; shutil.rmtree(recdir,ignore_errors=True); recdir.mkdir(parents=True)
        context=browser.new_context(viewport={'width':WIDTH,'height':HEIGHT},record_video_dir=str(recdir),record_video_size={'width':WIDTH,'height':HEIGHT})
        page=context.new_page(); page.goto((ROOT/'src/scene_engine.html').as_uri(),wait_until='load')
        page.evaluate('document.fonts.ready'); page.wait_for_timeout(120)
        page.evaluate('(args)=>window.playScene(args[0],args[1])',[sid,d])
        page.wait_for_timeout(int((d+.3)*1000))
        video=page.video; page.close(); context.close()
        webm=Path(video.path()); raw=TMP/f'scene{sid:02d}_silent.mp4'
        run(['ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(webm),'-an','-t',f'{d:.3f}','-vf','fps=24,format=yuv420p','-c:v','libx264','-preset','medium','-crf','21','-r','24','-pix_fmt','yuv420p',str(raw)])
        out=SCENES/f'scene{sid:02d}.mp4'; encode_mux(raw,audio,out,d)
        scene_durations.append(d); shutil.rmtree(recdir,ignore_errors=True); raw.unlink(missing_ok=True)
        print(f'Rendered scene {sid:02d}/10 — narration {aud:.2f}s, clip {d:.2f}s',flush=True)
    browser.close()

concat=TMP/'concat.txt'; parts=[SCENES/f'scene{i:02d}.mp4' for i in range(1,11)]
concat.write_text(''.join(f"file '{p.as_posix()}'\n" for p in parts),encoding='utf-8')
final=VIDEO/'lesson.mp4'; run(['ffmpeg','-y','-hide_banner','-loglevel','error','-f','concat','-safe','0','-i',str(concat),'-c','copy','-movflags','+faststart',str(final)])
scene_titles=['من الفكرة إلى التصميم','مفهوم التصميم التعليمي','أهمية التصميم التعليمي','الخطوات التسع للتصميم التعليمي','نماذج التصميم التعليمي','نموذج ADDIE','التحليل والتصميم','التطوير والتنفيذ','التقويم','الخلاصة والتحدي']
rows=[]; t=0.0
for i,d in enumerate(scene_durations,1):
    rows.append({'id':i,'scene':i,'title':scene_titles[i-1],'start':round(t,3),'end':round(t+d,3),'duration':round(d,3),'narration':round(d-1.25,3)})
    t+=d
cp_map={3:'checkpoint-3',4:'checkpoint-4',8:'checkpoint-8'}
checkpoints=[{'id':cp_map[r['scene']],'questionId':cp_map[r['scene']],'time':r['end'],'segmentStart':r['start'],'rewindTo':r['start'],'scene':r['scene'],'afterScene':r['scene']} for r in rows if r['scene'] in cp_map]
timeline={'title':'الدرس الأول · التصميم التعليمي','videoSrc':'video/lesson.mp4','timingStatus':'مقاس من مدد المشاهد والتعليق الصوتي النهائي','fps':FPS,'width':WIDTH,'height':HEIGHT,'duration':round(t,3),'durationSeconds':round(t,3),'scenes':rows,'checkpoints':checkpoints}
(ROOT/'assets/timeline.json').write_text(json.dumps(timeline,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f'FINAL {final} — {t:.2f}s',flush=True)
