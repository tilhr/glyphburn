#!/usr/bin/env python3
"""Original Glyphburn score. Render with Python + NumPy + SciPy + ffmpeg."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess as sp
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

RATE=44100
TAU=2*np.pi
ROOT=Path(__file__).resolve().parents[1]
DEST=ROOT/'dist'/'score'
# Bass root plus upper voicing. Frequencies are generated, not sampled.
D=(38,50,57,60,64,65); B=(34,46,53,57,60,64)
G=(43,50,55,58,62,69); F=(41,53,57,60,64,67)
C=(36,48,55,57,62,64); A=(33,45,55,58,61,64)
E=(40,47,55,60,64,67)
SCORES={
 'flight':('Through the Drift',84,[D,D,B,C,D,G,F,A,D,D,B,C,B,G,A,D,D,B,F,E,G,B,A,D]),
 'surge':('Beyond the Last Beacon',112,[D,D,C,B,G,B,A,A,D,D,B,C,G,E,B,A,D,C,B,G,F,B,A,D]),
 'dock':('Berth Lights',59,[D,G,B,F,D,E,B,A,D,G,F,C,D,B,A,D]),
 'coda':('Light Still Travels',66,[D,B,G,F,D,G,A,D])
}
MOTIF=(74,77,76,81,79,72,74)

class Session:
 def __init__(self, key):
  self.key=key
  self.title,bpm,self.harmony=SCORES[key]
  self.beat=60/bpm
  self.n=round(len(self.harmony)*4*self.beat*RATE)
  self.mix=np.zeros((self.n,2),np.float32)
  self.rng=np.random.default_rng(84607+sum(map(ord,key)))
 def put(self, wave, beat, volume, pan=0):
  offset=round(beat*self.beat*RATE)%self.n
  pos=np.sqrt(.5*np.array([1-pan,1+pan],np.float32))*volume
  block=wave[:,None]*pos
  cut=min(block.shape[0],self.n-offset)
  self.mix[offset:offset+cut]+=block[:cut]
  if cut<block.shape[0]:self.mix[:block.shape[0]-cut]+=block[cut:]
 def env(self,t,d,attack,release):
  return (np.sin(np.minimum(t/max(.001,attack),1)*np.pi/2)**2 *
          np.exp(-np.maximum(0,t-d)/max(.001,release*.31)) *
          np.clip((d+release-t)/max(.001,release*.26),0,1))
 def note(self,kind,p,start,length,vol,pan=0):
  d=length*self.beat
  a,r={'organ':(.36,1.36),'string':(.48,1.13),'brass':(.23,.92),'choir':(.69,1.66),
       'pulse':(.022,.22),'key':(.008,1.42),'bass':(.11,.68),'glass':(.015,1.64)}[kind]
  t=np.arange(int((d+r)*RATE),dtype=np.float32)/RATE
  f=440*2**((p-69)/12); z=TAU*f*t; rng=self.rng
  if kind=='organ':
   wave=(np.sin(z)+.22*np.sin(z*.5)+.38*np.sin(2*z+.07)+.16*np.sin(3*z)+.17*np.sin(4*z+.23)+.06*np.sin(6*z))* (.92+.08*np.sin(TAU*.61*t+rng.uniform(0,6)))
   wave+=.17*np.sin(z*1.0024+.8)+.09*np.sin(z*.9981+1.5)
  elif kind=='string':
   wave=np.zeros_like(t)
   for det in [-.0031,.0022]:
    phase=z*(1+det)+.3*np.sin(TAU*(4.65+det*17)*t+rng.uniform(0,6))
    wave+=sum(np.sin(h*phase+rng.uniform(0,1))*h**-1.53 for h in range(1,9))*.48
   wave*=.9+.1*np.sin(TAU*.77*t)
  elif kind=='brass':
   env=np.minimum(1,t/.48)
   phase=z+.06*np.sin(TAU*4.3*t)
   wave=np.sin(phase)+.51*np.sin(2*phase)+env*(.4*np.sin(3*phase)+.16*np.sin(5*phase))
   wave*=.80+.20*np.sin(np.pi*np.minimum(1,t/max(d,.2)))**2
  elif kind=='choir':
   phase=z+.43*np.sin(TAU*4.45*t+rng.uniform(0,6))
   wave=np.sin(phase)*.65+.24*np.sin(z*1.004)+sum(np.sin(k*phase)*(.20*np.exp(-((k*f-780)/410)**2)/k**.27) for k in range(2,9))
   wave*=.91+.09*np.sin(TAU*.58*t)
  elif kind=='pulse':
   wave=(np.sin(z)+.24*np.sin(2*z)+.07*np.sin(4*z))*np.exp(-t*5.2)
  elif kind=='key':
   wave=sum(np.sin(z*k*(1+.00023*k*k))*np.exp(-t*(.50+.53*k))*k**-1.21 for k in range(1,8))
   wave+=.033*rng.standard_normal(t.size)*np.exp(-t*47)
  elif kind=='glass':
   wave=np.sin(z)*np.exp(-t*1.45)+.53*np.sin(z*2.01)*np.exp(-t*4)+.18*np.sin(z*3.99)*np.exp(-t*6.2)
  else:
   wave=np.sin(z)+.23*np.sin(2*z)+.05*np.sin(4*z)
  self.put((wave*self.env(t,d,a,r)).astype(np.float32),start,vol,pan)
 def drum(self,kind,start,velocity,pan=0):
  d={'boom':1.55,'drum':.57,'tick':.24,'rise':2.8}[kind]
  t=np.arange(int(d*RATE),dtype=np.float32)/RATE; rng=self.rng
  if kind=='boom' or kind=='drum':
   base,fall,decay=(40,45,3.65) if kind=='boom' else (68,113,7.6)
   z=TAU*(base*t+fall*(1-np.exp(-t*12))/12)
   noise=sosfilt(butter(2,1150,fs=RATE,output='sos'),rng.standard_normal(t.size))
   wave=(np.sin(z)+.24*np.sin(1.54*z)+.38*noise*np.exp(-t*17))*np.exp(-t*decay)*np.minimum(1,t*160)
  else:
   noise=sosfilt(butter(2,[890,5650],btype='bandpass',fs=RATE,output='sos'),rng.standard_normal(t.size))
   if kind=='tick':wave=noise*np.minimum(1,t*225)*np.exp(-t*23)
   else:wave=noise*(np.sin(np.pi*t/d)**2)*(.4+1.15*t/d)
  wave=wave*np.minimum(1,(d-t)*60)
  self.put(wave.astype(np.float32),start,velocity,pan)
 def render(self):
  for b,c in enumerate(self.harmony):
   beat=4*b
   chapter=(b%8)/7
   push=self.key=='surge'
   calm=self.key in ('dock','coda')
   after=b>=len(self.harmony)-2
   bass,low,fifth,inner,upper,top=c
   self.note('bass',bass,beat-.11,3.85,.082 if push else .060)
   for k,p in enumerate((low,fifth,inner,upper,top)):
    lev=(.080 if push else .051 if calm else .063)*(.66+chapter*.34)*(1-k*.09)
    self.note('organ',p,beat-.12+k*.035,3.77,lev,(-.19+.091*k))
    if k>0 and (not calm or b%2==0):
     self.note('string',p+(12 if k in (1,2) else 0),beat+.31+.15*k,3.47,.027+chapter*.019,(-.45 if k%2 else .45))
   if b%2==0 and not after:
    self.note('choir',upper+12,beat+.69,5.7,.048 if push else .037,.29)
    self.note('choir',fifth+12,beat+1.36,4.92,.043,-.31)
   if calm:
    for k,u in enumerate((.65,1.87,3.18)):
     seq=[fifth+12,upper+12,top+12,bass+36]
     self.note('key',seq[(k+b)%4],beat+u,.26,(.10 if k==0 else .077)*(.66 if after else 1),[-.31,.31,.15][k])
    if b%4==2 and not after:self.note('glass',top+24,beat+3.37,.22,.049,-.46)
   elif self.key=='title':
    if b%4 in (0,2):
     for k,j in enumerate((.52,1.64,3.10)):
      self.note('key',(fifth+12,upper+12,top+12)[k],beat+j,.38,.098-k*.014,(-.30,.06,.33)[k])
    if b in (0,8,12):self.drum('boom',beat,.165)
   else:
    seq=(bass+12,fifth,low,inner,bass+12,upper,fifth,inner)
    for k,p in enumerate(seq):
     self.note('pulse',p,beat+k*.5,.36,.097*(1 if k in (0,3,6) else .65)*(1.21 if push else 1),.26*(-1 if k%2 else 1))
     if push or b%2==1:self.drum('tick',beat+k*.5+.014,.025 if k%2 else .039,.36*(-1 if k%2 else 1))
    for u in ([0,1.5,2.5,3.5] if push else [0,2.5]):
     self.drum('drum',beat+u,.14 if push else .10,(-.25 if u%2 else .22))
    if b%4==0:self.drum('boom',beat,.29 if push else .18)
    if b%4==3 and not after:self.drum('rise',beat+3,.085 if push else .053)
   if b%8 in (2,3,4) and not after:
    q=b%8-2; motif=MOTIF[(q*2+1)%len(MOTIF):]
    if q==2:motif=(81,79)
    if calm:kind='choir'
    else:kind='brass' if push or (self.key=='title' and b>=10) else 'string'
    for k,u in enumerate((.31,2.36)):
     if k<len(motif):self.note(kind,motif[k]-(12 if calm else 0),beat+u,1.42 if k==0 else 1.50,.084 if push else .052,(-.22,.25)[k])
  # Cross-channel, filtered room taps wrap circularly so reverberation survives the loop seam.
  stereo=self.mix
  wet=sosfilt(butter(2,4100,fs=RATE,output='sos'),stereo,axis=0).astype(np.float32)
  for ms,damp,swap in [(61,.18,1),(127,.166,0),(211,.138,1),(319,.111,0),(443,.092,1),(587,.07,0),(749,.059,1),(973,.043,0),(1397,.029,1)]:
   stereo+=np.roll(wet[:,::-1] if swap else wet,round(ms/1000*RATE),axis=0)*damp
  # One fixed-area relief curve plus peak limiting, with no clipped samples.
  stereo=np.tanh(stereo*1.32)*.77
  want={'title':-24,'flight':-22,'surge':-21,'dock':-25,'coda':-26}[self.key]
  rms=np.sqrt(np.mean(stereo**2))
  stereo*=min(10**(want/20)/max(1e-6,rms),.68/max(1e-6,float(np.max(np.abs(stereo)))))
  return (np.clip(stereo,-.99,.99)*32767).astype(np.int16)

def main():
 DEST.mkdir(exist_ok=True)
 with TemporaryDirectory(prefix='glyph-score-') as tmp:
  for key in SCORES:
   s=Session(key);data=s.render(); wav=Path(tmp)/(key+'.wav')
   wavfile.write(wav,RATE,data)
   sp.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-c:a','libmp3lame','-b:a','120k','-metadata','title='+s.title,'-metadata','album=Glyphburn: Original Score',str(DEST/(key+'.mp3'))],check=True)
   print(key,s.title,round(data.shape[0]/RATE,2),'seconds',flush=True)
 sp.run([sys.executable,str(ROOT/'tools'/'render_title.py')],check=True)

if __name__=='__main__':main()
