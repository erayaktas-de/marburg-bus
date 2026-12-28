// Stadtwerke Marburg'un Mercedes eCitaro'su (12 m, üç kapı). Ölçü ve boya Stadtwerke'nin fotoğraflarına göre; arka yüz fotoğrafta yok, tahmindir.
// yerel +z ileri, sağ taraf -x, başlangıç noktası arka dingil
const OTO={WB:5.9,arka:-3.4,on:8.73,kapi:[7.42,1.85,-1.92]};
function otobusKur({T,bus,merge,mesh,box,M4,prof,person,noAO,seats,doorsM,wheels,rnd,hat,son,led,head,tail}){
  const W=1.275,RED='#a3162b',WH='#f4f5f4',BK='#0e1114',DK='#22272d',BLUE='#2b5c94',LEN=12.13,CX=T.SRGBColorSpace;
  // metre birimiyle çizilen boya dokusu: sol üst köşe (0,üst)
  const boya=(w,y0,y1,pw,ph,f)=>{const c=document.createElement('canvas');c.width=pw;c.height=ph;const g=c.getContext('2d');g.scale(pw/w,ph/(y1-y0));
    f({g,R(col,x,a,b,y,r=0){g.fillStyle=col;g.beginPath();g.roundRect(x,y1-y,b,y-a,r);g.fill()},C(col,x,y,r,lw){g.beginPath();g.arc(x,y1-y,r,0,7);if(lw){g.lineWidth=lw;g.strokeStyle=col;g.stroke()}else{g.fillStyle=col;g.fill()}},
      Y(t,x,y,h,col,al='left',font='bold 100px Arial'){g.save();g.translate(x,y1-y);g.scale(h/72,h/72);g.font=font;g.textAlign=al;g.fillStyle=col;g.fillText(t,0,0);g.restore()}});
    const t=new T.CanvasTexture(c);t.colorSpace=CX;t.anisotropy=8;return t};
  const lak=map=>new T.MeshStandardMaterial({map,roughness:.24,metalness:.05,side:T.DoubleSide,alphaTest:.5});
  // yan yüz: alt panel + camlar. sol ön uçta başlar, sağ arka uçta
  const seg={'1':[[-3.17,8.24]],'-1':[[-3.17,-2.57],[-1.27,1.2],[2.5,6.77],[8.07,8.24]]},camM=new T.MeshStandardMaterial({color:'#0c1316',transparent:true,opacity:.52,roughness:.04,metalness:.2,depthWrite:false,side:T.DoubleSide}),on=new T.MeshStandardMaterial({color:'#9fb8c4',transparent:true,opacity:.2,roughness:.04,metalness:.3,depthWrite:false,side:T.DoubleSide});
  const parts=[];const cam=(g,m,p,ry)=>{const o=new T.Mesh(g,m);o.position.set(...p);o.rotation.y=ry;bus.add(o);noAO.push(o)};
  for(const s of[1,-1]){const X=z=>s>0?OTO.on-z:z-OTO.arka,ry=s*Math.PI/2,z0=s>0?OTO.on:OTO.arka;
    const map=boya(LEN,.3,1.27,2048,256,({g,R,C,Y})=>{R(WH,0,.3,LEN,1.27);
      // kırmızı etek ön tekerin önünde başlar, arkaya doğru yükselir
      g.fillStyle=RED;g.beginPath();const P=(z,y)=>g.lineTo(X(z),1.27-y);P(7.9,.3);P(7.7,.54);P(5.9,.62);P(-3.4,.7);P(-3.4,.3);g.fill();
      for(const z of[4.6,3.5,-1.1])R('#c9cccc',X(z)-.004,.3,.008,1.24);R('#d5d8d8',0,.7,LEN,.706);
      Y('STADTWERKE',X(s>0?4.15:2.7),.41,.115,'#fff');Y('MARBURG',X(s>0?2.6:4.25),.41,.115,'#fff');Y('m',X(s>0?2.9:3.95),.4,.17,'#fff','left','italic bold 100px Georgia');
      for(const z of[7.2,4.9,3.2,1,-1.2,-2.9])R('#ff9a1f',X(z)-.05,.72,.1,.76);Y('211',X(s>0?6.75:6.72),.86,.09,RED,s>0?'left':'right');
      if(s<0){C('#1f63b5',X(6.62),1.13,.05);C('#1f63b5',X(2.62),1.13,.05)}}),m=lak(map);
    for(const[a,b]of seg[s]){const xa=Math.min(X(a),X(b)),xb=Math.max(X(a),X(b)),sh=new T.Shape,pt=[[xa,.32]];
      for(const c of[X(0),X(OTO.WB)].sort((p,q)=>p-q))if(c>xa&&c<xb){pt.push([c-.62,.32]);for(let i=0;i<=12;i++){const f=Math.PI*(1-i/12);pt.push([c+Math.cos(f)*.62,.48+Math.sin(f)*.62])}pt.push([c+.62,.32])}
      pt.push([xb,.32],[xb,1.27],[xa,1.27]);sh.setFromPoints(pt.map(p=>new T.Vector2(...p)));const g=new T.ShapeGeometry(sh),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/LEN,(u.getY(i)-.3)/.97);
      const o=mesh(g,m);o.position.set(s*W,0,z0);o.rotation.y=ry;bus.add(o);
      const l=b-a,zc=(a+b)/2;cam(new T.PlaneGeometry(l,1.26),camM,[s*(W+.002),1.9,zc],ry);
      parts.push([box(.05,.3,l),BK,M4(s*1.25,2.66,zc)]);
      for(let k=0,n=Math.max(1,Math.round(l/1.5));k<=n;k++)parts.push([box(.04,1.3,.09),BK,M4(s*1.235,1.9,a+(k/n)*l+(k?k==n?-.05:0:.05))])}
    for(const z of[0,OTO.WB])parts.push([box(.04,.85,1.26),DK,M4(s*.93,.72,z)],[box(.34,.04,1.26),DK,M4(s*1.1,1.13,z)])}
  for(const z of OTO.kapi)parts.push([box(.06,.32,1.32),BK,M4(-1.25,2.66,z)],[box(.1,.03,1.28),'#ffd21f',M4(-1.2,.43,z)]);
  // çatı: iki yanda akü örtüsü kirişleri, arada akü ve klima üniteleri, önde aşağı kıvrılan alın
  const at=(p,x)=>{p[2]=M4(x);return p},ust=[[-3.2,2.95],[8.08,2.95],[7.98,3.03],[7.75,3.12],[7.4,3.2],[6.9,3.28],[6.2,3.33],[5.4,3.35],[-2.6,3.35],[-2.95,3.3],[-3.13,3.18],[-3.2,3.05]];
  parts.push(prof([[-3.22,2.8],[8.22,2.8],[8.12,2.97],[7.8,3.1],[-3.1,3.1],[-3.22,2.95]],2.5,WH),at(prof(ust,.36,WH),1.07),at(prof(ust,.36,WH),-1.07),prof([[5.7,3],[8.08,2.95],[7.98,3.03],[7.75,3.12],[7.4,3.2],[6.9,3.28],[6.2,3.33],[5.7,3.34]],2,WH),prof([[-3.2,2.95],[-2.3,3],[-2.3,3.34],[-2.6,3.35],[-2.95,3.3],[-3.13,3.18],[-3.2,3.05]],2,WH));
  for(const z of[-1.35,.35,2.05])parts.push([box(1.68,.16,1.5),'#c3c8ca',M4(0,3.18,z)],[box(.05,.02,1.3),'#8d9498',M4(.4,3.27,z)],[box(.05,.02,1.3),'#8d9498',M4(-.4,3.27,z)]);
  parts.push([box(1.68,.19,2.5),'#dfe2e2',M4(0,3.19,4.35)]);for(const x of[-.42,.42])parts.push([new T.CylinderGeometry(.27,.27,.03,18),'#3a4045',M4(x,3.3,3.85)]);
  // iç mekân
  parts.push([box(2.5,.1,11.3),'#4a4d50',M4(0,.37,2.5)],[box(2.4,.03,11),'#dfe3e4',M4(0,2.79,2.4)]);
  for(let i=0;i<9;i++)for(const x of[-.95,-.5,.5,.95]){const z=-2.75+i*.98;if(z>5||Math.abs(x)>.9&&Math.abs(z)<.9||x<0&&(z<-.95||z>.85&&z<2.85))continue;parts.push([box(.42,.08,.42),BLUE,M4(x,.95,z)],[box(.42,.62,.07),BLUE,M4(x,1.28,z-.2)],[box(.06,.5,.3),DK,M4(x,.7,z)]);seats.push([x,z])}
  for(const z of[-1.2,1.1,2.6,4.6,6.5])for(const x of z>6?[-.4]:[-.32,.32])parts.push([new T.CylinderGeometry(.02,.02,2.4,6),'#ffd21f',M4(x,1.6,z)]);
  parts.push([box(2.25,.5,.42),DK,M4(0,1.02,8.12)],[box(1.1,.24,.3),'#171b20',M4(.55,1.33,8.02)],[box(.5,.12,.5),DK,M4(.55,.98,7)],[box(.5,.75,.1),DK,M4(.55,1.4,6.75)],[box(.05,.9,1.1),'#5c666e',M4(.02,1,7.05)],[box(1.2,1.5,.05),'#5c666e',M4(.65,1.15,6.45)]);
  // dış ayna kolları: çatı köşesinden öne uzanır (aynalar aynaKur'da)
  for(const s of[1,-1])parts.push([box(.05,.05,.8),BK,M4(s*1.24,2.72,8.6)],...(s>0?[[box(.22,.05,.05),BK,M4(1.3,2.72,8.98)],[box(.05,.34,.05),BK,M4(1.36,2.56,8.98)]]:[[box(.34,.05,.05),BK,M4(-1.1,2.72,8.98)],[box(.05,.34,.05),BK,M4(-.95,2.56,8.98)]]));
  bus.add(mesh(merge(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.05})));

  // ön ve arka yüz: köşeleri yuvarlanan kavisli yama
  const FZ=(x,y)=>OTO.on-.14*x*x-.27*(Math.abs(x)/W)**8-Math.max(0,y-1.2)*.07,RZ=(x,y)=>OTO.arka+.23*(Math.abs(x)/W)**8+Math.max(0,y-1.6)*.05;
  const yama=(x0,x1,y0,y1,mat,off,arka)=>{const g=new T.PlaneGeometry(1,1,24,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=(p.getX(i)+.5)*(x1-x0)+x0,y=(p.getY(i)+.5)*(y1-y0)+y0;arka?p.setXYZ(i,-x,y,RZ(x,y)-off):p.setXYZ(i,x,y,FZ(x,y)+off)}g.computeVertexNormals();const o=mesh(g,mat);bus.add(o);return o};
  const plaka=({R,Y},x,y)=>{R('#15181a',x-.27,y-.065,.54,y+.065);R('#fff',x-.26,y-.055,.52,y+.055);R('#1c4fa0',x-.26,y-.055,.045,y+.055);Y('MR VB 211E',x+.02,y-.034,.068,'#111','center')};
  const onY=boya(2*W,.3,3,1024,1024,q=>{const{g,R,C,Y}=q;R(WH,0,.3,2*W,3);R(BK,.09,.73,2*W-.18,2.95,.13);
    g.globalCompositeOperation='destination-out';R('#000',.13,1.3,2*W-.26,2.5,.07);g.globalCompositeOperation='source-over';
    for(const y of[1.0,1.09])for(const x of[.26,W+.17])R('#c9ced1',x,y,W-.43,y+.018);C('#d9dde0',W,1.05,.125,.018);for(let i=0;i<3;i++){const a=i*2.094-Math.PI/2;g.strokeStyle='#d9dde0';g.lineWidth=.02;g.beginPath();g.moveTo(W,3-1.05);g.lineTo(W+Math.cos(a)*.12,3-1.05+Math.sin(a)*.12);g.stroke()}
    for(const x of[.13,2*W-.45])R('#6d767c',x,.78,.32,.92,.03);R(BK,.2,.42,.2,.52,.02);R(BK,2*W-.4,.42,.2,.52,.02);Y('211',.47,.44,.1,RED);for(let i=0;i<3;i++){C('#1f63b5',.7+i*.11,.48,.048);C('#fff',.7+i*.11,.495,.014);R('#fff',.688+i*.11,.45,.024,.482)}plaka(q,W,.47);R('#b9bdbd',0,.36,2*W,.366)});
  yama(-W,W,.3,3,Object.assign(lak(onY),{side:T.FrontSide}),0);yama(-W,W,.3,3,new T.MeshStandardMaterial({map:onY,color:'#15181b',side:T.BackSide,alphaTest:.5}),-.01);
  noAO.push(Object.assign(yama(-W+.12,W-.12,1.28,2.52,on,.002),{castShadow:false}));
  for(const s of[-1,1])yama(...(s<0?[-1.13,-.84]:[.84,1.13]),.81,.89,head,.012);
  const arkaY=boya(2*W,.3,3,1024,1024,q=>{const{R,Y}=q;R(WH,0,.3,2*W,3);R(RED,0,.3,2*W,.66);R(BK,.16,2.0,2*W-.32,2.86,.1);R('#dcdfdf',.33,.82,1.89,1.9,.04);R(WH,.34,.83,1.87,1.89,.04);for(let i=0;i<7;i++)R('#4d5458',.5,.9+i*.05,1.55,.92+i*.05);Y('STADTWERKE MARBURG',W,.4,.11,'#fff','center');plaka(q,W,.74);Y('eCitaro',1.75,1.72,.09,'#7d868b');Y('211',.42,1.72,.1,RED);for(const x of[.07,2*W-.25])R('#3a0f12',x,.85,.18,1.78,.04)});
  yama(-W,W,.3,3,lak(arkaY),0,true);for(const s of[-1,1])yama(...(s<0?[-1.19,-1.05]:[1.05,1.19]),1.12,1.72,tail,.012,true);

  // LED tabelalar: fotoğraftaki kırmızımsı turuncu
  const LED=(w,h,t,n)=>new T.MeshBasicMaterial({toneMapped:false,map:boya(w,0,h,1024,1024*h/w|0,({g,R,Y})=>{R('#0a0a0b',0,0,w,h);g.save();const f=h*.62,p=72/f;g.translate(.06,h*.8);g.scale(1/p,1/p);g.font='bold 100px Arial';g.fillStyle='#ff5a2a';g.fillText(t,0,0,(w-.12)*p);g.restore();g.fillStyle='rgba(0,0,0,.35)';for(let x=0;x<w;x+=h/n)g.fillRect(x,0,h/n*.28,h);for(let y=0;y<h;y+=h/n)g.fillRect(0,y,w,h/n*.28)})});
  yama(-1.02,1.02,2.57,2.88,LED(2.04,.31,`${hat} ${son}`,18),.006);yama(-.95,-.35,2.45,2.75,LED(.6,.3,hat,18),.006,true);
  {const o=new T.Mesh(new T.PlaneGeometry(1.5,.22),LED(1.5,.22,`${hat} ${son}`,16));o.position.set(-W-.012,2.38,5.7);o.rotation.y=-Math.PI/2;bus.add(o);const l=o.clone();l.position.x*=-1;l.rotation.y*=-1;bus.add(l)}

  // kapılar: siyah çerçeveli cam kanatlar
  for(const z of OTO.kapi)for(const s of[-1,1]){const g=new T.Group;g.add(mesh(merge([[box(.05,2.08,.05),BK,M4(0,1.46,.3)],[box(.05,2.08,.05),BK,M4(0,1.46,-.3)],[box(.05,.07,.64),BK,M4(0,2.47)],[box(.05,.1,.64),BK,M4(0,.46)],[new T.CylinderGeometry(.014,.014,.9,6),'#ffd21f',M4(.06,1.35,-s*.2)]])));const c=new T.Mesh(new T.PlaneGeometry(.56,1.95),camM);c.rotation.y=Math.PI/2;c.position.y=1.47;noAO.push(c);g.add(c);g.position.set(-1.25,0,z+s*.325);g.userData={z:z+s*.325,s};bus.add(g);doorsM.push(g)}
  for(const x of[-.55,.55]){const l=new T.Mesh(box(.09,.03,9.6),led);l.position.set(x,2.76,2);bus.add(l)}
  const wg=merge([[new T.CylinderGeometry(.48,.48,.28,28),'#15171a',M4(0,0,0,0,0,Math.PI/2)],[new T.CylinderGeometry(.29,.29,.29,20),'#c9cdd0',M4(0,0,0,0,0,Math.PI/2)],[new T.CylinderGeometry(.12,.12,.33,12),'#8b9196',M4(0,0,0,0,0,Math.PI/2)],...Array.from({length:10},(_,i)=>[box(.31,.035,.035),'#5b6166',M4(0,Math.cos(i*.628)*.2,Math.sin(i*.628)*.2)])]);
  for(const z of[0,OTO.WB])for(const x of[-1.12,1.12]){const p=new T.Group,w=mesh(wg);p.add(w);p.position.set(x,.48,z);p.userData={f:z>0,w,x,z};bus.add(p);wheels.push(p)}
  const sw=new T.Group,rim=mesh(new T.TorusGeometry(.23,.02,8,28),new T.MeshStandardMaterial({color:'#111'})),sp0=new T.Group;sw.add(rim,mesh(box(.42,.05,.02),rim.material));sp0.position.set(.55,1.2,7.67);sp0.rotation.x=.95;sp0.add(sw);bus.add(sp0);
  const dashC=document.createElement('canvas');dashC.width=512;dashC.height=128;const dashT=new T.CanvasTexture(dashC);dashT.colorSpace=CX;const d=new T.Mesh(new T.PlaneGeometry(.72,.18),new T.MeshBasicMaterial({map:dashT,toneMapped:false}));d.position.set(.55,1.53,7.86);d.rotation.set(0,Math.PI,0);d.rotateX(-.35);bus.add(d);
  const sit=()=>{const p=person('o');p.position.y=.53;return p},driver=sit();driver.position.set(.55,.55,7.05);bus.add(driver);
  seats.sort(()=>rnd()-.5);for(const s of seats){const p=sit();p.position.x=s[0];p.position.z=s[1];p.visible=false;bus.add(p);s.p=p}
  return{sw,dashC,dashT,driver}}
