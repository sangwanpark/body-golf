# 골퍼의 몸(body.js)을 다시 만든다. 체형이나 옷 모양을 바꿀 때만 필요하다.
# 준비: git clone https://github.com/makehumancommunity/makehuman && pip install numpy
# 실행: python3 tools/build_body.py <makehuman 폴더>
import json,numpy as np
import os,sys
D=os.path.join(sys.argv[1],'makehuman/data/')  # MakeHuman 저장소를 받은 폴더
V=[];F={};g=None
for l in open(D+'3dobjs/base.obj'):
    p=l.split()
    if not p:continue
    if p[0]=='v':V.append([float(x) for x in p[1:4]])
    elif p[0]=='g':g=p[1]
    elif p[0]=='f':F.setdefault(g,[]).append([int(x.split('/')[0])-1 for x in p[1:]])
V=np.array(V)
def tgt(f,w):
    for l in open(D+'targets/macrodetails/'+f):
        p=l.split()
        if len(p)==4 and p[0][0]!='#':V[int(p[0])]+=w*np.array([float(x) for x in p[1:]])
tgt('asian-male-young.target',.75);tgt('caucasian-male-young.target',.25)
tgt('universal-male-young-averagemuscle-averageweight.target',.75);tgt('universal-male-young-maxmuscle-averageweight.target',.25)
R=json.load(open(D+'rigs/default.mhskel'));J={k:V[i].mean(0) for k,i in R['joints'].items()}
W=json.load(open(D+'rigs/default_weights.mhw'))['weights'];BN=list(R['bones']);BI={b:i for i,b in enumerate(BN)}
WM=np.zeros((len(V),len(BN)))
for b,l in W.items():
    for i,w in l:WM[i,BI[b]]=w
import base64
from collections import defaultdict
nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
h=lambda b:J[R['bones'][b]['head']];tl=lambda b:J[R['bones'][b]['tail']]
def rot(ax,a):
    x,y,z=ax/np.linalg.norm(ax);c,s=np.cos(a),np.sin(a);C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
# ---- 손가락을 말아 그립 모양으로
WN=WM/np.maximum(WM.sum(1,keepdims=True),1e-9);V2=V.copy();P0=V.copy()
M={}
for s in'LR':
    for f in range(1,6):
        T=np.eye(4)
        d1=nz(tl(f'finger{f}-1.{s}')-h(f'finger{f}-1.{s}'));d3=nz(tl(f'finger{f}-3.{s}')-h(f'finger{f}-3.{s}'));ax=np.cross(d1,d3)
        if f==1:angs=(.15,.35,.35)
        else:
            a2=np.cross(nz(tl(f'finger3-1.{s}')-h(f'finger3-1.{s}')),nz(tl(f'finger3-3.{s}')-h(f'finger3-3.{s}')));ax=nz(ax)*.3+nz(a2);angs=(.85,1.0,.6)
        for k,a in zip((1,2,3),angs):
            b=f'finger{f}-{k}.{s}';c=h(b);Q=np.eye(4);Q[:3,:3]=rot(ax,a);Q[:3,3]=c-Q[:3,:3]@c;T=T@Q;M[b]=T.copy()
D_=np.zeros_like(V)
for b,T in M.items():
    w=WN[:,BI[b]:BI[b]+1];D_+=w*((P0@T[:3,:3].T+T[:3,3])-P0)
V=P0+D_
# ---- 뼈 묶기
RB=['pelvis','sp1','sp2','sp3','sp4','chest','neck','head']+[b+s for s in'LR' for b in('clav','ua','fa1','fa2','hand','th','sh','foot')];RI={b:i for i,b in enumerate(RB)}
def grp(b):
    n,s=(b[:-2],b[-1]) if b[-2:]in('.L','.R') else(b,'')
    if n in('root','pelvis') or 'genital' in n:return'pelvis'
    m={'spine05':'sp1','spine04':'sp2','spine03':'sp3','spine02':'sp4','spine01':'chest','breast':'chest','clavicle':'clav','shoulder01':'clav','upperarm01':'ua','upperarm02':'ua','lowerarm01':'fa1','lowerarm02':'fa2','wrist':'hand','upperleg01':'th','upperleg02':'th','lowerleg01':'sh','lowerleg02':'sh','foot':'foot'}
    if n in m:return m[n]+(s if m[n] in('clav','ua','fa1','fa2','hand','th','sh','foot') else'')
    if n.startswith(('finger','metacarpal')):return'hand'+s
    if n.startswith('toe'):return'foot'+s
    if n.startswith('neck'):return'neck'
    return'head'
