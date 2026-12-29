// The canvas is generated locally. No remote fonts, images, tracking or rendering services.
(() => {
  const TAU=Math.PI*2, {sin,cos,exp,min,max,abs,round}=Math;
  const canvas=document.querySelector('#cloud'), ctx=canvas.getContext('2d',{alpha:true});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const toggle=document.querySelector('.motion');
  let kind=0, pause=reduced.matches, yaw=0, pitch=0, t=0, drag=null;
  let visible=true, raf, last=0, dark, w,h,dpr;
  const clamp=x=>min(1,max(0,x));
  const controls=[...document.querySelectorAll('.shape')];
  let points=[], palette=[], cache=[], currentSize, frame;
  function geometry(){
    const mobile=w<465;
    points=[];
    if(kind===0){
      const U=mobile?119:172, V=mobile?61:87;
      for(let j=0;j<V;j++){
        const z=2*j/(V-1)-1;
        for(let i=0;i<U;i++){
          const x=2*i/(U-1)-1;
          const ridge=(a,b,c,d)=>exp(-((x-a)*(x-a)*c+(z-b)*(z-b)*d));
          const peak=ridge(.29,-.16,7.3,1.9);
          const swell=ridge(-.47,-.39,10,3.8);
          const front=ridge(-.38,.68,5.7,3.6);
          const valley=ridge(-.19,.08,6.8,5.1);
          const y=.38*peak+.142*swell+.14*front-.136*valley+
             .060*sin(6.6*x+2.6*z+.5)+.043*sin(5.2*z-4.1*x)+.030*cos(10*x-3.1*z);
          const fade=clamp(min(1-abs(x),1-abs(z)*.86)*7);
          const color=.36+.39*y+.26*x-.18*z+.22*peak+.08*sin(4*z+6*x);
          points.push([.418*x,y-.085,.306*z,color,fade, .75+.27*z+.18*peak, 3.2*x+2.7*z]);
        }
      }
    }else if(kind===1){
      const steps=mobile?93:139;
      for(let j=0;j<steps;j++){
        const a=Math.PI*((j+.5)/steps-.5), n=round(steps*1.72*cos(a));
        for(let i=0;i<n;i++){
          const b=TAU*(i/n)+.38*sin(4*a), r=.303+.026*cos(5*a+3*b)*cos(a);
          points.push([cos(a)*cos(b)*r,sin(a)*r,cos(a)*sin(b)*r,.47+.4*sin(a)+.21*cos(b),.88,.8,3*b+4*a]);
        }
      }
    }else{
      const knot=u=>[sin(u)+2*sin(2*u),cos(u)-2*cos(2*u),-sin(3*u)];
      const norm=a=>{const len=Math.hypot(...a);return a.map(v=>v/len)};
      const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
      const n=mobile?184:272, m=mobile?34:49;
      for(let j=0;j<n;j++){
        const a=TAU*j/n,p=knot(a),d=norm(knot(a+.0001).map((v,k)=>v-p[k])),e=norm(cross(d,[0,0,1])),f=cross(e,d);
        for(let i=0;i<m;i++){
          const b=TAU*i/m+.25*a;
          const xyz=p.map((v,k)=>(v+.64*(e[k]*cos(b)+f[k]*sin(b)))*.104);
          points.push([...xyz,.55+.25*sin(a*3)+.26*cos(b),.91,.86,a+b]);
        }
      }
    }
  }
  function ink(){
    dark=document.documentElement.dataset.theme==='dark';
    const ramp=dark?[[48,131,164],[45,193,182],[139,242,196],[230,255,192]]:
      [[5,35,59],[3,86,103],[0,157,138],[68,192,156]];
    palette=Array.from({length:48},(_,i)=>{
      const pos=2.999*i/47,idx=Math.floor(pos),f=pos-idx;
      return 'rgb('+ramp[idx].map((c,k)=>round(c+(ramp[idx+1][k]-c)*f)).join(',')+')';
    });
    cache=palette.map(color=>{
      const sprite=document.createElement('canvas');sprite.width=sprite.height=16;
      const pen=sprite.getContext('2d');pen.fillStyle=color;pen.beginPath();pen.arc(8,8,7.7,0,TAU);pen.fill();return sprite;
    });
  }
  function render(){
    if(!w||!h)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    if(!frame||frame.length!==points.length*3)frame=new Float32Array(points.length*3);
    let left=Infinity,top=-Infinity,right=-Infinity,bottom=Infinity;
    const a=kind===0?.34+yaw+.09*sin(.34*t):yaw+.22*t+.25;
    const b=kind===0?.58+pitch+.055*cos(t*.62):pitch-.13+.19*sin(.35*t);
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    const radius=max(.95,min(w/345,2.23))*(w<465?1.16:1);
    for(let i=0;i<points.length;i++){
      const p=points[i],x=p[0],y=p[1]+(kind===0?.028*sin(t*.7+p[6]):0),z=p[2];
      const X=ca*x+sa*z,Z=ca*z-sa*x,Y=y*cb-Z*sb;
      const depth=y*sb+Z*cb;
      frame[3*i]=X;frame[3*i+1]=Y;frame[3*i+2]=depth;
      left=min(left,X);right=max(right,X);top=max(top,Y);bottom=min(bottom,Y);
    }
    const sx=kind===0?min(w*.975/(right-left),h*1.6):min(w*.89/(right-left),h*.84/(top-bottom));
    const sy=min(sx,(h*.88)/(top-bottom)),xc=(left+right)*.5,yc=(top+bottom)*.5;
    for(let i=0;i<points.length;i++){
      const p=points[i],depth=frame[3*i+2];
      const r=radius*p[5]*(1+depth*.68)*(.59+.56*p[4]);
      const px=w*.5+sx*(frame[3*i]-xc),py=h*.485-sy*(frame[3*i+1]-yc);
      const ix=round(clamp(p[3]+depth*.16)*47);
      ctx.globalAlpha=clamp((.81+depth*.8)*p[4]);
      ctx.drawImage(cache[ix],px-r,py-r,2*r,2*r);
    }
    ctx.globalAlpha=1;
  }
  function resize(){
    const box=canvas.getBoundingClientRect();
    w=box.width;h=box.height;dpr=min(2.5,devicePixelRatio||1);
    if(!w||!h)return;
    canvas.width=round(w*dpr);canvas.height=round(h*dpr);
    if(!points.length||currentSize!==(w<465)){geometry();currentSize=w<465}
    render();
  }
  function animate(now){
    if(now-last>48){
      t+=min(.085,(now-last)/1000);last=now;render();
    }
    raf=requestAnimationFrame(animate);
  }
  function run(){
    cancelAnimationFrame(raf);
    toggle.setAttribute('aria-pressed',String(pause));
    const german=document.documentElement.lang==='de';
    toggle.title=pause?(german?'Bewegung fortsetzen':'Resume motion'):(german?'Bewegung pausieren':'Pause motion');
    toggle.setAttribute('aria-label',toggle.title);
    if(!pause&&visible&&!document.hidden&&!drag){last=performance.now();raf=requestAnimationFrame(animate)}
  }
  new MutationObserver(()=>{ink();render()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;run()}).observe(canvas);
  document.addEventListener('visibilitychange',run);
  reduced.addEventListener('change',()=>{pause=reduced.matches;run()});
  toggle.onclick=()=>{pause=!pause;run()};
  controls.forEach((button,j)=>button.onclick=()=>{
    controls.forEach((btn,k)=>btn.setAttribute('aria-pressed',String(k===j)));
    yaw=pitch=t=0;kind=j;geometry();render();run();
  });
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag=[e.clientX,e.clientY,yaw,pitch];canvas.setPointerCapture(e.pointerId);run();
  };
  canvas.onpointermove=e=>{
    if(!drag||!e.isPrimary)return;
    yaw=drag[2]+(e.clientX-drag[0])*4.25/w;
    pitch=drag[3]+(e.clientY-drag[1])*3.6/h;
    render();
  };
  canvas.onlostpointercapture=()=>{drag=null;run()};
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='Home')pitch=yaw=0;
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?-.13:.13;
    else pitch+=e.key==='ArrowUp'?-.13:.13;
    render();
  };
  ink();resize();new ResizeObserver(resize).observe(canvas);run();
})();

