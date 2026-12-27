/* Ourbi hospital (27 Dec 2026): the doctor's room where a sick pet gets well. Four small jobs done by hand, about a minute in all:
   0 hold the thermometer at its mouth, 1 listen to the heart and tap on the beat, 2 catch the germs, 3 pour the right amount of medicine.
   window.OurbiClinic.make(c), c: {pet, sfx(name), step(i, part 0..1, extra), done()}. Nothing can be lost here: a miss only means trying again. */
window.OurbiClinic=(function(){
function make(c){
  const O=window.Ourbi3D,T=window.THREE,{V,C,clamp,lerp,smooth,bmesh,sprite,Fx,lights,canvasTex}=O,PI=Math.PI,pet=c.pet;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.1,60);scene.background=C('#cfeee6');lights(scene,{hemi:.74,dir:.78,range:4});
  /* ---- the room ---- */
  scene.add(bmesh(b=>{b.box(12,.2,8,'#eaf6f3',0,-.1,0,.01);for(let x=-6;x<6;x++)for(let z=-3;z<4;z++)if((x+z)%2===0)b.box(.98,.012,.98,'#cfe9e2',x+.5,.004,z+.5,.002);b.box(12,5,.2,'#d9f3ec',0,2.5,-2.1,.01);b.box(12,1.1,.06,'#8fd3c1',0,.55,-1.98,.01);b.box(12,.09,.12,'#ffffff',0,1.12,-1.96,.02);
    b.box(2.3,.5,1.25,'#ffffff',0,.25,0,.1);b.box(2.2,.16,1.15,'#7fc9ee',0,.55,0,.07);for(const x of[-.95,.95])b.box(.12,.12,1.3,'#d5e3ea',x,.1,0,.03);
    b.box(1.5,1.9,.5,'#ffffff',2.75,.95,-1.6,.06);for(let i=0;i<3;i++)b.box(1.34,.03,.04,'#a9d6ca',2.75,.5+i*.55,-1.34,.01);b.box(.42,.42,.04,'#ff7d8d',2.75,1.5,-1.33,.05);b.box(.26,.09,.05,'#fff',2.75,1.5,-1.31,.02);b.box(.09,.26,.05,'#fff',2.75,1.5,-1.31,.02);
    b.cyl(.2,.16,.34,'#ff9d6b',-3.1,.17,-1.4);for(let i=0;i<7;i++){const a=i*.9;b.sph(.2,i%2?'#4fae5c':'#6cc774',-3.1+Math.cos(a)*.17,.6+(i%3)*.17,-1.4+Math.sin(a)*.17,.6,1.6,.6);}
    b.box(1.5,1.05,.07,'#ffffff',-1.55,2.25,-1.97,.04);b.box(1.36,.92,.02,'#bfe6ff',-1.55,2.25,-1.93,.01);b.sph(.2,'#fff',-1.8,2.3,-1.94,1.5,.7,.1);b.sph(.15,'#fff',-1.3,2.12,-1.94,1.6,.7,.1);b.box(.05,.92,.04,'#fff',-1.55,2.25,-1.91,.01);b.box(1.36,.05,.04,'#fff',-1.55,2.25,-1.91,.01);}));
  const poster=new T.Mesh(new T.PlaneGeometry(.8,1.05),new T.MeshStandardMaterial({roughness:.9,map:canvasTex(320,420,(x,W,H)=>{x.fillStyle='#fffdf4';x.fillRect(0,0,W,H);x.fillStyle='#ff6b8a';x.beginPath();x.moveTo(160,250);x.bezierCurveTo(20,150,70,60,160,125);x.bezierCurveTo(250,60,300,150,160,250);x.fill();x.strokeStyle='#fff';x.lineWidth=9;x.beginPath();x.moveTo(70,165);x.lineTo(130,165);x.lineTo(150,125);x.lineTo(172,205);x.lineTo(190,165);x.lineTo(250,165);x.stroke();for(let i=0;i<3;i++){x.fillStyle='#cfd9e6';x.fillRect(50,300+i*32,220-i*40,12);}})}));poster.position.set(1.25,2.25,-1.95);scene.add(poster);
  /* ---- the doctor ---- */
  const doc=O.makePet({age:34,col:2,wear:{eye:'round'}});doc.snap();doc.root.position.set(-1.62,0,.12);doc.root.rotation.y=.6;doc.root.scale.setScalar(1.25/doc.height);scene.add(doc.root);
  {const S=doc.shape;doc.parts.sprout.visible=false;const cap=bmesh(b=>{b.cyl(.5,.44,.3,'#ffffff',0,0,0);b.box(.2,.07,.04,'#33b38a',0,.02,.47,.01);b.box(.07,.2,.04,'#33b38a',0,.02,.47,.01);});cap.position.set(0,S.H*.97,0);doc.parts.torso.add(cap);const st=bmesh(b=>{b.tor(.5,.03,'#3d4660',0,0,0,PI/2-.25);b.cyl(.09,.09,.05,'#c9d3de',0,-.3,.52,PI/2);b.cyl(.018,.018,.3,'#3d4660',0,-.15,.5);});st.position.set(0,S.H*.02,.12);st.scale.setScalar(1.05);doc.parts.torso.add(st);}
  /* ---- the patient sits on the bed, always the same size here ---- */
  const k=1.42/pet.height;scene.add(pet.root);pet.root.scale.setScalar(k);pet.root.position.set(0,.62,.05);pet.root.rotation.set(0,0,0);Object.assign(pet.pose,{sleeping:false,dance:0,walk:0,arm:0,lookX:0,lookY:0,fly:false});
  const fx=new Fx(scene),S={scene,cam,fov:36,dist:5,wide:3.1,pad:.12,fx,step:0};
  const MZ=.95,mouth=()=>pet.mouthW(),heart=()=>V(0,.62+1.42*.36,.75);
  /* ---- tools ---- */
  const therm=bmesh(b=>{b.cyl(.05,.05,.62,'#ffffff',0,.1,0);b.cyl(.022,.022,.5,'#ff5a6b',0,.08,.04);b.sph(.085,'#ff5a6b',0,-.24,0);b.sph(.05,'#ffffff',0,.42,0);},{roughness:.3});
  const steth=new T.Group();steth.add(bmesh(b=>{b.cyl(.15,.15,.07,'#c9d3de',0,0,0,PI/2);b.cyl(.11,.11,.09,'#5a6780',0,0,0,PI/2);b.tor(.15,.02,'#8e9bb3',0,0,.03);}));
  const ring=new T.Mesh(new T.TorusGeometry(.2,.022,10,40),new T.MeshBasicMaterial({color:C('#ff5d8f'),transparent:true})),goal=new T.Mesh(new T.TorusGeometry(.2,.03,10,40),new T.MeshBasicMaterial({color:0xffffff}));
  const cup=new T.Group();{const g=new T.Mesh(new T.CylinderGeometry(.27,.22,.7,28,1,true),new T.MeshStandardMaterial({color:C('#e8f6ff'),transparent:true,opacity:.42,side:T.DoubleSide,roughness:.1,depthWrite:false}));cup.add(g);cup.add(bmesh(b=>{b.cyl(.22,.22,.04,'#cfe3ee',0,-.35,0);}));const band=new T.Mesh(new T.CylinderGeometry(.277,.264,.13,28,1,true),new T.MeshBasicMaterial({color:C('#3fd08a'),transparent:true,opacity:.75,side:T.DoubleSide}));band.position.y=.19;cup.add(band);}
  const liq=new T.Mesh(new T.CylinderGeometry(.235,.205,1,24),new T.MeshStandardMaterial({color:C('#ff7fb0'),roughness:.25,emissive:C('#a02050'),emissiveIntensity:.25}));cup.add(liq);
  const bottle=bmesh(b=>{b.cyl(.2,.2,.46,'#b9683a',0,0,0);b.cyl(.09,.2,.14,'#b9683a',0,.29,0);b.cyl(.1,.1,.1,'#ffffff',0,.4,0);b.box(.3,.22,.02,'#fff7e6',0,0,.2,.01);b.sph(.05,'#ff5a6b',0,.0,.215,1,1,.3);},{roughness:.35}),drop=bmesh(b=>b.cyl(.025,.035,1,'#ff7fb0',0,0,0),{cast:false,roughness:.25});
  const REST=V(1.05,.95,.95);for(const m of[therm,steth,ring,goal,cup,bottle,drop]){m.visible=false;scene.add(m);}
  const germs=[];const GC=['#7ed957','#b06bff','#ff8a3d'];for(let i=0;i<9;i++){const g=new T.Group();g.add(bmesh(b=>{b.sph(.13,GC[i%3],0,0,0);for(let j=0;j<9;j++){const a=j*2.4,y=1-(j+.5)/4.5,r=Math.sqrt(1-y*y);b.sph(.035,GC[i%3],Math.cos(a)*r*.155,y*.155,Math.sin(a)*r*.155);}for(const s of[-1,1]){b.sph(.036,'#ffffff',s*.05,.035,.11);b.sph(.018,'#1c1430',s*.05,.03,.142);}b.box(.07,.014,.02,'#1c1430',0,-.04,.125,.004);},{roughness:.45}));g.visible=false;g.userData={a:i/9*PI*2,r:.72+(i%3)*.17,y:.95+(i%4)*.3,s:(i%2?1:-1)*(.35+(i%3)*.14),on:true};scene.add(g);germs.push(g);}
  /* ---- pointer on the plane in front of the pet ---- */
  const ray=new T.Raycaster(),pl=new T.Plane(V(0,0,1),-MZ),at=q=>{ray.setFromCamera(q,cam);const p=V(0,0,0);return ray.ray.intersectPlane(pl,p)?p:null;};
  let t=0,st=0,hold=0,held=false,want=REST.clone(),beat=0,hits=0,lvl=0,pour=false,full=0,wait=0,over=false,done=false;
  const tool=()=>S.step===0?therm:S.step===1?steth:null;
  function begin(i){S.step=i;st=0;hold=0;held=false;want.copy(REST);therm.visible=i===0;steth.visible=i===1;goal.visible=ring.visible=false;germs.forEach(g=>{g.visible=i===2;});cup.visible=bottle.visible=i===3;drop.visible=false;therm.position.copy(REST);steth.position.copy(REST);lvl=0;pour=false;full=0;over=false;beat=0;hits=0;doc.act(i?'happy':'wave');c.step(i,0);}
  function next(){wait=1.15;c.sfx('win');fx.burst(pet.head(),['#ffe58a','#9be8ff','#ffffff'],18,{s:.16,v:1.6});}
  S.down=q=>{if(wait>0||done)return;const p=at(q);if(!p)return;if(S.step<2){held=true;want.copy(p);c.sfx('tap');if(S.step===1&&ring.visible){const d=Math.abs(1-beat);if(d<.2){hits++;c.sfx('hop');fx.burst(goal.position,['#ff8fb5','#ffffff'],10,{s:.13,v:1.1});c.step(1,hits/4);if(hits>=4)next();}else c.sfx('bad');beat=-.35;}}
    else if(S.step===2){let b=null,bd=.34;for(const g of germs)if(g.userData.on){const v=g.position.clone().project(cam),d=Math.hypot((v.x-q.x)*cam.aspect,v.y-q.y)*1.35;if(d<bd){bd=d;b=g;}}if(b){b.userData.on=false;b.visible=false;c.sfx('pop');fx.burst(b.position,['#b8ff8a','#d9b3ff','#ffffff'],14,{s:.15,v:1.5});const n=germs.filter(g=>!g.userData.on).length;c.step(2,n/9);if(n===9)next();}}
    else if(S.step===3&&!over){pour=true;}};
  S.move=(q,d)=>{if(!d||!held||S.step>1)return;const p=at(q);if(p)want.copy(p);};
  S.up=()=>{if(S.step===0){held=false;want.copy(REST);}else if(S.step===1)held=false;if(S.step===3&&pour){pour=false;if(lvl>.7&&lvl<.9){over=true;full=.001;c.sfx('coin');}else if(lvl>.05)c.step(3,0,lvl<=.7?'low':'high');}};
  S.update=dt=>{t+=dt;st+=dt;
    if(wait>0){wait-=dt;if(wait<=0&&!done){if(S.step<3)begin(S.step+1);else{done=true;c.done();}}}
    const m=mouth(),h=heart();
    if(S.step===0){const near=want.distanceTo(V(m.x,m.y,MZ))<.36&&held;const to=near?V(m.x+.17,m.y+.05,m.z+.12):want;therm.position.lerp(to,1-Math.exp(-dt*14));therm.rotation.z=lerp(therm.rotation.z,near?-1.15:-.25,.15);if(near&&wait<=0){hold+=dt;const a=Math.floor(hold*4);if(a!==S._a){S._a=a;c.sfx('tap');c.step(0,Math.min(1,hold/2));}if(hold>=2)next();}pet.pose.openT=near?.5:0;}
    else pet.pose.openT=S.step===3&&full>0&&full<1?.9:0;
    if(S.step===1){const on=Math.hypot(want.x-h.x,want.y-h.y)<.55;S.on=S.on||false;if(held&&on)S.on=true;steth.position.lerp(S.on?h:held?want:REST,1-Math.exp(-dt*12));goal.visible=ring.visible=S.on&&wait<=0;if(S.on){goal.position.copy(h).z+=.06;ring.position.copy(goal.position);if(beat===0&&!S._l){S._l=1;c.step(1,0,'beat');}beat+=dt/1.25;if(beat>1.28)beat=-.12;const r=lerp(3.2,1,clamp(beat,0,1.25));ring.scale.setScalar(Math.max(.6,r));ring.material.opacity=beat<0?0:1;goal.scale.setScalar(1+Math.max(0,1-Math.abs(1-beat)*5)*.16);if(beat>=1&&!S._t){S._t=1;c.sfx('beat');}if(beat<.5)S._t=0;}}
    if(S.step===2)for(const g of germs){const u=g.userData;if(!u.on)continue;const a=u.a+t*u.s;g.position.set(Math.cos(a)*u.r,u.y+Math.sin(t*2+u.a)*.1,.55+Math.sin(a)*.45);g.rotation.set(Math.sin(t*3+u.a)*.2,Math.sin(t*2+u.a)*.4,Math.sin(t*4+u.a)*.25);}
    if(S.step===3){const cx=V(.98,1.1,.95);if(pour){lvl=Math.min(1.02,lvl+dt*.42);if(Math.random()<dt*14)c.sfx('scrub');if(lvl>=1.02){pour=false;c.sfx('bad');c.step(3,0,'high');}}else if(!over&&lvl>0)lvl=Math.max(0,lvl-dt*.9);
      if(over&&wait<=0&&!done){full+=dt/1.7;if(full<1){const q=smooth(full*2.2);cup.position.lerpVectors(cx,V(m.x+.36,m.y+.2,m.z+.3),q);cup.rotation.z=smooth((full-.35)*2.4)*1.25;lvl=Math.min(lvl,1-smooth((full-.45)*2));if(Math.random()<dt*7)c.sfx('eat');}else if(!S._d){S._d=1;cup.visible=bottle.visible=false;pet.set({sick:false});pet.act('cheer',2);fx.burst(V(0,1.4,.6),['#ffe58a','#ff9ad0','#9be8ff','#b8ff8a'],70,{s:.22,v:2.8});c.sfx('grow');c.step(3,1);wait=2.2;doc.act('cheer',2);}}
      else{cup.position.copy(cx);cup.rotation.z=0;}
      const L1=Math.max(.012,lvl*.66);liq.scale.set(1,L1,1);liq.position.y=-.33+L1/2;liq.visible=lvl>.01;bottle.position.set(1.32,1.98,.95);bottle.rotation.z=lerp(bottle.rotation.z,pour?2.05:.35,.14);bottle.visible=cup.visible&&!over;drop.visible=pour;if(pour){const y0=1.86,y1=.79+L1;drop.position.set(.98,(y0+y1)/2,.95);drop.scale.y=y0-y1;}}
    const lk=S.step===2?V(Math.sin(t*1.3)*.8,0,0):tool()?tool().position:cup.position;pet.pose.lookX=lerp(pet.pose.lookX,clamp(lk.x*.8,-1,1),.06);pet.pose.mood=done||S._d?1:.12;if(pet.parts.tm)pet.parts.tm.visible=false;pet.update(dt);doc.pose.lookX=.6;doc.update(dt);fx.update(dt);
    cam.position.set(Math.sin(t*.25)*.06,1.62,5);cam.lookAt(0,1.12,0);};
  S.dispose=()=>{pet.root.scale.setScalar(1);pet.pose.openT=0;pet.pose.lookX=0;scene.remove(pet.root);scene.remove(doc.root);doc.dispose();O.free(scene);};
  S._s={begin,germs,get lvl(){return lvl;}};begin(0);return S;}
return{make};})();
