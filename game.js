// Yerel sunucudan ya da internetten açılır (oyna.cmd); harita taban + kare kare iner
(async()=>{'use strict';
const T=THREE;
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const mobile=matchMedia('(pointer:coarse)').matches;
const DOOR=mobile?'Kapı':'Boşluk';

// ---------- veri
const busy=async t=>{$('go').textContent=t;await new Promise(r=>setTimeout(r,30))};
if(location.protocol=='file:')throw Error('dosyaya çift tıklama artık çalışmıyor, oyna.cmd ile başlat');
// kopan tek bir istek oyunu açılamaz yapmasın: iki kez daha dener
const yine=async f=>{for(let i=0;;i++)try{return await f()}catch(e){if(i==2||e.kod==404)throw e;await new Promise(r=>setTimeout(r,300+i*900))}},
get=(u,k='json',o)=>yine(async()=>{const r=await fetch(u,{signal:AbortSignal.timeout(6e4),...o});if(!r.ok)throw Object.assign(Error(u+' '+r.status),{kod:r.status});return r[k]()}),img=u=>yine(async()=>{const i=new Image;i.src=u;await i.decode();return i});
await busy('Harita iniyor');
const dir=`map/${ref}/`,map=await get(dir+'base.json','json',{cache:'no-cache'});
await busy('Harita kuruluyor');
// Bahnhof'un kafes köprüsü modelde (yapi.bin b): haritadan üretilen alçak yaya yolu, korkuluğu, çiti ve ayağı çizilmez
const altta=(x,z,e)=>{x-=627.9;z+=660.9;const u=.8648*x-.5016*z,v=.5016*x+.8648*z;return u>-14&&u<e&&Math.abs(v)<9};
const steg=o=>{const n={d:3,rl:3,pier:9,bar:2}[o.t];return !!n&&(o.t!='d'||o.k==2)&&o.p.every((_,i)=>i%n||altta(o.p[i],o.p[i+1],{d:86.5,bar:112}[o.t]||100))};
for(const{t,p}of map)if(t=='bar')while(p.length>4&&altta(p[0],p[1],112)&&altta(p[2],p[3],112))p.splice(0,2); // köprüden sonra dönen çitin yalnız alttaki kısmı gider
for(const{t,k,p}of map)if(t=='d'&&k==2&&altta(p[0],p[1],99)&&!altta(p.at(-3),p.at(-2),99)){while(p.length>6&&altta(p[3],p[4],99))p.splice(0,3);p[2]=p[5]} // yamaç yolu köprünün ucunda, onun hizasında başlar
const of=t=>map.filter(o=>o.t===t&&!steg(o)),grid=of('grid')[0],route=of('route')[0],line=of('line')[0];
const G=Float32Array.from(grid.h,v=>v/10),NX=grid.nx,NZ=grid.nz,C=grid.c;
function H(x,z){let u=(x-grid.x)/C,v=(z-grid.z)/C;const i=clamp(Math.floor(u),0,NX-2),j=clamp(Math.floor(v),0,NZ-2);u-=i;v-=j;
  const a=G[j*NX+i],b=G[j*NX+i+1],c=G[(j+1)*NX+i],d=G[(j+1)*NX+i+1];return u+v<1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
const R=[];for(let i=0;i<route.p.length;i+=2)R.push({x:route.p[i],z:route.p[i+1],y:route.y[i/2],dk:route.dk[i/2]=='1'});
const N=R.length;R.forEach((q,i)=>{const a=R[Math.max(0,i-1)],b=R[Math.min(N-1,i+1)];q.h=Math.atan2(b.x-a.x,b.z-a.z)});
const RG=new Map;R.forEach(q=>{const k=Math.floor(q.x/50)+','+Math.floor(q.z/50);(RG.get(k)||RG.set(k,[]).get(k)).push(q)});const nearR=(x,z)=>{const o=[],a=Math.floor(x/50),b=Math.floor(z/50);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of RG.get((a+i)+','+(b+j))||[])o.push(q);return o};
// 50 m'den uzakta yalnızca 'uzak' der
const dr=(x,z)=>{let m=1e6;for(const q of nearR(x,z)){const d=(q.x-x)**2+(q.z-z)**2;if(d<m)m=d}return Math.sqrt(m)};
const dense=p=>{const o=[p[0]];for(let i=1;i<p.length;i++){const a=o.at(-1),b=p[i],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])));for(let k=1;k<=n;k++)o.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)])}return o};
const at=s=>R[clamp(Math.round(s),0,N-1)];
const side=(s,o)=>{const q=at(s);return[q.x-Math.cos(q.h)*o,q.z+Math.sin(q.h)*o]}; // o>0: sağ
const offAt=s=>{let v=0;for(const a of route.off)if(a[0]<=s)v=a[1];return v};
// köprü tabliyeleri: aynı noktada altta yol, üstte köprü olabilir; 'near' hangi kattayız
const decks=of('d').map(o=>({...o,q:o.p.reduce((a,v,i)=>(i%3?a.at(-1).push(v):a.push([v]),a),[])})),DG=new Map;
for(const d of decks)for(let i=1;i<d.q.length;i++){const a=d.q[i-1],b=d.q[i],m=d.s/2+1;for(let x=Math.floor((Math.min(a[0],b[0])-m)/20);x<=Math.floor((Math.max(a[0],b[0])+m)/20);x++)for(let z=Math.floor((Math.min(a[1],b[1])-m)/20);z<=Math.floor((Math.max(a[1],b[1])+m)/20);z++){const k=x+','+z;(DG.get(k)||DG.set(k,[]).get(k)).push([a,b,d.s/2])}}
const bhfVar=R.some(q=>BHF.meydan(q.x,q.z)),ada=(x,z,e)=>bhfVar&&BHF.ada(x,z,e),meydan=(x,z)=>bhfVar&&BHF.meydan(x,z); // Bahnhof durağı yalnızca oradan geçen hatlarda
const deckYs=(x,z,m=0)=>{const o=[];for(const[a,b,w]of DG.get(Math.floor(x/20)+','+Math.floor(z/20))||[]){const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1,t0=((x-a[0])*dx+(z-a[1])*dz)/l2,t=clamp(t0,0,1);if((t0-t)**2*l2<.8&&(a[0]+dx*t-x)**2+(a[1]+dz*t-z)**2<(w+m)**2)o.push(a[2]+(b[2]-a[2])*t)}return o};
const top=(x,z,near)=>{const h=H(x,z);let y=h;for(const d of deckYs(x,z))if(d>y&&Math.abs(d-near)<2.5)y=d;return y};
const limit=s=>{let v=30;for(const a of route.v)if(a[0]<=s)v=a[1];return v};
const stops=route.stops;{let t=0,k=1;stops[0].t=20;for(let i=stops[0].s;i<N&&k<stops.length;i++){t+=1/(limit(i)/3.6*.9);if(i>=stops[k].s)stops[k].t=20+t+k*26,k++}}

// ---------- sahne
const ren=new T.WebGLRenderer({canvas:$('c'),antialias:true});ren.setPixelRatio(Math.min(devicePixelRatio,1.5));
ren.toneMapping=T.ACESFilmicToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.15,2600);scene.fog=new T.Fog(0,1,2);
const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight();sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048);
Object.assign(sun.shadow.camera,{left:-80,right:80,top:80,bottom:-80,near:10,far:400});sun.shadow.normalBias=.15;scene.add(hemi,sun,sun.target);
const skyM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new T.Color()},b:{value:new T.Color()}},
  vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 p;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,pow(clamp(normalize(p).y*1.6+.02,0.,1.),.6)),1.);\n#include <colorspace_fragment>\n}'});
const sky=new T.Mesh(new T.SphereGeometry(2000,24,16),skyM);sky.renderOrder=-1;scene.add(sky);
const skyScene=new T.Scene();skyScene.add(new T.Mesh(new T.SphereGeometry(50,24,16),skyM));const pmrem=new T.PMREMGenerator(ren);let envRT;

const tex=(w,h,f,rep=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const noise=(g,w,h,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},${rnd()*a})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,1+rnd()*3)}};
// Poly Haven dokuları; ortalama renge bölünür ki malzeme rengi istenen ton olsun
const PH={};
await busy('Kaplamalar açılıyor');
await Promise.all(['asphalt','cobble','paving','roof','grass','plaster','stone'].map(async k=>{const[d,n]=await Promise.all(['d','n'].map(v=>img(`assets/tex/${k}_${v}.jpg`)));
  const c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d');g.drawImage(d,0,0,8,8);const q=g.getImageData(0,0,8,8).data,m=[0,0,0];for(let i=0;i<256;i+=4)for(let j=0;j<3;j++)m[j]+=q[i+j]/64/255;
  const mk=(i,s)=>{const t=new T.Texture(i);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(s)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t};PH[k]={d:mk(d,1),n:mk(n),img:d,mean:new T.Color().setRGB(...m,T.SRGBColorSpace)}}));
await busy('Modeller açılıyor');
const MD={},[capa,dukkanlar,yaprakT,agacC,agacN]=await Promise.all([get('assets/model/yapi.json'),get('assets/dukkan.json'),...['yaprak','agac_c','agac_n'].map(async(k,i)=>{const t=new T.Texture(await img(`assets/model/${k}.png`));if(i<2)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;return t}),...['araba','insan','agac','yapi'].map(async k=>{MD[k]=modelAc(T,await get(`assets/model/${k}.bin`,'arrayBuffer'))})]);
const tint=(k,c)=>{const q=new T.Color(c),m=PH[k].mean.clone(),l=m.r*.3+m.g*.59+m.b*.11;m.lerp(new T.Color(l,l,l),.75);return q.setRGB(q.r/m.r,q.g/m.g,q.b/m.b)};
const rep=(t,n)=>{t=t.clone();t.repeat.set(n,n);t.needsUpdate=true;return t};

// ---------- geometri toplayıcı
class Geo{p=[];n=[];u=[];c=[];s=[];
  tri(a,b,c,ua,ub,uc,col,snow=col){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;
    this.p.push(...a,...b,...c);this.u.push(...ua,...ub,...uc);for(let i=0;i<3;i++){this.n.push(x,y,z);this.c.push(col.r,col.g,col.b);this.s.push(snow.r,snow.g,snow.b)}}
  quad(a,b,c,d,ua,ub,uc,ud,col,snow){this.tri(a,b,c,ua,ub,uc,col,snow);this.tri(a,c,d,ua,uc,ud,col,snow)}
  // at: inen bina karesi, bölünmeden tek parça
  mesh(mat,D=2200,at){const tiles=new Map,out=[];if(at){if(this.p.length)tiles.set(at,Array.from({length:this.p.length/9},(_,i)=>i))}else for(let i=0;i<this.p.length;i+=9){const k=tile(this.p[i],this.p[i+2]);(tiles.get(k)||tiles.set(k,[]).get(k)).push(i/9)}
    for(const t of tiles.values()){const g=new T.BufferGeometry(),f=(a,n)=>{const o=new Float32Array(t.length*3*n);t.forEach((q,i)=>{for(let j=0;j<3*n;j++)o[i*3*n+j]=a[q*3*n+j]});return new T.BufferAttribute(o,n)};
      g.setAttribute('position',f(this.p,3));g.setAttribute('normal',f(this.n,3));g.setAttribute('uv',f(this.u,2));g.setAttribute('color',f(this.c,3));const m=new T.Mesh(g,mat);snowy.push([g,g.getAttribute('color'),f(this.s,3)]);m.castShadow=m.receiveShadow=true;scene.add(m);const q=t[0]*9;out.push(at?vis(m,D,...at):vis(m,D,this.p[q],this.p[q+2]))}return out}
  // a-b arasında kesiti w×h olan çubuk (alt yüzü y'de)
  bar(a,b,w,h,c,sn=c){const l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,nx=-(b[2]-a[2])/l*w/2,nz=(b[0]-a[0])/l*w/2,P=(p,s,y)=>[p[0]+nx*s,p[1]+y,p[2]+nz*s],L=l/2,V=h/2,f=(p,q,r,t)=>this.quad(p,q,r,t,[0,0],[L,0],[L,V],[0,V],c,sn);f(P(a,1,0),P(b,1,0),P(b,1,h),P(a,1,h));f(P(b,-1,0),P(a,-1,0),P(a,-1,h),P(b,-1,h));f(P(a,1,h),P(b,1,h),P(b,-1,h),P(a,-1,h));f(P(a,-1,0),P(a,1,0),P(a,1,h),P(a,-1,h));f(P(b,1,0),P(b,-1,0),P(b,-1,h),P(b,1,h))}}
const tile=(x,z)=>Math.floor(x/260)+','+Math.floor(z/260); // görünmeyen karolar çizilmesin
let far=[],snowy=[];const vis=(m,d,x,z)=>{const c=v=>(Math.floor(v/260)+.5)*260;far.push([m,c(x),c(z),d+185]);return m}; // uzaktaki karolar çizilmez (185: karo yarı köşegeni)
const col=h=>new T.Color(h),SNOW=col('#e9eef4');

// ---------- parçalı yükleme: kameraya yakın kareler en yakından başlayarak iner, uzaklaşınca bırakılır
const parts=[];let loading=0; // {x,z: merkez, r: yarıçap, load, drop, st: 0 yok 1 iniyor 2 hazır, at: hatadan sonra yeniden deneme anı}
let odak=[]; // gösteri sırasında kamera uzaktayken de yüklü tutulacak yerler
function stream(){const now=performance.now(),want=[];for(const p of parts){p.d=Math.hypot(p.x-cam.position.x,p.z-cam.position.z);for(const o of odak)p.d=Math.min(p.d,Math.hypot(p.x-o[0],p.z-o[1]));if(p.st==2&&p.d>p.r*1.15){p.drop();p.st=0}else if(!p.st&&p.d<p.r&&now>=p.at)want.push(p)}
  for(const p of want.sort((a,b)=>a.d-b.d).slice(0,6-loading)){loading++;p.st=1;p.load().then(()=>{p.st=2},e=>{console.warn('parça inmedi, yeniden denenecek',e);p.st=0;p.at=performance.now()+5000}).finally(()=>{loading--;stream()})}}
const breath=()=>new Promise(r=>{if(S.on)requestAnimationFrame(()=>r());setTimeout(r,S.on?50:0)}); // sürüşte kare başına bir dilim iş; çizim durursa da ilerler