G=np.zeros((len(V),len(RB)))
for b in BN:G[:,RI[grp(b)]]+=WN[:,BI[b]]
G/=np.maximum(G.sum(1,keepdims=True),1e-9)
# ---- 메시 도구
def nrm(v,q):
    n=np.zeros_like(v);q=np.array(q);c=np.cross(v[q[:,2]]-v[q[:,0]],v[q[:,3]]-v[q[:,1]])
    for i in range(4):np.add.at(n,q[:,i],c)
    return nz(n)
def sub(faces,attrs):
    q=np.array([f if len(f)==4 else f+[f[-1]] for f in faces]);u,i=np.unique(q,return_inverse=True);return i.reshape(q.shape),[a[u] for a in attrs]
def edges(q):
    e=np.sort(np.concatenate([q[:,[i,(i+1)%4]] for i in range(4)]),1);e=e[e[:,0]!=e[:,1]];return np.unique(e,axis=0,return_counts=True)
def smooth(v,q,n,lam=.5,mask=None):
    e,c=edges(q);bd=np.zeros(len(v),bool);bd[e[c==1].ravel()]=1;v=v.copy()
    ei=e;eb=e[c==1]
    for _ in range(n):
        s=np.zeros_like(v);k=np.zeros(len(v));np.add.at(s,ei[:,0],v[ei[:,1]]);np.add.at(s,ei[:,1],v[ei[:,0]]);np.add.at(k,ei.ravel(),1)
        sb=np.zeros_like(v);kb=np.zeros(len(v));np.add.at(sb,eb[:,0],v[eb[:,1]]);np.add.at(sb,eb[:,1],v[eb[:,0]]);np.add.at(kb,eb.ravel(),1)
        t=np.where(bd[:,None],sb/np.maximum(kb,1)[:,None],s/np.maximum(k,1)[:,None]);l=lam if mask is None else lam*mask[:,None];v+=(t-v)*l
    return v
def cc(q,attrs):
    n=len(attrs[0]);e,c=edges(q);idx={tuple(x):n+i for i,x in enumerate(e)};m=len(e);out=[]
    a=attrs[0];fp=a[q].mean(1);bd=c==1
    fs=np.zeros((m,3));fk=np.zeros(m);el=[]
    for i in range(4):
        k=np.array([idx[tuple(x)]-n if x[0]!=x[1] else 0 for x in np.sort(q[:,[i,(i+1)%4]],1)]);el.append(k);np.add.at(fs,k,fp);np.add.at(fk,k,1)
    mid=a[e].mean(1);ep=np.where(bd[:,None],mid,(mid*2+fs)/(2+fk)[:,None])
    F_=np.zeros((n,3));FK=np.zeros(n);E_=np.zeros((n,3));EK=np.zeros(n);B_=np.zeros((n,3));BK=np.zeros(n)
    for i in range(4):np.add.at(F_,q[:,i],fp);np.add.at(FK,q[:,i],1)
    for i in(0,1):np.add.at(E_,e[:,i],mid);np.add.at(EK,e[:,i],1);np.add.at(B_,e[bd][:,i],mid[bd]);np.add.at(BK,e[bd][:,i],1)
    k=np.maximum(EK,3)[:,None];vp=(F_/np.maximum(FK,1)[:,None]+2*E_/np.maximum(EK,1)[:,None]+(k-3)*a)/k;vp=np.where((BK>0)[:,None],B_/np.maximum(BK,1)[:,None]*.5+a*.5,vp)
    out.append(np.concatenate([vp,ep,fp]))
    for b in attrs[1:]:out.append(np.concatenate([b,b[e].mean(1),b[q].mean(1)]))
    f0=n+m+np.arange(len(q));nq=np.concatenate([np.stack([q[:,i],n+el[i],f0,n+el[(i+3)%4]],1) for i in range(4)])
    return nq,out
parts=[]
def seg(p,a,b):d=b-a;return ((p-a)@d)/(d@d)
sA={s:(h('upperarm01.'+s),h('lowerarm01.'+s),h('wrist.'+s)) for s in'LR'};lA={s:(h('upperleg01.'+s),h('lowerleg01.'+s),h('foot.'+s)) for s in'LR'}
def armt(p): # 0..1 위팔, 1..2 아래팔, 2+ 손
    o=np.zeros(len(p))
    for s,sg in(('L',1),('R',-1)):
        a,b,c=sA[s];t1=seg(p,a,b);t2=seg(p,b,c);side=p[:,0]*sg>1.2;t=np.where(t2>0,1+np.maximum(t2,0),t1);t=np.where((t2>0)&(t1<.8),t1,t);o=np.where(side,np.maximum(t,0),o)
    return o
tights=F['helper-tights'];TV=V
arm=lambda i:G[i][:,[RI[b+s] for b in('ua','fa1','fa2','hand') for s in'LR']].sum(1)
def pick(faces,cond):
    ok=cond;return[f for f in faces if all(ok[i] for i in f)]
