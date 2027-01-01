"""Build the two educational cutaways from the source model's landmarks (mm).
Run with Python 3, numpy, scipy, scikit-image and fast-simplification.
"""
from pathlib import Path
import numpy as np
from scipy.interpolate import CubicSpline,PchipInterpolator
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes
from fast_simplification import simplify
import json,struct,hashlib,gzip
out=Path(__file__).resolve().parents[1]/'public/models/biology/kidney-assets'
names=['Afferent','Glomerulus','Efferent','Bowman','Proximal','Loop','Distal','Collecting','Peritubular']
colors=['cd4040','cf454c','a83643','edac88','eb9a67','d48056','e99665','efb47e','ffffff']
def line(k,points,width):
 p=np.array(points,float)
 s=np.r_[0,np.linalg.norm(np.diff(p,axis=0),axis=1).cumsum()]
 t=np.linspace(0,s[-1],int(s[-1]*4))
 v=CubicSpline(s,p,bc_type='natural')(t)
 r=PchipInterpolator(s,np.broadcast_to(width,len(p)))(t)
 d=np.r_[0,np.linalg.norm(np.diff(v,axis=0),axis=1).cumsum()]
 return k,v,r,d

# A single vessel wall at the bifurcations. Four loops descend from an
# afferent trunk to the efferent trunk, spaced at different depths.
def vessels():
 a=[-45,20,12];b=[-45,-18,12]
 return [
 line(19,[[-142,33,11],[-105,31,11],[-80,23,12],[-61,21,12],a],[10,10,9.1,8.8,8.5]),
 line(20,[a,[-42,37,7],[-27,53,4],[-5,56,-1],[18,58,2],[38,44,6],[48,30,1],[45,11,0],[55,-4,1],[48,-24,6],[34,-40,7],[12,-50,2],[-6,-57,0],[-28,-49,4],[-42,-34,7],b],5.5),
 line(20,[a,[-31,27,24],[-23,40,23],[-6,41,20],[10,34,25],[27,36,16],[34,20,9],[25,6,16],[35,-8,21],[26,-27,26],[8,-37,22],[-13,-38,24],[-23,-27,26],[-33,-22,20],b],5.3),
 line(20,[a,[-29,16,6],[-18,18,-6],[-10,32,-15],[12,28,-16],[24,12,-12],[16,0,-19],[26,-16,-12],[8,-26,-18],[-10,-23,-17],[-22,-12,-6],[-32,-13,6],b],5.45),
 line(20,[a,[-36,9,21],[-22,9,32],[-12,20,31],[4,19,36],[12,6,32],[2,-3,27],[8,-17,32],[-6,-21,36],[-15,-12,30],[-25,-6,25],[-36,-8,21],b],5.2),
 line(21,[b,[-66,-16,12],[-85,-20,11],[-106,-24,10],[-128,-24,10]],[7.2,7.5,7,7,7])]
def tubules():
 return [
 line(23,[[-42.7,56,0],[-37,57,2],[-30,70,4],[-32,83,4],[-21,91,5],[-9,81,2],[-12,56,0],[0,48,2],[12,59,5],[10,76,5],[23,86,2],[35,73,0],[32,54,-1],[18,39,0],[-5,30,1],[-16,18,2],[-17,1,2]],[4.15,5.3,5.1,5.3,5,5.2,5.2,5,5,5.1,5.2,5,5,5.1,4.8,4.4,4]),
 line(24,[[-17,1,2],[-17,-20,1],[-18,-54,-1],[-17,-82,0],[-12,-94,1],[-4,-97,1],[5,-91,2],[8,-75,2],[9,-44,3],[8,-17,3],[10,5,4],[22,21,4],[43,33,3]],[4,3.5,3.05,2.95,2.9,2.9,3,3,3.1,3.4,3.8,4,4.5]),
 line(25,[[43,33,3],[55,46,4],[52,65,4],[53,80,4],[63,88,4],[74,80,2],[70,58,2],[72,43,2],[91,28,1]],4.6),
 line(26,[[91,84,1],[91,48,1],[91,28,1],[91,-12,1],[91,-60,1],[91,-105,1]],[5.3,5.4,5.7,6,6.1,6.2])]