// ---------- arazi
// hava fotoğrafı zeminin yeşil mi taş mı olduğunu ve açıklığını söyler
const dopD=of('dop')[0],photo=async u=>{const t=new T.Texture(await img(u));t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.flipY=false;t.needsUpdate=true;return t};
const dopAll={t:await photo('dop/genel.jpg'),r:new T.Vector4(dopD.x,dopD.z,dopD.w,dopD.h)}; // kare inene kadar ve uzakta: tüm alanın kaba fotoğrafı
const lumOf=k=>{const m=PH[k].mean;return`(dot(texture2D(map,vMapUv).rgb,vec3(.3,.59,.11))/${(m.r*.3+m.g*.59+m.b*.11).toFixed(4)})`}; // dokunun yalnızca açıklığı
const snowU={value:0},groundAt=new Map;
// 512 m'lik fotoğraf karesi başına bir zemin malzemesi (hepsi aynı gölgelendirici)
function groundM(i,j){const k=i+'_'+j;if(groundAt.has(k))return groundAt.get(k);const dop={value:dopAll.t},dopR={value:dopAll.r},groundM=new T.MeshStandardMaterial({roughness:1,map:PH.grass.d,normalMap:PH.grass.n,normalScale:new T.Vector2(.6,.6)});
groundM.onBeforeCompile=s=>{s.uniforms.dop=dop;s.uniforms.dopR=dopR;s.uniforms.snowK=snowU;s.vertexShader='varying vec2 vD;uniform vec4 dopR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvD=(position.xz-dopR.xy)/dopR.zw;');
  s.fragmentShader='varying vec2 vD;uniform sampler2D dop;uniform float snowK;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec3 ph=texture2D(dop,vD).rgb;float pl=dot(ph,vec3(.3,.59,.11)),veg=1.-smoothstep(.66,.9,ph.r/max(ph.g,.001));
    // fotoğraftaki gölgeler oyunun gölgesi değil: açıklık dar aralığa sıkıştırılır
    vec3 gr=mix(vec3(.07,.1,.037),vec3(.155,.19,.08),smoothstep(.01,.16,pl))*mix(1.,${lumOf('grass')},.75),pv=mix(vec3(pl),ph,.6)/max(pl,.001)*clamp(pl,.12,.3)*mix(1.,${lumOf('grass')},.2);
    diffuseColor.rgb=mix(mix(pv,gr,veg),vec3(.8,.85,.9),snowK);`)};
  const x=i*512,z=j*512;parts.push({x:x+256,z:z+256,r:1100,st:0,at:0,load:async()=>{dop.value=await photo(`dop/${k}.jpg`);dopR.value=new T.Vector4(x,z,512,512)},drop(){dop.value.dispose();dop.value=dopAll.t;dopR.value=dopAll.r}});
  groundAt.set(k,groundM);return groundM}
// 256 m'lik parçalar; güzergâhtan uzaktakiler kaba, kenarlarda etek (aralık görünmesin)
{const K=32,ox=grid.x/C,oz=grid.z/C;for(let j=Math.floor(oz/K);j*K<oz+NZ-1;j++)for(let i=Math.floor(ox/K);i*K<ox+NX-1;i++){const cx=(i+.5)*K*C,cz=(j+.5)*K*C;let d=1e9;for(let q=0;q<N;q+=20)d=Math.min(d,(R[q].x-cx)**2+(R[q].z-cz)**2);const st=d<660**2?1:4,n=K/st,p=[],nn=[],u=[],ix=[],g=new T.BufferGeometry;
    for(let b=-1;b<=n+1;b++)for(let a=-1;a<=n+1;a++){const x=clamp(i*K-ox+clamp(a,0,n)*st,0,NX-1),z=clamp(j*K-oz+clamp(b,0,n)*st,0,NZ-1),ed=a<0||b<0||a>n||b>n,X=grid.x+x*C,Z=grid.z+z*C,gx=G[z*NX+Math.max(0,x-1)]-G[z*NX+Math.min(NX-1,x+1)],gz=G[Math.max(0,z-1)*NX+x]-G[Math.min(NZ-1,z+1)*NX+x],l=Math.hypot(gx,2*C,gz);p.push(X,G[z*NX+x]-(ed?6:0),Z);nn.push(gx/l,2*C/l,gz/l);u.push(X/5,Z/5);
      if(a<=n&&b<=n){const o=(b+1)*(n+3)+a+1;ix.push(o,o+n+3,o+1,o+1,o+n+3,o+n+4)}}
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);const m=new T.Mesh(g,groundM(i>>1,j>>1));m.receiveShadow=true;scene.add(m)}}

// ---------- yollar
const wet=[];
// yol ve yükseltilmiş kaldırım parçaları 20 m karelerde: kavşak ağzında bordür kesilir, eşya kaldırımın üstüne oturur
const segGrid=()=>{const m=new Map;return{add(a,b,w,id){for(let x=Math.floor((Math.min(a[0],b[0])-w)/20);x<=Math.floor((Math.max(a[0],b[0])+w)/20);x++)for(let z=Math.floor((Math.min(a[1],b[1])-w)/20);z<=Math.floor((Math.max(a[1],b[1])+w)/20);z++){const k=x+','+z;(m.get(k)||m.set(k,[]).get(k)).push([a,b,w,id])}},
  hit(x,z,skip,e=0){return(m.get(Math.floor(x/20)+','+Math.floor(z/20))||[]).some(([a,b,w,id])=>{if(id===skip)return false;const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return(a[0]+dx*t-x)**2+(a[1]+dz*t-z)**2<(w+e)**2})}}},RSG=segGrid(),WSG=segGrid(),KERB=.25;
const lift=(x,z)=>WSG.hit(x,z)||ada(x,z)?KERB-.1:0;
const rmat=(k,c,po,tr=0)=>{const pv=k=='paving',m=new T.MeshStandardMaterial({map:pv?rep(PH[k].d,2):k&&PH[k].d,normalMap:pv?rep(PH[k].n,2):k&&PH[k].n,color:k?tint(k,c):c,roughness:.95,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-po,polygonOffsetUnits:-po*2});m.userData.c=m.color.clone();m.userData.s=k?m.color.clone().lerp(tint(k,'#dfe5ea'),.6):SNOW;wet.push(m);return yolKaplama(m,k=='asphalt'?0:k?1:2,tr,k?PH[k].mean:SNOW)};
class Strip{p=[];u=[];n=[];ix=[];
  add(pts,w,off,o0=0){const q=[];for(let i=0;i<pts.length;i++){if(!i){q.push(pts[0]);continue}const a=pts[i-1],b=pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.ceil(L/2));for(let j=1;j<=k;j++)q.push([lerp(a[0],b[0],j/k),lerp(a[1],b[1],j/k),a[2]==null||b[2]==null?undefined:lerp(a[2],b[2],j/k)])}
    const st=w>3?Math.ceil(w/2.5):1;let d=0;const b0=this.p.length/3;
    q.forEach((c,i)=>{const a=q[Math.max(0,i-1)],b=q[Math.min(q.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;if(i)d+=Math.hypot(c[0]-a[0],c[1]-a[1]);
      for(let k=0;k<=st;k++){const o=o0+(k/st-.5)*w,x=c[0]+nx*o,z=c[1]+nz*o;this.p.push(x,(c[2]??H(x,z))+off,z);this.u.push(o/3,d/3);this.n.push(0,1,0);if(i&&k){const v=b0+i*(st+1)+k;this.ix.push(v,v-1,v-st-1,v-1,v-st-2,v-st-1)}}})}
  mesh(mat,D=1500){if(!this.ix.length)return;const pa=new T.Float32BufferAttribute(this.p,3),na=new T.Float32BufferAttribute(this.n,3),ua=new T.Float32BufferAttribute(this.u,2),t=new Map;
    for(let i=0;i<this.ix.length;i+=3){const v=this.ix[i]*3,k=tile(this.p[v],this.p[v+2]);(t.get(k)||t.set(k,[]).get(k)).push(this.ix[i],this.ix[i+1],this.ix[i+2])}
    for(const[k,ix]of t){const g=new T.BufferGeometry(),[a,b]=k.split(',').map(v=>(+v+.5)*260);g.setAttribute('position',pa);g.setAttribute('normal',na);g.setAttribute('uv',ua);g.setIndex(ix);g.boundingSphere=new T.Sphere(new T.Vector3(a,this.p[ix[0]*3+1],b),260);const m=new T.Mesh(g,mat);m.receiveShadow=true;scene.add(m);vis(m,D,a,b)}}}
const pair=a=>{const o=[];for(let i=0;i<a.length;i+=2)o.push([a[i],a[i+1]]);return o};
const concM=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide,map:PH.plaster.d});
const dash=q=>{const o=[];let d=0;for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),f=t=>a.map((v,k)=>lerp(v,b[k],t/l));for(let s=0;s<l;s+=9)if(s+4<=l||l<5)o.push([f(s),f(Math.min(l,s+4))])}return o}; // kesik orta çizgi
{const walk=new Strip,foot=new Strip,asp=new Strip,cob=new Strip,rt=new Strip,rc=new Strip,bt=new Strip,btR=new Strip,derz=new Strip,mark=new Strip,rail=new Strip,bed=new Strip,water=new Strip,con=new Geo,CO=col('#a9a79f'),CS=col('#d6dade'),IR=col('#4d565c');
  for(const o of of('road').concat(of('r'))){const p=pair(o.p);if(o.k==2){foot.add(p,o.w,.07);continue}if(o.s)walk.add(p,o.w+3.4,.05);const by=!o.k&&p.every(q=>meydan(...q));(o.k?cob:by?bt:asp).add(p,o.w,o.k?.1:by?.135:.12);if(by&&!p.some(q=>BHF.agiz(...q)))for(const q of[-o.w/2+.55,0,o.w/2-.55])derz.add(p,.035,.185,q)}
  if(bhfVar)bt.add([BHF.xz(-13,-3),BHF.xz(4,-3.5)],21,.115); // ada ile kavşak arasındaki boşluk
  for(const o of of('rail')){const p=pair(o.p);bed.add(p,3,.1);rail.add(p,.09,.26,.72);rail.add(p,.09,.26,-.72)}
  for(const o of of('stream'))water.add(pair(o.p),1.8,.1);
  for(const d of decks){const q=d.q;if(d.k==3){bed.add(q,3.4,.14);for(const s of[-.72,.72])rail.add(q,.09,.3,s)}else{(d.k==2?foot:d.k?cob:asp).add(q,d.w,.16);if(d.s>d.w+.3)walk.add(q,d.s,.1);if(d.m)for(const p of dash(q))mark.add(p,.13,.2)}
    // gövde: yan yüzler ve alt yüz
    for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*d.s/2,nz=(b[0]-a[0])/l*d.s/2,P=(p,s,y)=>[p[0]+nx*s,p[2]+y,p[1]+nz*s],uv=[[0,0],[l/3,0],[l/3,.4],[0,.4]];
      con.quad(P(a,1,-.85),P(b,1,-.85),P(b,1,.12),P(a,1,.12),...uv,CO,CS);con.quad(P(b,-1,-.85),P(a,-1,-.85),P(a,-1,.12),P(b,-1,.12),...uv,CO,CS);con.quad(P(a,-1,-.85),P(b,-1,-.85),P(b,1,-.85),P(a,1,-.85),...uv,CO,CO)}}
  for(const o of of('rl'))for(let i=0;i+5<o.p.length;i+=3){const a=[o.p[i],o.p[i+2],o.p[i+1]],b=[o.p[i+3],o.p[i+5],o.p[i+4]],up=(p,y)=>[p[0],p[1]+y,p[2]];con.bar(up(a,.1),[a[0]+.06,a[1]+.1,a[2]],.06,1.05,IR);for(const y of[.35,.7,1.1])con.bar(up(a,y),up(b,y),y>1?.08:.04,y>1?.07:.04,IR)}
  for(const{p:[x,z,y,w,h]}of of('pier')){const g=H(x,z)-1,c=Math.cos(h)*w/2,n=Math.sin(h)*w/2;con.bar([x-c,g,z+n],[x+c,g,z-n],1,y-.8-g,CO)}
  con.mesh(concM,1500);
  for(const o of of('r'))if(o.m)for(const p of dash(pair(o.p)))if(dr(...p[0])>4.5)mark.add(p,.13,.17);
  {const pt=i=>R[i].dk?[R[i].x,R[i].z,R[i].y]:[R[i].x,R[i].z];for(let i=0;i<N-1;){let j=i;const o=offAt(i);while(j<N-1&&route.cob[j]==route.cob[i]&&route.ow[j]==route.ow[i]&&offAt(j)==o&&meydan(R[j].x,R[j].z)==meydan(R[i].x,R[i].z))j++;const p=[];for(let k=i;k<=j;k++)p.push(pt(k));const c=+route.cob[i];if(p.length>1){(c?rc:meydan(R[i].x,R[i].z)?btR:rt).add(p,4*o+(o?.4:4.4),.17,o?.3-o:0);if(o>.7&&!c)for(let k=4;k+4<p.length;k+=9)mark.add(p.slice(k,k+4),.13,.2,-o-.15)}i=Math.max(j,i+1)}}
  // yaya geçitleri ve ışıklı kavşaklarda durma çizgisi
  for(const o of of('zeb')){const s=Math.sin(o.h),c=Math.cos(o.h),P=(l,u)=>[o.x+s*l-c*u,o.z+c*l+s*u];if(o.k)for(const l of[-1.7,1.7])mark.add([P(l,-o.w/2+.2),P(l,o.w/2-.2)],.14,.21);else for(let u=-o.w/2+.5;u<=o.w/2-.4;u+=1)mark.add([P(-1.6,u),P(1.6,u)],.5,.21)}
  for(const o of of('sig')){const s=Math.sin(o.h),c=Math.cos(o.h),P=u=>[o.x-s*2.6-c*u,o.z-c*2.6+s*u];mark.add([P(o.o?.2-o.w/2:.1),P(o.w/2-.2)],.42,.21)}
  for(const s of stops){const p=[];for(let i=-10;i<=5;i++){const q=at(s.s+i);p.push(q.dk?[q.x,q.z,q.y]:[q.x,q.z])}if(!ada(...side(s.s,3.5)))walk.add(p,2.6,KERB+.015,3.5)}
  // kaldırım yoldan 12 cm yüksek: iki yanda ayrı şerit, bordür taşı ve dış kenar; kavşak, geçit ve otobüsün geçtiği yerde kesilir
  const kb=new Geo,KC=col('#a3a19b'),KD=col('#8d8b84'),KS=col('#d9dde0'),zb=of('zeb');of('r').forEach((o,id)=>{if(o.k!=2){const p=pair(o.p);for(let i=1;i<p.length;i++)RSG.add(p[i-1],p[i],o.w/2,id)}});
  of('r').forEach((o,id)=>{if(!o.s||o.k==2)return;const p=pair(o.p),q=[p[0]];for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.5));for(let k=1;k<=n;k++)q.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)])}
    for(const sd of[-1,1]){let run=[];const at=(i,d)=>{const a=q[Math.max(0,i-1)],b=q[Math.min(q.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[q[i][0]-(b[1]-a[1])/l*sd*d,q[i][1]+(b[0]-a[0])/l*sd*d]},e=o.w/2;
      const fl=()=>{if(run.length>2){const m=run.map(i=>at(i,e+.92));walk.add(m,1.56,KERB);for(let k=1;k<run.length;k++){const f=(d)=>[run[k-1],run[k]].map(i=>{const c=at(i,d);return[c[0],H(...c),c[1]]}),[a,b]=f(e+.08),[c,g]=f(e+1.72),up=(v,y)=>[v[0],v[1]+y,v[2]];kb.bar(up(a,-.1),up(b,-.1),.16,KERB+.11,KC,KS);kb.bar(up(c,-.2),up(g,-.2),.06,KERB+.2,KD,KS);WSG.add(m[k-1],m[k],.85,id)}}run=[]};
      for(let i=0;i<q.length;i++){const a=at(i,e+.25),b=at(i,e+1.5),d=dr(...a);if(d<46&&Math.min(d,dr(...b))>1.34&&![a,b].some(c=>RSG.hit(...c,id,.15)||ada(...c,.5)||bhfVar&&BHF.agiz(...c)||deckYs(...c,1).length||zb.some(z=>(z.x-c[0])**2+(z.z-c[1])**2<(o.w/2+2.6)**2&&Math.abs((z.x-q[i][0])*Math.sin(z.h)+(z.z-q[i][1])*Math.cos(z.h))<2.4)))run.push(i);else fl()}fl()}});
  const kbM=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,map:PH.plaster.d,color:tint('plaster','#fff'),side:T.DoubleSide});kbM.userData={c:kbM.color.clone(),s:kbM.color.clone()};wet.push(kbM);kb.mesh(kbM,420);
  walk.mesh(rmat('paving','#969ba6',1));foot.mesh(rmat('paving','#8b8f98',2));bed.mesh(rmat('asphalt','#75685c',2));cob.mesh(rmat('cobble','#857f76',3));asp.mesh(rmat('asphalt','#606165',4));rc.mesh(rmat('cobble','#8a847a',5));rt.mesh(rmat('asphalt','#5c5d61',5,1));bt.mesh(Object.assign(rmat('asphalt','#928b81',4.5),{side:T.FrontSide})); /* keskin dönüşte ters katlanan üçgen siyah görünmesin */btR.mesh(rmat('asphalt','#908980',5,1));derz.mesh(rmat(null,'#6f675d',5.5));mark.mesh(rmat(null,'#f2f2ee',6));rail.mesh(rmat(null,'#6d6a68',6));
  const wm=new T.MeshStandardMaterial({color:'#5d7a70',roughness:.3,metalness:.1,side:T.DoubleSide});water.mesh(wm);
  const wp=[],wi=[];for(const o of of('wp')){const f=a=>{const q=[];for(let i=0;i<a.length;i+=3)q.push([a[i],a[i+2],a[i+1]]);return q},c=f(o.p),hs=o.h.map(f),all=[...c,...hs.flat()],b=wp.length/3;for(const p of all)wp.push(...p);for(const t of T.ShapeUtils.triangulateShape(c.map(p=>new T.Vector2(p[0],p[2])),hs.map(h=>h.map(p=>new T.Vector2(p[0],p[2])))))wi.push(t[0]+b,t[2]+b,t[1]+b)}
  if(wi.length){const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(wp,3));g.setAttribute('normal',new T.Float32BufferAttribute(wp.map((_,i)=>i%3==1?1:0),3));g.setIndex(wi);const m=new T.Mesh(g,wm);m.receiveShadow=true;scene.add(m)}}

// ---------- yol izleri: güzergâh boyunca rögar, ızgara, yama, çatlak dolgusu, fren izi, bordür dibinde yaprak ve toz (yerler tahmini)
{const D=new Map,TR=new Map;let sd=77;const r=()=>(sd=sd*16807%2147483647)/2147483647;
  {const p=of('trees')[0].p;for(let i=0;i<p.length;i+=3)if(dr(p[i],p[i+1])<25){const k=Math.floor(p[i]/9)+','+Math.floor(p[i+1]/9);TR.set(k,1)}}const tree=(x,z)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(TR.has((Math.floor(x/9)+a)+','+(Math.floor(z/9)+b)))return true;return false};
  // s: güzergâh metresi, o: sağa kayma, uzunluk boyunca en çok 1,5 m'lik dilimler zemini izler
  const put=(s,o,w,l,cell,al,rot=0,fx=false,s0=true)=>{const c=at(s),n=Math.max(1,Math.ceil(l/1.5)),[cx,cz]=side(s,o),t=tile(cx,cz),d=D.get(t)||D.set(t,{p:[],u:[],c:[],i:[],n:0,x:cx,z:cz}).get(t),u0=cell%4/4,v0=1-((cell>>2)+1)/4,e=.002;
    for(let k=0;k<=n;k++)for(const j of[-1,1]){const f=k/n-.5;let x,z,y=c.y;if(rot){const h=c.h+rot;x=cx+Math.sin(h)*f*l-Math.cos(h)*j*w/2;z=cz+Math.cos(h)*f*l+Math.sin(h)*j*w/2}else{const m=s+f*l,a=at(Math.floor(m)),b=at(Math.floor(m)+1),g=m-Math.floor(m),oo=o+j*w/2;x=lerp(a.x,b.x,g)-Math.cos(a.h)*oo;z=lerp(a.z,b.z,g)+Math.sin(a.h)*oo;y=a.y}
      d.p.push(x,top(x,z,y)+.19,z);d.u.push(u0+(((j>0)!=fx)?.25-e:e),v0+lerp(e,.25-e,k/n));d.c.push(1,1,1,al*(s0?1:Math.min(1,k/n*2.5)));if(k&&j>0){const v=d.n+k*2;d.i.push(v-2,v-1,v,v,v-1,v+1)}}d.n+=n*2+2};
  // q yönünde asfaltın gerçek kenarı; 6 m içinde bitmiyorsa kavşak ağzıdır
  const edge=(s,q)=>{for(let d=1.2;d<6.5;d+=.15)if(!RSG.hit(...side(s,q*d)))return RSG.hit(...side(s,q*(d+1)))?null:q*d;return null};
  for(let s=12;s<N-12;s++){if(R[s].dk||meydan(R[s].x,R[s].z))continue;const o=offAt(s),eR=edge(s,1)??2.1,eL=o?-3*o:-2.1,cob=route.cob[s]=='1',town=limit(s)<=50;
    if(s%3==0)for(const q of[1,-1]){const e=edge(s,q);if(e==null)continue;const t=tree(...side(s,e)),v=r();if(t?v<.75:v<.4)put(s,e-q*.33,.75,3.1,t?v<.4?IZ.yaprak:IZ.yaprak2:IZ.toz,t?.95:.75,0,q<0)}
    if(town&&s%31==4)put(s,eR-.27,.5,.5,IZ.izgara,1);
    if(town&&s%37==(s/37|0)*7%30)put(s,(r()-.5)*.7-(o>1?o*(r()<.5?0:1):0),.72,.72,IZ.rogar,1,r()*3+.01);
    if(town&&r()<.012)put(s,eR-.8-r(),.45,.6,IZ.kapak,1);
    if(!cob){if(r()<.032)put(s,lerp(eL+.9,eR-.8,r()),.9+r()*1.1,1.2+r()*3.6,r()<.5?IZ.yama:IZ.yama2,.8);if(r()<.05)put(s,lerp(eL+.8,eR-.6,r()),1.2,3+r()*4,r()<.5?IZ.catlak:IZ.catlak2,.8,r()<.25?1.4+r()*.4:0);if(r()<.014)put(s,(r()-.5)*.5,1.2,1.2,IZ.yag,.8)}}
  const skid=(a,b,al)=>{for(const x of[-1.02,1.02])for(let s=a;s<b;s+=3)put(s+1.5,x,.62,3,IZ.fren,al*lerp(.35,1,(s-a)/(b-a)),0,false,s>a)};
  for(const s of stops)if(s.s>20&&route.cob[s.s]!='1'){skid(s.s-9,s.s+4,.55);put(s.s+3,0,1.3,1.6,IZ.yag,1)}
  for(const o of of('sig')){let b=1e9,k=0;for(const q of nearR(o.x,o.z)){const d=Math.hypot(q.x-o.x,q.z-o.z);if(d<b&&Math.cos(q.h-o.h)>.8){b=d;k=R.indexOf(q)}}if(b<o.w/2+1&&k>25&&route.cob[k]!='1')skid(k-18,k-3,.6)}
  const M=new T.MeshStandardMaterial({map:izSayfasi(T),vertexColors:true,transparent:true,depthWrite:false,roughness:.95,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-11});wet.push(M);M.userData={c:M.color.clone(),s:col('#dfe5ea')};
  var decals=[];for(const[k,d]of D){const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(d.p.map((_,i)=>i%3==1?1:0),3));g.setAttribute('uv',new T.Float32BufferAttribute(d.u,2));g.setAttribute('color',new T.Float32BufferAttribute(d.c,4));g.setIndex(d.i);const m=new T.Mesh(g,M);m.receiveShadow=true;scene.add(vis(m,320,d.x,d.z));decals.push(m)}}

// ---------- binalar
const CE=cepheMalzemeleri(T,PH,mobile),wallM=CE.mats,WK=[0,1,0,2,3]; // bina türü -> cephe malzemesi (0 sıvalı, 1 Fachwerk, 2 küçük yapı, 3 taş, 4 yeni)
const roofM=new T.MeshStandardMaterial({vertexColors:true,map:PH.roof.d,normalMap:PH.roof.n,roughness:.85,side:T.DoubleSide});roofM.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`float cl=${lumOf('roof')};diffuseColor.rgb*=cl;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness*mix(1.18,.8,cl*.5),.05,1.);')};
const YP=yapiKur({T,scene,M:MD.yapi,capa,PH,lumOf,snowU});
const inside=(x,z,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const area=r=>{let s=0;r.forEach((a,i)=>{const b=r[(i+1)%r.length];s+=a[0]*b[1]-b[0]*a[1]});return s/2};
const blds=[],BG=new Map;let DK;
// Hessen LoD2: ölçülmüş duvar ve çatı yüzeyleri (dm, y bina tabanına göre)
for(const g of of('fp')[0].g){const r=pair(g),cx=r.reduce((s,p)=>s+p[0],0)/r.length,cz=r.reduce((s,p)=>s+p[1],0)/r.length,b={r,cx,cz,m:Math.max(...r.map(p=>Math.hypot(p[0]-cx,p[1]-cz)))};blds.push(b);
  for(let i=Math.floor((cx-b.m)/40);i<=Math.floor((cx+b.m)/40);i++)for(let j=Math.floor((cz-b.m)/40);j<=Math.floor((cz+b.m)/40);j++){const k=i+','+j;(BG.get(k)||BG.set(k,[]).get(k)).push(b)}}
{const flatM=new T.MeshStandardMaterial({vertexColors:true,map:PH.plaster.d,color:tint('plaster','#fff'),roughness:.95,side:T.DoubleSide});
  const tints=[['#efe6d2','#e8d3b0','#dfc7b2','#d9ddd8','#f1efe8','#cfd6c4','#e4c9a0','#e9e4da','#dcb9a0'],['#fff6e4','#fbeccb','#f6e2cf','#f3f1ea','#f0dfc0'],['#c9c2b6','#d8d3c8','#b9b2a6'],['#cdb795','#c4ab88'],['#e6e6e2','#d3d6d8','#dccfbe','#c9cdd0']].map(a=>a.map(col)),pick=(a,v)=>a[v*a.length|0];
  const face=(p,uv,geo,c,sn)=>{const n=p.length;if(n<3)return;if(n==3)return geo.tri(...p,...uv,c,sn);
    // düzlemin en geniş izdüşümünde üçgenle
    let nx=0,ny=0,nz=0;p.forEach((a,i)=>{const b=p[(i+1)%n];nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1])});const X=Math.abs(nx),Y=Math.abs(ny),Z=Math.abs(nz),f=Y>=X&&Y>=Z?a=>[a[2],a[0]]:X>=Z?a=>[a[1],a[2]]:a=>[a[0],a[1]],sg=(Y>=X&&Y>=Z?ny:X>=Z?nx:nz)>0;
    for(const t of T.ShapeUtils.triangulateShape(p.map(a=>new T.Vector2(...f(a))),[])){const q=p.map(f),[a,b,d]=t,o=(q[b][0]-q[a][0])*(q[d][1]-q[a][1])-(q[b][1]-q[a][1])*(q[d][0]-q[a][0])>0==sg?t:[a,d,b];geo.tri(...o.map(i=>p[i]),...o.map(i=>uv[i]),c,sn)}};
  const pts=(a,y)=>{const o=[];for(let i=0;i<a.length;i+=3)o.push([a[i]/10,y+a[i+1]/10,a[i+2]/10]);return o};
  const clip=(p,y,up)=>{const o=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length],A=up?a[1]>=y:a[1]<=y,B=up?b[1]>=y:b[1]<=y;if(A)o.push(a);if(A!=B){const t=(y-a[1])/(b[1]-a[1]);o.push([lerp(a[0],b[0],t),y,lerp(a[2],b[2],t)])}});return o};
  // tek sırada kurulur; bina rengi yerinden gelir ki kare yeniden inince değişmesin
  DK=dukkanKur({T,Geo,liste:dukkanlar,BG,inside,inBld:(x,z)=>inBld(x,z),yollar:[...of('road'),...of('r')].map(o=>({p:pair(o.p),w:o.w,k:o.k})),zemin:(x,z)=>H(x,z)+lift(x,z),yolda:(x,z)=>RSG.hit(x,z,null,.3),dr,col,SNOW,mobile});
  let turn=Promise.resolve();const build=async(L,at)=>{const dk=DK.kare(),W=wallM.map(()=>new Geo),roof=new Geo,flat=new Geo;let t=performance.now();
  for(const o of L){if(YP.koy(o))continue;if(performance.now()-t>(S.on?4:30)){await breath();t=performance.now()}const rnd=n=>{const v=Math.sin(o.g[0][0]*12.9898+o.g[0][1]*78.233+n)*43758.5453;return v-Math.floor(v)},y0=o.y/10,tint=pick(tints[o.k],rnd(0)),rc=(()=>{const c=col('#'+o.c),h=c.getHSL({},T.SRGBColorSpace);return c.setHSL(h.h,Math.min(.6,h.s<.13?h.s*.6:h.s*1.7-.14),h.l*.62,T.SRGBColorSpace).lerp(col(o.k==3?'#3c3e45':'#6b3a2c'),.2)})(),sn=rc.clone().lerp(SNOW,.85),seed=(rnd(1)*32|0)*64,CW=[3,2.5,3,4.6,3.6][o.k],CH=[3,2.7,3,4.6,3.1][o.k],WG=W[WK[o.k]],duvar=[];let wz=0;
    for(const w of o.W){const p=pts(w[0],y0);let A=p[0],B=p[1],bd=0;for(const a of p)for(const b of p){const d=(a[0]-b[0])**2+(a[2]-b[2])**2;if(d>bd){bd=d;A=a;B=b}}const L=Math.sqrt(bd);if(L<.05)continue;const dx=(B[0]-A[0])/L,dz=(B[2]-A[2])/L,lo=Math.min(...p.map(a=>a[1]));
      const ev=Math.min(...p.map(a=>a[1]).filter(y=>y>lo+1.5)),n=L<1.5||o.k==2?0:Math.max(1,Math.round(L/CW)),fl=Math.max(1,Math.round((ev-y0)/CH)),win=n&&ev-lo>2.1&&ev-y0>.5&&isFinite(ev);
      const u0=seed+(wz++*7)%32,U=a=>(a[0]-A[0])*dx+(a[2]-A[2])*dz,uv=a=>[u0+clamp(U(a)/L*n,.004,n-.004),Math.min((a[1]-y0)/(ev-y0)*fl,fl-.004)],low=a=>a[1]<y0+.06?[a[0],a[1]-2,a[2]]:a;
      // pencere yalnızca saçağa kadar; üstteki kalkan duvarı ve penceresiz duvarlar 100 katından okur
      const plain=(q,y)=>face(q,q.map(a=>[u0+clamp(U(a)/L*Math.max(1,Math.round(L/CW)),.004,1e3),100.004+Math.max(0,(a[1]-y)/CH)]),WG,tint);
      if(L>2.9&&isFinite(ev)&&ev-lo>2.6&&lo-y0<1)duvar.push({A,B,L,ev,y0,kat:(ev-y0)/fl});
      if(win){const q=clip(p,ev,false).map(low);face(q,q.map(uv),WG,tint);const g=clip(p,ev+1e-4,true);if(g.length>2)plain(g,ev)}else plain(p.map(low),lo-2)}
    dk.bina(o,duvar);
    for(const w of o.R){const p=pts(w[0],y0);let nx=0,nz=0,ny=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length];nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1])});const l=Math.hypot(nx,nz),fl=l<.12*Math.abs(ny),hx=fl?1:nz/l,hz=fl?0:-nx/l,k=fl?1:Math.hypot(nx,ny,nz)/(Math.abs(ny)+.05*l);
      face(p,p.map(a=>[(a[0]*hx+a[2]*hz)/2.5,(-a[0]*hz+a[2]*hx)*Math.min(k,6)/2.5]),fl?flat:roof,rc,sn)}
  }
  const out=[];for(const[g,m]of[...W.map((w,i)=>[w,wallM[i]]),[roof,roofM],[flat,flatM]]){await breath();out.push(...g.mesh(m,2200,at))}
  await breath();out.push(...dk.bitir(at));
  if(wi==2)for(const s of snowy)if(out.some(m=>m.geometry==s[0]))s[0].setAttribute('color',s[2]);return out};
  for(const k of of('bt')[0].k){const at=k.split('_').map(v=>(+v+.5)*260);let ms=[];parts.push({x:at[0],z:at[1],r:mobile?1500:2400,st:0,at:0,load:async()=>{const L=await get(`${dir}b/${k}.json?v=${line.v}`);ms=await(turn=turn.catch(()=>{}).then(()=>build(L,at)))},
    drop(){const g=new Set(ms.map(m=>m.geometry));far=far.filter(f=>!ms.includes(f[0]));snowy=snowy.filter(s=>!g.has(s[0]));for(const m of ms){scene.remove(m);m.geometry.dispose();m.userData.sil?.()}ms=[]}})}}
