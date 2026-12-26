"""Read-only PAL VICE monitor test. Run from the build root after building."""
import os,tempfile,argparse
from pathlib import Path
import json,re,subprocess,sys,concurrent.futures as cf,hashlib
games=json.loads(Path('media.json').read_text(encoding="utf-8"))
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("game",choices=["all",*games])
parser.add_argument("--reference",type=Path,required=True,help="Previous single-row build output tree")
parser.add_argument("--disk",action="store_true")
parser.add_argument("--out",type=Path,default=Path("out"))
args_cli=parser.parse_args()
disk=args_cli.disk
Path("work").mkdir(exist_ok=True)
out=Path(os.path.relpath(tempfile.mkdtemp(dir='work')))
print("Private test captures",out)
def run(g,reference):
 k=g[0]; old=k in 'ar'
 base=str(out/(k+('old' if reference else 'new'))).replace('\\','/')
 suffix='.d81' if disk else '.crt'
 path=(args_cli.reference if reference else args_cli.out)/g/(g+suffix)
 data=path.read_bytes()
 if not reference and args_cli.out==Path('out') and hashlib.sha256(data).hexdigest()!=games[g]['outputs'][suffix[1:]]:
  raise ValueError(f'Expected a pristine release image at {path}')
 Path(base+suffix).write_bytes(data)
 def stop(pc,n='0'):return f'break exec {pc}\nignore 1 {n}\nx\ndelete\n'
 def snap(i):return f'r\nbank ram\nbsave "{base}{i}.ram" 0 0000 ffff\nbank io\nbsave "{base}{i}.col" 0 d800 dbe7\nbank cpu\nscreenshot "{base}{i}.png" 2\n'
 mon=(stop('a474')+'keybuf load\\x22start\\x22,8\\x0drun\\x0d\n' if disk else '')+stop('1900')
 seq=dict(a=[1600,'g',900,'g',900],n=[1600,'g',900,'g',900],d=[1600,'g',900,'g',900,'g',1000,'x',500],p=[1600,'g',900,'skip\\x0d',800],r=[1600,'g',900,'g',900,'g',1000],f=[1600,'g',900],t=[0x1900,'g',0x700],w=[0x1900,'g',0x700]+['x',0x600]*4)[k]
 if disk:seq=dict(a=[0x1800,'g',0x600],d=[0x1300,'g',0x600,'g',0x600]+['x',0x400]*3,p=[0x1900,'g',0x700,'skip\\x0d',0x680]).get(k,seq)
 for s in seq:mon+=stop('15e5' if old else '15a2',f'{s:x}') if type(s)==int else 'keybuf '+s+'\n'
 ready=stop('0bd0' if old else '0ab5','30')
 if k=='a':mon+='keybuf wait\\x0d\n'+stop('17a7')+stop('15e5','190')
 mon+=ready+snap(0)
 cmds=['inventory','inventory','look','look','look']
 for j,c in enumerate(cmds+['F1']+cmds+['F1']):
  # Equalize the game minute at the second multicolor LOOK in Rama.
  # Do not include this intentional wait in the command measurement.
  if not reference and not disk and k=="r" and j==9:
   mon+=stop("15e5","79")+"r\n"
  key='\\x85' if c=='F1' else c+'\\x0d'
  w='trace exec '+('cf5' if old else 'bda')+'\ncommand 2 "m 005a 005c"\n'
  if c!='F1':w+='trace exec '+('0bc4' if old else '0aa9')+'\nignore 3 80\ncommand 3 "keybuf x"\n'
  mon+='keybuf '+key+'\n'+ready.replace('x\ndelete',w+'x\ndelete')+snap(j+1)
 Path(base+'.mon').write_text(mon+'quit\n')
 opt='-drive8type 1581 -drive8truedrive +trapdevice8 -8 '+base+suffix if disk else '-drive8type 0 +trapdevice8 -cartcrt '+base+suffix+' +easyflashcrtwrite'
 args='-default -pal -console -warp +sound '+opt+' -initbreak reset -moncommands '+base+'.mon -monlog -monlogname '+base+'.txt -logfile '+base+'.log -limitcycles '+('720000000' if disk else '320000000')
 Path(base+'.txt').write_text('')
 # VICE can exit before startup with STATUS_INVALID_HANDLE on Windows.
 for attempt in range(3):
  v=subprocess.run([str(Path(os.environ['VICE_BIN'])/'x64sc.exe'),*args.split()],capture_output=True,stdin=subprocess.DEVNULL,timeout=600)
  if v.returncode!=0xc0000008:break
 times=[int(l.split()[-1]) for l in Path(base+'.txt').read_text(errors='replace').splitlines() if l.startswith('.;')]
 if not reference and not disk and k=="r" and len(times)==14:
  times=[*times[:10],*[t-(times[10]-times[9]) for t in times[11:]]]
 if v.returncode or len(times)!=13:
  raise RuntimeError(f'{g} incomplete. Inspect {base}.log')
 return base,[b-a for a,b in zip(times,times[1:])]

def bench(g):
 a,before=run(g,True)
 b,after=run(g,False)
 for i in range(13):
  def read(p,ext):return Path(f"{p}{i}.{ext}").read_bytes()
  x,y=read(a,"ram"),read(b,"ram")
  for lo,hi in [(0xd800,0xdbe8),(0xdc00,0xdfe8),(0xe000,0xff40)]:
   if x[lo:hi]!=y[lo:hi]:raise RuntimeError((g,i,hex(lo)))
  if x[0xd600]!=y[0xd600] or y[0xd600]!=int(6<=i<12):raise RuntimeError((g,i,"font"))
  if read(a,"png")!=read(b,"png"):raise RuntimeError((g,i,"screenshot"))
  if any((u^v)&15 for u,v in zip(read(a,"col"),read(b,"col"),strict=True)):
   raise RuntimeError((g,i,"color RAM"))
 print(g,"13 matching screens, before/after cycles",list(zip(before,after)),flush=True)

for g in games if args_cli.game=="all" else [args_cli.game]:bench(g)