def plexus():
 return [
 line(27,[[-98.79,49.66,2.64],[-105,43,1],[-101,34,-1],[-81,24,-2],[-54,20,-4],[-34,7,-5],[-30,-25,-5],[-30,-61,-5],[-27,-88,-4],[-17,-104,-3],[-1,-109,-4],[16,-98,-5],[21,-78,-4],[21,-40,-4],[21,-12,-4],[26,4,-5],[44,12,-8],[59,4,-7],[58,-28,-6],[57,-74,-5],[57,-106,-5]],2.18),
 line(27,[[-81,24,-2],[-54,30,-9],[-42,48,-10],[-43,69,-11],[-35,95,-11],[-14,101,-10],[-1,84,-11],[1,62,-11],[16,48,-12],[39,56,-12],[43,82,-11],[62,100,-11],[82,83,-11],[81,54,-11],[78,29,-12],[59,4,-7]],1.82),
 line(27,[[-54,20,-4],[-36,24,-9],[-9,15,-11],[-4,-14,-10],[-5,-53,-10],[-2,-81,-10],[11,-90,-11],[21,-78,-4]],1.53)]

def raster(paths,res,bowl=None):
 pts=np.vstack([l[1] for l in paths])
 pad=max(l[2].max() for l in paths)+4
 lo=np.floor(pts.min(0)-pad);hi=np.ceil(pts.max(0)+pad)
 if bowl is not None:
  scale,center=bowl
  lo=np.minimum(lo,center+np.array([-92,-92,-62])*scale)
  hi=np.maximum(hi,center+np.array([92,92,18])*scale)
 grid=np.full(np.ceil((hi-lo)/res).astype(int),6.,np.float32)
 # Local distance fields evaluated only inside a narrow band about each curve.
 for _,p,r,d in paths:
  for a,rad in zip(p,r):
   idx=(a-lo)/res
   box=tuple(slice(int(max(0,q-(rad+3)/res)),int(q+(rad+3)/res)+2) for q in idx)
   x,y,z=np.ogrid[box]
   f=np.sqrt((x-idx[0])**2+(y-idx[1])**2+(z-idx[2])**2)*res-rad
   np.minimum(grid[box],f,out=grid[box])
 return lo,grid

def surface(field,lo,res,count):
 field=gaussian_filter(field,.86)
 p,f,_,_=marching_cubes(field,0,gradient_direction='ascent',allow_degenerate=False)
 p,f=simplify(p.astype(float),f.astype(np.int32),target_count=count,agg=5)
 # Redistribute very short edges left by surface simplification.
 edges=np.concatenate((f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]))
 def relax(t):
  for axis in range(3):
   avg=np.bincount(edges[:,0],weights=p[edges[:,1],axis])/np.bincount(edges[:,0])
   p[:,axis]+=t*(avg-p[:,axis])
 for _ in range(2):
  relax(.48);relax(-.41)
 normals=np.column_stack([map_coordinates(q,p.T,order=1) for q in np.gradient(field)])
 normals/=np.maximum(1e-7,np.linalg.norm(normals,axis=1)[:,None])
 a,b,c=p[f].transpose(1,0,2)
 if (np.cross(b-a,c-a)*normals[f[:,0]]).sum()<0:f=f[:,::-1]
 return p*res+lo,f,normals

def local(lo,field,res,a,b):
 box=tuple(slice(max(0,int((i-o)/res)),int((j-o)/res)+1) for o,i,j in zip(lo,a,b))
 box=tuple(slice(i.start,min(s,i.stop)) for i,s in zip(box,field.shape))
 return field[box],tuple(q*res+x for q,x in zip(np.ogrid[box],lo))