const inBld=(x,z)=>(BG.get(Math.floor(x/40)+','+Math.floor(z/40))||[]).some(b=>Math.hypot(b.cx-x,b.cz-z)<b.m&&inside(x,z,b.r));

// ---------- birleşik küçük modeller
const M4=(x=0,y=0,z=0,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));
function merge(list){const p=[],n=[],c=[];for(const[g0,h,m]of list){const g=(g0.index?g0.toNonIndexed():g0.clone()).applyMatrix4(m||M4()),q=col(h);p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)c.push(q.r,q.g,q.b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g}
const box=(x,y,z)=>new T.BoxGeometry(x,y,z),VM=new T.MeshStandardMaterial({vertexColors:true,roughness:.7});
const mesh=(g,m=VM,sh=true)=>{const o=new T.Mesh(g,m);o.castShadow=sh;o.receiveShadow=true;return o};

// ---------- ağaçlar
const noAO=[...decals]; // AO geçişinde yer almayacak saydam nesneler
// orman: hava fotoğrafında koyu yeşil görünen yerler; güzergâha yakın sık, uzakta seyrek ama iri
const orman=(()=>{const im=dopAll.t.image,c=document.createElement('canvas'),W=c.width=im.width,Y=c.height=im.height,g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const px=g.getImageData(0,0,W,Y).data,o=[];
  const koyu=(x,z)=>{const i=((z-dopD.z)/dopD.h*Y|0)*W+((x-dopD.x)/dopD.w*W|0),r=px[i*4],y=px[i*4+1],b=px[i*4+2];return r*.3+y*.59+b*.11<72&&y>r*1.12},yk=new Set;for(let i=0;i<N;i+=40)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)yk.add((Math.floor(R[i].x/250)+a)+','+(Math.floor(R[i].z/250)+b));
  const V=new Set,p=of('trees')[0].p;for(let i=0;i<p.length;i+=3)V.add(Math.floor(p[i]/9)+','+Math.floor(p[i+1]/9));
  const X1=grid.x+(NX-1)*C-12,Z1=grid.z+(NZ-1)*C-12;for(let X=Math.max(grid.x,dopD.x)+12;X<Math.min(X1,dopD.x+dopD.w-12);X+=250)for(let Z=Math.max(grid.z,dopD.z)+12;Z<Math.min(Z1,dopD.z+dopD.h-12);Z+=250){const yakin=yk.has(Math.floor((X+125)/250)+','+Math.floor((Z+125)/250)),d=(yakin?10.5:23)*(mobile?1.8:1);
    for(let a=0;a<250;a+=d)for(let b=0;b<250;b+=d){const x=X+a+rnd()*d*.8,z=Z+b+rnd()*d*.8;if(x>X1||z>Z1||x>dopD.x+dopD.w-9||z>dopD.z+dopD.h-9||!koyu(x,z)||[[7,0],[-7,0],[0,7],[0,-7]].filter(([i,j])=>koyu(x+i,z+j)).length<3)continue;
      if(V.has(Math.floor(x/9)+','+Math.floor(z/9))||inBld(x,z)||inBld(x+3,z)||inBld(x-3,z)||inBld(x,z+3)||inBld(x,z-3)||RSG.hit(x,z,null,2.5)||dr(x,z)<8)continue;o.push([x,z,yakin?1.15:2.5])}}
  return o})();
const AG=agacKur({T,scene,pts:(p=>Array.from({length:p.length/3},(_,i)=>p.slice(i*3,i*3+3)))(of('trees')[0].p).concat(orman,bhfVar?BHF.agac:[]),H,dr,M:MD.agac,doku:yaprakT,resim:agacC,normal:agacN,snowU,mobile,noAO});

// ---------- sokak lambaları
const lampHead=new T.MeshStandardMaterial({color:'#ddd',emissive:'#ffcf8a',emissiveIntensity:0}),lampFx=new T.Group;scene.add(lampFx);
{const pos=[],pts=[];const real=of('o').find(o=>o.k=='lamp')?.p||[];for(let i=0;i<real.length;i+=3)pos.push([real[i],real[i+1],real[i+2]-Math.PI/2,1,H(real[i],real[i+1])]);
  // haritada lamba yoksa yerleşim içinde güzergâh boyunca varsayılan aralık
  for(let s=8;s<N-4;s+=27)for(const o of[3.4,-3.6]){const[x,z]=side(s,o);if(route.ow[s]=='0'&&o<0)continue;if(limit(s)>50||![[0,0],[40,0],[-40,0],[0,40],[0,-40]].some(([a,b])=>BG.has(Math.floor((x+a)/40)+','+Math.floor((z+b)/40))))break;if(!inBld(x,z)&&!meydan(x,z)&&!pos.some(p=>Math.hypot(p[0]-x,p[1]-z)<16)){pos.push([x,z,at(s).h,o,top(x,z,at(s).y)]);break}}
  if(bhfVar)for(const[x,z,y]of BHF.lamba)pos.push([x,z,0,0,H(x,z)+KERB,y]);
  const pole=new T.InstancedMesh(new T.CylinderGeometry(.05,.08,5.4,6),new T.MeshStandardMaterial({color:'#3a4046'}),pos.length),head=new T.InstancedMesh(new T.SphereGeometry(.2,8,6),lampHead,pos.length);
  const gt=tex(128,128,(g)=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,214,150,1)');q.addColorStop(.25,'rgba(255,190,110,.35)');q.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=q;g.fillRect(0,0,128,128)},false);
  const pool=new T.InstancedMesh(new T.PlaneGeometry(13,13).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:gt,transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-12,polygonOffsetUnits:-24}),pos.length),m=new T.Matrix4,up=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1);
  pos.forEach(([x,z,h,o,y,b],i)=>{pole.setMatrixAt(i,b==null?m.makeTranslation(x,y+2.7,z):m.makeScale(0,0,0));head.setMatrixAt(i,b==null?m.makeTranslation(x,y+5.4,z):m);if(b!==0)pts.push(x,y+(b||5.4),z);const px=x+Math.cos(h)*Math.sign(o)*2,pz=z-Math.sin(h)*Math.sign(o)*2,n=new T.Vector3(H(px-3,pz)-H(px+3,pz),6,H(px,pz-3)-H(px,pz+3)).normalize();pool.setMatrixAt(i,m.compose(new T.Vector3(px,top(px,pz,y)+(b==null?.24:.3),pz),new T.Quaternion().setFromUnitVectors(up,n),one))});
  const pg=new T.BufferGeometry;pg.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  lampFx.add(pool,new T.Points(pg,new T.PointsMaterial({map:gt,size:3.4,transparent:true,blending:T.AdditiveBlending,depthWrite:false})));noAO.push(lampFx);scene.add(pole,head)}

// ---------- insanlar
const KN=Object.keys(MD.insan).filter(k=>k.endsWith('d')).length,insM=modelM(T,snowU,{kar:0});let kSon=-1;
const person=(poz='d')=>{let k=rnd()*(KN-1)|0;if(k>=kSon&&kSon>=0)k++;kSon=k;const p=mesh(MD.insan[k+poz],insM);p.userData.k=k;p.userData.yol=rnd()*2;return p}; // art arda aynı kişi gelmez
const yuru=(p,s)=>{const u=p.userData;u.yol+=s;p.geometry=MD.insan[u.k+'y'+(u.yol/1.5*8&7)]};

// ---------- arabalar: dört model; uzakta sade (0), kameraya yakında ayrıntılı (1) hali çizilir
const prof=(pts,w,c)=>[new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth:w-.1,bevelSize:.05,bevelThickness:.05,bevelSegments:1}).translate(0,0,-(w-.1)/2).rotateY(-Math.PI/2),c,M4()];
const TUR=['hb','ko','su','va'],paint=['#e9eaea','#dfe1e2','#c3c7ca','#8d9296','#4b4f54','#1d1f22','#1d1f22','#8b1f24','#27466e','#3f5f86','#5c6b58','#c9b48e'].map(col),carP=modelM(T,snowU,{yakin:-1,envMapIntensity:1.25}),carU=modelM(T,snowU,{yakin:-1,isik:1,envMapIntensity:1.25}),carM=modelM(T,snowU,{yakin:1,isik:1,envMapIntensity:1.25});
const carY=(o,x,z,h,el=H(x,z))=>{const s=Math.sin(h)*1.3,c=Math.cos(h)*1.3,a=top(x+s,z+c,el),b=top(x-s,z-c,el);o.position.set(x,(a+b)/2+.15,z);o.rotation.set(-Math.atan2(a-b,2.6),h,0,'YXZ');o.scale.setScalar(1);o.updateMatrix()};
const parked=[];{const p=of('park')[0].p,t=new Map,o=new T.Object3D;for(let i=0;i<p.length;i+=3){const c={x:p[i],z:p[i+1],h:p[i+2]},q=Math.sin(c.h),e=Math.cos(c.h);if(ada(c.x,c.z,1)||[-.9,.9].some(a=>[-2.1,0,2.1].some(b=>dr(c.x+e*a+q*b,c.z-q*a+e*b)<2.4)))continue; // 12 m'lik otobüsün virajda süpürdüğü yer
  const r=rnd();c.m=r<.38?0:r<.66?1:r<.9?2:3;c.c=paint[c.m==3&&rnd()<.6?0:rnd()*paint.length|0];parked.push(c);const k=tile(c.x,c.z)+','+c.m;(t.get(k)||t.set(k,[]).get(k)).push(c)}
  for(const[k,v]of t){const m=new T.InstancedMesh(MD.araba[TUR[k.split(',')[2]]+0],carP,v.length);v.forEach((c,i)=>{carY(o,c.x,c.z,c.h);const u=lift(c.x,c.z);if(u){o.position.y+=u;o.updateMatrix()}m.setMatrixAt(i,c.mat=o.matrix.clone());m.setColorAt(i,c.c)});m.castShadow=m.receiveShadow=true;scene.add(vis(m,360,v[0].x,v[0].z))}}

