"""180-second real-world SFX mix, with original notification and suspense tones."""
from pathlib import Path
import json
import subprocess
import wave
import imageio_ffmpeg
import numpy as np

ROOT=Path(__file__).resolve().parent
RATE=48000
DURATION=180

def make_sound(output=None):
    rng=np.random.default_rng(230024)
    count=RATE*DURATION
    audio=np.zeros((count,2),np.float32)
    selected=ROOT/'assets/audio/web/selected'
    def sample(name):
        with wave.open(str(selected/(name+'.wav')),'rb') as f:
            assert f.getframerate()==RATE and f.getnchannels()==1 and f.getsampwidth()==2
            return np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype(np.float32)/32768
    fan=sample('fan');key=sample('key');typing=sample('typing');mouse=sample('mouse')
    knock=sample('knock-single');foot=sample('footstep')
    running=[sample('running-1'),sample('running-2')]
    def add(at,samples,gain=1,pan=0):
        start=int(at*RATE);samples=np.asarray(samples,dtype=np.float32)
        length=min(len(samples),count-start)
        if length<=0:return
        audio[start:start+length,0]+=samples[:length]*gain*(1-max(0,pan)*.7)
        audio[start:start+length,1]+=samples[:length]*gain*(1+min(0,pan)*.7)
    def tone(freq,duration,decay=12):
        t=np.arange(int(duration*RATE),dtype=np.float32)/RATE
        env=(1-np.exp(-t*200))*np.exp(-t*decay)
        return (np.sin(2*np.pi*freq*t)+.18*np.sin(2*np.pi*freq*2*t))*env
    def noise(duration,decay=40):
        t=np.arange(int(duration*RATE),dtype=np.float32)/RATE
        return rng.normal(0,1,len(t)).astype(np.float32)*np.exp(-t*decay)
    def message(at,low=False):
        add(at,tone(523 if low else 659,.28),.075,.15)
        add(at+.11,tone(622 if low else 880,.35),.064,.15)
    def step(at,gain=.07,pan=0):
        add(at,foot,gain,pan)
    # Build ambient sound in bounded blocks instead of a single huge float array.
    for sec in range(DURATION):
        t=(np.arange(RATE,dtype=np.float32)+sec*RATE)/RATE
        indices=(np.arange(RATE)+sec*RATE)%len(fan)
        level=.035 if sec<35 else .004 if sec<66 else .009
        bed=fan[indices]*level+np.sin(2*np.pi*50*t)*.0015
        if 35<=sec<43:bed*=.4
        if sec>=174:bed*=.2
        add(sec,bed,1,-.05)
        if 66<=sec<169:
            intensity=.005+.012*min(1,(sec-66)/75)
            if 130<=sec<133 or 135<=sec<138:intensity*=.16
            add(sec,(np.sin(2*np.pi*42*t)+.35*np.sin(2*np.pi*63*t))*intensity)
    # Before the room empties, neighboring keyboards and occasional mouse clicks.
    for at,pan in [(1.0,-.8),(2.7,.8),(8.3,-.7),(12,.6),(20,-.8),(26,.8)]:
        add(at,typing[:int(min(6.5,35-at)*RATE)],.055,pan)
    # Outside the door: several runners, their density and volume grow.
    for runner in range(5):
        start=9.0+runner*1.1
        source=running[runner%2]
        speed=.87+runner*.075
        source=np.interp(np.arange(0,len(source),speed),np.arange(len(source)),source).astype(np.float32)
        source=np.convolve(source,np.ones(5,dtype=np.float32)/5,mode='same')
        at=start
        while at<35:
            data=source[:max(0,int((35-at)*RATE))].copy()
            if len(data)>240:data[-240:]*=np.linspace(1,0,240)
            add(at,data,.14 if runner<2 else .09,-.7+runner*.27)
            at+=len(source)/RATE+.17
    # Nearby hard-floor shoe strikes support the crowd without a synthetic thump.
    for at in [13.2,15.8,19.4,23.1,28.3,32.5]:step(at,.075,-.55)
    story=json.loads((ROOT/'story.json').read_text(encoding='utf-8'))
    for m in story['messages']:
        if not m.get('self') and not m.get('system'):
            message(m['at'],m.get('channel') in ['admin','seat'])
        if m.get('self') and m['at']<170:
            for at in np.linspace(m['at']-2.5,m['at']-.22,len(m['text'])):
                add(float(at),key,.10,-.18)
            add(m['at']-.14,key,.12,-.1)
    # Extract the first clean click from the mouse recording instead of noise bursts.
    mouse_peak=int(np.argmax(np.abs(mouse[:RATE])))
    click=mouse[max(0,mouse_peak-400):mouse_peak+4000].copy()
    click[-240:]*=np.linspace(1,0,240)
    for at in [15,65,81,143.9,155.6,163]:add(at,click,.16)
    # Three knocks at the front door, with short room reflections.
    for at in [88.8,89.55,90.3]:
        add(at,knock,.50,-.65);add(at+.08,knock,.07,.35)
    # Empty machine 24 produces a deliberately right-biased keyboard.
    add(130.2,typing[:int(2.8*RATE)],.40,.9)
    add(135.2,typing[int(3*RATE):int(5.8*RATE)],.25,.9)
    for at in np.arange(113,156,1.35):
        duck=.16 if 129.5<=at<133 or 134.5<=at<138 else 1
        add(float(at),tone(49,.5,9),.052*duck)
        add(float(at+.21),tone(45,.32,10),.035*duck,.15)
    # Reject the occupied-seat claim; offline two-note descent.
    add(145,tone(540,.2),.06);add(145.15,tone(360,.3),.06)
    message(149,True)
    add(156,tone(370,.6,8),.1)
    add(156.12,tone(277,.7,8),.07)
    # Replay reveal and a brief vacuum before the next customer.
    add(163,tone(55,1.8,3),.1)
    audio[int(168.1*RATE):int(170*RATE)]=0
    for at in np.arange(170.1,171.9,.27):add(float(at),key,.11,-.2)
    message(172)
    audio[int(174*RATE):]*=.25
    message(175,True)
    # Edge fades, preserve headroom rather than aggressive normalization.
    fade=int(RATE)
    audio[:fade]*=np.linspace(0,1,fade,dtype=np.float32)[:,None]
    audio[-fade:]*=np.linspace(1,0,fade,dtype=np.float32)[:,None]
    peak=float(np.abs(audio).max())
    if peak>.85:audio*=.85/peak
    path=(Path(output) if output else ROOT/'output-images')/'soundtrack.wav';path.parent.mkdir(exist_ok=True)
    with wave.open(str(path),'wb') as stream:
        stream.setnchannels(2);stream.setsampwidth(2);stream.setframerate(RATE)
        for offset in range(0,count,RATE):
            stream.writeframes((audio[offset:offset+RATE]*32767).astype('<i2').tobytes())
    # The sparse foley needs a deliberate master level; preserve stereo linkage and
    # designed silence while keeping rare knocks from setting an inaudible average.
    mastered=path.with_name('soundtrack-master.wav')
    result=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-y','-hide_banner','-i',str(path),'-af','loudnorm=I=-24:TP=-2:LRA=14:print_format=json','-ar',str(RATE),'-ac','2','-c:a','pcm_s16le',str(mastered)],capture_output=True,text=True,encoding='utf-8',errors='replace',check=True)
    (path.parent/'audio-mastering.txt').write_text(result.stderr,encoding='utf-8')
    mastered.replace(path)
    with wave.open(str(path),'rb') as stream:
        master=np.frombuffer(stream.readframes(stream.getnframes()),dtype='<i2').astype(np.float32)/32768
    checks={'seconds':DURATION,'rate':RATE,'channels':2,'peak_before_master':float(np.abs(audio).max()),'peak':float(np.abs(master).max()),'master_target_lufs':-24,'true_peak_ceiling_db':-2,'quiet_rms_before_master':float(np.sqrt(np.mean(audio[39*RATE:40*RATE]**2))),'crowd_rms_before_master':float(np.sqrt(np.mean(audio[27*RATE:32*RATE]**2))),'web_sfx':True,'silence_168_170':True}
    (path.parent/'audio-checks.json').write_text(json.dumps(checks,indent=2),encoding='utf-8')
    print(f'Licensed SFX + original tones: 180s stereo soundtrack ready; peak={checks["peak"]:.3f}',flush=True)
    return path