at=armt(V);isarm=G[:,[RI[b+s] for b in('ua','fa1','fa2','hand') for s in'LR']].sum(1)>.5
# 피부: 머리, 목, 팔
Y=V[:,1];c=(Y>5.0)&(~isarm)|isarm&(at>.45)
q,(v,g_,t_)=sub(pick(F['body'],c),[V,G,at]);
n=nrm(v,q);x,y,z=np.abs(v[:,0]),v[:,1],v[:,2]
line=np.interp(z,[-.6,.1,.45,.75,1.0],[6.55,6.75,7.05,7.55,7.95]);ear=(x>.66)&(z>.12)&(z<.62)&(y<7.62)&(y>6.75)
hm=np.clip((y-line)/.12,0,1)*(~ear)*(g_[:,RI['head']]>.3);v=v+n*(hm*.07)[:,None]
parts.append(('skin',0,q,v,g_,t_))
eq,(ev,eg)=sub(F['helper-l-eye']+F['helper-r-eye'],[V,G]);parts.append(('eye',1,eq,ev,eg,np.zeros(len(ev))))
# 셔츠
c=(Y>.55)&(~isarm)&(Y<6.05)|isarm&(at<1.02)
q,(v,g_,t_)=sub(pick(tights,c),[V,G,at]);v=smooth(v,q,2);tor=np.clip((5.0-v[:,1])/1.2,0,1)*(np.abs(v[:,0])<1.9);v=smooth(v,q,14,.5,tor);n=nrm(v,q);sl=np.clip(t_/.9,0,1)*(np.abs(v[:,0])>1.7);v=v+n*(.13+.10*tor*np.clip((3.2-v[:,1])/2,0,1)+.17*sl)[:,None]
q,(v,g_,t_)=cc(q,[v,g_,t_]);parts.append(('shirt',2,q,v,g_,t_))
# 바지
c=(Y<1.75)&(Y>-7.75)&(~isarm)
q,(v,g_,t_)=sub(pick(tights,c),[V,G,at*0]);v=smooth(v,q,6)
for s,sg in(('L',1),('R',-1)):
    a,b,cc_=lA[s];tk=seg(v,b,cc_);m=(v[:,0]*sg>0)
    for lo,A,B,r0,r1 in((0,a,b,.95,.82),(1,b,cc_,.82,.92)):
        t=seg(v,A,B);mm=m&(v[:,1]<=b[1] if lo else (v[:,1]>b[1])&(v[:,1]<-.9));ax=A+np.clip(t,0,1.1)[:,None]*(B-A);d=v-ax;d-=(d@nz(B-A))[:,None]*nz(B-A);r=np.linalg.norm(d,axis=1);want=np.maximum(r+.10,r0+(r1-r0)*np.clip(t,0,1));fade=np.clip((-.9-v[:,1])/1.2,0,1) if not lo else 1.;want=r+.10+(want-r-.10)*fade;v=np.where(mm[:,None],v+d*(want/np.maximum(r,1e-6)-1)[:,None],v)
up=v[:,1]>=-.9;n=nrm(v,q);v=np.where(up[:,None],v+n*(.13+.27*np.clip((v[:,1]+.6)/1.4,0,1))[:,None],v);v=smooth(v,q,5)
q,(v,g_,t_)=cc(q,[v,g_,t_]);parts.append(('pants',3,q,v,g_,t_))
# 신발
c=(Y<-7.15)
q,(v,g_,t_)=sub(pick(tights,c),[V,G,at*0]);v=smooth(v,q,3);n=nrm(v,q);v=v+n*np.array([.14,.10,.17]);v[:,1]=np.maximum(v[:,1],-8.36);q,(v,g_,t_)=cc(q,[v,g_,t_]);parts.append(('shoe',4,q,v,g_,t_))
# ---- 모자 (머리에 맞춘 돔 + 챙)
hd=V[(G[:,RI['head']]>.9)&(Y>7.55)&(Y<8.45)];cy=7.72;cz=(hd[:,2].min()+hd[:,2].max())/2;rx=np.abs(hd[:,0]).max()+.12;rz=(hd[:,2].max()-hd[:,2].min())/2+.12;top=8.62-cy
cv,cq,ct=[],[],[];nu,nv_=48,14
for j in range(nv_+1):
    p=j/nv_*np.pi/2
    for i in range(nu):
        a=i/nu*2*np.pi;ce=np.cos(p)**.62 if j<nv_ else 0;cv.append([np.sin(a)*rx*ce,cy+np.sin(p)**.95*top-(.10*(1-np.cos(a))*.5+.0)*(1-j/nv_)*1.6+.14*(1-j/nv_)*(1+np.cos(a))*.5,cz+np.cos(a)*rz*ce]);ct.append(i/nu)
for j in range(nv_):
    for i in range(nu):cq.append([j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i])