// ---------- sokak mobilyası ve çitler (OSM'deki gerçek yerler); yerel +z yola bakar
{const cy=(r,h,x=0,y=0,z=0,n=10)=>[new T.CylinderGeometry(r,r,h,n),0,M4(x,y,z)],as=(g,c)=>[g[0],c,g[2]],WD='#7a5a3c',MT='#5b6268',GR='#0d7a3e',YE='#ffd21f';
  const MO={bench:merge([[box(1.7,.06,.42),WD,M4(0,.46,0)],[box(1.7,.36,.05),WD,M4(0,.74,-.2,-.2)],[box(.06,.46,.4),MT,M4(-.7,.23)],[box(.06,.46,.4),MT,M4(.7,.23)]]),
    bin:merge([as(cy(.03,1.1,0,.55),MT),as(cy(.19,.5,0,.8),'#3d4a44')]),post:merge([[box(.42,.62,.34),YE,M4(0,1.15)],[box(.1,.85,.1),MT,M4(0,.42)],[box(.3,.05,.02),'#222',M4(0,1.32,.18)]]),
    fount:merge([as(cy(1.5,.55,0,.27,0,20),'#a59c8c'),as(cy(1.32,.04,0,.55,0,20),'#4f7680'),as(cy(.25,1.5,0,.75),'#a59c8c')]),boll:merge([as(cy(.06,.95,0,.47),'#3b4146'),as(cy(.063,.08,0,.8),'#e8e8e8')]),
    col:merge([as(cy(.6,2.9,0,1.45,0,18),'#d9d2c0'),as(cy(.72,.16,0,2.95,0,18),'#3c5c46'),[box(.7,1.0,.06),'#b23a48',M4(0,1.7,.58)],[box(.06,.9,.6),'#2f5d8a',M4(.58,1.6,0)]]),
    stop:merge([as(cy(.04,2.6,0,1.3),MT),[new T.CylinderGeometry(.27,.27,.04,20),YE,M4(0,2.5,0,Math.PI/2)],[new T.TorusGeometry(.27,.03,6,20),GR,M4(0,2.5,.01)],[box(.05,.3,.05),GR,M4(-.08,2.5,.02)],[box(.05,.3,.05),GR,M4(.08,2.5,.02)],[box(.16,.05,.05),GR,M4(0,2.5,.02)],[box(.4,.5,.04),'#f2f2ee',M4(0,1.5,.04)]])};
  const shelter=merge([[box(3.8,2.2,.06),'#9fb4bd',M4(0,1.15,-.75)],[box(4.2,.1,1.6),'#3b444c',M4(0,2.35,-.1)],[box(2.8,.08,.4),WD,M4(0,.5,-.5)],[box(.07,2.3,.07),'#3b444c',M4(-1.9,1.15,.5)],[box(.07,2.3,.07),'#3b444c',M4(1.9,1.15,.5)]]);
  const place1=(g,list,D)=>{const t=new Map,o=new T.Object3D;for(const q of list){const k=tile(q[0],q[1]);(t.get(k)||t.set(k,[]).get(k)).push(q)}for(const v of t.values()){const m=new T.InstancedMesh(g,VM,v.length);v.forEach(([x,z,h],i)=>{o.position.set(x,top(x,z,H(x,z)+1)+.1+lift(x,z),z);o.rotation.y=h;o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.castShadow=m.receiveShadow=true;scene.add(vis(m,D,v[0][0],v[0][1]))}};
  for(const o of of('o')){if(o.k=='lamp')continue;const l=[];for(let i=0;i<o.p.length;i+=3)if(!ada(o.p[i],o.p[i+1],1.5))l.push(o.p.slice(i,i+3));if(!l.length)continue;if(o.k=='stopS'){place1(shelter,l,500);place1(MO.stop,l.map(([x,z,h])=>[x+Math.cos(h)*2.6+Math.sin(h)*.5,z-Math.sin(h)*2.6+Math.cos(h)*.5,h]),500)}else place1(MO[o.k],l,o.k=='col'||o.k=='fount'?700:350)}
  // Leitpfosten: yerleşim dışında güzergâhın iki yanında 50 m'de bir
  {const l=[],sg=[];for(const m of of('r'))if(m.k!=2){const p=pair(m.p);for(let i=1;i<p.length;i++)sg.push([p[i-1],p[i],m.w/2+.1])}
    const onRoad=(x,z)=>sg.some(([a,b,w])=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z)<w});
    for(let s=25;s<N;s+=50)if(limit(s)>50&&!R[s].dk)for(const o of[Math.max(2.6,offAt(s)+.9),-2.6-2*offAt(s)-(offAt(s)?1.2:0)]){const[x,z]=side(s,o);if(!inBld(x,z)&&!deckYs(x,z,1).length&&!onRoad(x,z))l.push([x,z,R[s].h+Math.PI])}
    place1(merge([[box(.12,1.05,.1),'#f4f4f0',M4(0,.52)],[box(.125,.2,.105),'#16181a',M4(0,.86)],[box(.05,.14,.12),'#e8eef2',M4(0,.86)]]),l,350)}
  const fe=new Geo,he=new Geo,wa=new Geo,FC=col('#59636a'),HC=col('#3f5a2c'),WC=col('#a89f90'),up=(p,y)=>[p[0],p[1]+y,p[2]];
  for(const o of of('bar')){const q=pair(o.p),pts=[];for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.5));for(let k=i>1?1:0;k<=n;k++){const x=lerp(a[0],b[0],k/n),z=lerp(a[1],b[1],k/n);pts.push([x,H(x,z),z])}}
    pts.forEach((a,i)=>{const b=pts[i+1];if(o.k==0){fe.bar(a,[a[0]+.05,a[1],a[2]],.05,o.h,FC);if(b)for(const y of[.15,.5,.85])fe.bar(up(a,o.h*y),up(b,o.h*y),.03,.05,FC)}else if(b)(o.k==1?he:wa).bar(up(a,-.4),up(b,-.4),o.k==1?.8:.35,o.h+.4,o.k==1?HC:WC,o.k==1?HC.clone().lerp(SNOW,.6):WC)})}
  fe.mesh(VM,280);he.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:1,normalMap:PH.grass.n,normalScale:new T.Vector2(2,2)}),600);wa.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:1,map:PH.stone.d,normalMap:PH.stone.n}),600)}

// ---------- duraklar
const label=(w,h,f)=>new T.MeshStandardMaterial({map:tex(w,h,f,false),roughness:.6});
for(const[k,s]of stops.entries()){const q=at(s.s),g=new T.Group,[x,z]=side(s.s+1,3);g.position.set(x,top(x,z,q.y)+.24,z);g.rotation.y=q.h;
  g.add(mesh(merge([[new T.CylinderGeometry(.04,.04,2.6,8),'#6b7278',M4(0,1.3)]])));
  const face=label(256,320,(c)=>{c.fillStyle='#0d7a3e';c.fillRect(0,0,256,320);c.fillStyle='#ffd21f';c.beginPath();c.arc(128,112,96,0,7);c.fill();c.fillStyle='#0d7a3e';c.font='bold 150px Arial';c.textAlign='center';c.fillText('H',128,165);c.fillStyle='#fff';c.fillRect(0,224,256,96);c.fillStyle='#111';let f=34;do c.font=`bold ${f--}px Arial`;while(c.measureText(s.n).width>240);c.fillText(s.n,128,264);c.font='bold 30px Arial';c.fillText(line.ref+(s.lr?'   Steig '+s.lr:''),128,304)});
  const sign=mesh(box(.62,.78,.05),[VM,VM,VM,VM,face,face].map(m=>m===VM?new T.MeshStandardMaterial({color:'#0d7a3e'}):m));sign.position.set(0,2.5,0);g.add(sign);
  if(s.rt){const d=new T.MeshBasicMaterial({map:tex(256,96,c=>{c.fillStyle='#0b0b0b';c.fillRect(0,0,256,96);c.fillStyle='#ffb52b';c.font='bold 26px Arial';c.fillText(`${line.ref}  ${stops.at(-1).n}`,10,36,190);c.fillText('jetzt',196,36,56);c.fillText('7  Hauptbahnhof',10,76,180);c.fillText('6 min',196,76,56)},false),toneMapped:false}),b=mesh(box(1.05,.42,.12),[VM,VM,VM,VM,d,d].map(m=>m===VM?new T.MeshStandardMaterial({color:'#20262b'}):m));b.position.set(-.75,2.65,0);g.add(b)}
  const[sx,sz]=side(s.s-5,5);if(s.sh&&!ada(sx,sz)&&!inBld(sx,sz)&&!inBld(...side(s.s-7,5.6))&&!inBld(...side(s.s-3,5.6))){const sh=mesh(merge([[box(.08,2.3,4),'#9fb4bd',M4(-.6,1.15)],[box(1.5,.1,4.4),'#3b444c',M4(0,2.35)],[box(.4,.08,3),'#7a5a3c',M4(-.3,.5)]]));sh.position.set(sx,top(sx,sz,q.y)+.2,sz);sh.rotation.y=at(s.s-5).h;scene.add(sh)}
  if(!ada(x,z,1))scene.add(g);s.wait=[];if(k<stops.length-1)for(let i=0,n=2+rnd()*5|0;i<n;i++){const p=person();const[a,b]=side(s.s-1-i*.9-rnd()*.4,3.1+rnd()*.9);p.position.set(a,top(a,b,q.y)+.25,b);p.rotation.y=q.h+Math.PI/2+rnd()-.5;p.userData.home=p.position.clone();scene.add(p);s.wait.push(p)}s.all=[...s.wait]}

// ---------- otobüs (yerel +z ileri, sağ taraf -x, başlangıç noktası arka dingil)
const WB=OTO.WB,bus=new T.Group;scene.add(bus);
const led=new T.MeshStandardMaterial({color:'#fff8e8',emissive:'#fff0d0',emissiveIntensity:.2}),head=new T.MeshStandardMaterial({color:'#fff',emissive:'#fff6e0',emissiveIntensity:0}),tail=new T.MeshStandardMaterial({color:'#8a1015',emissive:'#ff1a10',emissiveIntensity:.15});
const doorsM=[],wheels=[],seats=[],{sw,dashC,dashT,driver}=otobusKur({T,bus,merge,mesh,box,M4,prof,person,noAO,seats,doorsM,wheels,rnd,hat:line.ref,son:stops.at(-1).n,led,head,tail}),ayna=aynaKur({T,bus,mesh,box,mobile});
const spot=new T.SpotLight('#fff1d6',0,70,.55,.6,1.3);spot.position.set(0,1,8.85);spot.target.position.set(0,-.6,25);bus.add(spot,spot.target);

// ---------- Bahnhof durağı ve bekleyen otobüsler (durak.js)
let durak=null;const bekleyen=bhfVar?bekleyenYer(dr,mobile?1:2):[];
if(bhfVar){durak=bahnhofDurak({T,scene,Geo,Strip,mesh,tex,rmat,vis,col,H,person,rnd,KERB,lampHead,noAO,mobile,stops,side,SNOW});
  for(const[hat,son,x,z,h]of bekleyen){const b=new T.Group,koltuk=[],teker=[];otobusKur({T,bus:b,merge,mesh,box,M4,prof,person,noAO,seats:koltuk,doorsM:[],wheels:teker,rnd,hat,son,led,head,tail});for(const k of koltuk)b.remove(k.p);b.position.set(x,H(x,z)+.17,z);b.rotation.y=h;scene.add(vis(b,330,x,z))}}

// ---------- takip okları: güzergâh boyunca sonraki durağa akar, durma çizgisi ve durak işareti
const guide=new T.Group,NA=16,arrowM=new T.MeshBasicMaterial({color:'#18b4ff',transparent:true,opacity:.85,depthWrite:false,side:T.DoubleSide,fog:false,polygonOffset:true,polygonOffsetFactor:-14,polygonOffsetUnits:-28});
const arrows=(()=>{const h=new T.Shape([[-.9,-.7],[0,.35],[.9,-.7],[.9,-.05],[0,1],[-.9,-.05]].map(p=>new T.Vector2(...p)));const m=new T.InstancedMesh(new T.ShapeGeometry(h).rotateX(Math.PI/2),arrowM,NA);m.frustumCulled=false;return m})();
const halt=new T.Mesh(new T.PlaneGeometry(3.4,.6).rotateX(-Math.PI/2),arrowM.clone());
const pin=new T.Sprite(new T.SpriteMaterial({map:tex(128,176,g=>{g.fillStyle='#18b4ff';g.beginPath();g.arc(64,64,60,0,7);g.fill();g.beginPath();g.moveTo(28,108);g.lineTo(64,174);g.lineTo(100,108);g.fill();g.fillStyle='#fff';g.font='bold 88px Arial';g.textAlign='center';g.fillText('H',64,95)},false),depthTest:false,transparent:true,fog:false}));
halt.material.depthTest=false;halt.renderOrder=1;guide.add(arrows,halt,pin);noAO.push(guide);scene.add(guide);
const lay=(()=>{const n=new T.Vector3,q=new T.Quaternion,y=new T.Vector3(0,1,0);return(o,s)=>{const i=Math.floor(s),a=at(i),b=at(i+1),x=lerp(a.x,b.x,s-i),z=lerp(a.z,b.z,s-i);const y0=top(x,z,a.y);o.position.set(x,y0+.27,z);n.set(top(x-1,z,y0)-top(x+1,z,y0),2,top(x,z-1,y0)-top(x,z+1,y0)).normalize();o.quaternion.setFromUnitVectors(y,n).multiply(q.setFromAxisAngle(y,a.h))}})();
const dummy=new T.Object3D;
function guideTo(st,s,t,ok){const left=st.s-s;guide.visible=S.on&&!S.open&&!S.free&&!gos.on;if(!guide.visible)return;
  // oklar yola sabit aralıkla dizilir ve ileri doğru akar
  const gap=7,flow=(t*5)%gap,first=Math.ceil((s+5)/gap)*gap;for(let i=0;i<NA;i++){const p=first+i*gap+flow-gap,vis=p>s+4&&p<st.s-1;lay(dummy,p);dummy.scale.set(vis?1:0,1,vis?2.6:0);dummy.updateMatrix();arrows.setMatrixAt(i,dummy.matrix)}arrows.instanceMatrix.needsUpdate=true;
  lay(halt,st.s+1.4);halt.material.color.set(ok?'#2fe06a':'#18b4ff');const[x,z]=side(st.s+1,3),d=Math.hypot(x-cam.position.x,z-cam.position.z),k=clamp(d*.045,1.1,16);pin.position.set(x,top(x,z,at(st.s).y)+4+k*.7,z);pin.scale.set(k,k*1.375,1);pin.material.opacity=camMode==2?0:.92}

// ---------- hava, saat, ışık
const HD={},HP={};
await busy('Gökyüzü açılıyor');
const loadHD=k=>HP[k]??=(async()=>{const d=new T.RGBELoader().parse(await get(`assets/hdr/${k}.hdr`,'arrayBuffer')),t=new T.DataTexture(d.data,d.width,d.height,T.RGBAFormat,d.type);t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.flipY=true;t.needsUpdate=true;
  // güneş yönünü en parlak pikselden bul: gölge gökyüzüyle aynı yönden gelsin
  const w=d.width,h=d.height,f=T.DataUtils.fromHalfFloat;let best=-1,bi=0;const hz=[0,0,0];let hn=0;for(let i=0;i<w*h;i++){const l=f(d.data[i*4])+f(d.data[i*4+1])+f(d.data[i*4+2]);if(l>best){best=l;bi=i}const y=i/w|0;if(y>h*.44&&y<h*.49){hz[0]+=f(d.data[i*4]);hz[1]+=f(d.data[i*4+1]);hz[2]+=f(d.data[i*4+2]);hn++}}
  const ph=((bi%w+.5)/w-.5)*2*Math.PI,el=(.5-((bi/w|0)+.5)/h)*Math.PI,e2=Math.max(el,.3);
  HD[k]={t,env:pmrem.fromEquirectangular(t).texture,gun:new T.Vector3(Math.cos(ph)*Math.cos(el),Math.sin(el),Math.sin(ph)*Math.cos(el)).multiplyScalar(200),sun:new T.Vector3(Math.cos(ph)*Math.cos(e2),Math.sin(e2),Math.sin(ph)*Math.cos(e2)).multiplyScalar(200),hz:new T.Color(hz[0]/hn,hz[1]/hn,hz[2]/hn)}})().catch(e=>{HP[k]=null;throw e});
await loadHD('day'); // diğerleri başlangıç ekranında arkadan açılır
// ad, gök üst, gök alt, güneş gücü, ortam gücü, güneş rengi, HDRI, gece payı, HDRI parlaklığı, bloom
const TIMES=[['Gündüz','#4f8fcb','#cfe0ea',3.2,1.15,'#fff0d2','day',0,.9,.08],['Akşam','#2c3f73','#e79a6a',2.6,.4,'#ff9a55','dusk',.7,.42,.16],['Gece','#050a1c','#17233f',.3,.3,'#9db4e8','night',1,.12,.35]];
const WX=[['Açık',700,2300],['Yağmur',90,950],['Kar',50,520],['Sis',12,170]];
// AO + bloom + ton eşleme. Kalite: 2 hepsi, 1 AO yok, 0 düz çizim
const comp=new T.EffectComposer(ren,new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(1,1)})),ao=new T.GTAOPass(scene,cam,1,1),bloom=new T.UnrealBloomPass(new T.Vector2(1,1),.1,.5,1);
ao.updateGtaoMaterial({radius:1.6,distanceExponent:1.4,thickness:1.2,scale:1.25,samples:12});ao.normalMaterial.side=T.DoubleSide;ao.blendIntensity=.9;
{const f=ao.overrideVisibility,g=ao.restoreVisibility;let bg; // gökyüzü kutusu normal/derinlik geçişinde ekranı kapatmasın
  ao.overrideVisibility=function(){f.call(this);bg=scene.background;scene.background=null;for(const o of [...noAO,sky])o.visible=false};ao.restoreVisibility=function(){g.call(this);scene.background=bg}}
comp.addPass(new T.RenderPass(scene,cam));comp.addPass(ao);const atm=atmosferGecisi(T,cam,ao);comp.addPass(atm);comp.addPass(bloom);const son=new T.OutputPass,renk=renkKur(T,son);comp.addPass(son);const su=suKur(T,scene,noAO,mobile),yaprak=yaprakKur(T,scene,noAO,AG.L,H),gos=gosteriKur({T,scene,noAO,H,mobile});
// AO derinliği ana çizimden alır, sahne ikinci kez çizilmez (kare başına ~400 çağrı); atmosfer.js de aynı derinliği okur
{comp.renderTarget2.depthTexture=new T.DepthTexture(1,1); /* kopya hedef aynı dokuyu paylaşmasın */ao.normalRenderTarget.dispose();ao.setGBuffer(comp.renderTarget1.depthTexture);ao.normalRenderTarget={depthTexture:null,setSize(){},dispose(){}};const f=ao.render;ao.render=function(r,w,b,...a){const d=b.depthTexture;this.normalRenderTarget.depthTexture=this.depthTexture=d;this.gtaoMaterial.uniforms.tDepth.value=this.pdMaterial.uniforms.tDepth.value=d;f.call(this,r,w,b,...a)}}
let quality=mobile?0:2;ren.shadowMap.autoUpdate=false;{const f=ao.setSize;ao.setSize=(w,h)=>f.call(ao,w>>1,h>>1)} // AO yarım çözünürlükte
const draw=()=>{ayna.ciz(ren,scene,camMode==1&&S.on&&!gos.on,sky);ren.shadowMap.needsUpdate=true;if(quality){ao.enabled=quality==2&&!gos.on;atm.enabled=ao.enabled&&(ISLAK.value>0||atm.guc>0);comp.render()}else ren.render(scene,cam)};
let ti=0,wi=0;const sunD=new T.Vector3;
const NP=1400,fp=new Float32Array(NP*6),fall=Array.from({length:NP},()=>[rnd()*50,rnd()*24,rnd()*50]);
const rainG=new T.BufferGeometry;rainG.setAttribute('position',new T.BufferAttribute(fp,3));const rain=new T.LineSegments(rainG,new T.LineBasicMaterial({depthWrite:false,color:'#b9cbe0',transparent:true,opacity:.38}));rain.frustumCulled=false;scene.add(rain);
const snowG=new T.BufferGeometry;snowG.setAttribute('position',new T.BufferAttribute(new Float32Array(NP*3),3));const snow=new T.Points(snowG,new T.PointsMaterial({depthWrite:false,transparent:true,color:'#fff',size:.09}));snow.frustumCulled=false;scene.add(snow);
function mood(){const k=TIMES[ti][6];if(!HD[k]){toast('Gökyüzü yükleniyor');loadHD(k).then(mood,()=>{if(TIMES[ti][6]==k){toast('Gökyüzü yüklenemedi, gündüze dönüldü');ti=0;mood()}});return}
  const[n,a,b,si,hi,sc,hk,nt,hb,bl]=TIMES[ti],hd=HD[hk],[wn,f0,f1]=WX[wi],top=col(a),bot=col(b),grey=col(ti==2?'#141c2c':ti==1?'#7d7684':wi==1?'#8b98a3':'#c3ccd2');
  if(wi){top.lerp(grey,.75);bot.lerp(grey,.8)}skyM.uniforms.a.value.copy(top);skyM.uniforms.b.value.copy(bot);const clear=!wi;sky.visible=!clear;scene.background=clear?hd.t:null;scene.backgroundIntensity=hb;scene.fog.color.copy(bot);if(clear)scene.fog.color.copy(hd.hz).multiplyScalar(hb);scene.fog.near=f0;scene.fog.far=f1;
  sun.color.set(sc);sun.intensity=si*(wi?.35:1);sunD.copy(hd.sun);hemi.color.copy(top).lerp(col('#fff'),wi?.45:ti?.25:.8);hemi.groundColor.set(ti==2?'#10141f':'#6b655a');hemi.intensity=hi*(wi?2.6:1);bloom.strength=bl;
  ISLAK.value=[.3,1,0,.55][wi];atm.U.rainK.value=wi==1?1:0;atm.gun=hd.gun;atm.guc=clear?[.55,1.1,0][ti]:0;atm.U.sc.value.set(sc);
  if(clear){scene.environment=hd.env;scene.environmentIntensity=[.6,.38,.1][ti]}else{envRT?.dispose();envRT=pmrem.fromScene(skyScene);scene.environment=envRT.texture;scene.environmentIntensity=.6}
  CE.U.lampK.value=nt*.9;CE.U.dayK.value=[.13,.05,.004][ti];lampHead.emissiveIntensity=nt*3;lampFx.visible=nt>0;const lights=nt>0||wi>0;farlar=lights?1:0;MODEL_GECE.value=nt;DK.gece(nt);durak?.gece(nt);spot.intensity=nt?260:0;head.emissiveIntensity=lights?3:.4;led.emissiveIntensity=nt?1.6:.3;
  for(const m of wet){m.roughness=wi==1?.22:.95;m.color.copy(m.userData.c);if(wi==1)m.color.multiplyScalar(.55);if(wi==2)m.color.copy(m.userData.s)}
  snowU.value=wi==2?.8:0;
  for(const s of snowy){if(s.isInstancedMesh){s.instanceColor.array.set(wi==2?s.userData.s:s.userData.c);s.instanceColor.needsUpdate=true}else s[0].setAttribute('color',s[wi==2?2:1])}
  rain.visible=wi==1;snow.visible=wi==2;$('time').firstChild.textContent=n;$('wx').firstChild.textContent=wn}
