// Sis: vadide yoğunlaşır, güneşe bakarken ışığı saçar. Bütün malzemelerde geçerli olsun diye three.js'in sis parçası değiştirilir.
THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
  float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);vec3 fc=fogColor;
  #ifdef STANDARD
    vec3 fv=-vViewPosition;float fy=clamp(dot(viewMatrix[1].xyz,fv)/70.,-1.6,4.),fh=abs(fy)<.01?1.:(1.-exp(-fy))/fy;
    fogFactor=max(fogFactor,1.-exp(-vFogDepth/fogFar*.95*fh));
    #if NUM_DIR_LIGHTS>0
      float fs=max(dot(normalize(fv),directionalLights[0].direction),0.);fc+=directionalLights[0].color*(.035*fs*fs+.1*pow(fs,10.));
    #endif
  #endif
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,min(fogFactor,1.));
#endif`;

// Yüksek kalitede son geçiş: ıslak yerde ekran uzayı yansıması (binalar, stop lambaları) ve güneş huzmesi.
// Islaklık maskesi yol malzemesinin alfa kanalından gelir: a = 1 - 5*su
function atmosferGecisi(T,cam,ao){
  const U={tD:{value:null},tZ:{value:null},P:{value:cam.projectionMatrix},Pi:{value:cam.projectionMatrixInverse},Vm:{value:cam.matrixWorldInverse},Wm:{value:cam.matrixWorld},sun:{value:new T.Vector3},sc:{value:new T.Color},rainK:{value:0},t:{value:0},asp:{value:1}};
  const m=new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,toneMapped:false,fog:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
varying vec2 u;uniform sampler2D tD,tZ;uniform mat4 P,Pi,Vm,Wm;uniform vec3 sun,sc;uniform float rainK,t,asp;
vec3 vp(vec2 c){vec4 q=Pi*vec4(vec3(c,texture2D(tZ,c).r)*2.-1.,1.);return q.xyz/q.w;}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec4 c=texture2D(tD,u);vec3 o=c.rgb;float m=clamp((.6-c.a)/4.,0.,1.);
  if(m>.02){vec3 p=vp(u),d=normalize(p),w=(Wm*vec4(p,1.)).xyz;float f=1.-smoothstep(45.,90.,-p.z);
    vec2 rp=rainK*.011*sin(vec2(w.x*17.+w.z*9.+t*7.,w.z*19.-w.x*7.+t*6.));vec3 n=normalize((Vm*vec4(rp.x,1.,rp.y,0.)).xyz),r=reflect(d,n);
    float fr=.1+.9*pow(1.-max(dot(-d,n),0.),4.),s=.25,s0=0.;
    if(f>0.)for(int i=0;i<26;i++){s0=s;s*=1.22;vec3 q=p+r*s;vec4 k=P*vec4(q,1.);vec2 v=k.xy/k.w*.5+.5;if(k.w<=0.||v.x<0.||v.x>1.||v.y<0.||v.y>1.)break;float z=vp(v).z-q.z;
      if(z>.02&&z<s*.35+.3){
        // vuruş noktasını ikiye bölerek keskinleştir
        for(int j=0;j<4;j++){float c=(s0+s)*.5;vec3 b=p+r*c;vec4 e=P*vec4(b,1.);vec2 w=e.xy/e.w*.5+.5;if(vp(w).z>b.z+.01){s=c;v=w;}else s0=c;}vec2 e=smoothstep(vec2(0.),vec2(.08),v)*smoothstep(vec2(0.),vec2(.08),1.-v);o=mix(o,min((texture2D(tD,v).rgb*2.+texture2D(tD,v+vec2(.0015,.003)).rgb+texture2D(tD,v-vec2(.0015,.003)).rgb)*.25,vec3(6.)),m*f*fr*e.x*e.y);break;}}}
  // huzme: güneşin çevresindeki açık gökyüzü bu noktaya doğru süpürülür, binalar arada gölge bırakır
  if(sun.z>0.){vec2 e=(sun.xy-u)/18.,v=u+e*h(u*517.);float a=0.;for(int i=0;i<18;i++){vec2 g=(v-sun.xy)*vec2(asp,1.);a+=step(.99999,texture2D(tZ,v).r)*exp(-dot(g,g)*22.);v+=e;}
    vec2 g=(u-sun.xy)*vec2(asp,1.);o+=sc*sun.z*a/18.*exp(-dot(g,g)*2.2);}
  gl_FragColor=vec4(o,1.);}`});
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));
  const sc=new T.Scene,q=new T.Mesh(g,m),oc=new T.Camera,v=new T.Vector3;q.frustumCulled=false;sc.add(q);
  return{U,enabled:true,needsSwap:true,clear:false,renderToScreen:false,setSize(){},dispose(){},gun:null,guc:0,
    render(r,wb,rb){U.tD.value=rb.texture;U.tZ.value=ao.normalRenderTarget.depthTexture;U.asp.value=cam.aspect;U.t.value=performance.now()/1000%600;
      let k=0;if(this.gun&&this.guc){v.copy(this.gun).multiplyScalar(5).add(cam.position).applyMatrix4(cam.matrixWorldInverse);const on=v.z<0;v.applyMatrix4(cam.projectionMatrix);if(on)k=this.guc*Math.max(0,1-Math.max(0,Math.max(Math.abs(v.x),Math.abs(v.y))-1)*2.5)}
      U.sun.value.set(v.x*.5+.5,v.y*.5+.5,k);r.setRenderTarget(this.renderToScreen?null:wb);r.render(sc,oc)}}}
