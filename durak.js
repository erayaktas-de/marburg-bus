// Marburg Hauptbahnhof otobüs durağı: tek peron adası, iki martı kanadı çatı, altı durak yeri (A1 A3 A5 / B2 B4 B6).
// Yerler OSM'den, biçim Wikimedia Commons fotoğraflarına göre; sefer dakikaları temsilidir.
// Yerel eksenler: u meydandan istasyona, v güneye (A tarafı +, B tarafı -); şerit ortaları OSM yollarıdır.
const BHF=(()=>{const O=[513,-640],U=[.812,-.584],V=[.584,.812],u0=-2,u1=70,vm=-5;
  const uv=(x,z)=>[(x-O[0])*U[0]+(z-O[1])*U[1],(x-O[0])*V[0]+(z-O[1])*V[1]],xz=(u,v)=>[O[0]+u*U[0]+v*V[0],O[1]+u*U[1]+v*V[1]];
  const A=[[-3,8.9],[6,8.6],[20,7.9],[26,7.4],[33,6.8],[55,5.95],[66,5.6],[70,5.2]],B=[[-3,-15],[0,-15.1],[11,-15.6],[20,-15.85],[40,-15.85],[55,-16.3],[66,-16.25],[70,-16]];
  // durak yerleri: ad, otobüsün burnunun durduğu u, arka ucu; kenar öne doğru yola yaklaşır (testere dişi)
  const YER=[['A5',5,24],['A3',31,48],['A1',54,68],['B6',12.5,-1],['B4',43,20],['B2',67,48]];
  const oku=(L,u)=>{let i=1;while(i<L.length-1&&L[i][0]<u)i++;const[a,b]=[L[i-1],L[i]],t=(u-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*t};
  const pay=(h,u)=>{for(const[ad,on,ar]of YER)if(ad[0]==h&&u>=Math.min(on,ar)&&u<=Math.max(on,ar))return 2.35+.5*(u-on)/(ar-on);return 3.4};
  // adanın u'daki iki kenarı; iki uç yuvarlak
  const kenar=u=>{const d=Math.min(u-u0,u1-u),t=d<6?Math.sqrt(Math.max(0,1-((6-d)/6)**2)):1;return[vm+(oku(B,u)+pay('B',u)-vm)*t,vm+(oku(A,u)-pay('A',u)-vm)*t]};
  const ada=(x,z,e=0)=>{const[u,v]=uv(x,z);if(u<u0-e||u>u1+e)return false;const[b,a]=kenar(Math.max(u0,Math.min(u1,u)));return v>b-e&&v<a+e};
  const meydan=(x,z)=>{const[u,v]=uv(x,z);return u>-14&&u<86&&v>-21&&v<14};
  // batı ağzı: ada ile ana cadde arası; burada bordür ve derz çizilmez
  const agiz=(x,z)=>{const[u,v]=uv(x,z);return u>-19&&u<5&&Math.abs(v+3)<14};
  // çatıların u aralığı; ince lambaların yeri; lamba: [x,z,ışık yüksekliği], 0 yalnızca yerdeki ışık (çatı altı)
  const CATI=[[3,23],[42,64]],LAMBA=[[.5,-3],[27.5,-9.5],[27.5,1.2],[39,-9.5],[67.5,-7.5],[67.5,-2]];
  return{uv,xz,kenar,ada,meydan,agiz,YER,u0,u1,vm,agac:[[...xz(33,-4.6),1.45]],
    CATI,LAMBA,lamba:[...LAMBA.map(([u,v])=>[...xz(u,v),6.5]),...CATI.flatMap(([a,b])=>[.25,.75].map(f=>[...xz(a+(b-a)*f,vm),0]))]}})();

// k: game.js'teki yardımcılar. Dönen: gece(v) ışıkları ayarlar
function bahnhofDurak({T,scene,Geo,Strip,mesh,tex,rmat,vis,col,H,person,rnd,KERB,lampHead,noAO,mobile,stops,side,SNOW}){
  const{xz,kenar,uv,u0,u1,vm,YER,CATI,LAMBA}=BHF,h0=Math.atan2(.812,-.584),orta=xz(34,vm),D=420,P=(u,v,y)=>{const[x,z]=xz(u,v);return[x,y,z]},yer=(u,v)=>H(...xz(u,v))+KERB;
  const taban=new Geo,ust=new Geo,koyu=new Strip,iz=new Strip,BT=col('#b3afa6'),KY=col('#474c50');
  // ---- zemin: açık taş, 60x40 plaklar
  const us=[];for(let u=u0;u<=u1;u+=1.2)us.push(u);us.push(u1);for(const[,a,b]of YER)for(const s of[a,b])us.push(s-.01,s+.01);const U=us.filter(u=>u>=u0&&u<=u1).sort((a,b)=>a-b),W=8;
  {const p=[],q=[],n=[],ix=[];U.forEach((u,i)=>{const[b,a]=kenar(u);for(let k=0;k<=W;k++){const v=b+(a-b)*k/W;p.push(...P(u,v,yer(u,v)));q.push(u/2.4,v/2.4);n.push(0,1,0);if(i&&k){const c=i*(W+1)+k,d=c-W-1;ix.push(d-1,d,c,d-1,c,c-1)}}});
    const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(q,2));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);
    const m=rmat('paving','#b4afa6',1);m.map=tex(512,512,(c)=>{c.fillStyle='#8b8983';c.fillRect(0,0,512,512);for(let j=0;j<6;j++)for(let i=-1;i<4;i++){const t=205+rnd()*34|0;c.fillStyle=`rgb(${t},${t-3},${t-9})`;c.fillRect(i*128+(j%2)*64+1.5,j*85.33+1.5,125,82.3)}});m.normalMap=null;m.color.set('#c2bdb4');m.userData.c=m.color.clone();m.userData.s=SNOW.clone();
    const o=new T.Mesh(g,m);o.receiveShadow=true;scene.add(vis(o,900,...orta))}
  // bordür: iki kenar boyunca, uçlarda birleşir
  const hat=[...U.map(u=>[u,kenar(u)[1]]),...U.slice().reverse().map(u=>[u,kenar(u)[0]])];
  for(let i=1;i<hat.length;i++){const[a,b]=[hat[i-1],hat[i]];if(Math.hypot(a[0]-b[0],a[1]-b[1])<.005)continue;const A=P(...a,H(...xz(...a))-.15),B=P(...b,H(...xz(...b))-.15);taban.bar(A,B,.24,KERB+.17,BT,SNOW)}
  // peron kenarında beyaz kılavuz çizgi, ortada koyu taş bantlar
  for(const[ad,on,ar]of YER){const s=ad[0]=='A'?1:0,a=Math.min(on,ar)+1,b=Math.max(on,ar)-1,q=[];for(let u=a;u<=b;u+=1)if(u>u0+4&&u<u1-4)q.push(xz(u,kenar(u)[s]+(s?-.75:.75)));if(q.length>1)iz.add(q,.3,KERB+.012)}
  for(const[a,b]of CATI){for(const v of[-3.6,3.6])koyu.add([xz(a-1.5,vm+v),xz(b+1.5,vm+v)],.45,KERB+.01);for(const u of[a-1.5,b+1.5])koyu.add([xz(u,vm-3.8),xz(u,vm+3.8)],.45,KERB+.01)}
  koyu.mesh(rmat(null,'#6b6d70',2),500);iz.mesh(rmat(null,'#e8e6de',3),350);

  // ---- metal ve beton: (u,v,y) kutusu
  const kut=(g,a,b,c,d,y0,y1,k,sn=k)=>{const q=(...p)=>P(p[0],p[1],p[2]),o=[[a,c],[b,c],[b,d],[a,d]],z=[0,0],L=Math.max(b-a,d-c)/2,t=[L,0],t2=[L,(y1-y0)/2],t3=[0,(y1-y0)/2];
    for(let i=0;i<4;i++){const m=o[i],n=o[(i+1)%4];g.quad(q(...n,y0),q(...m,y0),q(...m,y1),q(...n,y1),z,t,t2,t3,k)}g.quad(q(a,c,y1),q(b,c,y1),q(b,d,y1),q(a,d,y1),z,t,t2,t3,k,sn);g.quad(q(a,d,y0),q(b,d,y0),q(b,c,y0),q(a,c,y0),z,t,t2,t3,k)};
  const cam=new Geo,alt=new Geo,isik=new Geo,BY=col('#ffffff'),PN=col('#7d8388'),PK=col('#5a6065'),z=[0,0];
  for(const[a,b]of CATI){const y=yer((a+b)/2,vm);
    // kesit: ortada alçak, kenarlara doğru yükselen iki kanat; altı beyaz, üstü gri panel
    const K=[[0,3.05],[.5,3.05],[1.4,3.32],[2.95,3.72]],Y=[[0,3.62],[1.1,3.62],[2.95,3.8]];
    for(const s of[-1,1]){for(let i=1;i<K.length;i++){const[p,q]=[K[i-1],K[i]];alt.quad(P(a,vm+s*p[0],y+p[1]),P(b,vm+s*p[0],y+p[1]),P(b,vm+s*q[0],y+q[1]),P(a,vm+s*q[0],y+q[1]),z,[8,0],[8,1],[0,1],BY)}
      const n=Math.round((b-a)/2.5);for(let k=0;k<n;k++){const e=a+(b-a)*k/n,f=a+(b-a)*(k+1)/n;for(let i=1;i<Y.length;i++){const[p,q]=[Y[i-1],Y[i]];ust.quad(P(e+.04,vm+s*p[0],y+p[1]),P(f-.04,vm+s*p[0],y+p[1]),P(f-.04,vm+s*q[0],y+q[1]),P(e+.04,vm+s*q[0],y+q[1]),z,[1,0],[1,1],[0,1],i>1?PN:PK,SNOW)}}
      kut(ust,a,b,vm+s*2.95-.03,vm+s*2.95+.03,y+3.7,y+3.84,KY,SNOW);
      for(const e of[a,b]){const F=[...K,...Y.slice().reverse()].map(([v,h])=>P(e,vm+s*v,y+h));for(let i=1;i<F.length-1;i++)ust.tri(F[0],F[i],F[i+1],z,z,z,PK)}
      kut(isik,a+.6,b-.6,vm+s*.62-.05,vm+s*.62+.05,y+3.04,y+3.08,BY)}
    kut(ust,a+1,b-1,vm-.75,vm+.75,y+3.6,y+3.86,KY,SNOW);
    for(let k=0,n=Math.round((b-a)/5);k<=n;k++){const u=a+1.2+(b-a-2.4)*k/n;for(const s of[-1,1])kut(taban,u-.07,u+.07,vm+s*.85-.07,vm+s*.85+.07,y-.3,y+3.2,KY)}
    // beton banklar, arkalarında buzlu cam; çöp kutuları
    for(const f of[.27,.73]){const u=a+(b-a)*f;kut(taban,u-1.9,u+1.9,vm-.75,vm+.75,y-.2,y+.46,BT,SNOW);kut(cam,u-1.7,u+1.7,vm-.03,vm+.03,y+.46,y+2.05,BY);for(const e of[-1.75,1.75])kut(taban,u+e-.04,u+e+.04,vm-.06,vm+.06,y+.4,y+2.12,KY);kut(taban,u+2.6,u+3.05,vm-.22,vm+.22,y-.1,y+.98,KY,SNOW)}}
  // ağaç yatağı
  {const y=yer(33,-4.6),s=[30.8,35.2,-6.4,-2.8];kut(taban,...s,y-.1,y+.07,BT,SNOW);kut(taban,s[0]+.15,s[1]-.15,s[2]+.15,s[3]-.15,y-.1,y+.09,col('#4a3526'),SNOW)}
  // ince uzun lambalar: üst ucu ışıklı cam
  for(const[u,v]of LAMBA){const y=yer(u,v);kut(taban,u-.1,u+.1,v-.1,v+.1,y-.3,y+6.1,KY);kut(isik,u-.09,u+.09,v-.09,v+.09,y+6.1,y+6.9,BY);kut(taban,u-.1,u+.1,v-.1,v+.1,y+6.9,y+7,KY)}

  // ---- durak levhası ve sefer ekranı; hattın kendi durağı oyundaki yerinde durur
  const SEFER={A5:[['10','Schloss']],A3:[['5','D.-Bonhoeffer-Straße']],A1:[['2','Cappel']],B6:[['2','Klinikum'],['4','Sachsenring']],B4:[['75','Kirchhain Bahnhof'],['481','Lahntal-Sarnau']],B2:[['26','Schwarzenborn'],['481','Lahntal-Sarnau']]};
  const kutu=(w,h,d,m,x,y,q,on)=>{const o=mesh(new T.BoxGeometry(w,h,d),[KM,KM,KM,KM,m,m]);o.position.set(x,y,q);o.castShadow=false;return on.add(o),o},KM=new T.MeshStandardMaterial({color:'#c9ccce',roughness:.5}),ekranlar=[];
  for(const[ad,on]of YER){const st=stops.find(s=>s.lr==ad&&s.n=='Hauptbahnhof'),s=ad[0]=='A'?1:0,u=st?uv(...side(st.s+1,3))[0]:on+(s?1:-1),v=kenar(u)[s]+(s?-1:1),y=yer(u,v),g=new T.Group,[x,q]=xz(u,v);
    g.position.set(x,y,q);g.rotation.y=h0;kut(taban,u-.06,u+.06,v-.06,v+.06,y-.3,y+3.35,KY);
    const L=SEFER[ad],e=new T.MeshBasicMaterial({toneMapped:false,map:tex(512,208,c=>{c.fillStyle='#0c0c0d';c.fillRect(0,0,512,208);c.fillStyle='#d8dadb';c.fillRect(0,0,512,36);c.fillRect(0,190,512,18);c.fillStyle='#22262a';c.font='bold 26px Arial';c.fillText('Hauptbahnhof',12,27);c.fillText(ad,462,27);c.fillStyle='#ffb52b';c.font='bold 32px monospace';
      for(let i=0;i<4;i++){const[a,b]=L[i%L.length],t=3+i*(9+(on|0)%5);c.fillText(a,12,74+i*36,62);c.fillText(b,84,74+i*36,315);c.textAlign='right';c.fillText(t+' min',500,74+i*36);c.textAlign='left'}},false)});ekranlar.push(e);
    // ekran ve levha direkten adanın içine uzanır; yerel x: +v yönü B tarafında, -v yönü A tarafında
    const ic=s?1:-1;kutu(1.75,.71,.12,e,ic*.98,2.95,0,g);
    const l=new T.MeshStandardMaterial({roughness:.6,map:tex(192,256,c=>{c.fillStyle='#f4f4f0';c.fillRect(0,0,192,256);c.fillStyle='#0d7a3e';c.beginPath();c.arc(96,66,56,0,7);c.fill();c.fillStyle='#ffd21f';c.beginPath();c.arc(96,66,46,0,7);c.fill();c.fillStyle='#0d7a3e';c.font='bold 72px Arial';c.textAlign='center';c.fillText('H',96,92);c.fillStyle='#16181a';c.font='bold 24px Arial';c.fillText('Hauptbahnhof',96,156,180);c.font='bold 30px Arial';c.fillText('Bussteig '+ad,96,194,180);c.font='22px Arial';c.fillText(L.map(q=>q[0]).join('  '),96,230,180)},false)});
    kutu(.6,.8,.04,l,ic*.38,2.12,0,g);scene.add(vis(g,260,...orta))}

  const M=new T.MeshStandardMaterial({vertexColors:true,roughness:.75,side:T.DoubleSide}),altM=new T.MeshStandardMaterial({color:'#eef0ef',emissive:'#ffe9c8',emissiveIntensity:0,roughness:.8,side:T.DoubleSide}),camM=new T.MeshStandardMaterial({color:'#dfe8ea',transparent:true,opacity:.62,roughness:.35,depthWrite:false,side:T.DoubleSide});
  taban.mesh(M,D);ust.mesh(M,900);alt.mesh(altM,900);isik.mesh(lampHead,D);for(const m of cam.mesh(camM,D)){m.castShadow=false;noAO.push(m)}

  // ---- yolcular: çatı altında ve durak yerlerinde ayakta, banklarda oturan
  const kisi=(u,v,h,otur)=>{const p=person(otur?'o':'d'),[x,q]=xz(u,v);p.position.set(x,yer(u,v)+(otur?-.03:0),q);p.rotation.y=h;scene.add(vis(p,130,...orta))},r=(a,b)=>a+(b-a)*rnd();
  const dur=stops.filter(s=>s.n=='Hauptbahnhof').map(s=>uv(...side(s.s,3))[0]);
  for(const[a,b]of CATI)for(const f of[.27,.73])for(const s of[-1,1])if(rnd()<(mobile?.35:.75))kisi(a+(b-a)*f+r(-1.4,1.4),vm+s*.42,h0+(s>0?-Math.PI/2:Math.PI/2),true);
  for(let i=0;i<(mobile?7:20);i++){const[a,b]=CATI[i%2],s=i%4<2?1:-1,u=r(a-1,b+4),v=vm+s*r(1.7,4.3);if(dur.some(d=>Math.abs(d-u)<4&&s>0))continue;kisi(u,v,rnd()*6.28);if(i%5==0)kisi(u+.75,v+.2,rnd()*6.28)}
  return{gece(v){altM.emissiveIntensity=.16+v*.2;for(const m of ekranlar)m.color.setScalar(v?.9:1)}}}

// Bekleyen otobüslerin yeri: yalnızca güzergâhın geçmediği şeritte. [hat, son durak, x, z, yön]
const bekleyenYer=(dr,n)=>{const o=[];for(const[ad,hat,son]of[['B6','4','Sachsenring'],['A3','5','D.-Bonhoeffer-Straße'],['B4','7','Hauptbahnhof'],['A1','2','Cappel']]){const[,on]=BHF.YER.find(y=>y[0]==ad),s=ad[0]=='A'?1:0,y=s?1:-1; // y: burundan geriye doğru u yönü
    const c=u=>BHF.xz(u,BHF.kenar(u)[s]+(s?1.65:-1.65)),b=c(on+y*.4),a=c(on+y*12.1),h=Math.atan2(b[0]-a[0],b[1]-a[1]);if([0,.25,.5,.75,1].some(t=>dr(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)<3.4))continue;
    o.push([hat,son,b[0]-Math.sin(h)*OTO.on,b[1]-Math.cos(h)*OTO.on,h]);if(o.length==n)break}return o};