def walls(paths,res,count,bowl=None):
 lo,field=raster(paths,res,bowl)
 # Model the cut lumen and rim at exposed free ends. No closed ball tips.
 lips=[]
 for k,v,r,d in paths:
  for end in ([0] if k==19 else [-1] if k==21 and len(paths)==6 or k==23 and len(paths)==1 else
              [0,-1] if k==26 else [-1] if k==27 and v[-1,1]<-100 else []):
   a=v[end];radius=r[end];u=a-v[1 if end==0 else -2];u/=np.linalg.norm(u)
   sub,xyz=local(lo,field,res,a-1.9*radius,a+1.9*radius)
   D=[q-c for q,c in zip(xyz,a)]
   t=sum(x*y for x,y in zip(D,u))
   rho=np.sqrt(sum((x-y*t)**2 for x,y in zip(D,u)))
   rim=np.maximum(t,np.minimum(.63*radius-rho,t+1.04*radius))
   np.maximum(sub,np.minimum(rim,1.28*radius-rho),out=sub)
   lips.append((a,radius,u))
 if bowl is not None:
  scale,center=bowl
  sub,xyz=local(lo,field,res,center-92*scale,center+92*scale)
  x,y,z=[(a-b)/scale for a,b in zip(xyz,center)]
  r=np.sqrt(x*x+(y/.96)**2+(z/.64)**2)
  shell=np.maximum(abs(r-82.5)-3.7,z-4.9)
  for Y,Z,diam in [(23,12,11.6),(-20,11,9.7)]:
   shell=np.maximum(shell,np.minimum(-x-50,diam-np.hypot(y-Y,z-Z)))
  np.minimum(sub,shell*scale,out=sub)
  # Smooth the urinary pole into the tubule and open its lumen into Bowman space.
  floor=-4 if scale==1 else 0
  hole=np.minimum(x-54,np.minimum(94-x,10.7-np.hypot(y,z-floor)))
  np.maximum(sub,scale*hole,out=sub)
 p,f,n=surface(field,lo,res,count)
 # Derive flow phase on the wall from distance travelled along the same path.
 dist=[];phase=[];col=[]
 for k,v,r,d in paths:
  gap,ix=cKDTree(v).query(p)
  dist.append(gap-r[ix])
  phase.append(d[ix]);col.append(k)
 if bowl is not None:
  x,y,z=((p-center)/scale).T
  r=np.sqrt(x*x+(y/.96)**2+(z/.64)**2)
  dist.append(np.maximum(abs(r-82.5)-3.7,z-4.9)*scale)
  phase.append(np.zeros(len(r)));col.append(22)
 dist=np.asarray(dist);phase=np.asarray(phase)
 near=dist.argmin(0); ids=np.array(col)
 regions=ids[dist[:,f].mean(axis=2).argmin(0)]
 for k in sorted(set(col)):
  pick=f[regions==k]
  ii,faces=np.unique(pick,return_inverse=True)
  index=np.argmin(np.where((ids==k)[:,None],dist[:,ii],1e6),0)
  phaseV=phase[index,ii]
  end=np.array([l[3][-1] for l in paths]+[0])[index]
  weight=np.clip(np.minimum(phaseV,end-phaseV)/5,0,1)
  if k==27 or k==20:
   # Dim moving marks where a branch joins another one.
   weight*=np.clip((np.partition(dist[:,ii],1,axis=0)[1]-dist[near[ii],ii])/(2*res),0,1)
  rgb=np.ones((len(ii),3))
  if k==27:
   t=(phaseV/end)[:,None]
   rgb=(1-t)*[.81,.103,.105]+t*[.047,.15,.42]
  for a,radius,u in lips:
   delta=p[ii]-a;t=delta@u;rho=np.linalg.norm(delta-t[:,None]*u,axis=1)
   lumen=(rho<.79*radius)&(t> -1.32*radius)
   rgb[lumen]*=np.clip(.73+t[lumen]/radius,.045,1)[:,None]
  if k==22:
   x,y,z=((p[ii]-center)/scale).T
   rgb*= (.85+.043*np.sin(.47*x+.19*y)+.045*np.sin(32*np.arctan2(x,y))+.065*np.cos(z*.22))[:,None]
   rgb[(x>79)&(x<94)&(np.hypot(y,z-floor)<12)]*=.52
  yield k,p[ii],faces.reshape(-1,3),n[ii],rgb,np.c_[phaseV,weight]