const efekt=dt=>{renk(ti,wi,dt);AG.U.t.value=(AG.U.t.value+dt)%6283;yaya(dt,cam.position);yaprak(dt,!wi&&ti<2,cam.position);const sh=Math.sin(S.h),ch=Math.cos(S.h);
  su(dt,wi==1,wi!=1?[]:[...wheels.map(({userData:w})=>({x:S.x+ch*w.x+sh*w.z,y:S.y+.0,z:S.z-sh*w.x+ch*w.z,h:S.h,v:Math.abs(S.v),b:1.6})),...cars.filter(c=>c.on&&Math.hypot(c.x-S.x,c.z-S.z)<60).flatMap(c=>[-.75,.75].map(k=>({x:c.x+Math.cos(c.h)*k-Math.sin(c.h)*1.3,y:c.el+.12,z:c.z-Math.sin(c.h)*k-Math.cos(c.h)*1.3,h:c.h,v:c.v,b:.6})))],suR.copy(scene.fog.color).multiplyScalar(ti==2?1.6:1.05))},suR=new T.Color;
function weather(dt){if(wi!=1&&wi!=2)return;const r=wi==1,o=cam.position,a=(r?rainG:snowG).attributes.position,w=(v,m)=>((v%m)+m)%m;
  fall.forEach((p,i)=>{p[1]=w(p[1]-dt*(r?17:1.6),24);if(!r)p[0]+=Math.sin(p[1]*2+i)*dt*.5;const x=o.x+w(p[0]-o.x,50)-25,z=o.z+w(p[2]-o.z,50)-25,y=o.y-10+p[1];if(r){a.setXYZ(i*2,x,y,z);a.setXYZ(i*2+1,x+.03,y+.55,z)}else a.setXYZ(i,x,y,z)});a.needsUpdate=true}

// ---------- ses
let ac,hornG,SES,rainG2,birdG,dar=0,sound=true;const buf={};
async function audio(){try{ac=new AudioContext;SES=sesKur(ac);
    // korna: iki sesli hava kornası, dosyasız üretilir
    {const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=1700;hornG=ac.createGain();hornG.gain.value=0;f.connect(hornG).connect(SES.cikis);for(const h of[311,370]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=h;o.connect(f);o.start()}}
    const lp=(k,cut)=>{const s=ac.createBufferSource(),g=ac.createGain(),b=buf[k];s.buffer=b;s.loop=true;s.loopStart=cut;s.loopEnd=b.duration-cut;g.gain.value=0;s.connect(g).connect(ac.destination);s.start(0,cut);return[s,g]};
    await Promise.all(['door','rain','birds'].map(async k=>{buf[k]=await ac.decodeAudioData(await get(`assets/snd/${k}.mp3`,'arrayBuffer'))}));
    [,rainG2]=lp('rain',.06);[,birdG]=lp('birds',.06)}catch(e){console.warn('ses açılamadı',e);ac=SES=null}}
// müzik: dosya ilk açılışta iner; dışarıda ve anonsta kısılır, ses kapalıyken ve gösteride durur
// yerelde muzik.mp3 varsa o çalar; sitede şarkı dosyası yok, Zakkum'un resmî YouTube videosu çalar (pencere YouTube kuralı gereği en az 200x200 ve görünür)
const ytMuzik=()=>{const f=document.createElement('iframe'),K='https://www.youtube-nocookie.com',V='SM-7e9uEF3Y';let hazir=false,ses=0,son=-1;const em=(func,...args)=>{if(hazir)f.contentWindow?.postMessage(JSON.stringify({event:'command',func,args}),K)};
  const m={paused:true,play(){m.paused=false;f.hidden=false;em('playVideo');return Promise.resolve()},pause(){m.paused=true;f.hidden=true;em('pauseVideo')},get volume(){return ses},set volume(v){ses=v;const n=Math.round(v*100);if(hazir&&n!=son)em('setVolume',son=n)}};
  f.id='yt';f.title='Müzik: Zakkum, Ahtapotlar';f.allow='autoplay; encrypted-media';f.referrerPolicy='strict-origin-when-cross-origin';f.src=`${K}/embed/${V}?enablejsapi=1&playsinline=1&loop=1&playlist=${V}&origin=${encodeURIComponent(location.origin)}`;f.hidden=true;
  f.onload=()=>f.contentWindow.postMessage(JSON.stringify({event:'listening',id:'yt'}),K);
  addEventListener('message',e=>{if(e.source!=f.contentWindow||e.origin!=K)return;let d;try{d=JSON.parse(e.data)}catch{return}if(d.event=='onReady'){hazir=true;em('addEventListener','onError');if(!m.paused)em('playVideo')}else if(d.event=='onError'){muzik=false;ui();toast('Müzik videosu açılamadı')}});
  addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement==f){f.blur();focus()}},300)); // videoya tıklayınca klavye otobüste kalsın
  $('hud').append(f);return m};
let muz=null,muzik=false;const muzikAyar=()=>{if(!muz)return;const cal=muzik&&sound&&S.on&&!gos.on;if(cal==muz.paused){if(cal)muz.play().catch(e=>{if(e.name!='AbortError'){muzik=false;ui();toast('Müzik çalınamadı')}});else muz.pause()}muz.volume+=((camMode==1?.5:.2)*(window.speechSynthesis?.speaking?.3:1)-muz.volume)*.08};
const play=(k,v,from=0,dur,bekle=0,sus=[])=>{if(!ac||!sound||!buf[k])return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[k];const t=ac.currentTime+bekle;g.gain.value=0;g.gain.setTargetAtTime(v,t,.02);if(dur)g.gain.setTargetAtTime(0,t+dur-.3,.08);let c=s;for(const f of sus){const b=ac.createBiquadFilter();b.type='notch';b.frequency.value=f;b.Q.value=5;c=c.connect(b)}c.connect(g).connect(SES.cikis);s.start(t,from,dur)};
// kapı kapanma uyarısı: bip bip bip bip (ton, gerçek bir şehir otobüsü kaydından ölçüldü)
const BIP=4,BIPT=.28,bip=()=>{if(!ac||!sound)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type='triangle';o.frequency.value=2470;g.gain.value=0;for(let i=0;i<BIP;i++){g.gain.setTargetAtTime(.2,t+i*BIPT,.004);g.gain.setTargetAtTime(0,t+i*BIPT+.14,.006)}o.connect(g).connect(SES.cikis);o.start(t);o.stop(t+BIP*BIPT)};
const chime=(...fs)=>{if(ac&&sound)fs.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.22;o.frequency.value=f;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.5)})};
const say=t=>{chime(880,660);try{if(sound){const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';u.rate=.95;speechSynthesis.cancel();speechSynthesis.speak(u)}}catch{}};

// ---------- fizik (Jolt): zemin ve bina duvarları sabit, otobüs 4 tekerlekli süspansiyonlu gövde
await busy('Fizik hazırlanıyor');
const NT=mobile?14:36,J=await Jolt(),MASS=11000,MAXST=.95;
const phys=(()=>{const js=new J.JoltSettings,pf=new J.ObjectLayerPairFilterTable(2),bl=new J.BroadPhaseLayerInterfaceTable(2,2);js.mMaxWorkerThreads=0;js.mMaxBodies=16384;pf.EnableCollision(0,1);bl.MapObjectToBroadPhaseLayer(0,new J.BroadPhaseLayer(0));bl.MapObjectToBroadPhaseLayer(1,new J.BroadPhaseLayer(1));
  js.mObjectLayerPairFilter=pf;js.mBroadPhaseLayerInterface=bl;js.mObjectVsBroadPhaseLayerFilter=new J.ObjectVsBroadPhaseLayerFilterTable(bl,2,pf,2);
  const world=new J.JoltInterface(js),sys=world.GetPhysicsSystem(),bi=sys.GetBodyInterface();J.destroy(js);
  // zemin, duvar, köprü ve park etmiş araçlar 128 m'lik karelerle otobüsün çevresinde kurulur
  // shortcut: kurulan kare silinmez (kare başına ~0,1 MB); harita bütün şehri kapsarsa uzaktakileri kaldır
  const KA=16,KM=KA*C,kn=(x,z)=>Math.floor((x-grid.x)/KM)+','+Math.floor((z-grid.z)/KM),kur=new Map,ek=new Map,id=new J.Quat(0,0,0,1),P3=(i,j)=>[grid.x+i*C,G[j*NX+i]+.16,grid.z+j*C],ekle=(x,z,f)=>{const k=kn(x,z);(ek.get(k)||ek.set(k,[]).get(k)).push(f)};
  for(const d of decks)for(let i=1;i<d.q.length;i++){const a=d.q[i-1],b=d.q[i];ekle((a[0]+b[0])/2,(a[1]+b[1])/2,tri=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*d.s/2,nz=(b[0]-a[0])/l*d.s/2,P=(p,s)=>[p[0]+nx*s,p[2]+.16,p[1]+nz*s],A=P(a,1),B=P(b,1),D=P(b,-1),E=P(a,-1);tri.push([A,B,D],[A,D,E],[A,D,B],[A,E,D])})}
  for(const o of of('rl'))for(let i=0;i+5<o.p.length;i+=3){const[x,z,y,u,w,v]=o.p.slice(i,i+6);if(Math.min(dr(x,z),dr(u,w))<1.75)continue;ekle((x+u)/2,(z+w)/2,tri=>{const A=[x,y,z],B=[u,v,w],D=[u,v+2.6,w],E=[x,y+2.6,z];tri.push([A,B,D],[A,D,E],[A,D,B],[A,E,D])})}
  // bekleyen otobüsler: dört duvarlı kutu
  for(const[,,x,z,h]of bekleyen)ekle(x,z,tri=>{const s=Math.sin(h),c=Math.cos(h),y=H(x,z),K=[[-1.27,OTO.arka],[1.27,OTO.arka],[1.27,OTO.on],[-1.27,OTO.on]].map(([a,l])=>[x+s*l+c*a,z+c*l-s*a]);K.forEach((p,i)=>{const q=K[(i+1)%4],A=[p[0],y,p[1]],B=[q[0],y,q[1]],D=[q[0],y+3.2,q[1]],E=[p[0],y+3.2,p[1]];tri.push([A,B,D],[A,D,E],[A,D,B],[A,E,D])})});
  const kare=function*(a,b){const k=a+','+b,tri=[];
    for(let j=Math.max(0,b*KA);j<Math.min(NZ-1,b*KA+KA);j++)for(let i=Math.max(0,a*KA);i<Math.min(NX-1,a*KA+KA);i++)tri.push([P3(i,j),P3(i,j+1),P3(i+1,j)],[P3(i+1,j),P3(i,j+1),P3(i+1,j+1)]);
    // güzergâha 3,2 m'den yakın ya da yolun üstünde kalan duvarlar harita hassasiyeti yüzünden otobüsü kilitlemesin
    const x0=grid.x+a*KM,z0=grid.z+b*KM,B=new Set;for(let i=Math.floor(x0/40);i<=Math.floor((x0+KM)/40);i++)for(let j=Math.floor(z0/40);j<=Math.floor((z0+KM)/40);j++)for(const o of BG.get(i+','+j)||[])B.add(o);
    for(const o of B){yield;o.r.forEach((p,i)=>{const q=o.r[(i+1)%o.r.length],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/2));for(let e=0;e<n;e++){const a=[lerp(p[0],q[0],e/n),lerp(p[1],q[1],e/n)],c=[lerp(p[0],q[0],(e+1)/n),lerp(p[1],q[1],(e+1)/n)],mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;if(kn(mx,mz)!=k||Math.min(dr(...a),dr(...c))<3.2||dr(mx,mz)>9&&RSG.hit(mx,mz,null,.2))continue;const y=H(...a)-1,A=[a[0],y,a[1]],B=[c[0],y,c[1]],D=[c[0],y+7,c[1]],E=[a[0],y+7,a[1]];tri.push([A,B,D],[A,D,E],[A,D,B],[A,E,D])}})}
    for(const f of ek.get(k)||[])f(tri);if(!tri.length)return;
    const tl=new J.TriangleList;tl.resize(tri.length);for(let i=0;i<tri.length;i++){if(i%64==0)yield;const o=tl.at(i);tri[i].forEach((p,k)=>{const v=o.get_mV(k);v.x=p[0];v.y=p[1];v.z=p[2]})}
    yield;const ms=new J.MeshShapeSettings(tl,new J.PhysicsMaterialList),st=new J.BodyCreationSettings(ms.Create().Get(),new J.RVec3(0,0,0),id,J.EMotionType_Static,0);bi.CreateAndAddBody(st,J.EActivation_DontActivate);J.destroy(st);J.destroy(ms);J.destroy(tl);
    for(const c of parked)if(kn(c.x,c.z)==k)box1(c.x,H(c.x,c.z)+.85,c.z,c.h,J.EMotionType_Static)};
  // 30 m içindeki kareler hemen biter, 130 m içindekiler adım başına en çok 2 ms ile hazırlanır
  const zemin=(x,z)=>{const a=Math.floor((x-grid.x)/KM),b=Math.floor((z-grid.z)/KM),t=performance.now(),L=[];for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){const k=i+','+j;if(kur.get(k)===1)continue;const X=grid.x+i*KM,Z=grid.z+j*KM,d=Math.hypot(Math.max(X-x,0,x-X-KM),Math.max(Z-z,0,z-Z-KM));if(d<130)L.push([d,k,i,j])}
    for(const[d,k,i,j]of L.sort((a,b)=>a[0]-b[0])){let g=kur.get(k);if(!g)kur.set(k,g=kare(i,j));while(d<30||performance.now()-t<2)if(g.next().done){kur.set(k,1);break}if(d>=30&&performance.now()-t>=2)return}};
  const cb=new J.BoxShape(new J.Vec3(.88,.62,2.05),.05),box1=(x,y,z,h,t)=>{const q=new J.Quat(0,Math.sin(h/2),0,Math.cos(h/2)),c=new J.BodyCreationSettings(cb,new J.RVec3(x,y,z),q,t,0),b=bi.CreateBody(c);bi.AddBody(b.GetID(),J.EActivation_DontActivate);return b};
  const boxes=Array.from({length:NT},()=>box1(0,-500,0,0,J.EMotionType_Kinematic));
  // gövdenin başlangıç noktası arka dingilin altı; ağırlık merkezi alçak
  const shape=new J.OffsetCenterOfMassShapeSettings(new J.Vec3(0,-1.1,0),new J.RotatedTranslatedShapeSettings(new J.Vec3(0,2,2.66),id,new J.BoxShapeSettings(new J.Vec3(1.2,.95,5.95),.05))).Create().Get();
  const bs=new J.BodyCreationSettings(shape,new J.RVec3(0,300,0),id,J.EMotionType_Dynamic,1);bs.mOverrideMassProperties=J.EOverrideMassProperties_CalculateInertia;bs.mMassPropertiesOverride.mMass=MASS;bs.mFriction=.15;bs.mAllowSleeping=false;bs.mLinearDamping=.01;
  const body=bi.CreateBody(bs);bi.AddBody(body.GetID(),J.EActivation_Activate);
  const vs=new J.VehicleConstraintSettings;vs.mMaxPitchRollAngle=1;vs.mWheels.clear();
  for(const z of[0,WB])for(const x of[-1.08,1.08]){const w=new J.WheelSettingsWV;w.mPosition=new J.Vec3(x,.78,z);w.mSuspensionMinLength=.12;w.mSuspensionMaxLength=.43;w.mSuspensionSpring.mFrequency=1.4;w.mSuspensionSpring.mDamping=.55;w.mRadius=.48;w.mWidth=.28;w.mInertia=8;w.mMaxSteerAngle=z?MAXST:0;w.mMaxBrakeTorque=0;w.mMaxHandBrakeTorque=60000;vs.mWheels.push_back(w)}
  const cs=new J.WheeledVehicleControllerSettings;cs.mEngine.mMaxTorque=0;vs.mController=cs;
  const car=new J.VehicleConstraint(body,vs);car.SetVehicleCollisionTester(new J.VehicleCollisionTesterCastCylinder(1,.05));sys.AddConstraint(car);sys.AddStepListener(new J.VehicleConstraintStepListener(car));
  return{world,bi,body,car,boxes,zemin,ctl:J.castObject(car.GetController(),J.WheeledVehicleController),p:new J.RVec3(0,0,0),q:new J.Quat(0,0,0,1),v:new J.Vec3(0,0,0)}})();
const BQ=new T.Quaternion,FW=new T.Vector3;
function readBody(){const p=phys.body.GetPosition();S.x=p.GetX();S.y=p.GetY();S.z=p.GetZ();const r=phys.body.GetRotation();BQ.set(r.GetX(),r.GetY(),r.GetZ(),r.GetW());FW.set(0,0,1).applyQuaternion(BQ);S.h=Math.atan2(FW.x,FW.z);const v=phys.body.GetLinearVelocity();S.v=v.GetX()*FW.x+v.GetY()*FW.y+v.GetZ()*FW.z}

