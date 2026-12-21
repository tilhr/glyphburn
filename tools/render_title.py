#!/usr/bin/env python3
"""Gravity Well: original Glyphburn title music, synthesized without external samples."""
import subprocess as sp
from tempfile import TemporaryDirectory
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR=44100
TAU=2*np.pi
def hz(m):return 440*2**((m-69)/12)
def smooth(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def filt(x,cut,btype='lowpass',order=2):
 return signal.sosfilt(signal.butter(order,cut,btype=btype,fs=SR,output='sos'),x).astype('float32')

class Score:
 def __init__(self,seed,secs):
  self.rng=np.random.default_rng(seed);self.buf=np.zeros((round(secs*SR),2),np.float32)
  self.wet=self.buf.copy();self.secs=secs
 def add(self,y,t,v,p=0,room=.19):
  ix=max(0,round(t*SR)); n=min(len(y),len(self.buf)-ix)
  if n<=0:return
  g=np.sqrt(np.array([.5*(1-p),.5*(1+p)],dtype=np.float32))*v
  stem=y[:n,None]*g[None,:]
  self.buf[ix:ix+n]+=stem;self.wet[ix:ix+n]+=stem*room
 def note(self,k,n,t,l,v,p=0):
  f=hz(n); r=self.rng
  ats={'felt':(.006,2.1),'organ':(.09,1.55),'bow':(.18,.84),'short':(.034,.26),'horn':(.19,.74),'air':(.50,1.35),'bass':(.14,.88)}
  a,tail=ats[k];q=np.arange(round((l+tail)*SR),dtype=np.float32)/SR
  z=TAU*f*q; L=np.maximum(q-l,0)
  env=smooth(q/a)*np.exp(-L/(tail*.29))*smooth((l+tail-q)/(tail*.27))
  if k=='felt':
   wave=np.zeros_like(q);h=np.arange(1,11)
   for j in h:
    stretch=j*np.sqrt(1+.00034*(j*j-1))
    decay=(1.17+j*.93)*(1+max(0,n-62)*.018)
    wave+=(np.sin(z*stretch+.055*j)+.22*np.sin(z*stretch*1.00063+.15*j))*np.exp(-q*decay)/(j**1.19)
   hammer=filt(r.standard_normal(q.size),[380,3000],'bandpass')*.23*np.exp(-q*61)
   wave=(wave+hammer)*.81
  elif k=='organ':
   z=z*(1+.00023*np.exp(-q*7))
   wave=np.sin(z)+.18*np.sin(.5*z+.20)+.46*np.sin(2*z+.08)+.17*np.sin(3*z+.10)+.21*np.sin(4*z+.27)+.036*np.sin(8*z+.45)
   wave+=sum(.105*np.sin(z*(1+k)+.9) for k in (-.00117,.00146))
   breath=filt(r.standard_normal(q.size),[250,1100],'bandpass')*.04*np.exp(-q*3.4)
   wave=(wave+breath)*(.915+.085*np.sin(TAU*.47*q+r.uniform(0,6)))
  elif k in ('bow','short'):
   wave=np.zeros_like(q)
   for ii,cents in enumerate((-4.9,-2.1,0,2.7,5.5) if k=='bow' else (-2.8,1.9,4.3)):
    det=2**(cents/1200); strength=(.006 if k=='short' else .029)*smooth((q-.08)/.31)
    phase=z*det+.26*np.exp(-q*14)*np.sin(TAU*3.1*q+.2*ii)+strength*np.sin(TAU*(4.3+.28*ii)*q+ii)*f/15
    for h in range(1,min(20,int(6800/f))):
     form=.62+.52*np.exp(-((f*h-760)/310)**2)+.37*np.exp(-((f*h-1950)/570)**2)
     wave+=np.sin(phase*h+r.uniform(0,6.2))*h**-1.34*form*(.18 if k=='bow' else .27)
   wave+=filt(r.standard_normal(q.size),[660,4300],'bandpass')*.025
   if k=='short':env*=np.exp(-q/(l*.62+.05))
   else:env*=.79+.21*np.sin(np.pi*np.minimum(1,q/max(l,.18)))**2
  elif k=='horn':
   bite=smooth(q/.43)
   phase=z+.11*np.sin(TAU*4.05*q)*smooth(q/.4)
   wave=np.sin(phase)+(.62+.16*bite)*np.sin(2*phase+.22)+(.25+.20*bite)*np.sin(3*phase+.31)+bite*(.18*np.sin(4*phase)+.04*np.sin(6*phase+.4))
   wave=.76*wave+.09*np.sin(phase*1.0025+1.2)
  elif k=='air':
   ph=z+.21*np.sin(TAU*3.81*q+.4)
   wave=(np.sin(ph)+.21*np.sin(ph*2)*(.8+.15*np.sin(q*5))+.1*np.sin(ph*3))* .64
   wave+=filt(r.standard_normal(q.size),[600,2500],'bandpass')*.065
   env*=.86+.14*np.sin(q*3.6)
  else:
   wave=np.sin(z)+.20*np.sin(2*z)+.04*np.sin(3*z)
  self.add((wave*env).astype(np.float32),t,v,p,{'felt':.36,'horn':.3,'organ':.31,'air':.53,'bass':.05,'bow':.29,'short':.20}[k])
 def drum(self,kind,t,v,p=0):
  r=self.rng; l={'impact':2.3,'tom':.78,'metal':.93,'swell':2.4,'tick':.22}[kind];q=np.arange(round(l*SR),dtype=np.float32)/SR
  noise=r.standard_normal(q.size).astype(np.float32)
  if kind in ('impact','tom'):
   base,drop,dec=(32,60,2.8) if kind=='impact' else (70,110,8.0)
   z=TAU*(q*base+drop*(1-np.exp(-q*12))/12)
   y=(np.sin(z)+.24*np.sin(z*1.44)+.17*np.sin(z*2.16)+filt(noise,700)*.47*np.exp(-q*38))*np.exp(-q*dec)*smooth(q/.011)
  elif kind=='metal':
   y=filt(noise,[500,5100],'bandpass')*.6
   y+=sum(np.sin(TAU*x*q)*a*np.exp(-q*d) for x,a,d in [(611,.30,7.1),(983,.22,6.0),(1487,.13,11),(2511,.07,15)])
   y*=smooth(q/.012)*np.exp(-q*4.8)
  elif kind=='tick':y=filt(noise,[1900,6000],'bandpass')*smooth(q/.009)*np.exp(-q*24)
  else:
   y=filt(noise,[420,4200],'bandpass')*np.sin(np.pi*q/l)**2
   y+=.21*np.sin(TAU*(79*q+21*q*q))*smooth(q/l)*smooth((l-q)/.35)
  self.add((y*smooth((l-q)/.06)).astype(np.float32),t,v,p,.35 if kind!='tick' else .19)
 def master(self,file,name):
  n=round(2.65*SR); tt=np.arange(n)/SR
  for c in [0,1]:
   noise=filt(self.rng.standard_normal(n),[155,6000],'bandpass')
   ir=(noise*np.exp(-tt*2.27)*smooth(tt/.09)).astype(np.float32)
   ir*=.53/max(np.linalg.norm(ir),1.e-7)
   for off,lev in [(0.047,.18),(0.083,.13),(.139,.11),(.211,.08),(.304,.055)]:
    ir[int((off+c*.011)*SR)]+=lev
   dry=.78*self.wet[:,c]+.22*self.wet[:,1-c]
   self.buf[:,c]+=signal.fftconvolve(dry,ir)[:len(self.buf)]
  self.buf= np.column_stack([filt(self.buf[:,c],27,'highpass') for c in (0,1)])
  gate=smooth(np.arange(len(self.buf))/float(SR*.21))*smooth((len(self.buf)-np.arange(len(self.buf)))/float(SR*1.18))
  self.buf*=gate[:,None]
  self.buf=np.tanh(self.buf*1.2)
  # Equal loudness pass for meaningful side-by-side audition. TC maintains dynamics.
  destination=Path(file)
  destination.parent.mkdir(parents=True,exist_ok=True)
  with TemporaryDirectory(prefix='glyph-audition-') as tmp:
   src=Path(tmp)/'mix.wav';first=Path(tmp)/'audition.mp3';wavfile.write(src,SR,self.buf.astype(np.float32))
   sp.run(['ffmpeg','-v','error','-y','-i',str(src),'-af','loudnorm=I=-17:TP=-2.2:LRA=11','-ar',str(SR),'-c:a','libmp3lame','-b:a','192k','-metadata','title='+name,'-metadata','album=Glyphburn — Private Score Auditions',str(first)],check=True)
   sp.run(['ffmpeg','-v','error','-y','-i',str(first),'-af','volume=-1.8dB','-c:a','libmp3lame','-b:a','256k',str(destination)],check=True)
  print(name,round(self.secs,1),flush=True)
def gravity(destination):
 S=Score(49482,44.5); T=60/69
 harmony=[(42,49,54,57,61,68),(38,45,50,54,57,61),(45,52,57,61,64,71),(40,47,52,56,59,66),(42,49,54,57,61,68),(38,45,50,54,57,64),(47,54,59,62,66,73),(37,44,49,53,56,59),(42,49,54,57,61,68),(38,45,50,54,57,66),(45,52,57,61,64,71),(42,49,54,57,61,68)]
 motif=[(0,.63,73,.64),(0,2.12,69,.47),(0,2.81,66,.87),(1,1.90,68,.36),(1,2.51,66,1.0),(2,.57,73,.58),(2,2.0,76,.43),(2,2.78,71,1.12),(3,1.48,68,1.59),(4,.56,73,.52),(4,2.05,69,.54),(4,2.78,66,1.38),(5,.95,76,.6),(5,2.38,78,1.1),(6,.5,81,.62),(6,2.09,78,.92),(7,.87,77,1.70),(8,.11,80,.69),(8,1.00,81,1.12),(8,2.64,85,1.50),(9,.60,81,.56),(9,1.5,78,1.32),(10,.35,76,.61),(10,1.25,73,.73),(10,2.29,71,.94),(11,.51,69,.48),(11,1.4,66,1.55)]
 for i,notes in enumerate(harmony):
  beat=4*i*T
  root,fifth,lo,c,d,air=notes
  weights=[.19,.25,.34,.43,.54,.68,.76,.81,1,.98,.91,.43]; vol=weights[i]
  S.note('bass',root-12,beat,T*3.86,.20*vol)
  if i<4:
   S.note('felt',lo,beat+.15,T*.46,.19,-.13);S.note('felt',d,beat+T*3.13,T*.23,.065,.38)
  if i>=3:
   for k,x in enumerate(notes[1:]):
    S.note('organ',x,beat+.016*k,T*3.82,.15*vol*(.85+.17*(k<2)),[-.26,.19,-.15,.22,.14][k])
  if i>=4:
   for k,x in enumerate([fifth,lo,c,d]):
    S.note('bow',x+(12 if k==2 else 0),beat+.08*k,T*3.88,.066*vol,[-.39,.38,-.61,.61][k])
  if i in (4,6,8,9,10):S.drum('impact',beat,.22 if i not in (8,9) else .38)
  if i in (3,7):S.drum('swell',beat+1.1,.21)
  if 6<=i<=10:
   for k in (1.5,2.5,3.5):S.drum('tom',beat+T*k,.17+(.063 if k==3.5 else 0),(-.4 if int(k)%2 else .32))
  if i in (8,9,10):
   S.note('horn',lo+12,beat+.025,T*3.23,.108,-.26);S.note('horn',d,beat+.28,T*3.10,.108,.30)
 for b,off,n,length in motif:
  t=(4*b+off)*T+S.rng.uniform(-.019,.019)
  S.note('felt',n,t,T*length,.25 if b<8 else .20,.05)
  if 4<=b<=10:S.note('air' if b<8 else 'horn',n-12,t+.065,T*length,.112 if b<8 else .152,-.20)
 S.master(destination,'Gravity Well')

if __name__=='__main__':
 import argparse
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--output',type=Path,default=Path(__file__).resolve().parents[1]/'dist'/'score'/'gravity-well.mp3')
 gravity(parser.parse_args().output)
