// Dosyasız üretilen araç sesleri: elektrikli aks, lastik, rüzgâr, kaldırım darbesi ve dar sokak yankısı.
// Bağlam OfflineAudioContext de olabilir (test). set() her 0,1 sn çağrılır.
function sesKur(ac){const D=ac.destination,cikis=ac.createGain(),wet=ac.createGain(),cv=ac.createConvolver(),sr=ac.sampleRate;
  const buf=(sn,ch,f)=>{const b=ac.createBuffer(ch,sr*sn|0,sr);for(let c=0;c<ch;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=f(i/d.length,i/sr)}return b},R=()=>Math.random()*2-1;
  // yankı: karşı duvarlardan ilk yansımalar + kısa kuyruk
  cv.buffer=buf(1.1,2,(k,t)=>t<.012?0:R()*Math.pow(1-k,3.2)*Math.exp(-t*3.5));wet.gain.value=0;cikis.connect(D);cikis.connect(cv).connect(wet).connect(D);
  // pembe gürültü: gerçek kayıtta yuvarlanma sesi her oktavda eşit güçte
  let p0=0,p1=0,p2=0;const pembe=buf(4,1,()=>{const w=R();p0=.99765*p0+w*.099046;p1=.963*p1+w*.2965164;p2=.57*p2+w*1.0526913;return(p0+p1+p2+w*.1848)*.25}),nb=buf(3,1,R),G=(v=0)=>{const g=ac.createGain();g.gain.value=v;return g};
  const gurul=(tip,f,q,nb0=nb)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=G();s.buffer=nb0;s.loop=true;b.type=tip;b.frequency.value=f;b.Q.value=q;s.connect(b).connect(g).connect(cikis);s.start(0,Math.random()*2);return{b,g}};
  const yol=gurul('lowpass',5200,.5,pembe),tas=gurul('bandpass',330,.7,pembe),su=gurul('highpass',3200,.4),ruzgar=gurul('bandpass',420,1.1);
  // eCitaro'nun elektrikli aksı, gerçek 12 m'lik aracın iç sesinden ölçüldü: tonlar hızla doğru orantılı yükselir
  // [m/s başına Hz, sabit Hz, yükte genlik, boşta genlik]; sonuncusu evirici, 4,8 kHz'den hafifçe iner
  const ton=[[270,0,.021,.0025],[117,0,.02,.004],[58,0,.014,.004],[-27,4860,.005,.003]].map(([k,f,y,b])=>{const o=ac.createOscillator(),g=G();o.frequency.value=f;o.connect(g).connect(cikis);o.start();return{o,g,k,f,y,b}});
  // dururken yalnızca havalandırmanın hafif uğultusu
  const ug=G();for(const[f,v]of[[53,.5],[106,.35],[176,.15]]){const o=ac.createOscillator();o.frequency.value=f;o.connect(G(v)).connect(ug);o.start()}ug.connect(cikis);
  return{cikis,
    // v: m/s, yuk 0-1 (gaz ya da frenle geri kazanım), dar 0-1 sokak darlığı, ic: sürücü koltuğu
    set({on,v,yuk,parke,islak,dar,ic}){const t=ac.currentTime,s=(p,x,k=.15)=>p.setTargetAtTime(x,t,k),e=on?1:0,h=Math.min(1,v/14);
      for(const n of ton){s(n.o.frequency,n.f+v*n.k,.08);s(n.g.gain,e*Math.min(1,v/2.5)*(n.b+(n.y-n.b)*yuk)*(ic?1:.75),.2)}
      s(ug.gain,e*.016);s(yol.g.gain,e*(.022+.135*h**1.2));s(tas.g.gain,e*(parke?.2:0)*h);s(su.g.gain,e*islak*h*.14);
      const r=Math.max(0,(v-6)/14);s(ruzgar.g.gain,e*r*r*(ic?.5:.9),.3);s(ruzgar.b.frequency,330+v*22,.4);s(wet.gain,dar*.75,.4)},
    // kaldırıma çıkma/inme: tok darbe
    vur(g){const t=ac.currentTime,o=ac.createOscillator(),a=G(),n=ac.createBufferSource(),f=ac.createBiquadFilter(),b=G();o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(38,t+.16);a.gain.setValueAtTime(.55*g,t);a.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(a).connect(cikis);o.start(t);o.stop(t+.32);n.buffer=nb;f.type='lowpass';f.frequency.value=700;b.gain.setValueAtTime(.4*g,t);b.gain.exponentialRampToValueAtTime(.001,t+.12);n.connect(f).connect(b).connect(cikis);n.start(t,Math.random()*2,.14)}}}