// ---------- trafik: OSM yol ağında şerit izleyen, birbirine ve otobüse yol veren arabalar
const S={},key={};let camMode=0,look=[0,0],cine=null,movers=[],msgT=0;
const lanes=[],outL=new Map;
{const deg=new Map;for(const e of of('e'))for(const n of[e.a,e.b])deg.set(n,(deg.get(n)||0)+1);let id=0;
  for(const e of of('e')){id++;for(const d of e.o?[1]:[1,-1]){let p=pair(e.p);if(d<0)p.reverse();const[a,b]=d>0?[e.a,e.b]:[e.b,e.a],off=e.o?0:e.w/4;
      p=dense(p).map((c,i,q)=>{const u=q[Math.max(0,i-2)],v=q[Math.min(q.length-1,i+2)],l=Math.hypot(v[0]-u[0],v[1]-u[1])||1;return[c[0]-(v[1]-u[1])/l*off,c[1]+(v[0]-u[0])/l*off]});
      const cut=n=>n>=0&&deg.get(n)>2?Math.min(e.w*.8+1.5,p.length*.35)|0:0;p=p.slice(cut(a),p.length-cut(b));if(p.length<2)continue;
      // güzergâhta otobüsle yan yana sığmayan karşı şerit ve bina içinden geçen şerit kapalı
      let bad=false;for(let i=0;i<p.length&&!bad;i+=3){const[x,z]=p[i];if(inBld(x,z)){bad=true;break}const q=p[Math.min(i+1,p.length-1)],h=i+1<p.length?Math.atan2(q[0]-x,q[1]-z):0;if(i+1<p.length)if(nearR(x,z).some(q=>(q.x-x)**2+(q.z-z)**2<6.6&&Math.cos(q.h-h)<-.4))bad=true}
      if(!bad)lanes.push({p,a,b,id,v:e.v/3.6*.9,q:e.q,d:e.d})}}
  for(let go=true;go;){go=false;const o=new Map;for(const l of lanes)(o.get(l.a)||o.set(l.a,new Set).get(l.a)).add(l.id);for(let i=lanes.length;i--;){const l=lanes[i],q=o.get(l.b);if(l.b>=0&&!(q&&(q.size>1||!q.has(l.id)))){lanes.splice(i,1);go=true}}}
  for(const l of lanes)(outL.get(l.a)||outL.set(l.a,[]).get(l.a)).push(l)}
// trafik ışıkları: kavşak kümesi başına iki evre; tek yönlü kümeler yaya ışığı
const sigs=of('sig').map((o,i)=>({...o,i,st:-1,y:top(o.x,o.z,H(o.x,o.z)+1.2)}));let clk=0;
const sigSt=(o,now=clk)=>{if(o.ped){const t=(now+o.c*7.3)%48;return t<37?2:t<40?3:t<47?0:1}const t=(now+o.c*7.3+(o.f?28:0))%56;return t<22?2:t<25?3:t<55?0:1}; // 0 kırmızı 1 kırmızı-sarı 2 yeşil 3 sarı
const LG=new Map;for(const l of lanes)for(const k of new Set(l.p.map(p=>Math.floor(p[0]/80)+','+Math.floor(p[1]/80))))(LG.get(k)||LG.set(k,[]).get(k)).push(l);
const lanesAt=(x,z,n)=>{const s=new Set;for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const l of LG.get((Math.floor(x/80)+i)+','+(Math.floor(z/80)+j))||[])s.add(l);return[...s]};
const lined=(p,i,o)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];return Math.cos(Math.atan2(b[0]-a[0],b[1]-a[1])-o.h)>.8};
for(const o of sigs){for(const l of lanesAt(o.x,o.z,1)){let b=1e9,bi=0;l.p.forEach((p,i)=>{const d=Math.hypot(p[0]-o.x,p[1]-o.z);if(d<b){b=d;bi=i}});if(b<o.w/2+3&&lined(l.p,bi,o))l.p[Math.max(0,bi-2)][2]=o}
  // güzergâhı kesen ışık: otobüs için durma yeri
  let b=1e9;for(let i=0;i<N;i++){const d=Math.hypot(R[i].x-o.x,R[i].z-o.z);if(d<b&&Math.cos(R[i].h-o.h)>.8){b=d;o.s=i}}if(b>o.w/2+1)o.s=null}
const mySig=sigs.filter(o=>o.s!=null&&!sigs.some(q=>q.i<o.i&&q.s!=null&&q.c==o.c&&q.f==o.f&&Math.abs(q.s-o.s)<15)); // aynı ışığın iki direği bir sayılır
if(sigs.length){const PO=merge([[new T.CylinderGeometry(.06,.07,3.5,8),'#5b6268',M4(0,1.75)],[box(.34,1.0,.24),'#1c2023',M4(0,3.05,-.02)],[box(.5,1.16,.03),'#14171a',M4(0,3.05,.09)]]),pm=new T.InstancedMesh(PO,VM,sigs.length),lm=new T.InstancedMesh(new T.CircleGeometry(.115,14),new T.MeshBasicMaterial({toneMapped:false}),sigs.length*3),o=new T.Object3D,OFF=['#3a0d0b','#3a2c08','#0a2f16'].map(col),ON=['#ff2a1c','#ffb400','#1fe06a'].map(col);
  for(const q of sigs){let u=q.w/2+.7;const c=Math.cos(q.h),s=Math.sin(q.h);while(dr(q.x-c*u,q.z+s*u)<2.1&&u<q.w/2+4)u+=.5;const x=q.x-c*u,z=q.z+s*u,y=top(x,z,q.y);o.position.set(x,y+.1,z);o.rotation.set(0,q.h+Math.PI,0);o.updateMatrix();pm.setMatrixAt(q.i,o.matrix);for(let k=0;k<3;k++){o.position.set(x-s*.12,y+3.47-k*.3,z-c*.12);o.updateMatrix();lm.setMatrixAt(q.i*3+k,o.matrix);lm.setColorAt(q.i*3+k,OFF[k])}}
  pm.castShadow=true;scene.add(pm,lm);var drawSig=()=>{let ch=false;for(const q of sigs){const st=sigSt(q);if(st==q.st)continue;q.st=st;ch=true;const on=[st<2,st==1||st==3,st==2];for(let k=0;k<3;k++)lm.setColorAt(q.i*3+k,on[k]?ON[k]:OFF[k])}if(ch)lm.instanceColor.needsUpdate=true}}
const pickL=a=>{let s=0;for(const l of a)s+=l.q;let r=Math.random()*s;for(const l of a)if((r-=l.q)<=0)return l;return a.at(-1)};
const cars=phys.boxes.map((b,i)=>({b,i,m:i%9==4?3:i%3,c:paint[(i*7+3)%paint.length],q:[],s:0,v:0,on:false,w:0,g:0,x:0,z:0,h:0})),
  // l: 0 sade, 1 ayrıntılı; ayrıntılının gölgesini ve AO derinliğini sade hali verir
  carMs=[0,1].map(l=>TUR.map(k=>{const n=l?48+NT:NT,g=new T.BufferGeometry().copy(MD.araba[k+l]),m=new T.InstancedMesh(g,l?carM:carU,n);g.setAttribute('isik',m.isik=new T.InstancedBufferAttribute(new Float32Array(n*4),4));m.setColorAt(0,paint[0]);m.castShadow=!l;m.receiveShadow=true;m.frustumCulled=false;if(l)noAO.push(m);scene.add(m);return m}));
let yakinP=[],farlar=0;
// en yakın 48 park etmiş araba ayrıntılı çizilir; kalabalık otoparkta yarıçap küçülür
function yakinPark(){const o=cam.position,a=parked.filter(c=>(c.d=Math.hypot(c.x-o.x,c.z-o.z))<46).sort((a,b)=>a.d-b.d);MODEL_YAKIN.value=a.length>48?Math.max(6,Math.min(38,a[48].d-7)):38;yakinP=a.slice(0,48)}
// kaldırımda yürüyenler: haritadaki kaldırımlı sokakların iki yanı ve yaya yolları
const yaya=(()=>{const hat=[];of('r').forEach(o=>{if(o.k!=2&&!o.s||o.k==2&&o.w<1.8)return;const p=dense(pair(o.p));if(p.length<4)return;for(const e of o.k==2?[.4]:[1,-1]){const f=o.k==2?e:e*(o.w/2+.95);hat.push(p.filter((_,i)=>i%2==0).map((c,i,q)=>{const u=q[Math.max(0,i-1)],v=q[Math.min(q.length-1,i+1)],l=Math.hypot(v[0]-u[0],v[1]-u[1])||1;return[c[0]-(v[1]-u[1])/l*f,c[1]+(v[0]-u[0])/l*f]}))}});
  return yayaKur({scene,hatlar:hat,uygun:(x,z)=>!inBld(x,z)&&dr(x,z)>2.7&&(lift(x,z)>0||!RSG.hit(x,z)),yer:(x,z)=>top(x,z,H(x,z))+(lift(x,z)?.25:.09),kisi:person,yuru,mobile,rnd})})();
const extend=c=>{while(c.q.length-c.s<70&&!c.end){const l=c.l,o=l.b<0?[]:(outL.get(l.b)||[]).filter(m=>m.id!=l.id);if(!o.length){c.end=true;return}const n=pickL(o),a=c.q.at(-1),a0=c.q.at(-2)||a,b=n.p[0],b1=n.p[1],d=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(o.length>1||inL.get(l.b).some(m=>m!=l&&m.id!=n.id))c.tn.push([c.q.length,c.q.length+d,null]); // yol ayrımı ya da katılım
    if(d>1.5){const ux=a[0]-a0[0],uz=a[1]-a0[1],vx=b1[0]-b[0],vz=b1[1]-b[1],D=ux*vz-uz*vx;let t=Math.abs(D)<.15?-1:((b[0]-a[0])*vz-(b[1]-a[1])*vx)/D;const k=t>0&&t<d*1.5?[a[0]+ux*t,a[1]+uz*t]:[(a[0]+b[0])/2,(a[1]+b[1])/2],m=Math.ceil(d);for(let i=1;i<m;i++){const f=i/m,g=1-f;c.q.push([g*g*a[0]+2*g*f*k[0]+f*f*b[0],g*g*a[1]+2*g*f*k[1]+f*f*b[1]])}}
    c.vs.push([c.q.length,n.v]);c.q.push(...n.p);c.l=n}};
const inL=new Map;for(const l of lanes)(inL.get(l.b)||inL.set(l.b,[]).get(l.b)).push(l);
// sinyal: 25 m içindeki yol ayrımında yol 35 dereceden çok dönüyorsa; 0 sol, 1 sağ, -1 yok
const signal=c=>{for(const t of c.tn){if(t[0]-c.s>25)break;if(t[2]==null){if(t[1]+19>c.q.length&&!c.end)break; // dönüşün devamı henüz seçilmedi
  const h=i=>{i=clamp(i,0,c.q.length-6);const a=onPath(c,i),b=onPath(c,i+4);return Math.atan2(b[0]-a[0],b[1]-a[1])},w=[[5,8],[12,8],[5,14],[12,14]].map(([f,e])=>{const d=h(t[1]+e)-h(t[0]-f);return Math.atan2(Math.sin(d),Math.cos(d))}).find(w=>Math.abs(w)>.6)||0;t[2]=!w?-1:w>0?0:1}if(t[2]>=0)return t[2]}return -1};
const onPath=(c,s)=>{const i=clamp(Math.floor(s),0,c.q.length-2),a=c.q[i],b=c.q[i+1],f=clamp(s-i,0,1);return[lerp(a[0],b[0],f),lerp(a[1],b[1],f)]};
const seen=(x,z)=>{const dx=x-cam.position.x,dz=z-cam.position.z,d=Math.hypot(dx,dz);cam.getWorldDirection(FW2);return d<130&&(dx*FW2.x+dz*FW2.z)/(d||1)>.35},FW2=new T.Vector3;
const setCar=c=>{const f=onPath(c,c.s),r=onPath(c,c.s-2.6);c.h=c.s>1?Math.atan2(f[0]-r[0],f[1]-r[1]):c.h;c.x=(f[0]+r[0])/2;c.z=(f[1]+r[1])/2;c.x-=Math.cos(c.h)*c.sd;c.z+=Math.sin(c.h)*c.sd;c.el=top(c.x,c.z,c.el)};
function park(c){c.on=false;phys.p.Set(0,-500-c.i*5,0);phys.q.Set(0,0,0,1);phys.bi.SetPositionAndRotation(c.b.GetID(),phys.p,phys.q,J.EActivation_DontActivate);phys.v.Set(0,0,0);phys.bi.SetLinearVelocity(c.b.GetID(),phys.v)}
let nearL=[],nlx=1e9,nlz=0;
function spawn(c,min){if(Math.hypot(S.x-nlx,S.z-nlz)>50){nlx=S.x;nlz=S.z;nearL=lanesAt(S.x,S.z,3).filter(l=>!l.d&&l.p.length>5)}if(!nearL.length)return false;
  for(let k=0;k<14;k++){const l=pickL(nearL),i=3+Math.random()*(l.p.length-4)|0;if(i>=l.p.length-1)continue;const[x,z]=l.p[i],d=Math.hypot(x-S.x,z-S.z);if(d<min||d>260||min>40&&seen(x,z)||cars.some(o=>o.on&&Math.hypot(o.x-x,o.z-z)<11))continue;
    Object.assign(c,{q:l.p.slice(),l,s:i,v:l.v*.6,on:true,end:false,w:0,g:0,y:0,hb:-9,cb:-9,ha:-9,gv:false,sd:0,br:0,tn:[],vs:[[0,l.v]],el:H(x,z)});extend(c);setCar(c);const id=c.b.GetID();phys.p.Set(c.x,c.el+.85,c.z);phys.q.Set(0,Math.sin(c.h/2),0,Math.cos(c.h/2));phys.bi.SetPositionAndRotation(id,phys.p,phys.q,J.EActivation_Activate);return true}return false}
const dummyC=new T.Object3D;
let busT=0;
// otobüsün keskin dönüp girdiği yolda karşı şeridin durma çizgisi geriye çekilir (metre), uzun burnu oraya savrulur; ışık başına bir kez hesaplanır (arabanın gerisindeki yol yetiyorsa)
const geriCizgi=(o,c,j)=>{if(o.gc!=null)return o.gc;const dar=k=>{const i=j-1-k;if(i<1)return false;const[x,z]=onPath(c,i),[u,v]=onPath(c,i-1);let m=4.5,q=-1;for(let n=0;n<N;n++){const d=Math.hypot(R[n].x-x,R[n].z-z);if(d<m){m=d;q=n}}
    return q>15&&Math.cos(R[q].h-Math.atan2(x-u,z-v))<-.8&&Math.cos(R[q].h-R[q-16].h)<.85};let k=0;while(k<12&&dar(k))k++;if(k==12||k<j-1)o.gc=k;return k};
function traffic(dt){clk+=dt;busT=Math.abs(S.v)<.3&&!S.open&&!mySig.some(o=>o.s>S.s&&o.s<S.s+15&&sigSt(o)<2)?busT+dt:0;const sh=Math.sin(S.h),ch=Math.cos(S.h),ag=[];for(const c of cars)if(c.on){const s=Math.sin(c.h)*1.2,k=Math.cos(c.h)*1.2;ag.push([c.x+s,c.z+k,c,1.75,c.el],[c.x-s,c.z-k,c,1.75,c.el])}
  for(const l of[-2.3,.2,2.7,5.2,7.7])ag.push([S.x+sh*l,S.z+ch*l,null,2.15,S.y]);const nb=ag.length;const kalk=key.w&&S.on&&!S.open&&S.d<.05&&S.v<5?.6:0,yol=t=>S.v*t+kalk*t*t; // kalkan otobüsün hızlanması da hesaba katılır
  let py=S.y;if(S.v>1||kalk&&S.v>=0)for(let t=.5;t<3.6;t+=.5){const q=S.off<3&&S.s+3+yol(t)<N?R[Math.floor(S.s+3+yol(t))]:{x:S.x+sh*(8+yol(t)),z:S.z+ch*(8+yol(t)),h:S.h};py=top(q.x,q.z,py);{const don=Math.cos(q.h-S.h)<.8;ag.push([q.x,q.z,null,don?3.7:3,py,q.h,don])}}
  // korna: önümüzdeki 45 m'de duyan sürücü 0,3-1,1 sn sonra 4 sn boyunca tepki verir
  if(key.h&&S.on)for(const c of cars)if(c.on&&clk>c.ha+3&&Math.abs(c.el-S.y)<4){const dx=c.x-S.x,dz=c.z-S.z,f=dx*sh+dz*ch;if(f>5&&f<50&&Math.abs(dx*ch-dz*sh)<8+f*.5)c.ha=clk<c.ha+4?clk-.01:clk+.3+c.i%5*.2}
  for(const c of cars){if(!c.on){if(Math.random()<dt*4)spawn(c,S.on?75:22);continue}
    const db=Math.hypot(c.x-S.x,c.z-S.z);if(db>300||c.end&&c.s>c.q.length-4||c.y&&!seen(c.x,c.z)){c.y=0;park(c);continue}extend(c);c.g-=dt;
    while(c.vs.length>1&&c.vs[1][0]<c.s+40)c.vs.shift();let vt=c.vs[0][1]; // 40 m ilerideki yolun hızı
    // korna duyan: yandan önümüze girecekse durur, değilse hızlanır; ışığa, viraja ve öndeki araca yine uyar
    const hn=clk>c.ha&&clk<c.ha+4,onR=(x,z)=>{for(let j=S.s+3;j<Math.min(N,S.s+55);j+=2)if(Math.hypot(R[j].x-x,R[j].z-z)<2.6)return true};let give=false;if(hn){if(Math.cos(c.h-S.h)>.3)vt*=1.35;if(S.off<3&&!onR(c.x,c.z))for(let d=2.4;d<25&&!give;d+=1.4)if(onR(...onPath(c,c.s+d))){give=c.gv||d>c.v*c.v/12+2.4;break}}c.gv=give;
    const hd=j=>{const a=onPath(c,c.s+j),b=onPath(c,c.s+j+3);return Math.atan2(b[0]-a[0],b[1]-a[1])};let h0=hd(0);for(let j=3;j<=15;j+=3){const h=hd(j),k=Math.abs(Math.atan2(Math.sin(h-h0),Math.cos(h-h0)))/3;h0=h;if(k>.01)vt=Math.min(vt,Math.sqrt(2/k+3*(j-3)))}
    // karşı şeritten gelen: dar yolda ikisi de sağa yanaşır (sd metre), durmaz
    let sd=0;for(const o of cars)if(o!=c&&o.on&&Math.cos(o.h-c.h)<-.8&&Math.abs(o.el-c.el)<3){const dx=o.x-c.x,dz=o.z-c.z,f=dx*Math.sin(c.h)+dz*Math.cos(c.h),l=dx*Math.cos(c.h)-dz*Math.sin(c.h)-c.sd-o.sd;if(f>-5&&f<8+c.v*2.5&&l>-1&&l<2.1)sd=Math.max(sd,Math.min(1,(2.1-l)/2))}
    if(Math.cos(S.h-c.h)<-.8&&Math.abs(S.y-c.el)<3){const dx=S.x+sh*2.7-c.x,dz=S.z+ch*2.7-c.z,f=dx*Math.sin(c.h)+dz*Math.cos(c.h),l=dx*Math.cos(c.h)-dz*Math.sin(c.h)-c.sd;if(f>-9&&f<12+c.v*2.5&&l>-1&&l<2.5)sd=Math.max(sd,Math.min(1.3,2.5-l))} // otobüse de yer açar
    if(c.v>.3)c.sd+=clamp(sd-c.sd,-dt*.6,dt*1.2);
    let on=false;if(db<50&&S.off<3)for(let j=S.s+4;j<Math.min(N,S.s+40)&&!on;j+=2)on=Math.hypot(R[j].x-c.x,R[j].z-c.z)<2.2&&Math.cos(R[j].h-c.h)>.6; // şeridimizde önümüzde gidiyor: arkasındaki otobüse yol vermez
    let hit=null,gap=0;const far=c.v*c.v/5+9;let el=c.el; // yol boyunca yükseklik: yokuşta kesişme noktası geçerli, köprü altı engel değil
    out:for(let d=2.4;d<far;d+=1.4){const[x,z]=onPath(c,c.s+d);el=top(x,z,el);for(let i=0;i<ag.length;i++){const a=ag[i];if(a[2]==c||a[2]&&c.g>0)continue;const dx=a[0]-x,dz=a[1]-z;if(dx*dx+dz*dz>a[3]*a[3]||Math.abs(a[4]-el)>3)continue;if(a[2]&&Math.cos(a[2].h-c.h)>.7){const f=(a[2].x-c.x)*Math.sin(c.h)+(a[2].z-c.z)*Math.cos(c.h);if(f<-.3||f<.3&&a[2].i>c.i)continue}else if(a[2]&&Math.cos(a[2].h-c.h)<-.5){const[u,v]=onPath(c,c.s+d+2);if(Math.cos(a[2].h-Math.atan2(u-x,v-z))<-.8)continue} // arkadaki araç engel değil
     if(i>=nb){if(on||d<c.v*c.v/12)continue; /* artık duramaz: önden geçip gider */const[u,v]=onPath(c,c.s+d+2);const r=a[5]-Math.atan2(u-x,v-z);if(Math.abs(Math.sin(r))<.25&&!(a[6]&&Math.cos(r)<0)&&(Math.cos(r)<0||dx*dx+dz*dz>2.6||(c.x-S.x)*sh+(c.z-S.z)*ch>7.6))continue} // yan şeritte paralel giden otobüs engel değil, köşeyi dönerken karşıdan gelen bekler; yolunu kesen ya da yandan aynı şeride giren bekler
     hit=a;gap=d;break out}}
    if(hit)vt=Math.min(vt,Math.sqrt(6*Math.max(0,gap-4.4)));
    let red=false;for(let j=Math.ceil(c.s+1),e=Math.min(c.q.length,c.s+far+3);j<e;j++){const o=c.q[j][2];if(!o)continue;const st=sigSt(o),g=j-c.s-1-geriCizgi(o,c,j);if((st<2||st==3&&g>c.v*c.v/7)&&g>c.v*c.v/13-1){vt=Math.min(vt,Math.sqrt(6*Math.max(0,g-.6)));red=g<4}break}
    if(give){vt=0;red=true}
    // yan yana birleşen iki arabadan arkadaki bekler
    if(c.g<=0)for(const o of cars)if(o!=c&&o.on&&o.g<=0){const dx=o.x-c.x,dz=o.z-c.z;if(dx*dx+dz*dz>25||Math.cos(o.h-c.h)<.4)continue;const f=dx*Math.sin(c.h)+dz*Math.cos(c.h),l=Math.abs(dx*Math.cos(c.h)-dz*Math.sin(c.h));const f2=-dx*Math.sin(o.h)-dz*Math.cos(o.h);if(l<2&&(f>.3&&f2<=.3||f>.3==f2>.3&&o.i<c.i))vt=0}
    const v0=c.v;c.v=vt>c.v?Math.min(vt,c.v+(hn?2.8:1.7)*dt):Math.max(vt,c.v-6*dt);if(c.v<.05)c.v=0;c.br=c.v==0||v0-c.v>.8*dt?.3:c.br-dt;c.w=c.v<.3&&!red?c.w+dt:0;
    // kavşakta kilitlenme: bekleyenlerden biri sırayla geçer; otobüsle burun buruna kalan görünmeden çekilir
    // hb: zincirin başında kırmızı ışık ya da otobüs görülen son an; birbirini bekleyenlerde eskir ve kilit çözülür
    // cb: aynısı, ama ışık ve durak dışında 8 sn'dir duran otobüs sayılmaz; o da kilidin parçasıdır, kesişenler çözer
    const bus=hit&&!hit[2],an=hit&&hit[2]?Math.abs(Math.sin(hit[2].h-c.h)):0,cr=an>.4;
    c.hb=red||bus?clk:hit?hit[2].hb:-9;c.cb=red||bus&&busT<8?clk:hit&&!bus?hit[2].cb:-9;const queue=clk-(an>.7?c.cb:c.hb)<1; // .7: virajda kıvrılan kuyruk kavşak kilidi değildir
   if(queue&&!bus)c.w=0;
    if(!queue&&(cr&&(c.w>2.5+c.i%5||hn&&c.w>.4&&!cars.some(o=>o.on&&o.g>0&&Math.hypot(o.x-c.x,o.z-c.z)<20))||c.w>8+c.i%5)){c.g=3;c.w=0}
    if(c.w>(hit&&!hit[2]&&Math.cos(S.h-c.h)<-.2?9:hit&&!hit[2]?60:25))c.y=1;if(c.w>25&&hit&&!hit[2]&&Math.cos(S.h-c.h)<-.2){c.y=0;park(c);continue}
    // otobüs yanına sokulurken bekleyen araba, arkası boşsa geri çekilip yer açar (otobüs yerelinde z -3,4..8,7)
    if(bus&&c.v<.1&&(S.v>.2||key.w)&&c.s>4){let near=9;for(const k of[2,.6]){const dx=c.x+Math.sin(c.h)*k-S.x,dz=c.z+Math.cos(c.h)*k-S.z,f=dx*sh+dz*ch,l=dx*ch-dz*sh;if(f>-3)near=Math.min(near,Math.hypot(Math.max(0,f-OTO.on),Math.max(0,Math.abs(l)-1.28))-.95)}
      if(near<1.1+clamp(S.v*.5,0,1.5)&&!cars.some(o=>{if(o==c||!o.on)return;const dx=o.x-c.x,dz=o.z-c.z,b=-dx*Math.sin(c.h)-dz*Math.cos(c.h);return b>0&&b<5.5&&Math.abs(dx*Math.cos(c.h)-dz*Math.sin(c.h))<1.7})){c.s-=1.4*dt;c.w=0}}
    c.s+=c.v*dt;if(c.s>60){const n=(c.s|0)-20;c.q.splice(0,n);c.s-=n;for(const t of c.tn){t[0]-=n;t[1]-=n}for(const t of c.vs)t[0]-=n;}while(c.tn.length&&c.tn[0][1]+4<c.s)c.tn.shift();setCar(c);
    phys.p.Set(c.x,c.el+.85,c.z);phys.q.Set(0,Math.sin(c.h/2),0,Math.cos(c.h/2));phys.bi.MoveKinematic(c.b.GetID(),phys.p,phys.q,dt)}}