b0=len(cv);bu,bv=24,8
for lay in(0,1):
    for j in range(bv+1):
        for i in range(bu+1):
            a=(i/bu-.5)*2*1.22;k=j/bv;L=.98*np.cos(a*.98)**.55 if abs(a*.98)<1.57 else 0
            x_=np.sin(a)*rx*(1+.02*k);cv.append([x_,cy+.13-.05*k-(x_/rx)**2*(.10+.20*k)-lay*.045,cz+np.cos(a)*rz+L*k]);ct.append(2+lay)
for lay in(0,1):
    o=b0+lay*(bu+1)*(bv+1)
    for j in range(bv):
        for i in range(bu):
            f=[o+j*(bu+1)+i,o+j*(bu+1)+i+1,o+(j+1)*(bu+1)+i+1,o+(j+1)*(bu+1)+i];cq.append(f[::-1] if lay==0 else f)
cv=np.array(cv);gh=np.zeros((len(cv),len(RB)));gh[:,RI['head']]=1;parts.append(('cap',5,np.array(cq)[:, ::-1],cv,gh,np.array(ct,float)))
# ---- 내보내기 (위치는 데시미터, 발바닥=0)
O=8.36;out=[];tot=0;H0=[];buf=b''
A=np.concatenate([p[3] for p in parts]);A[:,1]+=O;lo,hi=A.min(0),A.max(0);sc=(hi-lo)/65535
gg=np.concatenate([p[4] for p in parts]);ix=np.argsort(-gg,1)[:,:4];wt=np.take_along_axis(gg,ix,1);wt/=wt.sum(1,keepdims=True);wq=np.round(wt*255).astype(int);wq[:,0]+=255-wq.sum(1)
pid=np.concatenate([np.full(len(p[3]),p[1]) for p in parts]);tt=np.concatenate([p[5] for p in parts])
I=[];o=0;rng=[]
for p in parts:
    t=[]
    for f in p[2]+o:
        t+= [f[0],f[1],f[2]] if f[0]!=f[1] and f[1]!=f[2] else [];t+=[f[0],f[2],f[3]] if f[2]!=f[3] and f[3]!=f[0] else []
    rng.append([sum(len(x) for x in I),len(t)]);I.append(t);o+=len(p[3]);print(p[0],len(p[3]),len(t)//3)
I=np.concatenate(I);assert o<65536
def b64(a):return base64.b64encode(a.tobytes()).decode()
jt={b:h(x) for b,x in dict(pelvis='root',sp1='spine05',sp2='spine04',sp3='spine03',sp4='spine02',chest='spine01',neck='neck01',head='head').items()}
jt['pelvis']=(h('upperleg01.L')+h('upperleg01.R'))/2
for s in'LR':
    for b,x in dict(clav='clavicle',ua='upperarm01',fa1='lowerarm01',fa2='lowerarm02',hand='wrist',th='upperleg01',sh='lowerleg01',foot='foot').items():jt[b+s]=h(x+'.'+s)
    k2=(M[f'finger3-1.{s}'][:3,:3]@0+0) if 0 else None
    mk=h('finger3-1.'+s);jt['knuckle'+s]=mk;jt['idx'+s]=h('finger2-1.'+s);jt['pky'+s]=h('finger5-1.'+s);jt['toe'+s]=tl('toe1-2.'+s) if 'toe1-2.'+s in BI else tl('toe1-1.'+s);
    m=G[:,RI['hand'+s]]>.8;fi=[i for f in(2,3,4,5) for i in np.where(WN[:,BI[f'finger{f}-3.{s}']]>.5)[0]];jt['tips'+s]=V[fi].mean(0)
jt['eyeL']=V[np.unique(np.concatenate(F['helper-l-eye']))].mean(0);jt['headtop']=tl('head')
jt={k:[round(float(v[0]),3),round(float(v[1]+O),3),round(float(v[2]),3)] for k,v in jt.items()}
js='// 골퍼 몸: MakeHuman 기본 인체와 체형 데이터(CC0 1.0)를 바탕으로 옷과 모자를 새로 만들어 입힌 모델\nself.BODY='+json.dumps(dict(lo=lo.tolist(),sc=sc.tolist(),bones=RB,j=jt,parts=[[p[0],*r] for p,r in zip(parts,rng)],n=int(o),pos=b64(np.round((A-lo)/sc).astype('<u2')),si=b64(ix.astype('u1')),sw=b64(wq.astype('u1')),id=b64(pid.astype('u1')),t=b64(np.clip(np.round(tt*10000),0,65535).astype('<u2')),idx=b64(I.astype('<u2'))))+';\n'
open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'body.js'),'w').write(js);print(len(js)//1024,'KB',o,'verts',len(I)//3,'tris');print(jt)