// Data-driven covers. The route and film frames are schematic, the four rates are measured.
(() => {
  const channels=JSON.parse(document.querySelector('#data').textContent);
  const twoPi=Math.PI*2;
  let seed=2179;
  const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  function paint(c,what){
    const W=c.width,H=c.height,p=c.getContext('2d');
    const box=(x,y,w,h,fill)=>{p.fillStyle=fill;p.fillRect(x,y,w,h)};
    const circle=(x,y,r,fill)=>{p.fillStyle=fill;p.beginPath();p.arc(x,y,r,0,twoPi);p.fill()};
    const line=(d,col,l)=>{p.strokeStyle=col;p.lineWidth=l;p.stroke(new Path2D(d))};
    const fill=(d,col)=>{p.fillStyle=col;p.fill(new Path2D(d))};
    const gradient=(x,y,u,v,a,b)=>{let g=p.createLinearGradient(x,y,u,v);g.addColorStop(0,a);g.addColorStop(1,b);return g};
    if(what==='delivery'){
      box(0,0,W,H,'#0e4044');
      function district(x,y,w,h,a){
        p.save();p.translate(x,y);p.rotate(a);
        for(let j=-h;j<h;j+=39)for(let i=-w;i<w;i+=56){
          const color=['#165358','#165054','#164a50','#1d5658','#14494e','#205a59'][Math.floor(random()*6)];
          const wi=47+random()*5,hi=31+random()*4;
          box(i,j,wi,hi,color);box(i+4,j+4,wi-10,hi-10,'#0c3c412e');
          if(random()<.36)box(i+wi*.55,j,3,hi,'#0e4044');
        }p.restore()
      }
      district(420,265,580,480,-.6);
      district(115,40,276,258,.24);
      district(685,376,258,263,.28);
      for(const path of ['M-15 245L205 302 379 180 480 195 815 -10','M186 -10L159 83Q150 112 185 144L435 502','M0 58L350 145 452 160 587 347 890 435','M865 92L565 292 495 439 500 520','M24 493L148 365 404 188 536 -15']){
        line(path,'#0a373c',13);line(path,'#518080',3)
      }
      const river='M445 -33C367 46 541 112 446 220S338 276 339 382 290 460 297 530';
      line(river,'#236767',47);line(river,'#0b313c',40);
      p.lineJoin='round';p.lineCap='round';
      const route='M133 341L228 276 291 290 365 233 443 256 531 193 551 135 642 103 722 138';
      line(route,'#11383c',14);line(route,'#83eac1',6);
      for(const [x,y] of [[133,341],[365,233],[531,193],[722,138]]){
        circle(x,y,14,'#153e43');circle(x,y,10,'#e1fff0');circle(x,y,5,'#19826e')
      }
      circle(133,341,31,'#8de6ca50');circle(722,138,34,'#f8bc6f35');
      p.save();p.translate(722,129);
      fill('M0 0C-17-20-35-38-35-57a35 35 0 1 1 70 0C35-38 17-20 0 0Z','#f3bb76');circle(0,-57,12,'#173e3f');p.restore();
      p.save();p.translate(133,296);fill('M0-52 36-32 0-12-36-32Z','#ffdfab');fill('M-36-32 0-12 0 29-36 9Z','#dc9055');fill('M0-12 36-32 36 9 0 29Z','#f1b56c');fill('M-23-40-14-45 22-24 22-9 13-4 13-19Z','#fffbdf');p.restore();
    }
    if(what==='crm'){
      box(0,0,W,H,gradient(0,0,W,H,'#e4f2f1','#b6ddda'));
      for(let i=-21;i<36;i++){
        line('M'+(i*48)+' 0l932 486','#659e9b42',1.25);
        line('M'+(i*48)+' 0l-932 486','#659e9b42',1.25);
      }
      const sequence=[...channels].reverse();
      for(let k=0;k<4;k++){
        const x=205+k*149,y=419-k*24, h=sequence[k].conversion_rate_pct*5.17;
        const shades=[['#2b7286','#194957','#66a7b2'],['#218e8e','#0f676c','#65bdb2'],['#17a18e','#0e756f','#79d7be'],['#14685c','#0c4c4a','#5ab39c']][k];
        p.save();p.translate(x,y);
        fill('M-65 0l65 34 148-77-65-34Z','#123e4836');
        fill('M-65 0V-'+h+'l65 34v'+h+'Z',gradient(0,-h,0,40,shades[0],shades[1]));
        fill('M0 34v-'+h+'l65-34V0Z',shades[1]);
        p.translate(0,-h);
        fill('M-65 0 0-34 65 0 0 34Z',shades[2]);
        line('M-65 0 0 34 65 0','#e4fff495',1.4);
        for(let i=0;i<11;i++){let xx=-61+5.6*i;box(xx,34+xx*.523,1.4,h,'#ffffff2e')}
        p.restore()
      }
    }
    if(what==='movies'){
      box(0,0,W,H,gradient(0,0,750,450,'#f7e3c9','#eab583'));
      p.translate(430,236);p.rotate(-.255);
      box(-600,-153,1200,306,'#b2745342');box(-600,-165,1200,306,'#192d34');
      for(let i=-16;i<17;i++)for(let y of [-156,117]){
        p.beginPath();p.roundRect(i*36,y,21,15,3);p.fillStyle='#f6d4ad';p.fill();
      }
      for(let i=-1;i<2;i++){
        p.save();p.translate(i*363,0);p.beginPath();p.roundRect(-174,-129,348,233,6);p.clip();
        box(-180,-130,360,240,i===0?gradient(0,-125,0,100,'#e48052','#ffe1a3'):gradient(0,-125,0,100,'#3e737a','#c8dcd0'));
        circle(67,-57,35,i===0?'#ffebc1':'#f7bf77');
        for(let j=0;j<4;j++){
          p.beginPath();p.moveTo(-182,116);
          for(let x=-182;x<184;x+=4){
            const y=8+27*j+20*Math.sin(.024*x+j*1.43+i)+11*Math.cos(.045*x-j)+random()*5;
            p.lineTo(x,y)
          }
          p.lineTo(184,115);p.closePath();p.fillStyle=(i===0?['#cb6944','#934642','#57363b','#20333a']:['#639999','#416b72','#264654','#182f38'])[j];p.fill();
        }p.restore()
      }
      p.setTransform(1,0,0,1,0,0);
    }
    if(what==='signs'){
      const matrix=JSON.parse(document.querySelector('#counts').textContent).signs;
      box(0,0,W,H,gradient(0,0,W,H,'#163837','#0d232b'));
      matrix.forEach((row,i)=>row.forEach((count,j)=>{
        const shade=i===j?'#7cedc8':count?'#ffbd7d':'#315258';
        p.globalAlpha=i===j ? .45+count/35 : count ? .4+.2*count : .72;
        box(32+j*23,10+i*23,20,20,shade);
      }));
      p.globalAlpha=1;
    }
    if(what==='fractal')mandel(c,9);
    const img=p.getImageData(0,0,W,H),d=img.data;
    for(let i=0;i<d.length;i+=4){const a=(random()-.5)*12;d[i]+=a;d[i+1]+=a;d[i+2]+=a}
    p.putImageData(img,0,0);
  }
  function mandel(c,zoom,limit=80){
    const p=c.getContext('2d'),w=c.width,h=c.height,im=p.createImageData(w,h);
    const scl=3.12/w/zoom, cx=-.74364+.205/zoom,cy=.13182-.13182/zoom;
    let used=0,darkPixels=0;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const a=cx+(i-w*.5)*scl,b=cy+(j-h*.5)*scl;
      let x=0,y=0,n=0;
      while(x*x+y*y<=4&&n<limit){const next=x*x-y*y+a;y=2*x*y+b;x=next;n++}
      used+=n;
      const escaped=x*x+y*y>4;
      if(!escaped)darkPixels++;
      // Keep existing colours stable when the limit changes, even for an escape on the last step.
      const q=4*(j*w+i),v=!escaped?0:n<=80?Math.pow(n/80,.65):.75+.25*Math.cos((n-80)*.085);
      im.data[q]=7+245*v*v;im.data[q+1]=35+207*Math.sin(2.45*v);im.data[q+2]=50+151*Math.sin(2.74*v);im.data[q+3]=255;
    }
    p.putImageData(im,0,0);
    return {darkPixels,used,total:w*h*limit};
  }
  document.querySelectorAll('canvas[data-cover]').forEach(c=>paint(c,c.dataset.cover));
  const slider=document.querySelector('#zoom');
  const steps=Array.from(document.querySelectorAll('[data-steps]'));
  const locale=document.documentElement.lang;
  const canvas=document.querySelector('#mandel');
  let queued,limit=80;
  function drawSample(){
    const stats=mandel(canvas,2**Number(slider.value),limit);
    const saved=(1-stats.used/stats.total).toLocaleString(locale,{style:'percent',maximumFractionDigits:1});
    const count=stats.darkPixels.toLocaleString(locale);
    document.querySelector('#pixel-work').textContent=locale==='de'
      ? count+' Pixel bleiben dunkel. Durch den frühen Abbruch entfallen '+saved+' der möglichen Rechenschritte.'
      : count+' pixels remain dark. Stopping early skips '+saved+' of the possible calculation steps.';
  }
  function schedule(){
    const scale=(2**Number(slider.value)).toLocaleString(locale,{maximumFractionDigits:1})+'×';
    document.querySelector('#zoomValue').value=scale;
    slider.setAttribute('aria-valuetext',scale);
    cancelAnimationFrame(queued);
    queued=requestAnimationFrame(drawSample);
  }
  steps.forEach(button=>button.onclick=()=>{
    limit=Number(button.textContent);
    steps.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    schedule();
  });
  slider.oninput=schedule;
  drawSample();
})();