function drawCars(){for(const m of carMs.flat())m.count=0;const koy=(m,mt,c,a,b,d,e)=>{const i=m.count++;m.setMatrixAt(i,mt);m.setColorAt(i,c);m.isik.setXYZW(i,a,b,d,e)};
  for(const c of cars){if(!c.on)continue;carY(dummyC,c.x,c.z,c.h,c.el);const t=(clk*1.5+c.i*.37)%1<.5?signal(c):-1,a=[dummyC.matrix,c.c,farlar,c.br>0?1:0,t==0?1:0,t==1?1:0];koy(carMs[0][c.m],...a);if(Math.hypot(c.x-cam.position.x,c.z-cam.position.z)<MODEL_YAKIN.value+1)koy(carMs[1][c.m],...a)}
  for(const c of yakinP)koy(carMs[1][c.m],c.mat,c.c,0,0,0,0);
  for(const m of carMs.flat()){m.visible=m.count>0;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=m.isik.needsUpdate=true}}

// ---------- oyun
const toast=(t,s=3)=>{$('msg').textContent=t;$('msg').hidden=false;msgT=s};
function place(s){s=clamp(Math.round(s),0,N-1);const q=at(s-WB);S.x=q.x;S.z=q.z;const f=at(s);S.h=Math.atan2(f.x-q.x,f.z-q.z);S.v=0;S.steer=0;S.s=s;S.off=0;S.free=false;S.rev=false;S.sk=!!key.s;S.dw=0;
  phys.zemin(q.x,q.z);const y0=top(q.x,q.z,q.y)+.18;BQ.setFromEuler(new T.Euler(-Math.atan2(top(f.x,f.z,f.y)+.18-y0,WB),S.h,0,'YXZ'));phys.p.Set(q.x,y0,q.z);phys.q.Set(BQ.x,BQ.y,BQ.z,BQ.w);phys.v.Set(0,0,0);const id=phys.body.GetID();phys.bi.SetPositionAndRotation(id,phys.p,phys.q,J.EActivation_Activate);phys.bi.SetLinearVelocity(id,phys.v);phys.bi.SetAngularVelocity(id,phys.v);readBody();for(const c of cars)if(c.on&&Math.hypot(c.x-S.x-Math.sin(S.h)*2.5,c.z-S.z-Math.cos(S.h)*2.5)<13)park(c)}
function reset(k0=0){Object.assign(S,{on:false,done:false,k:k0,k0,red:0,t:k0?stops[k0].t-20:0,open:false,d:0,q:0,pax:0,got:0,late:0,miss:0,hard:0,hardT:0,a:0,wa:0,acc:0,said:-1});movers.forEach(m=>scene.remove(m.p));movers=[];
  for(const s of stops){s.wait=[...s.all];s.out=null;for(const p of s.wait){p.visible=true;p.geometry=MD.insan[p.userData.k+'d'];p.position.copy(p.userData.home)}}showPax();place(stops[k0].s-1.4);cine=null;ui()}
const showPax=()=>seats.forEach((s,i)=>s.p.visible=i<S.pax);
const doorS=()=>S.s+1.4;
// son durakta geri dönüş yok: durağı biraz aşan da kapıyı açabilsin
const inZone=l=>l<7&&(l>-7||S.k==stops.length-1);
const doorPos=(x,z)=>new T.Vector3(x,.45,z).applyMatrix4(bus.matrixWorld);
// haritanın kenarına kalan metre: prep.mjs güzergâhın en az 480 m çevresini kurar, şehir verisinin sınırında daha erken biter
const KENAR=Math.max(Math.min(...R.map(q=>q.x))-grid.x,Math.min(...R.map(q=>q.z))-grid.z)-20,kenar=()=>Math.min(KENAR-S.uzak,S.x-grid.x-25,S.z-grid.z-25,grid.x+(NX-1)*C-25-S.x,grid.z+(NZ-1)*C-25-S.z);
function door(){if(S.done||!S.on)return;if(S.free)return toast('Serbest gezidesin, durak yalnızca güzergâhta (R)');const st=stops[S.k];
  if(S.open){if(S.q>0||movers.length)return toast('Yolcular hâlâ inip biniyor');S.open=false;S.dw=BIP*BIPT;bip();play('door',2,8.15,2.35,S.dw,[3372,4680]); // kayıttaki alarm tonları süzülür
    if(S.k==stops.length-1)return finish();S.k++;return}
  if(Math.abs(S.v)>.15)return toast('Önce tam dur');if(!inZone(st.s-doorS()))return toast(doorS()<st.s?`Durağa ${Math.round(st.s-doorS())} m var`:'Durağı geçtin');
  S.open=true;play('door',4,1.3,2.5);if(S.k>S.k0&&S.t-st.t>60)S.late++;const last=S.k==stops.length-1,out=last?S.pax:S.k>S.k0?Math.min(S.pax,Math.random()*Math.min(5,S.pax+1)|0):0,room=seats.length-S.pax+out;
  st.out=out;st.inn=st.wait.splice(0,Math.min(st.wait.length,room));S.q=out+st.inn.length;S.qt=1.1}
function exchange(dt){if(!S.open||S.d<.95)return;S.qt-=dt;const st=stops[S.k];
  if(S.q>0&&S.qt<=0){S.qt=.75;S.q--;if(st.out>0){st.out--;S.pax--;showPax();const p=person(),a=doorPos(-1.3,OTO.kapi[1]),[x,z]=side(S.s-4-rnd()*14,3.3+rnd());p.position.copy(a);scene.add(p);movers.push({p,to:new T.Vector3(x,top(x,z,S.y)+.24,z),end:()=>scene.remove(p)})}
    else{const p=st.inn.shift();movers.push({p,to:doorPos(-1.0,OTO.kapi[0]),end:()=>{p.visible=false;S.pax++;S.got++;showPax()}})}}}
function walk(dt){movers=movers.filter(m=>{const d=m.to.clone().sub(m.p.position),l=d.length(),st=1.6*dt;if(l<=st){m.end();return false}m.p.position.addScaledVector(d,st/l);yuru(m.p,st);m.p.rotation.y=Math.atan2(d.x,d.z);return true})}
function finish(){S.done=true;S.on=false;$('hud').hidden=true;$('end').hidden=false;const n=stops.length-S.k0,rows=[`${n-S.miss} / ${n} durakta durdun`,`${S.got} yolcu taşıdın`,S.late?`${S.late} durağa bir dakikadan fazla geç geldin`:'Hiçbir durağa geç kalmadın',S.hard?`${S.hard} sert viraj veya çarpma`:'Yolcuları hiç sarsmadın',...(mySig.length?[S.red?`${S.red} kez kırmızıda geçtin`:'Hiç kırmızıda geçmedin']:[]),`Toplam süre ${clock(S.t)}`];$('res').replaceChildren(...rows.map(t=>Object.assign(document.createElement('p'),{textContent:t})));$('again').focus()}
const clock=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;

// güzergâh dışı: S.s ayrıldığın yerde kalır; aynı yöne giderken güzergâha girince sefer sürer. Uzak bir yerine girersen 25 m izlemen gerekir, yalnızca kesip geçmek durak atlatmaz
function serbest(x,z,dt){let m=1e9,k=-1;for(let i=0;i<N;i++){const d=Math.hypot(R[i].x-x,R[i].z-z);if(d<m)m=d;if(d<4&&Math.cos(R[i].h-S.h)>.9&&(k<0||Math.abs(i-S.s)<Math.abs(k-S.s)))k=i}S.uzak=m;S.off=Math.max(13,m);
  S.iz=k<0?0:S.iz+Math.max(0,S.v)*dt;if(k>=0&&(Math.abs(k-S.s)<60||S.iz>25)){S.free=false;S.s=k;S.off=m;toast('Güzergâhtasın, sefer devam ediyor')}}
function step(dt){if(dt<=0)return;traffic(dt);if(!S.on)return;phys.zemin(S.x,S.z);if(!S.free)S.t+=dt; // serbest gezide sefer saati durur
  // ilerleme: ön dingilin güzergâhtaki izdüşümü
  const fx=S.x+Math.sin(S.h)*WB,fz=S.z+Math.cos(S.h)*WB;let b=1e9,bi=S.s;if(S.free)serbest(fx,fz,dt);else{for(let i=Math.max(0,S.s-12);i<Math.min(N,S.s+25);i++){const d=Math.hypot(R[i].x-fx,R[i].z-fz);if(d<b){b=d;bi=i}}for(const o of mySig)if(o.s>S.s&&o.s<=bi&&bi-S.s<12&&S.v>1&&sigSt(o)==0&&sigSt(o,Math.max(0,clk-1))==0){S.red++;toast('Kırmızı ışıkta geçtin')}S.s=bi;S.off=b;if(b>12&&!S.open){S.free=true;S.iz=0;toast('Serbest gezi: istediğin yere sür. Sefer seni bekliyor, dönmek için R',5);serbest(fx,fz,0)}}
  const L=(key.a?1:0)-(key.d?1:0),want=L*Math.min(MAXST,Math.atan(3*WB/(S.v*S.v+.1))),rate=(L?.95:1.5)*dt;S.steer+=clamp(want-S.steer,-rate,rate);
  // boyuna
  const gas=key.w&&!S.open&&S.d<.05,v0=S.v;let a=0;
  // geri vites: dururken frene yeniden basınca girer, bırakınca ya da gazda çıkar
  if(key.s&&!S.sk&&!gas&&Math.abs(S.v)<.3&&!S.open&&S.d<.05){S.rev=true;toast('Geri vites',1.5)}else if(gas||S.open||!key.s&&S.v>-.05)S.rev=false;S.sk=!!key.s;const back=S.rev&&key.s;
  if(gas)a+=1.7*(1-S.v/25);if(key.s)a-=3.2;if(!gas&&!key.s)a-=.35;if(S.open)a=-4;
  if(!S.free&&S.s>=N-3)a=-6; // yol sonunda dur, kapı menzilinde kal
  // shortcut: şanzıman yok, itki doğrudan gövdeye; eğimin %75'i telafi edilir, vites gerekirse Jolt motoruna geç
  const hold=!gas&&!back&&S.v<.25;if(back)a=-1.1*(1+S.v/2.8);else if(gas&&S.v<-.05)a=3.2;else if(a<0)a=-Math.min(-a,Math.max(0,S.v)/dt);if(!hold)a+=9.8*FW.y*(a>=0||gas?.75:.9);
  const F=hold?0:a*MASS;phys.v.Set(FW.x*F,FW.y*F,FW.z*F);phys.bi.AddForce(phys.body.GetID(),phys.v,J.EActivation_Activate);
  phys.ctl.SetDriverInput(0,-S.steer/MAXST,0,hold?1:0);phys.world.Step(dt,dt>.02?Math.ceil(dt*60):1);readBody();if(hold&&Math.abs(S.v)<.12)S.v=0;S.a=lerp(S.a,a,Math.min(1,dt*4));
  if(Math.abs(v0)-Math.abs(S.v)>1&&S.hardT<=0){S.hard++;S.hardT=3;toast('Çarptın! R ile yola dönebilirsin')}
  if(S.free&&kenar()<0||S.y<H(S.x,S.z)-4||BQ.x**2+BQ.z**2>.4){place(S.s);snap=true;toast('Güzergâha geri alındın')}
  else if(S.free&&kenar()<60)toast('Haritanın kenarına geldin, geri dön',.3);
  const lat=S.v*S.v*Math.abs(Math.tan(S.steer))/WB;S.hardT-=dt;const harsh=lat>3.2;if(harsh&&S.hardT<=0&&S.pax){S.hard++;S.hardT=5;toast('Virajı hızlı aldın, yolcular savruldu')}
  S.wa+=S.v*dt/.48;if(S.open)S.d=Math.min(1,S.d+dt/1.4);else if(S.dw>0)S.dw-=dt;else S.d=Math.max(0,S.d-dt/1.5);
  if(S.free)return;
  exchange(dt);const st=stops[S.k],left=st.s-doorS();
  if(!S.open&&S.k<stops.length-1&&left<-9){S.miss++;S.k++;toast(`${st.n} durağını kaçırdın`);return}
  if(S.k&&S.said!=S.k&&left<140){S.said=S.k;say((S.k==stops.length-1?'Endstation: ':'Nächster Halt: ')+st.n)}
  if(S.open&&S.q<=0&&!movers.length)toast(S.k==stops.length-1?`Son durak. ${DOOR}: kapıyı kapat ve bitir`:`Herkes bindi. ${DOOR}: kapıyı kapat`,.3);
  else if(!S.open&&inZone(left)&&Math.abs(S.v)<.15&&S.d<.05)toast(S.k>S.k0||S.t<60?`Duraktasın. ${DOOR}: kapıyı aç`:`${DOOR}: kapıyı aç`,.3);
  else if(!S.open&&S.k==1&&Math.abs(S.v)<.1&&S.t<90&&msgT<=0)toast(mobile?'Gaz ile hareket et':'W ile hareket et, A ve D ile dön',.3);
}
let cullT=0;const cullP=new T.Vector3;const P=new T.Vector3,Q=new T.Vector3,pq=new T.Vector3;let snap=true;
// açılış kamerası: otobüsün çevresinde ağaca ve binaya en uzak yön
let intro=[-1,0];
function introAng(){const t=of('trees')[0].p,l=[];for(let i=0;i<t.length;i+=3)if(Math.hypot(t[i]-S.x,t[i+1]-S.z)<28)l.push([t[i],t[i+1]]);
  const free=a=>{let m=9;for(let d=5;d<=17;d+=2){const x=S.x+Math.sin(a)*d,z=S.z+Math.cos(a)*d;if(inBld(x,z))return 0;for(const p of l)m=Math.min(m,Math.hypot(p[0]-x,p[1]-z))}return m};
  let b=2.2,v=-1;for(let i=0;i<32;i++){const a=2.2+i*Math.PI/16,q=Math.min(free(a-.3),free(a),free(a+.3));if(q>v){v=q;b=a}}return b}