def build():
 core=list(walls(vessels(),1.05,31800))
 detail=list(walls([line(23,[[83,0,-5],[96,0,-3],[114,-4,-2],[128,-16,0],[134,-28,0]],[14.4,13.5,12,11.6,11])],1.02,19900,(1,np.zeros(3))))
 full=core+detail
 scale=.264;offset=np.array([-65,56,0])
 channels=[(k,p*scale+offset,r*scale,d*scale) for k,p,r,d in vessels()]
 small=list(walls(channels+plexus(),.405,44000))+list(walls(tubules(),.452,35100,(scale,offset)))
 return dict(tuft=full,unit=sorted(small,key=lambda mesh:mesh[0]))

def encode(name,meshes):
 g=dict(asset=dict(version='2.0',generator='EduMind kidney cutaway'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=name,children=[])],meshes=[],accessors=[],materials=[],bufferViews=[])
 data=bytearray()
 def ac(x,dtype,component,typ,bounds=False,norm=False):
  data.extend(bytes(-len(data)%4))
  arr=x.astype(dtype)
  d=dict(bufferView=len(g['bufferViews']),componentType=component,count=len(x),type=typ)
  if norm:d.update(normalized=True)
  if bounds:d.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
  g['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=arr.nbytes))
  data.extend(arr.tobytes());g['accessors'].append(d);return len(g['accessors'])-1
 for k,p,f,n,c,uv in meshes:
  label=names[k-19]
  pos=ac(np.round(p,3)/1000,'<f4',5126,'VEC3',True)
  # Float normals retain continuity across the boundary between regions.
  normal=ac(np.round(n,4),'<f4',5126,'VEC3')
  tint=ac(np.c_[np.clip(c,0,1)*255,np.full(len(c),255)],'u1',5121,'VEC4',norm=True)
  trace=ac(np.round(uv,3),'<f4',5126,'VEC2')
  att=dict(POSITION=pos,NORMAL=normal,COLOR_0=tint,_TRACE=trace)
  prim=dict(attributes=att,indices=ac(f.ravel(),'<u2',5123,'SCALAR'),material=len(g['materials']))
  color=np.array(list(bytes.fromhex(colors[k-19])))/255
  lin=np.where(color<.04045,color/12.92,((color+.055)/1.055)**2.4)
  g['materials'].append(dict(name=label,doubleSided=True,pbrMetallicRoughness=dict(baseColorFactor=lin.tolist()+[1],metallicFactor=0.,roughnessFactor=.7)))
  g['nodes'][0]['children'].append(len(g['nodes']))
  g['nodes'].append(dict(name=label,mesh=len(g['meshes']),extras=dict(region=k)))
  g['meshes'].append(dict(name=label,primitives=[prim]))
 data.extend(bytes(-len(data)%4));g['buffers']=[dict(byteLength=len(data))]
 j=json.dumps(g,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
 return struct.pack('<4s4I',b'glTF',2,28+len(j)+len(data),len(j),0x4e4f534a)+j+struct.pack('<II',len(data),0x004e4942)+data

def save():
 manifest={}
 for name,meshes in build().items():
  raw=encode(name,meshes);data=gzip.compress(raw,compresslevel=7,mtime=0)
  sha=lambda b:hashlib.sha256(b).hexdigest()
  meta=manifest[name]=dict(bytes=len(raw),sha256=sha(raw),parts=[])
  print(name,len(raw),len(data))
  for i in range(0,len(data),320000):
   chunk=data[i:i+320000];file=f'{name}-{i//320000:02}.bin'
   (out/file).write_bytes(chunk)
   meta['parts'].append(dict(file=file,sha256=sha(chunk),bytes=len(chunk)))
 (out/'micro.json').write_text(json.dumps(manifest,indent=2)+'\n')
if __name__=='__main__':save()
