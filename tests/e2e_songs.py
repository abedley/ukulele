# End-to-end test of Songs mode. Replaces getUserMedia with synthesized strums, then checks scoring.
# Run: pip install playwright && playwright install chromium && python tests/e2e_songs.py wait|tempo
import json,sys,pathlib,os
URL=(pathlib.Path(__file__).resolve().parent.parent/"index.html").as_uri()+"#songs"
CHROME=os.environ.get("CHROME_PATH")
from playwright.sync_api import sync_playwright
INIT=r"""
window.__plan=null;
const SH={C:[0,0,0,3],C7:[0,0,0,1],F:[2,0,1,0],G:[0,2,3,2],G7:[0,2,1,2],Am:[2,0,0,0],Dm:[2,2,1,0],Em:[0,4,3,2]};
navigator.mediaDevices.getUserMedia=async()=>{
  const c=new AudioContext();await c.resume();const dest=c.createMediaStreamDestination();
  const t0=c.currentTime;const plan=window.__plan(t0);
  const re=new Float32Array(9),im=new Float32Array(9);for(let k=1;k<9;k++)im[k]=1/k**1.3;const wave=c.createPeriodicWave(re,im);
  for(const [t,ch] of plan){SH[ch].forEach((f,i)=>{const hz=440*2**(([67,60,64,69][i]+f-69)/12);const o=c.createOscillator(),g=c.createGain();const st=t+i*.02;
    o.setPeriodicWave(wave);o.frequency.value=hz;g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(.15,st+.005);g.gain.exponentialRampToValueAtTime(.001,st+1.8);o.connect(g).connect(dest);o.start(st);o.stop(st+1.9)})}
  return dest.stream};
"""
mode=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(**({"executable_path":CHROME} if CHROME else {}),args=["--autoplay-policy=no-user-gesture-required"])
    pg=b.new_page(viewport={"width":390,"height":800})
    errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.add_init_script(INIT)
    pg.goto(URL);pg.wait_for_timeout(400)
    seq=["C","Am","F","G","C","Am","F","G7","C"]
    if mode=="wait":
        # strum each chord twice, 1.6s apart; also insert a wrong chord (Em) before F
        pg.evaluate("""s=>{window.__plan=t0=>{const out=[];let t=t0+.5;for(const c of s){if(c==='F'){out.push([t,'Em']);t+=1.6}out.push([t,c]);t+=1.6;out.push([t,c]);t+=1.6}return out}}""",seq)
        pg.check('input[value=wait]',force=True)
        pg.click("#go");pg.wait_for_timeout(36000)
    else:
        bpm=80;spb=60/bpm
        # strum on every beat; chord 3 (F) played wrong as Dm; chord 5 (C) strummed 300ms late (first beat)
        pg.evaluate("""([s,spb])=>{window.__plan=t0=>{const out=[];const st=t0+.25+4*spb;s.forEach((c,i)=>{for(let b=0;b<4;b++){let t=st+(i*4+b)*spb;let ch=c;if(i===2)ch='Dm';if(i===4&&b===0)t+=.3;if(i===4&&b===1)continue;out.push([t,ch])}});return out}}""",[seq,spb])
        pg.check('input[value=tempo]',force=True)
        pg.evaluate("v=>{const e=document.getElementById('bpm');e.value=v;e.dispatchEvent(new Event('input'))}",bpm)
        pg.click("#go");pg.wait_for_timeout(int((4+36)*spb*1000)+2500)
    res=pg.evaluate("[...document.querySelectorAll('#sheet .sg')].map(e=>e.querySelector('b').textContent+':'+(e.className.match(/r-(\\w+)/)||[,'-'])[1])")
    print(mode,res)
    print("results:",pg.inner_text("#results") if pg.is_visible("#results") else "(hidden)", "| fb:",pg.inner_text("#fb"))
    print("errors",errs)
    expect={"wait":['C:hit','Am:hit','F:ok','G:hit','C:hit','Am:hit','F:ok','G7:hit','C:hit'],
            "tempo":['C:hit','Am:hit','F:wrong','G:hit','C:late','Am:hit','F:hit','G7:hit','C:hit']}[mode]
    ok=res==expect and not errs;print("PASS" if ok else f"FAIL expected {expect}");b.close();sys.exit(0 if ok else 1)