// görsel yaylanma: fizik gövdesinin üstüne fren/gaz dalışı, viraj yatması ve kaldırım farkı eklenir; tekerlekler yerde kalır
const yay={p:[0,0],r:[0,0],y:[0,0],v:0,a:0,k:0,u:[0,0,0,0]},YQ=new T.Quaternion,YE=new T.Euler,YV=new T.Vector3,sakin=matchMedia('(prefers-reduced-motion:reduce)').matches;
function yaylan(dt){const d=Math.min(dt,.04);if(d<=0)return;if(Math.abs(S.v-yay.v)>4)yay.v=S.v;yay.a=lerp(yay.a,clamp((S.v-yay.v)/dt,-6,6),Math.min(1,d*9));yay.v=S.v;
  const c=Math.cos(S.h),s=Math.sin(S.h);let vur=0;const u=wheels.map(({userData:w},i)=>{const h=lift(S.x+c*w.x+s*w.z,S.z-s*w.x+c*w.z),e=yay.u[i],n=e+clamp(h-e,-d*1.6,d*1.6);if(Math.abs(h-e)>.1&&!yay['b'+i]){yay['b'+i]=1;vur=Math.max(vur,Math.min(1,Math.abs(S.v)/5))}if(Math.abs(h-e)<.02)yay['b'+i]=0;return yay.u[i]=n});
  if(vur>.05){yay.k=Math.max(yay.k,vur);yay.r[1]+=(u[0]+u[2]>u[1]+u[3]?-1:1)*vur*.12;if(sound)SES?.vur(vur)}yay.k*=Math.exp(-d*5);
  const lat=clamp(S.v*Math.abs(S.v)*Math.tan(S.steer)/WB,-5,5),hd=[-yay.a*.0085+(u[0]+u[1]-u[2]-u[3])/2/WB,lat*.0085+(u[1]+u[3]-u[0]-u[2])/4.48,(u[0]+u[1]+u[2]+u[3])/4];
  [yay.p,yay.r,yay.y].forEach((q,i)=>{q[1]+=((hd[i]-q[0])*70-q[1]*8.5)*d;q[0]+=q[1]*d})}
const gR=new T.Vector3,gU=new T.Vector3,gD=new T.Vector3;
const bak=[0,0]; // sürücünün viraja bakışı: açı, hız
function pose(dt){yaylan(dt);const fx=S.x+Math.sin(S.h)*WB,fz=S.z+Math.cos(S.h)*WB,y0=S.y,y1=S.y+FW.y*WB;bus.position.set(S.x,S.y,S.z);bus.quaternion.copy(BQ).multiply(YQ.setFromEuler(YE.set(yay.p[0],0,yay.r[0])));bus.position.add(YV.set(0,.5,2.9).applyQuaternion(BQ)).sub(YV.set(0,.5-yay.y[0],2.9).applyQuaternion(bus.quaternion));bus.updateMatrixWorld();
  wheels.forEach((w,i)=>{w.position.y=.78-phys.car.GetWheel(i).GetSuspensionLength()+yay.u[i]-yay.y[0]-w.userData.x*yay.r[0]+(w.userData.z-2.9)*yay.p[0];w.rotation.y=w.userData.f?S.steer:0;w.userData.w.rotation.x=S.wa});sw.rotation.z=S.steer*7;for(const d of doorsM){d.position.z=d.userData.z+d.userData.s*S.d*.62;d.position.x=-1.25-Math.min(1,S.d*4)*.07}tail.emissiveIntensity=key.s&&!S.rev||S.open?2.5:TIMES[ti][7]?.7:.15;
  driver.visible=camMode!=1;
  // kameralar
  const hz=clamp((Math.abs(S.v)-3)/14,0,1);let fov=60+hz*9;if(!S.on&&!S.done){if(intro[0]!=S.s)intro=[S.s,introAng()];const a=intro[1]+Math.sin(performance.now()/6000)*.3;P.set(S.x+Math.sin(a)*17,bus.position.y+5.5,S.z+Math.cos(a)*17);Q.set(S.x,bus.position.y+2.4,S.z);snap=true}
  else if(camMode==1){const d=Math.min(dt,.05);bak[1]+=((S.steer*.32-bak[0])*20-bak[1]*9)*d;bak[0]+=bak[1]*d; /* direksiyonu yumuşak izler, ekran savrulmaz */P.set(.55,2.02,7.2).applyMatrix4(bus.matrixWorld);Q.set(.55+Math.sin(look[0]+bak[0])*10,2.02-1.7+look[1]*10,7.2+Math.cos(look[0]+bak[0])*10).applyMatrix4(bus.matrixWorld);fov=68+hz*6;snap=true}
  else if(camMode==2&&!S.free){if(!cine||cine.s<S.s-14||cine.s>S.s+45){const sees=(x,z)=>{for(let t=0;t<=1;t+=.1)if(inBld(lerp(x,fx,t),lerp(z,fz,t)))return false;return true};let s=S.s,o=0,up=5;
      find:for(const d of[26,19,13])for(const c of[4.2,-4.6,2.6,-2.8]){const e=Math.min(N-1,S.s+d);if(sees(...side(e,c))&&!inBld(...side(e-3,c*1.5))){s=e;o=c;up=2.1;break find}}
      if(up>3)s=Math.min(N-1,S.s+13);const[x,z]=side(s,o);cine={s,x,z,y:top(x,z,at(s).y)+up}}P.set(cine.x,cine.y,cine.z);Q.set(fx,y1+1.6,fz);fov=42;snap=true}
  // dar ve kıvrımlı sokakta bina araya giriyorsa sokağın içinde daha yakına gel
  else{const c=Math.cos(look[0]),n=Math.sin(look[0]);let f=1;for(const D of[19,15,12,9.5]){const s=S.s-D,q=at(s),over=Math.min(0,s),e=D-6,bx=S.x-Math.sin(S.h)*e,bz=S.z-Math.cos(S.h)*e,on=S.off<6;
      const dx=(on?lerp(q.x+Math.sin(q.h)*over,bx,.35):bx)-fx,dz=(on?lerp(q.z+Math.cos(q.h)*over,bz,.35):bz)-fz;P.set(fx+dx*c+dz*n,0,fz-dx*n+dz*c);
      f=1;for(let t=.3;t<=1.05;t+=.08)if(inBld(fx+(P.x-fx)*t,fz+(P.z-fz)*t)){f=Math.max(.25,t-.12);break}if(f==1)break}
    P.x=fx+(P.x-fx)*f;P.z=fz+(P.z-fz)*f;P.y=Math.max(H(P.x,P.z)+2,y0+7.6+(1-f)*3-look[1]*10);Q.set(fx,y1+2,fz);for(const d of deckYs(P.x,P.z,2))if(d>y0+3)P.y=Math.min(P.y,Math.max(y0+2.4,d-1.8))} // köprü altından geçerken kamera tabliyenin altında kalsın
  const tk=camMode==0||camMode==2&&S.free,k=snap?1:1-Math.exp(-dt*5);if(snap&&tk&&S.on)snap=false;cam.position.lerp(P,k);pq.lerp(Q,tk&&S.on?1-Math.exp(-dt*9):1);cam.lookAt(pq);if(S.on&&!sakin&&camMode!=2){const t=performance.now()/1000,g=(camMode==1?1:.55)*(hz*hz*.0016+(!S.free&&route.cob[S.s]=='1'?Math.min(1,Math.abs(S.v)/6)*.0026:0)+yay.k*.014);cam.rotateX(g*(Math.sin(t*47)+.6*Math.sin(t*83+1)));cam.rotateZ(g*.7*Math.sin(t*39+2))}if(Math.abs(cam.fov-fov)>.02){cam.fov=fov;cam.updateProjectionMatrix()}
  {const st=stops[S.k];guideTo(st,doorS(),S.t,inZone(st.s-doorS()))}
  gos.guncelle(dt,cam,ren.domElement.height);cullT-=dt;if(cullT<=0||cullP.distanceToSquared(cam.position)>36){cullT=.4;cullP.copy(cam.position);stream();AG.guncelle(cam.position,scene.fog.far);yakinPark();for(const[m,x,z,d]of far)m.visible=Math.hypot(x-cam.position.x,z-cam.position.z)<Math.min(mobile?d*.6+75:d,scene.fog.far+400)}drawCars();drawSig?.();sky.position.copy(cam.position);
  // gölge alanı bakılan yöne kayar; doku adımına oturtulur ki sürerken kenarlar titremesin
  cam.getWorldDirection(gD);const gl=Math.hypot(gD.x,gD.z)||1,tp=sun.target.position.set(fx+gD.x/gl*34,y1,fz+gD.z/gl*34),ad=2*sun.shadow.camera.right/sun.shadow.mapSize.x;gD.copy(sunD).normalize();gR.set(0,1,0).cross(gD).normalize();gU.crossVectors(gD,gR);for(const e of[gR,gU]){const v=tp.dot(e);tp.addScaledVector(e,Math.round(v/ad)*ad-v)}sun.position.copy(tp).add(sunD)}
let hudT=0;
function hud(dt){msgT-=dt;if(msgT<=0)$('msg').hidden=true;hudT-=dt;if(hudT>0)return;hudT=.1;const st=stops[S.k],left=st.s-doorS(),lim=limit(S.s),v=Math.abs(Math.round(S.v*3.6)),dl=Math.round(S.t+Math.max(0,left)/6-st.t);
  $('name').textContent=S.free?'Serbest gezi':st.n;$('dist').textContent=S.free?`Güzergâha ${Math.round(S.uzak)} m`:left>0?`${Math.round(left)} m`:'Durakta';$('pax').textContent=`${S.pax} yolcu`;const late=S.k?dl:0;$('late').textContent=S.free?'Sefer bekliyor':late>30?`${clock(late)} geç`:'Zamanında';$('late').className=late>60&&!S.free?'bad':'';
  $('spd').textContent=(S.rev?'R ':'')+v;$('lim').textContent=lim;$('lim').hidden=S.free;$('dash').className=v>lim&&!S.free?'over':'';$('dash').hidden=camMode==1;$('fill').style.width=S.s/(N-1)*100+'%';
  if(camMode==1){const g=dashC.getContext('2d');g.fillStyle='#0a1016';g.fillRect(0,0,512,128);g.fillStyle=v>lim&&!S.free?'#ff3b30':'#fff';g.font='bold 76px Arial';g.textAlign='right';g.fillText(v,120,90);g.textAlign='left';g.font='22px Arial';g.fillText('km/h',128,90);if(S.rev)g.fillText('R',128,50);g.fillStyle='#ffd21f';g.font='bold 30px Arial';g.fillText(S.free?'Serbest gezi':st.n,205,52,295);g.fillStyle='#cfd8df';g.fillText(S.free?Math.round(S.uzak)+' m':left>0?Math.round(left)+' m':'Halt',205,96);if(!S.free)g.fillText('max '+lim,385,96);dashT.needsUpdate=true}
  if(SES){const c=Math.cos(S.h),n=Math.sin(S.h);let w=0;for(const e of[1,-1])for(const l of[0,6])for(const o of[4,6.5,9])if(inBld(S.x+n*l+c*o*e,S.z+c*l-n*o*e)){w++;break}
    dar=deckYs(S.x+n*3,S.z+c*3).some(y=>y>S.y+3)?1:w/4*.7;SES.set({on:sound&&S.on,v:Math.abs(S.v),yuk:key.w?1:key.s?.7:.15,parke:!S.free&&route.cob[S.s]=='1',islak:wi==1?1:0,dar,ic:camMode==1})}
  if(birdG){const t=ac.currentTime,on=sound&&S.on?1:0,out=camMode==1?.6:1;rainG2.gain.setTargetAtTime(on*(wi==1?1:0),t,.4);birdG.gain.setTargetAtTime(on*(ti<2&&!wi?7:1)*out,t,.5)}}
function ui(){$('muz').firstChild.textContent=muzik?'Müzik açık':'Müzik kapalı';$('snd').firstChild.textContent=sound?'Ses açık':'Ses kapalı';$('qual').firstChild.textContent='Kalite '+['düşük','orta','yüksek'][quality]}
$('bar').append(...stops.map(s=>{const i=document.createElement('i');i.style.left=s.s/(N-1)*100+'%';return i}));

const act={cam(){camMode=(camMode+1)%3;look=[0,0];cine=null;snap=true},time(){ti=(ti+1)%3;mood()},wx(){wi=(wi+1)%4;mood()},snd(){sound=!sound;if(!sound)try{speechSynthesis.cancel()}catch{}ui()},qual(){quality=(quality+1)%3;ui()},async muz(){muzik=!muzik;ui();if(!muzik||muz)return;const r=await fetch('assets/snd/muzik.mp3').catch(()=>null),b=r?.ok?await r.blob().catch(()=>null):null;if(muz)return;if(b){muz=new Audio(URL.createObjectURL(b));muz.loop=true;muz.volume=0}else muz=ytMuzik()},back(){if(S.on&&!S.open){place(S.s);snap=true}},
  async sur(){if(gos.on||bekle)return;bekle=true;toast('Sürpriz hazırlanıyor, gökyüzüne bak',15);odak=[[265,-240],[88,300],[S.x,S.z]];try{await loadHD('night');for(let i=0;i<150;i++){stream();if(!parts.some(p=>p.st<2&&odak.slice(0,2).some(o=>Math.hypot(p.x-o[0],p.z-o[1])<300)))break;await new Promise(r=>setTimeout(r,100))}}catch{toast('Gökyüzü yüklenemedi');odak=[];return}finally{bekle=false}if(!S.on){odak=[];return}
    const e=[ti,wi];ti=2;wi=0;mood();gH=[hemi.color.clone(),hemi.intensity,MODEL_GECE.value];for(const k in key)key[k]=0;$('hud').hidden=true;$('film').hidden=false;SES?.set({on:false,v:0,yuk:0,parke:false,islak:0,dar:0,ic:false});
    msgT=0;$('msg').hidden=true;odak[2]=[S.x,S.z];gos.basla(sound?ac:null,()=>{odak=[];[ti,wi]=e;mood();$('film').hidden=true;$('hud').hidden=false;cam.fov=60;cam.updateProjectionMatrix();snap=true})}};
let bekle=false,gH=null;
const kc={KeyW:'w',ArrowUp:'w',KeyS:'s',ArrowDown:'s',KeyA:'a',ArrowLeft:'a',KeyD:'d',ArrowRight:'d',KeyE:'h'},ka={KeyC:'cam',KeyN:'time',KeyH:'wx',KeyV:'snd',KeyM:'muz',KeyR:'back',KeyK:'qual',KeyF:'sur'};
addEventListener('keydown',e=>{if(!S.on||e.ctrlKey||e.metaKey||e.altKey)return;if(gos.on){e.preventDefault();if(!e.repeat)gos.bitir();return}if(kc[e.code]){key[kc[e.code]]=1;e.preventDefault()}else if(e.code=='Space'){e.preventDefault();if(!e.repeat)door()}else if(ka[e.code]&&!e.repeat)act[ka[e.code]]()});
addEventListener('keyup',e=>{if(kc[e.code])key[kc[e.code]]=0});addEventListener('blur',()=>{for(const k in key)key[k]=0});document.addEventListener('visibilitychange',()=>{if(document.hidden){ac?.suspend();muz?.pause()}else ac?.resume()});
for(const i of['cam','time','wx','snd','muz','qual','back','sur'])$(i).onclick=e=>{act[i]();e.currentTarget.blur()};$('door').onclick=door;
for(const[i,k]of[['gas','w'],['brk','s'],['L','a'],['Rr','d'],['horn','h']]){const b=$(i);b.onpointerdown=e=>{key[k]=1;b.setPointerCapture(e.pointerId)};b.onpointerup=b.onpointercancel=()=>key[k]=0;b.oncontextmenu=e=>e.preventDefault()}
{let d=null,gec=false;const c=$('c');c.onpointerdown=e=>{gec=gos.on;if(gec)return;d=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(!d)return;look[0]=clamp(look[0]-(e.clientX-d[0])*.005,-2.6,2.6);look[1]=clamp(look[1]-(e.clientY-d[1])*.003,-.5,.5);d=[e.clientX,e.clientY]};c.onpointerup=c.onpointercancel=()=>d=null;c.onclick=()=>{if(gec)gos.bitir()}}
const begin=()=>{if(!ac)audio();ac?.resume?.();$('start').hidden=$('end').hidden=true;$('hud').hidden=false;S.on=true;camMode=0;snap=true;document.activeElement?.blur()};
$('go').onclick=begin;$('again').onclick=()=>{reset(S.k0);begin()};
const from=$('from');from.append(...stops.slice(0,-1).map((s,i)=>new Option(s.n,i)));from.onchange=()=>{reset(+from.value);snap=true};
$('line').textContent=line.ref;document.title=`Marburg Bus Linie ${line.ref}`;$('h').textContent=`Marburg Bus, Linie ${line.ref}`;$('desc').textContent=`${stops[0].n} → ${stops.at(-1).n}: ${line.km.toLocaleString('tr')} km, ${stops.length} durak.`;$('endh').textContent=`Son durak: ${stops.at(-1).n}`;
const size=()=>{const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);comp.setPixelRatio(ren.getPixelRatio());comp.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()};addEventListener('resize',size);size();
reset();mood();
if(mobile)$('keys').textContent='Gaz, Fren, Sol, Sağ ve Kapı düğmeleriyle sür. Yoldan çıkarsan sağ üstteki Yola dön.';
let last=performance.now(),prev=last,slow=0;
function frame(now){if(ac&&hornG)hornG.gain.setTargetAtTime(key.h&&S.on&&sound?.3:0,ac.currentTime,.015);const dt=Math.min(.05,(now-last)/1000);last=now;if(gos.on){pose(dt);if(gos.on){hemi.color.copy(gH[0]).lerp(gos.renk,gos.parla*.6);hemi.intensity=gH[1]*(1+gos.parla*2.2);MODEL_GECE.value=gH[2]*(1+gos.parla*.35)}}else{step(dt);walk(dt);pose(dt);hud(dt)}weather(dt);efekt(dt);muzikAyar();draw();
  // 4 saniye boyunca 28 fps altındaysa kaliteyi bir kademe düşür
  if(S.on&&quality&&!gos.on&&!document.hidden){slow=now-prev>36?slow+1:Math.max(0,slow-1);if(slow>110){slow=0;quality--;ui()}}prev=now}
// başlangıçta yakın çevre insin; bağlantı kötüyse en çok 20 sn beklenir, kalanı sürerken gelir
$('go').textContent='Şehir yükleniyor';pose(0);for(const t=performance.now();performance.now()-t<2e4;){stream();if(!parts.some(p=>p.d<600&&p.st<2))break;await new Promise(r=>setTimeout(r,60))}
last=prev=performance.now();ren.setAnimationLoop(frame);
for(const[i,k]of['dusk','night'].entries())setTimeout(()=>{if(!S.on)loadHD(k).catch(()=>{})},1500+i*2500); // sürüş başladıysa ilk kullanımda açılır
if(new URLSearchParams(location.search).has('surpriz'))$('go').addEventListener('click',()=>act.sur(),{once:true});
$('go').disabled=false;$('go').textContent='Sürmeye başla';
window.sim={yay,ciz:draw,atm,ses:()=>[SES,dar],bus,S,key,stops,R,step,walk,pose,hud,door,act,ren,scene,cam,place,limit,setCam:m=>{camMode=m;snap=true;cine=null},snap:()=>{snap=true},draw:()=>{pose(1);draw()},setQ:q=>{quality=q;ui()},buf,phys,ao,bloom,tick:frame,cars,signal,lanes,parked,inBld,traffic,mySig,sigSt,sigs,top,decks,reset,H,map,parts,stream,AG,YP,yakinPark,drawCars,efekt,yaya,sun,gos,DK,ayna}; // tarayıcı testi için
})().catch(e=>{console.error(e);document.getElementById('go').textContent='Oyun açılamadı: '+e.message});