// çalışan aynalar: arkaya bakan küçük kameralar dokuya çizer, yalnızca sürücü kamerasında, iki karede bir ayna.
// 260 m'den ötesi çizilmez; gökyüzü küresi o sırada dikizin 60 m uzaklığına da sığacak kadar (50 m) küçülür
function aynaKur({T,bus,mesh,box,mobile}){const goz=new T.Vector3(.55,2.02,7.2),kasa=new T.MeshStandardMaterial({color:'#0e1114',roughness:.4}),mat=new T.MeshStandardMaterial({color:'#8b9aa3',roughness:.08,metalness:.9});
  // ayna yeri, en, boy, kamera yeri, dışa ve aşağı açı, dikey görüş, uzaklık, doku boyu
  const A=[[[1.34,2.16,8.98],.27,.46,[1.42,2.16,8.9],-.16,-.17,46,260,320],[[-.95,2.16,8.98],.3,.46,[-1.42,2.16,8.9],.16,-.17,46,260,320],[[.05,2.27,8.3],.46,.16,[.05,2.27,8.22],0,-.2,36,60,144]].map(([p,w,h,k,yan,egim,fov,far,ph])=>{
    const o=new T.Group,yuz=new T.PlaneGeometry(w,h),u=yuz.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,1-u.getX(i)); // ayna görüntüsü ters çevrilir
    const rt=new T.WebGLRenderTarget(Math.round(ph*w/h*(mobile?.6:1)),Math.round(ph*(mobile?.6:1)),{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cam=new T.PerspectiveCamera(fov,w/h,.12,far),cam3=new T.Mesh(yuz,new T.MeshBasicMaterial({map:rt.texture,color:'#e4eaec'})),bos=new T.Mesh(yuz,mat),kutu=mesh(box(w+.04,h+.04,.07),kasa);
    kutu.position.z=-.045;bos.position.z=-.006;o.add(kutu,bos,cam3);o.position.set(...p);o.lookAt(goz);cam3.visible=false;bus.add(o);cam.position.set(...k);cam.rotation.set(egim,yan,0,'YXZ');bus.add(cam);return{rt,cam,yuz:cam3,hazir:false}});
  let sira=0,ara=false;return{ciz(ren,scene,acik,sky){for(const a of A)a.yuz.visible=false;if(!acik){for(const a of A)a.hazir=false;return}
    // açılınca üçü birden, sonra iki karede bir sırayla (yan aynalar dikizden sık)
    const L=A.some(a=>!a.hazir)?A:(ara=!ara)?[]:[A[[0,1,0,1,2][sira++%5]]];sky.scale.setScalar(.025);for(const a of L){ren.setRenderTarget(a.rt);ren.render(scene,a.cam);a.hazir=true}
    sky.scale.setScalar(1);if(L.length)ren.setRenderTarget(null);for(const a of A)a.yuz.visible=true},A}}
