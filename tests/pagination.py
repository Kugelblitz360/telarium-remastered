from pathlib import Path
import argparse,os,subprocess,tempfile
parser=argparse.ArgumentParser(description="PAL Oz pagination regression against the single-row release")
parser.add_argument("--reference",type=Path,required=True)
parser.add_argument("--out",type=Path,default=Path("out"))
args_cli=parser.parse_args()
Path("work").mkdir(exist_ok=True)
folder=Path(os.path.relpath(tempfile.mkdtemp(dir="work")))
print("Capture directory",folder)

def go(spec):
 src,aa=spec
 b=folder.as_posix()+f'/{src}{aa}'
 m='break exec 1900\nignore 1 0\nx\ndelete\nbreak exec 15a2\nignore 1 1900\nx\ndelete\n'+'keybuf g\n'
 def snap(n):return f'r\nbank ram\nbsave "{b}-{n}.ram" 0 d600 ff3f\nbank io\nbsave "{b}-{n}.col" 0 d800 dbe7\nbank cpu\nscreenshot "{b}-{n}.png" 2\n'
 for i in range(3):
  m+='break exec 0aa9\nignore 1 200\ntrace exec 0bda\ncommand 2 "m 005a 005c"\n'
  if src=='wide':m+='trace exec 0511\ncommand 3 "m 062d 062d"\n'
  m+='x\ndelete\n'
  if aa and i==0:m+='keybuf \\x85\nbreak exec 0aa9\nignore 1 200\nx\ndelete\n'
  m+=snap(i)+'keybuf x\n'
 m+='break exec 15a2\nignore 1 900\nx\ndelete\n'+snap(3)+'keybuf x\n'
 m+='break exec 0ab5\nignore 1 30\nx\ndelete\n'+snap(4)
 Path(b+'.mon').write_text(m+'quit\n')
 cart=(args_cli.reference if src=='rows' else args_cli.out)/'wizard-of-oz/wizard-of-oz.crt'
 Path(b+'.crt').write_bytes(cart.read_bytes())
 args=f'-default -pal -console -warp +sound -drive8type 0 +trapdevice8 -cartcrt {b}.crt +easyflashcrtwrite -initbreak reset -moncommands {b}.mon -monlog -monlogname {b}.txt -logfile {b}.log -limitcycles 380000000'
 Path(b+'.txt').write_text('')
 # VICE can exit before startup with STATUS_INVALID_HANDLE on Windows.
 for attempt in range(3):
  v=subprocess.run([str(Path(os.environ['VICE_BIN'])/'x64sc.exe'),*args.split()],capture_output=True,stdin=subprocess.DEVNULL,timeout=420)
  if v.returncode!=0xc0000008:break
 if v.returncode:raise RuntimeError(b)
 return b
for mode in (0,1):
 a=go(("rows",mode))
 b=go(("wide",mode))
 for i in range(5):
  def read(p,ext):return Path(f"{p}-{i}.{ext}").read_bytes()
  x,y=read(a,"ram"),read(b,"ram")
  # Dump starts at $D600. Exclude the 24 unused bytes after each
  # 1000-cell plane. Their power-on contents can vary between VICE runs.
  if x[0]!=mode or y[0]!=mode:raise RuntimeError((mode,i,"font"))
  for lo,hi in [(0x200,0x5e8),(0x600,0x9e8),(0xa00,0x2940)]:
   if x[lo:hi]!=y[lo:hi]:raise RuntimeError((mode,i,"screen RAM",hex(lo)))
  if read(a,"png")!=read(b,"png"):raise RuntimeError((mode,i,"pixels"))
  if any((u^v)&15 for u,v in zip(read(a,"col"),read(b,"col"),strict=True)):raise RuntimeError((mode,i,"color"))
  if y[0x600:0xa00].find(b"<MORE>")!=(748 if i<3 else -1):raise RuntimeError((mode,i,"prompt"))
 print("Matched three MORE pages, closing text and first room, font mode",mode)
