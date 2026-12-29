// Blender'da üretilen modeller (blender/*.py -> assets/model): okuyucu, ortak malzeme, ağaçlar, simge yapılar
// köşe başına mt = pürüz, metal, boya (örnek rengi yalnızca boyaya), lamba türü (1 far, 2 stop, 3 sol, 4 sağ sinyal, 5 vitray, 6 pencere)
const MODEL_YAKIN={value:38},MODEL_GECE={value:0};
function modelAc(T,buf){const n=new DataView(buf).getUint32(0,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o=4+n,M={};
  for(const[k,q]of Object.entries(J)){const g=new T.BufferGeometry,A=(ad,C,s,e,nm)=>g.setAttribute(ad,new T.BufferAttribute(new C(buf,o+e,q.n*s),s,nm));
    A('position',Float32Array,3,q.p);A('normal',Int8Array,4,q.no,true);A('color',Uint16Array,4,q.c,true);A('mt',Uint8Array,4,q.m,true);if(q.u!=null)A('uv',Float32Array,2,q.u);
    g.setIndex(new T.BufferAttribute(new(q.n<65536?Uint16Array:Uint32Array)(buf,o+q.x,q.i),1));M[k]=g}
  return M}
// kod: v = köşe, f = parça gölgelendiricisine ek değişimler
const golge=(s,k,l)=>{for(const[a,b]of l){if(!s[k].includes(a))throw Error('gölgelendirici parçası yok: '+a);s[k]=s[k].replace(a,b)}};
// yakin: 1 yalnızca kameraya yakınken, -1 yalnızca uzaktayken çizilir (ayrıntı düzeyi)
function modelM(T,snowU,{isik=0,yakin=0,kar=1,...p}={}){const m=new T.MeshStandardMaterial({vertexColors:true,...p});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{snowK:snowU,yakinU:MODEL_YAKIN,gece:MODEL_GECE});
    s.vertexShader=`attribute vec4 mt;varying vec4 vMt;varying float vUst;uniform float yakinU;${isik?'attribute vec4 isik;varying vec4 vIsik;':''}\n`+s.vertexShader;
    golge(s,'vertexShader',[['#include <color_vertex>',`vColor=color;vMt=mt;${isik?'vIsik=isik;':''}
      #ifdef USE_INSTANCING_COLOR
        vColor.rgb*=mix(vec3(1.),instanceColor,mt.z);
      #endif`],['#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
        vUst=(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal).y;${yakin?`if(${yakin<0?'':'!'}(distance((modelMatrix*instanceMatrix[3]).xyz,cameraPosition)<yakinU))transformed*=0.;`:''}
      #else
        vUst=(mat3(modelMatrix)*objectNormal).y;
      #endif`]]);
    s.fragmentShader=`varying vec4 vMt;varying float vUst;uniform float snowK,gece;${isik?'varying vec4 vIsik;':''}\n`+s.fragmentShader;
    golge(s,'fragmentShader',[['#include <color_fragment>',`#include <color_fragment>
      ${kar?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.9),snowK*smoothstep(.45,.85,vUst));':''}`],
      ['#include <roughnessmap_fragment>','float roughnessFactor=vMt.x;'],['#include <metalnessmap_fragment>','float metalnessFactor=vMt.y;'],
      ['#include <emissivemap_fragment>',`float lt=floor(vMt.w*8.+.5);
      ${isik?`if(lt==1.)totalEmissiveRadiance+=vec3(1.,.93,.78)*vIsik.x*5.;else if(lt==2.)totalEmissiveRadiance+=vec3(1.,.035,.02)*(vIsik.x*.7+vIsik.y*3.5);else if(lt==3.)totalEmissiveRadiance+=vec3(1.,.36,.02)*vIsik.z*4.;else if(lt==4.)totalEmissiveRadiance+=vec3(1.,.36,.02)*vIsik.w*4.;`:`if(lt==5.)totalEmissiveRadiance+=vec3(.95,.5,.2)*gece*.5;else if(lt==6.)totalEmissiveRadiance+=vec3(1.,.66,.32)*gece*.75;else if(lt==7.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.7,.4)*gece*.2;`}`]])};
  m.customProgramCacheKey=()=>'model'+isik+yakin+kar;return m}

// ---------- ağaçlar: yakında dal kartlı model, uzakta Blender'dan alınmış kameraya dönen resim
function agacKur({T,scene,pts,H,dr,M,doku,resim,normal,snowU,mobile,noAO}){const TUR=['ihlamur','akca','hus','ladin'],U={t:{value:0},yak:{value:mobile?70:150}},E=[mobile?25:55,U.yak.value+12]; // resim, model kümesi yenilenene kadar açık kalmasın diye biraz erken kapanır
  const V=(i,n)=>{const v=Math.sin(i*12.9898+n*78.233)*43758.5453;return v-Math.floor(v)},c=new T.Color;
  const L=pts.map(([x,z,sz],i)=>{const d=dr(x,z),r=V(i,1),tur=d<49?(r<.42?0:r<.8?1:r<.95?2:3):(r<.3?0:r<.58?1:r<.72?2:3),h=(.72+V(i,2)*.55)*(1+(sz-1)*.6)*(tur==3?1.25:1),y=H(x,z)-.05,yol=d<7;
    c.setHSL(.22+V(i,3)*.1,.12+V(i,4)*.3,.6);if(V(i,5)<.07)c.setRGB(.95,.72,.34);const k=(.62+V(i,6)*.42)/(.3*c.r+.59*c.g+.11*c.b);
    return{x,y,z,tur,sx:h*(.86+V(i,7)*.3)*(yol?.85:1),sy:h*(yol?1.2:1),a:V(i,8)*6.283,c:[c.r*k,c.g*k,c.b*k]}});
  // uzak: 260 m'lik karolar
  {const g0=new T.PlaneGeometry(11,11).translate(0,5.45,0),m=new T.MeshStandardMaterial({map:resim,alphaTest:.4,roughness:1});
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,{nm:{value:normal},yakU:U.yak,snowK:snowU});s.vertexShader='attribute float tur;varying vec3 vR,vD;uniform float yakU;\n'+s.vertexShader;
      golge(s,'vertexShader',[['#include <uv_vertex>','float ay=fract(instanceMatrix[3].x*.37)<.5?-1.:1.;vMapUv=vec2((tur+.5+(uv.x-.5)*ay*.985)/4.,uv.y);'],['#include <project_vertex>',`vec3 kok=instanceMatrix[3].xyz;vec2 yon=normalize(cameraPosition.xz-kok.xz);vD=vec3(yon.x,0.,yon.y);vec3 sag=vec3(yon.y,0.,-yon.x);vR=sag*ay;
        float bu=distance(cameraPosition,kok)<yakU?0.:1.;vec4 mvPosition=viewMatrix*vec4(kok+(sag*position.x*instanceMatrix[0].x+vec3(0.,position.y*instanceMatrix[1].y,0.))*bu,1.);gl_Position=projectionMatrix*mvPosition;`]]);
      s.fragmentShader='varying vec3 vR,vD;uniform sampler2D nm;uniform float snowK;\n'+s.fragmentShader;
      golge(s,'fragmentShader',[['#include <normal_fragment_begin>','vec3 nt=texture2D(nm,vMapUv).xyz*2.-1.;vec3 normal=normalize(mat3(viewMatrix)*(vR*nt.x+vec3(0.,1.,0.)*nt.y+vD*nt.z)),nonPerturbedNormal=normal;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.83,.88),snowK*smoothstep(-.1,.75,nt.y));'],
        ['#include <alphatest_fragment>',AGAC_ALFA]])};
    const t=new Map;for(const a of L){const k=Math.floor(a.x/260)+','+Math.floor(a.z/260);(t.get(k)||t.set(k,[]).get(k)).push(a)}
    var kareler=[...t.values()].map(v=>{const g=g0.clone(),k=new T.InstancedMesh(g,m,v.length),q=new T.Matrix4;g.setAttribute('tur',new T.InstancedBufferAttribute(Float32Array.from(v,a=>a.tur),1));let sx=0,sz=0;v.forEach((a,i)=>{k.setMatrixAt(i,q.makeScale(a.sx,a.sy,a.sx).setPosition(a.x,a.y,a.z));k.setColorAt(i,c.setRGB(...a.c));sx+=a.x/v.length;sz+=a.z/v.length});
      k.computeBoundingSphere();k.boundingSphere.radius+=16;noAO.push(k);scene.add(k);k.userData.m=[sx,sz];k.userData.v=v;return k})}
  // yakın: tür başına gövde ve yaprak örnekleri, kamera ilerledikçe yeniden dolar
  const gm=modelM(T,snowU,{}),ym=new T.MeshStandardMaterial({map:doku,alphaTest:.42,side:T.DoubleSide,roughness:.85,vertexColors:true});
  ym.onBeforeCompile=s=>{Object.assign(s.uniforms,{ruz:U.t,snowK:snowU});s.vertexShader='uniform float ruz;\n'+s.vertexShader;
    golge(s,'vertexShader',[['#include <begin_vertex>','#include <begin_vertex>\nfloat rf=ruz+instanceMatrix[3].x*.13+instanceMatrix[3].z*.09;transformed+=vec3(sin(rf*1.1)+.5*sin(rf*2.7+position.y),.35*sin(rf*3.1+position.x*2.),cos(rf*.9)+.5*sin(rf*2.3+position.x))*.0045*position.y;']]);
    s.fragmentShader='uniform float snowK;\n'+s.fragmentShader;
    golge(s,'fragmentShader',[['#include <normal_fragment_begin>','vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;'],['#include <color_fragment>','#include <color_fragment>\nfloat yu=dot(normalize(vNormal),viewMatrix[1].xyz);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.83,.88),snowK*smoothstep(-.1,.75,yu));'],['#include <alphatest_fragment>',AGAC_ALFA],
      // yapraktan geçen güneş
      ['#include <opaque_fragment>',`#if NUM_DIR_LIGHTS>0
        outgoingLight+=diffuseColor.rgb*directionalLights[0].color*.06*pow(max(dot(normalize(-vViewPosition),directionalLights[0].direction),0.),3.);
      #endif
      #include <opaque_fragment>`]])};
  const set=TUR.map(ad=>[1,0].map(l=>['g','y'].map(k=>{const m=new T.InstancedMesh(M[ad+l+k],k=='g'?gm:ym,l?160:700);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;if(k=='y')noAO.push(m);scene.add(m);return m}))),q=new T.Matrix4,Q=new T.Quaternion,S=new T.Vector3,P=new T.Vector3,up=new T.Vector3(0,1,0);
  for(const m of set.flat(2))m.setColorAt(0,c.set('#fff'));
  return{U,L,guncelle(o,ufuk){for(const k of kareler){const[x,z]=k.userData.m;k.visible=Math.hypot(x-o.x,z-o.z)<Math.min(mobile?1100:1900,ufuk+250)}
    for(const m of set.flat(2))m.count=0;
    for(const kr of kareler){if(Math.hypot(kr.userData.m[0]-o.x,kr.userData.m[1]-o.z)>E[1]+370)continue;for(const a of kr.userData.v){const d=(a.x-o.x)**2+(a.z-o.z)**2;if(d>E[1]*E[1])continue;const[g,y]=set[a.tur][d<E[0]*E[0]?0:1],i=g.count;if(i>=g.instanceMatrix.count)continue;q.compose(P.set(a.x,a.y,a.z),Q.setFromAxisAngle(up,a.a),S.set(a.sx,a.sy,a.sx));g.setMatrixAt(i,q);y.setMatrixAt(i,q);y.setColorAt(i,c.setRGB(...a.c));g.setColorAt(i,c.setScalar(.8+a.c[1]*.25));g.count=y.count=i+1}}
    for(const m of set.flat(2)){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}}}
// küçük mip düzeylerinde alfa erir; kaplama düzeyle birlikte güçlendirilir
const AGAC_ALFA='diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.74)*.92;vec2 dx=dFdx(vMapUv)*vec2(2048.,512.),dy=dFdy(vMapUv)*vec2(2048.,512.);diffuseColor.a*=1.+max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))))*.28;\n#include <alphatest_fragment>';

// ---------- Elisabethkirche ve Landgrafenschloss: haritadaki ölçülmüş binanın yerine geçer
function yapiKur({T,scene,M,capa,PH,lumOf,snowU}){const mk=(k,n)=>{const m=modelM(T,snowU,{map:PH[k].d,normalMap:PH[k].n,normalScale:new T.Vector2(n,n),side:T.DoubleSide}),f=m.onBeforeCompile,U=m.userData.U={taban:{value:0}};
      m.onBeforeCompile=s=>{f(s);s.uniforms.taban=U.taban;s.vertexShader='varying float vYk;\n'+s.vertexShader;golge(s,'vertexShader',[['#include <project_vertex>','vYk=transformed.y;\n#include <project_vertex>']]);s.fragmentShader='varying float vYk;\n'+s.fragmentShader;
        golge(s,'fragmentShader',[['#include <map_fragment>',`float lm=${lumOf(k)};diffuseColor.rgb*=mix(1.,lm,.85);`],['float roughnessFactor=vMt.x;','float roughnessFactor=clamp(vMt.x*mix(1.12,.85,lm*.5),.05,1.);'],
          // gece projektörle alttan aydınlatılır
          ['float lt=','totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.7,.4)*gece*(.16+.85*exp(-max(vYk,0.)/24.))*(1.-.75*max(vUst,0.));float lt=']])};
      m.customProgramCacheKey=()=>'yapi'+k;return m},MT={t:mk('stone',1.1),c:mk('roof',.7),d:modelM(T,snowU,{side:T.DoubleSide})},kon={};
  return{kon,koy(o){const x=o.g[0][0],z=o.g[0][1],e=Object.entries(capa).find(([,c])=>Math.hypot(c[0]-x,c[1]-z)<1.5);if(!e)return false;if(!M[e[0]+'t'])return true; // modelsiz çapa: başka bir modelin parçası, kendi kutusu çizilmez

    if(!kon[e[0]]){const g=kon[e[0]]=new T.Group;for(const k of'tcd'){const m=new T.Mesh(M[e[0]+k],MT[k]);m.castShadow=m.receiveShadow=true;g.add(m)}g.position.set(e[1][0],o.y/10,e[1][1]);scene.add(g)}return true}}}
