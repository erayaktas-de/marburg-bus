// Yol yüzeyi: tekrar etmeyen asfalt, yıpranmış çizgiler ve iz çıkartmaları (rögar, yama, fren izi, yaprak). Yerler tahminidir, OSM'de bu veri yok.
const NOISE=`float h2(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
`;
// 0 kuru ... 1 yağmur; havaya göre game.js değiştirir
const ISLAK={value:.3};
// kind: 0 asfalt, 1 parke/kaldırım, 2 boya. track: şerit ortası uv.x=0 olan güzergâh şeridinde tekerlek izi
function yolKaplama(m,kind,track,mean){
  m.onBeforeCompile=s=>{s.uniforms.wetK=ISLAK;s.uniforms.trk={value:track};s.uniforms.mn={value:mean};s.vertexShader='varying vec3 vRP;varying vec2 vRU;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRP=position;vRU=uv;');
    let f=s.fragmentShader;const macro=`float big=vn(vRP.xz*.07),mid=vn(vRP.xz*.45+9.),fine=vn(vRP.xz*2.3);`;
    if(kind==0)f=f.replace('#include <map_fragment>',`${macro}
      // aynı doku, yere göre değişen iki kaydırmayla karıştırılır: çatlaklar her 3 m'de bir tekrar etmez
      vec2 ru=vRP.xz*.27,rx=dFdx(ru),ry=dFdy(ru);float rk=vn(vRP.xz*.16+3.)*7.,ri=floor(rk),rf=smoothstep(.25,.75,rk-ri);vec2 oa=sin(vec2(3.1,7.3)*ri)*3.,ob=sin(vec2(3.1,7.3)*(ri+1.))*3.;
      vec3 rc=mix(textureGrad(map,ru+oa,rx,ry).rgb,textureGrad(map,ru+ob,rx,ry).rgb,rf);rc=mix(mn,rc,.62);
      diffuseColor.rgb*=rc*mix(.82,1.16,big)*mix(.9,1.08,mid)*mix(.95,1.05,fine);
      float wt=(abs(vRU.x*3.)-.95)/.3;diffuseColor.rgb*=1.-trk*.16*exp(-wt*wt)*mix(.5,1.,mid);`)
     .replace('#include <normal_fragment_maps>',`vec2 rn=mix(textureGrad(normalMap,ru+oa,rx,ry).xy,textureGrad(normalMap,ru+ob,rx,ry).xy,rf)*2.-1.;normal=normalize(normal+(viewMatrix*vec4(rn.x,0.,-rn.y,0.)).xyz*.55);`);
    else if(kind==1)f=f.replace('#include <map_fragment>',`#include <map_fragment>\n${macro}diffuseColor.rgb*=mix(.78,1.14,big)*mix(.86,1.1,mid);`);
    else f=f.replace('#include <map_fragment>',`${macro}diffuseColor.rgb*=mix(.42,1.,smoothstep(.12,.5,fine*.55+mid*.45))*mix(.8,1.,big);`);
    // çukur yerler su tutar: çevresi koyu ve nemli, ortası ayna gibi; alfa yansıma geçişine maske verir
    if(kind<2)f=f.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      float pv=mid*.55+big*.33+fine*.12,pt=mix(.84,.545,wetK),damp=wetK>.01?smoothstep(pt-.13,pt,pv):0.;pud=wetK>.01?smoothstep(pt,pt+.035,pv):0.;
      diffuseColor.rgb*=1.-.42*damp-.2*pud;roughnessFactor=mix(mix(roughnessFactor,min(roughnessFactor,.62),damp),.05,step(.5,pud));`)
      .replace('#include <clearcoat_normal_fragment_begin>','normal=normalize(mix(normal,nonPerturbedNormal,pud*.96));\n#include <clearcoat_normal_fragment_begin>')
      .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=1.-5.*max(pud,wetK>.9?.22:0.);');
    s.fragmentShader='varying vec3 vRP;varying vec2 vRU;uniform float trk,wetK;float pud;uniform vec3 mn;\n'+NOISE+f};
  m.customProgramCacheKey=()=>'yol'+kind;return m}

// 4x4 çıkartma sayfası
const IZ={rogar:0,izgara:1,yama:2,yama2:3,catlak:4,catlak2:5,fren:6,yag:7,yaprak:8,yaprak2:9,toz:10,kapak:11};
function izSayfasi(T){const S=256,c=document.createElement('canvas');c.width=c.height=S*4;const g=c.getContext('2d');let sd=5;const r=()=>(sd=sd*16807%2147483647)/2147483647;
  const cell=(k,f)=>{g.save();g.beginPath();g.rect(k%4*S,(k>>2)*S,S,S);g.clip();g.translate(k%4*S,(k>>2)*S);f();g.restore()};
  const speck=(n,a,x0=0,y0=0,w=S,h=S)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${r()<.5?'10,10,10':'150,148,140'},${r()*a})`;g.fillRect(x0+r()*w,y0+r()*h,1+r()*2,1+r()*2)}};
  cell(0,()=>{g.fillStyle='rgba(28,28,29,.95)';g.beginPath();g.arc(128,128,124,0,7);g.fill();g.fillStyle='#55524e';g.beginPath();g.arc(128,128,108,0,7);g.fill();g.fillStyle='#716c66';for(let y=-5;y<6;y++)for(let x=-5;x<6;x++)if(Math.hypot(x,y)<5.2)g.fillRect(128+x*18-6,128+y*18-6,12,12);g.strokeStyle='#2a2826';g.lineWidth=5;g.beginPath();g.arc(128,128,108,0,7);g.stroke();g.fillStyle='rgba(70,40,20,.18)';g.beginPath();g.arc(128,128,108,0,7);g.fill()});
  cell(1,()=>{g.fillStyle='#3a3937';g.fillRect(8,8,240,240);g.fillStyle='#625e59';g.fillRect(22,22,212,212);g.fillStyle='#0b0b0b';for(let i=0;i<7;i++){g.fillRect(34+i*28,36,16,84);g.fillRect(34+i*28,136,16,84)}});
  for(const[k,v]of[[2,34],[3,58]])cell(k,()=>{const e=[];for(let i=0;i<40;i++){const a=i/10,q=Math.floor(a),t=a-q,j=()=>12+r()*7;e.push(q==0?[lerp2(12,244,t),j()]:q==1?[S-j(),lerp2(12,244,t)]:q==2?[lerp2(244,12,t),S-j()]:[j(),lerp2(244,12,t)])}g.beginPath();e.forEach((p,i)=>g[i?'lineTo':'moveTo'](...p));g.closePath();g.fillStyle=`rgba(${v},${v},${v+2},.8)`;g.fill();g.strokeStyle='rgba(14,14,15,.9)';g.lineWidth=7;g.stroke();g.clip();speck(2600,.35)});
  for(const k of[4,5])cell(k,()=>{const br=(x,y,a,l,w)=>{g.lineWidth=w;g.strokeStyle='rgba(16,16,17,.85)';g.beginPath();g.moveTo(x,y);for(let i=0;i<l;i++){a+=(r()-.5)*.9;x+=Math.cos(a)*9;y+=Math.sin(a)*9;g.lineTo(x,y);if(w>2&&r()<.13)q.push([x,y,a+(r()<.5?1:-1),l*.4|0,w*.6])}g.stroke()},q=[[128,0,1.57,34,k==4?6:3.5]];while(q.length)br(...q.pop())});
  cell(6,()=>{for(let x=78;x<178;x++){const e=Math.min(1,(x-78)/14,(178-x)/14);for(let y=0;y<S;y+=4){g.fillStyle=`rgba(12,12,13,${e*(.45+.35*((x>>3)%2))*(.6+r()*.4)})`;g.fillRect(x,y,1,4)}}});
  cell(7,()=>{for(let i=0;i<14;i++){const x=128+(r()-.5)*90,y=128+(r()-.5)*90,R=20+r()*50,h=g.createRadialGradient(x,y,0,x,y,R);h.addColorStop(0,'rgba(12,11,10,.4)');h.addColorStop(1,'rgba(12,11,10,0)');g.fillStyle=h;g.fillRect(0,0,S,S)}});
  // yaprak ve toz: x=256 kenarı bordür tarafı, oraya doğru sıklaşır
  for(const[k,n]of[[8,520],[9,230]])cell(k,()=>{for(let i=0;i<n;i++){const x=S-6-Math.pow(r(),2.2)*230,y=r()*S;g.save();g.translate(x,y);g.rotate(r()*7);g.fillStyle=['#7a5a2a','#8f6b2c','#5d4524','#a07c34','#4c4a26','#6e3f1f'][r()*6|0];g.beginPath();g.ellipse(0,0,4+r()*5,2+r()*2.5,0,0,7);g.fill();g.restore()}});
  cell(10,()=>{for(let i=0;i<5000;i++){const x=S-Math.pow(r(),1.8)*S,y=r()*S;g.fillStyle=`rgba(${110+r()*40|0},${100+r()*30|0},${80+r()*25|0},${.1+r()*.3})`;g.fillRect(x,y,2+r()*3,2+r()*3)}});
  cell(11,()=>{g.fillStyle='#34332f';g.fillRect(56,20,144,216);g.fillStyle='#66625c';g.fillRect(66,30,124,196);g.strokeStyle='#34332f';g.lineWidth=4;for(let i=1;i<6;i++){g.beginPath();g.moveTo(66,30+i*33);g.lineTo(190,30+i*33);g.stroke()}});
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const lerp2=(a,b,t)=>a+(b-a)*t;
