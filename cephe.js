// Bina cepheleri: pencere çeşitleri, camın arkasında oda (interior mapping), Fachwerk. Desenler çizimdir, gerçek cephe fotoğrafı değildir.
// Duvar uv'si hücre birimindedir: u tam kısmı 64*bina + sütun, v tam kısmı kat (0 zemin; 100 ve üstü pencere istemeyen duvar)
// Desen sayfası 4x4 hücre, kanallar ağırlıktır: R ahşap/boyalı doğrama, G çerçeve/taş, B cam, A gölge; kalan sıvadır
function cepheMalzemeleri(T,PH,mobile){
  const S=mobile?256:512,W=S*4,CL={w:'#000',b:'#f00',f:'#0f0',g:'#00f'},U={dayK:{value:.3},lampK:{value:0}};
  let sd=9;const r=()=>(sd=sd*16807%2147483647)/2147483647;
  const sheet=paint=>{const mk=()=>{const c=document.createElement('canvas');c.width=c.height=W;return c.getContext('2d',{willReadFrequently:true})},m=mk(),a=mk();m.fillStyle='#000';m.fillRect(0,0,W,W);a.fillStyle='rgb(204,204,204)';a.fillRect(0,0,W,W);
    const gr=s=>{const v=Math.min(255,s*204|0);return`rgb(${v},${v},${v})`};
    const D={R(c,s,x,y,w,h){m.fillStyle=CL[c];a.fillStyle=gr(s);for(const g of[m,a])g.fillRect(x*S,y*S,w*S,h*S)},
      P(c,s,f){m.fillStyle=CL[c];a.fillStyle=gr(s);for(const g of[m,a]){g.beginPath();f(g,S);g.fill()}},
      L(c,s,x0,y0,x1,y1,w){m.strokeStyle=CL[c];a.strokeStyle=gr(s);for(const g of[m,a]){g.lineWidth=w*S;g.beginPath();g.moveTo(x0*S,y0*S);g.lineTo(x1*S,y1*S);g.stroke()}},
      // kanatlı pencere: n sütun, rows satır oranları; tr söve, sill denizlik
      win(x,y,w,h,{n=2,rows=[.34,.66],tr=.028,ts=.92,sill=1,cls='f'}={}){if(tr)this.R(cls,ts,x-tr,y-tr,w+2*tr,h+2*tr);this.R('f',.3,x-.004,y-.006,w+.008,h+.006);this.R('f',1.02,x,y+.008,w,h-.008);const b=.013,pw=(w-b*(n+1))/n;let py=y+.008+b;for(const q of rows){const ph=(h-.008-b*(rows.length+1))*q;for(let i=0;i<n;i++){const px=x+b+i*(pw+b);this.R('g',1,px,py,pw,ph);this.R('g',.45,px,py,pw,.012);this.R('g',.6,px,py,.006,ph)}py+=ph+b}
        if(sill){this.R('f',.8,x-.045,y+h+.004,w+.09,.022);this.R('w',.55,x-.04,y+h+.026,w+.08,.022)}},
      arch(c,s,x,y,w,h){this.P(c,s,(g,S)=>{g.moveTo(x*S,(y+h)*S);g.lineTo(x*S,(y+w*.8)*S);g.quadraticCurveTo(x*S,(y+w*.25)*S,(x+w/2)*S,y*S);g.quadraticCurveTo((x+w)*S,(y+w*.25)*S,(x+w)*S,(y+w*.8)*S);g.lineTo((x+w)*S,(y+h)*S)})},
      door(x,y,w){const h=1-y;this.R('f',.8,x-.035,y-.035,w+.07,h+.035);this.R('b',1.5,x,y,w,h);this.R('g',1,x+.02,y+.02,w-.04,.09);for(const q of[0,1])for(const z of[.16,.42]){const X=x+w*(.1+q*.45),pw=w*.35;this.R('b',.7,X,y+z*h/.72,pw,h*.27);this.R('b',1.25,X+.008,y+z*h/.72+.008,pw-.012,h*.27-.012)}this.R('f',.25,x+w*.5-.006,y+.13,.008,h-.13);this.R('f',.6,x-.05,.965,w+.1,.035)},
      shop(cls){this.R(cls,1,.05,.12,.9,.13);this.R('f',.45,.05,.25,.9,.02);this.R(cls,.85,.05,.27,.9,.73);this.R('g',1,.08,.29,.4,.55);this.R('g',1,.5,.29,.18,.55);this.R('g',1,.71,.29,.2,.62);this.R('g',.45,.08,.29,.83,.02);this.R('f',.4,.89,.6,.012,.08)}};
    for(let k=0;k<16;k++){for(const g of[m,a]){g.save();g.translate(k%4*S,(k>>2)*S);g.beginPath();g.rect(0,0,S,S);g.clip()}paint(D,k%4,k>>2);m.restore();a.restore()}
    const q=m.getImageData(0,0,W,W).data,s=a.getImageData(0,0,W,W).data;for(let i=3;i<q.length;i+=4)q[i]=s[i-1];
    const t=new T.DataTexture(new Uint8Array(q.buffer),W,W,T.RGBAFormat);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t};

  // sıvalı ev: satır 0 zemin, 1-2 sekiz üst kat biçimi, 3 boş
  const plaster=(d,c,y)=>{if(y==3)return;if(y==0){if(c<2)d.win(.31,.26,.38,.44,{rows:c?[1]:[.3,.7]});else if(c==2)d.door(.32,.22,.36);else d.shop('b');return}
    const k=(y-1)*4+c;if(k==0)d.win(.32,.24,.36,.47);
    if(k==1){d.win(.34,.24,.32,.47,{rows:[1]});for(const x of[.155,.68]){d.R('b',1.1,x,.23,.165,.49);for(let i=0;i<15;i++)d.R('b',.65,x+.015,.25+i*.03,.135,.01)}}
    if(k==2){d.win(.17,.25,.24,.45,{n:1,rows:[.3,.7]});d.win(.59,.25,.24,.45,{n:1,rows:[.3,.7]})}
    if(k==3)d.win(.24,.25,.52,.44,{n:3,rows:[1]});
    if(k==4)d.win(.34,.26,.32,.42,{rows:[.25,.375,.375],tr:.05,ts:.62});
    if(k==5){d.win(.31,.2,.38,.68,{rows:[.7,.3],sill:0});d.R('f',.35,.27,.6,.46,.014);for(let i=0;i<12;i++)d.R('f',.35,.275+i*.04,.6,.008,.3)}
    if(k==6){d.R('f',.75,.3,.2,.4,.06);d.win(.32,.26,.36,.44,{rows:[1]})}
    if(k==7){d.R('f',.68,.27,.17,.46,.045);d.win(.33,.24,.34,.47,{tr:.04,ts:.75})}};

  // Fachwerk: eşik, taban, köşe ve pencere dikmeleri hücre kenarında birleşir; payandalar hücreye göre değişir
  const timber=(d,c,y)=>{const B=[[0,.03,1,.03,.062],[0,.968,1,.968,.066]],beams=()=>{for(const[a,b,e,f,w]of B)d.L('w',.62,a+.006,b+.008,e+.006,f+.008,w*.84);for(const[a,b,e,f,w]of B){const s=.78+r()*.4;d.L('b',s,a,b,e,f,w*.84);const l=Math.hypot(e-a,f-b),nx=-(f-b)/l,ny=(e-a)/l;for(let i=0;i<4;i++){const o=(r()-.5)*w*.75;d.L('b',s*(.72+r()*.2),a+nx*o,b+ny*o,e+nx*o,f+ny*o,.0035)}}};
    const ends=()=>B.push([0,0,0,1,.075],[1,0,1,1,.075]);
    if(y==0&&c){B.splice(1);beams();if(c==1)d.win(.3,.3,.4,.42,{rows:[.3,.7],tr:.045,ts:.62});if(c==2)d.door(.31,.24,.38);if(c==3)d.shop('b');return}
    const k=y==0?4:y==3?8+c:(y-1)*4+c;
    if(k<8&&k!=7){B.push([.27,.03,.27,.97,.05],[.73,.03,.73,.97,.05],[0,.66,1,.66,.045],[.27,.215,.73,.215,.045]);
      if(k==0||k==3)B.push([.29,.95,.71,.68,.042],[.29,.68,.71,.95,.042]);
      if(k==1)B.push([.03,.95,.25,.05,.05],[.97,.95,.75,.05,.05]);
      if(k==2)B.push([.03,.27,.25,.05,.045],[.97,.27,.75,.05,.045],[.03,.68,.25,.95,.045],[.97,.68,.75,.95,.045]);
      if(k==3)B.push([.03,.64,.25,.06,.045],[.97,.64,.75,.06,.045]);
      if(k==5)B.push([.03,.95,.25,.68,.04],[.03,.68,.25,.95,.04],[.97,.95,.75,.68,.04],[.97,.68,.75,.95,.04]);
      if(k==6)B.push([.03,.95,.25,.05,.05],[.5,.68,.5,.95,.04]);ends();beams();
      d.win(.3,.245,.4,.385,{rows:[.333,.333,.334],tr:.012,ts:1,sill:0});d.R('f',.85,.285,.632,.43,.016)}
    if(k==7){B.push([.5,.03,.5,.97,.055],[.07,.95,.47,.28,.05],[.93,.95,.53,.28,.05],[.25,.05,.48,.33,.045],[.75,.05,.52,.33,.045],[0,.5,1,.5,.045]);ends();beams()}
    if(k>=8){B.push([.5,.03,.5,.97,.05],[0,.5,1,.5,.045]);if(k==9)B.push([.03,.95,.48,.53,.042],[.52,.53,.97,.95,.042]);if(k==10)B.push([.03,.47,.48,.05,.042],[.97,.47,.52,.05,.042]);if(k==11)B.push([.03,.95,.48,.05,.045],[.97,.95,.52,.05,.045]);ends();beams()}};

  // kumtaşı kilise ve şato
  const stone=(d,c,y)=>{if(y==3||y==0&&c<2)return;if(y==0&&c==2){d.arch('f',.6,.24,.14,.52,.86);d.arch('f',.35,.29,.2,.42,.8);d.arch('b',1.3,.33,.26,.34,.74);d.R('f',.2,.495,.32,.01,.68);return}
    if(c%2==0){const w=c?.3:.36,x=.5-w/2;d.arch('f',.72,x-.05,.08,w+.1,.8);d.arch('f',.45,x-.012,.115,w+.024,.755);d.arch('g',.9,x,.13,w,.74);if(!c){d.R('f',.7,.49,.13,.02,.74);d.R('f',.7,x,.36,w,.018)}for(let i=1;i<9;i++)d.R('g',.4,x+.01,.36+i*.055,w-.02,.004)}
    else{d.R('f',.72,.29,.2,.42,.58);d.win(.33,.24,.34,.5,{rows:[.4,.6],tr:0,sill:0});d.R('f',.72,.485,.24,.03,.5);d.R('f',.72,.33,.43,.34,.03)}};

  // yeni yapı: geniş camlar, balkon, bant pencere
  const modern=(d,c,y)=>{if(y==3)return;if(y==0){if(c<2)d.win(.14,.28,.72,.42,{n:3,rows:[1],tr:.01});else if(c==2){d.R('f',.5,.1,.14,.8,.05);d.win(.2,.19,.6,.81,{n:4,rows:[1],tr:0,sill:0})}else d.win(.04,.2,.92,.7,{n:3,rows:[1],tr:0});return}
    const k=(y-1)*4+c;if(k==0)d.win(.1,.27,.8,.44,{n:3,rows:[1],tr:.01});if(k==1){d.R('f',.62,0,.25,1,.49);d.win(0,.27,1,.44,{n:4,rows:[1],tr:0})}
    if(k==2){d.win(.1,.27,.34,.44,{rows:[1],tr:.01});d.win(.58,.27,.3,.44,{n:1,rows:[1],tr:.01})}
    if(k==3){d.R('w',.55,.06,.08,.88,.86);d.win(.12,.14,.76,.8,{n:3,rows:[1],tr:0,sill:0});d.R('f',.95,.03,.56,.94,.36);d.R('f',.5,.03,.55,.94,.012);d.R('w',.6,.03,.92,.94,.04)}
    if(k==4){d.win(.08,.24,.38,.5,{n:1,rows:[1],tr:.008});d.win(.54,.24,.38,.5,{n:1,rows:[1],tr:.008})}
    if(k==5){d.R('b',1.1,.06,.25,.88,.5);d.win(.22,.27,.56,.46,{n:2,rows:[1],tr:0})}
    if(k==6)d.win(.05,.2,.9,.58,{n:4,rows:[.75,.25],tr:.008});if(k==7){d.win(.2,.27,.6,.44,{n:2,rows:[1],tr:.01});d.R('f',.7,.2,.21,.6,.05)}};

  const frag=`
varying vec2 vF;varying vec3 vWP;uniform sampler2D atl,det;uniform float kd,dayK,lampK,detL;
float hh(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float gGl;vec3 gIn;vec2 gTilt;
// camdan bakan ışın 1x1x1'lik odanın hangi yüzeyine çarpar
vec3 room(vec2 f,vec3 rd,vec3 id,float lit){float a=hh(id+7.),b=hh(id+13.),c=hh(id+23.);vec3 p=vec3(f,0.),t=(step(vec3(0.),rd)-p)/(abs(rd)+1e-4)*sign(rd+1e-6);float m=min(t.x,min(t.y,t.z));vec3 h=p+rd*m;
  vec3 wc=mix(mix(vec3(.75,.7,.6),vec3(.62,.68,.7),step(.5,a)),vec3(.72,.5,.38),step(.8,b)),o;
  if(m==t.z){o=wc;float x=h.x-.15-a*.5;if(h.y<.42+b*.35&&x>0.&&x<.3)o=mix(vec3(.2,.12,.07),vec3(.55,.5,.45),step(.6,c))*(.7+.3*step(.5,fract(h.y*7.)));vec2 q=abs(h.xy-vec2(.3+c*.4,.66));if(q.x<.09&&q.y<.07)o=vec3(a,.4,b)*.6;}
  else if(m==t.x)o=wc*.78;else o=rd.y>0.?vec3(.85):vec3(.3,.2,.12);
  vec3 lc=mix(vec3(1.,.66,.33),vec3(1.,.86,.66),c);float ld=length(h-vec3(.5,.85,.5));
  return o*(lit*lampK*lc*(.35+.5/(.25+ld*ld*2.))+dayK*mix(1.,.1,h.z));}
`;
  const main=`{
  vec2 id=floor(vF),f=fract(vF),gx=dFdx(vF),gy=dFdy(vF);vec3 px=dFdx(vWP),py=dFdy(vWP);
  float B=floor(id.x/64.),hb=hh(vec3(B,3.,7.)),hc=hh(vec3(id,1.)),hx=hh(vec3(id.x,B,5.));vec2 q;bool no=id.y<0.||id.y>49.;
  if(no)q=vec2(floor(hc*4.),3.);
  else if(id.y<.5)q=vec2(kd==2.?(hc<.12?2.:0.):hc<.15?2.:hc>(kd==1.?.62:kd==3.?.85:.95)?3.:floor(hb*2.),0.);
  else{float s=floor(kd==1.&&hc<.18?hx*8.:hb*8.);q=vec2(mod(s,4.),1.+floor(s/4.));if(kd!=1.&&hx<(kd==2.?.45:.07))q.y=3.;}
  vec4 a=textureGrad(atl,(q+clamp(vec2(f.x,1.-f.y),.006,.994))/4.,vec2(gx.x,-gx.y)/4.,vec2(gy.x,-gy.y)/4.);
  float sh=pow(a.a*1.25,2.2),y=vF.y>49.?9.:vF.y*3.;vec3 dt=texture2D(det,vF*.8).rgb;float d=dot(dt,vec3(.3,.59,.11))/detL,n1=dot(texture2D(det,vec2(vWP.x+vWP.z,vWP.y)*.045).rgb,vec3(.3,.59,.11))/detL;
  // panjur: bazı pencereler yarı kapalı
  if(kd!=2.&&!no&&hc>.8&&kd!=1.&&id.y>.5&&f.y>.95-(hc-.8)*2.6){a.g+=a.b;a.b=0.;sh*=.75+.25*step(.25,fract(f.y*34.));}
  vec3 wall=vColor*mix(1.,d,kd==2.?.8:.16)*mix(.86,1.06,smoothstep(.75,1.2,n1));
  wall*=mix(.7,1.,smoothstep(-.1,1.3,y+n1-1.));if(kd!=1.)wall=mix(wall,vec3(.2,.19,.175)*d,.75*(1.-smoothstep(.5,.54,y))*step(.0,y));
  vec3 bc=kd==1.?(hb<.45?vec3(.125,.07,.042):hb<.7?vec3(.2,.065,.042):hb<.82?vec3(.075,.066,.06):vec3(.22,.13,.065)):(hb<.3?vec3(.09,.05,.03):hb<.5?vec3(.05,.11,.07):hb<.7?vec3(.08,.12,.17):vec3(.25,.24,.22));
  vec3 fc=kd==2.?vColor*.95:vec3(.7,.69,.65);
  diffuseColor.rgb=sh*(wall*max(0.,1.-a.r-a.g-a.b)+bc*a.r*mix(1.,d,.4)+fc*a.g);gGl=a.b;
  // oda: teğet, uv ve konum türevlerinden
  vec3 N=normalize(cross(px,py)),V=normalize(vWP-cameraPosition);vec3 Tn=(px*gy.y-py*gx.y);Tn*=sign(gx.x*gy.y-gy.x*gx.y);Tn=normalize(Tn+1e-9);
  gTilt=(vec2(hh(vec3(id,31.)),hh(vec3(id,37.)))-.5)*.035;gIn=vec3(0.);
  if(gGl>.02){vec3 rd=vec3(dot(V,Tn)/3.,V.y/2.9,max(abs(dot(V,N)),.04)/4.5);float lit=step(hh(vec3(id,B)),kd==2.?0.:.42),cw=hh(vec3(id,17.));
    gIn=kd==2.?vec3(.05,.06,.075)*dayK:room(f,rd,vec3(id,B),lit);
    // perde: camın hemen arkasında iki yan ya da tül
    float cx=abs(f.x-.5);if(kd<2.&&id.y>.5){vec3 cc=mix(vec3(.8,.77,.7),mix(vec3(.6,.25,.2),vec3(.35,.45,.55),step(.5,hx)),step(.7,hc));float k=cw<.45?smoothstep(.1,.11,cx):cw<.62?.75:0.;gIn=mix(gIn,cc*(.75+.25*sin(f.x*170.))*(dayK*2.4+lit*lampK*vec3(.75,.5,.28)),k);}
    gIn*=sh*gGl;}
}`;
  const mats=[plaster,timber,stone,modern].map((p,k)=>{const tx=PH[k==2?'stone':'plaster'],n=tx.n.clone();n.needsUpdate=true;const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide,normalMap:n,normalScale:new T.Vector2(k==2?.5:.13,k==2?.5:.13)}),at=sheet(p),mean=tx.mean;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,{atl:{value:at},det:{value:tx.d},kd:{value:k},detL:{value:mean.r*.3+mean.g*.59+mean.b*.11}},U);
      s.vertexShader='varying vec2 vF;varying vec3 vWP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=uv;vWP=position;');
      s.fragmentShader=s.fragmentShader.replace('void main() {',frag+'void main() {').replace('#include <color_fragment>',main).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.07,gGl);')
       .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal+(viewMatrix*vec4(gTilt.x,gTilt.y,-gTilt.x,0.)).xyz,gGl));')
       .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gIn;').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor=mix(material.specularColor,vec3(.11),gGl);')};
    m.customProgramCacheKey=()=>'cephe';return m});
  return{mats,U}}