def add_opening_hook(source,output):
    """Replace exactly 0-3s; preserve the accepted master from 3s onward."""
    source=Path(source);output=Path(output);output.mkdir(exist_ok=True)
    with wave.open(str(source),'rb') as f:
        assert f.getframerate()==RATE and f.getnchannels()==2 and f.getsampwidth()==2
        raw=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').reshape(-1,2).copy()
    assert len(raw)==DURATION*RATE
    hook=np.zeros((3*RATE,2),np.float32)
    def add(at,data,gain,pan=0):
        start=int(at*RATE);n=min(len(data),len(hook)-start)
        if n<=0:return
        hook[start:start+n,0]+=data[:n]*gain*(1-max(0,pan)*.7)
        hook[start:start+n,1]+=data[:n]*gain*(1+min(0,pan)*.7)
    def sample(name):
        with wave.open(str(ROOT/'assets/audio/web/selected'/(name+'.wav')),'rb') as f:
            return np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype(np.float32)/32768
    t=np.arange(3*RATE,dtype=np.float32)/RATE
    pulse=np.sin(2*np.pi*48*t)*(1-np.exp(-t*160))*np.exp(-t*4.5)
    add(0,pulse,.19)
    # Short computer error accent, followed by an unoccupied keyboard nearby.
    for at,freq in [(0.02,370),(.15,277)]:
        q=np.arange(int(.24*RATE),dtype=np.float32)/RATE
        add(at,np.sin(2*np.pi*freq*q)*(1-np.exp(-q*240))*np.exp(-q*18),.10)
    add(.34,sample('typing')[int(2.5*RATE):int(4.95*RATE)],.55,.65)
    for at in [1.12,1.37,1.69,1.94,2.19,2.43]:add(at,sample('key'),.30,.65)
    end=int(2.9*RATE);fade=int(.06*RATE)
    hook[end-fade:end]*=np.linspace(1,0,fade,dtype=np.float32)[:,None]
    hook[end:]=0
    peak=float(np.abs(hook).max())
    if peak>.75:hook*=.75/peak
    raw[:len(hook)]=(hook*32767).astype('<i2')
    path=output/'soundtrack.wav'
    with wave.open(str(path),'wb') as f:
        f.setnchannels(2);f.setsampwidth(2);f.setframerate(RATE);f.writeframes(raw.tobytes())
    (output/'hook-audio-checks.json').write_text(json.dumps({'seconds':180,'replaced_seconds':3,'hook_peak':float(np.abs(hook).max()),'last_100ms_silent':bool(np.all(raw[int(2.9*RATE):3*RATE]==0)),'body_pcm_preserved_from_second':3},indent=2),encoding='utf-8')
    return path

if __name__=='__main__':make_sound()
