// Renk düzeni, tekerlek suyu, uçuşan yapraklar ve kaldırımdaki yayalar

// ---------- renk düzeni: son geçişin gölgelendiricisine eklenir, ayrı geçiş istemez
function renkKur(T,out){const U=out.uniforms,D={golge:[0,0,0],isik:[1,1,1],ayar:[1,1,.2]};for(const k in D)U[k]={value:new T.Vector3(...D[k])};U.zar={value:0};out.material.uniforms=U;
  const m=out.material,i=m.fragmentShader.lastIndexOf('}');m.fragmentShader=m.fragmentShader.slice(0,i).replace('void main()','uniform vec3 golge,isik,ayar;uniform float zar;\nvoid main()')+`
    vec3 c=clamp(gl_FragColor.rgb,0.,1.);float y=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(y),c,ayar.x);c=mix(c,c*c*(3.-2.*c),ayar.y);c=c*mix(vec3(1.),isik,smoothstep(.25,.95,y))+golge*(1.-smoothstep(0.,.55,y));
    vec2 q=vUv-.5;c*=1.-ayar.z*smoothstep(.18,.62,dot(q,q)*1.25);c+=(fract(sin(dot(gl_FragCoord.xy+zar,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;
    gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;m.needsUpdate=true;
  // [gölge tonu, ışık tonu, (doygunluk, kontrast, köşe karartması)]
  const GUN=[[[.004,.010,.022],[1.03,1.005,.965],[1.07,.20,.24]],[[.010,.006,.026],[1.07,.99,.90],[1.10,.24,.34]],[[.004,.010,.028],[1.05,1.0,.93],[1.05,.20,.40]]],
    HAVA=[null,[[.002,.010,.018],[.97,1.0,1.03],[.94,.26,.36]],[[.006,.012,.022],[1.0,1.01,1.03],[.98,.14,.24]],[[.010,.012,.016],[1.0,1.0,1.0],[.90,.06,.26]]];
  return(ti,wi,dt)=>{const g=ti&&wi?GUN[ti].map((a,i)=>a.map((v,j)=>(v+HAVA[wi][i][j])/2)):wi?HAVA[wi]:GUN[ti],k=1-Math.exp(-dt*2.5);['golge','isik','ayar'].forEach((n,i)=>{const v=U[n].value;v.set(...v.toArray().map((x,j)=>x+(g[i][j]-x)*k))});U.zar.value=(U.zar.value+17.3)%997}}

// ---------- tekerlek suyu: yağmurda dönen tekerlerin arkasında kalkan buğu ve damlalar
function suKur(T,scene,noAO,mobile){const N=mobile?160:520,p=new Float32Array(N*3),a=new Float32Array(N*2),h=Array.from({length:N},()=>({t:9,o:1,v:[0,0,0]})),g=new T.BufferGeometry;let son=0,borc=0;
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('a',new T.BufferAttribute(a,2));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{renk:{value:new T.Color}},vertexShader:'attribute vec2 a;varying float o;void main(){o=a.y;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=o<=0.?0.:min(a.x*projectionMatrix[1][1]*420./-q.z,220.);gl_Position=projectionMatrix*q;}',
    fragmentShader:'varying float o;uniform vec3 renk;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.||o<=0.)discard;gl_FragColor=vec4(renk,o*(1.-r)*(1.-r));}'}),P=new T.Points(g,m);P.frustumCulled=false;P.visible=false;scene.add(P);noAO.push(P);
  // kay: {x,y,z tekerin yere değdiği yer, h yön, v hız}
  return(dt,yagmur,kay,renk)=>{P.visible=yagmur;if(!yagmur)return;m.uniforms.renk.value.copy(renk);const K=kay.filter(k=>k.v>2.5);
    borc=Math.min(borc+dt*K.reduce((s,k)=>s+Math.min(1,k.v/11)*(k.b||1)*34,0),40);
    while(borc>=1&&K.length){borc--;const k=K[Math.random()*K.length|0],q=h[son],s=Math.sin(k.h),c=Math.cos(k.h),y=(Math.random()-.5)*1.1,g=Math.random();
      p.set([k.x-s*.35+c*y*.35,k.y+.08+Math.random()*.2,k.z-c*.35-s*y*.35],son*3);q.v=[s*k.v*(.25+.3*g)+c*y,.5+Math.random()*k.v*.13,c*k.v*(.25+.3*g)-s*y];q.t=0;q.o=.55+Math.random()*.6;q.g=g<.7;son=(son+1)%N}
    h.forEach((q,i)=>{if(q.t>q.o){a[i*2+1]=0;return}q.t+=dt;q.v[1]-=(q.g?1.6:7)*dt;const f=Math.exp(-dt*(q.g?2.2:.6));q.v[0]*=f;q.v[2]*=f;for(let j=0;j<3;j++)p[i*3+j]+=q.v[j]*dt;const u=q.t/q.o;a[i*2]=q.g?.35+u*1.5:.05;a[i*2+1]=(q.g?.17:.55)*Math.min(1,u*6)*(1-u)});
    g.attributes.position.needsUpdate=g.attributes.a.needsUpdate=true}}

// ---------- uçuşan yapraklar: açık havada, yalnızca yakındaki ağaçların altında
function yaprakKur(T,scene,noAO,L,H){const N=70,g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([0,0,-.07,.045,.012,0,0,0,.08,-.045,.012,0],3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
  const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.8}),N),c=new T.Color,o=new T.Object3D,q=Array.from({length:N},(_,i)=>(m.setColorAt(i,c.setHSL(.09+Math.random()*.13,.6,.28+Math.random()*.15)),{y:-1e3,f:Math.random()*7}));m.frustumCulled=false;scene.add(m);noAO.push(m);let yakin=[],s=0;
  return(dt,acik,kam)=>{m.visible=acik;if(!acik)return;if((s-=dt)<0){s=1;yakin=L.filter(a=>a.tur<3&&(a.x-kam.x)**2+(a.z-kam.z)**2<38*38)}
    q.forEach((p,i)=>{if(p.yer==null||p.y<p.yer||Math.hypot(p.x-kam.x,p.z-kam.z)>48){const a=yakin[Math.random()*yakin.length|0];if(!a||Math.random()>dt*1.5){o.scale.setScalar(0);o.updateMatrix();m.setMatrixAt(i,o.matrix);p.yer=null;return}const w=Math.random()*6.3,r=Math.random()*3*a.sx;p.x=a.x+Math.cos(w)*r;p.z=a.z+Math.sin(w)*r;p.y=a.y+(3+Math.random()*5)*a.sy;p.yer=H(p.x,p.z)+.1}
      p.f+=dt;p.y-=dt*(.7+.35*Math.sin(p.f*3));p.x+=dt*(.5+Math.sin(p.f*1.7)*.7);p.z+=dt*(.2+Math.cos(p.f*1.3)*.7);o.position.set(p.x,p.y,p.z);o.rotation.set(p.f*2.1,p.f*1.3,Math.sin(p.f*2)*1.2);o.scale.setScalar(1);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.instanceMatrix.needsUpdate=true}}

// ---------- kaldırımda yürüyenler; hatlar: [[x,z],...] kaldırım ekseni, uygun(x,z): orada durulabilir mi
function yayaKur({scene,hatlar,uygun,yer,kisi,yuru,mobile,rnd}){const N=mobile?6:20,Y=[],kare=new Map;hatlar.forEach(h=>{for(const p of h){const k=Math.floor(p[0]/40)+','+Math.floor(p[1]/40);(kare.get(k)||kare.set(k,new Set).get(k)).add(h)}});
  for(let i=0;i<N;i++){const p=kisi();p.visible=false;scene.add(p);Y.push({p,h:null,hiz:1.05+rnd()*.5,t:rnd()*2})}
  const dog=(y,kam)=>{const a=Math.random()*6.283,d=35+Math.random()*75,k=[Math.floor((kam.x+Math.sin(a)*d)/40),Math.floor((kam.z+Math.cos(a)*d)/40)].join(),s=[...(kare.get(k)||[])],h=s[Math.random()*s.length|0];if(!h||h.length<3)return;
    const i=1+Math.random()*(h.length-2)|0,q=h[i];if(!uygun(...q)||Math.hypot(q[0]-kam.x,q[1]-kam.z)<22||Y.some(o=>o.h&&Math.hypot(o.p.position.x-q[0],o.p.position.z-q[1])<2.5))return;y.h=h;y.i=i;y.yon=Math.random()<.5?1:-1;y.p.position.set(q[0],yer(...q),q[1]);y.p.visible=true};
  return(dt,kam)=>{for(const y of Y){if(!y.h){if((y.t-=dt)<0){y.t=.4;dog(y,kam)}continue}const p=y.p.position;
      if(Math.hypot(p.x-kam.x,p.z-kam.z)>135){y.h=null;y.p.visible=false;continue}
      let n=y.h[y.i+y.yon];if(!n||!uygun(...n)){y.yon*=-1;n=y.h[y.i+y.yon];if(!n||!uygun(...n)){y.h=null;y.p.visible=false;continue}}
      const dx=n[0]-p.x,dz=n[1]-p.z,d=Math.hypot(dx,dz),s=y.hiz*dt;if(d<=s)y.i+=y.yon;else{p.x+=dx/d*s;p.z+=dz/d*s;p.y+=(yer(p.x,p.z)-p.y)*Math.min(1,dt*8);const w=Math.atan2(dx,dz),e=Math.atan2(Math.sin(w-y.p.rotation.y),Math.cos(w-y.p.rotation.y));y.p.rotation.y+=e*Math.min(1,dt*5)}yuru(y.p,s)}}}
