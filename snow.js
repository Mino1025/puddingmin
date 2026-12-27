export function createSnow(scene){
  const canvas=document.createElement('canvas')
  canvas.id='entry-snow'
  canvas.setAttribute('aria-hidden','true')
  scene.append(canvas)
  const ctx=canvas.getContext('2d')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let width,height,frame,previous,active=false,time=0,camera
  const particles=[],settled=[],gusts=[]
  const art=scene.querySelector('#keyhole')
  const layer=document.createElement('canvas')
  layer.id='settled-snow'
  layer.setAttribute('aria-hidden','true')
  art.prepend(layer)
  const ground=layer.getContext('2d')
  const snowRadius=.31
  // Cache a small paper-grain tile; only the settled layer uses it.
  const grain=document.createElement('canvas')
  grain.width=grain.height=128
  const paper=grain.getContext('2d')
  const ink=paper.createImageData(128,128)
  for(let i=0;i<ink.data.length;i+=4){
    const value=244+Math.round((Math.random()+Math.random()-1)*24)
    ink.data.set([value,value+3,value+9,235],i)
  }
  paper.putImageData(ink,0,0)
  const powder=ground.createPattern(grain,'repeat')
  let artWidth,artHeight
  let seeded=false,dirty=true
  // Sample only the opening, in the same artwork coordinates as the deposits.
  // Ignore isolated flakes and use hysteresis when new snow lands.
  let covered=false
  const mask=new Uint8Array(12*28)
  function checkOpening(){
    mask.fill(0)
    for(const p of settled){
      const r=p.d*snowRadius
      if(Math.abs(p.x+.015625)>.016+r || p.y<.69-r || p.y>.75+r)continue
      for(let row=0;row<28;row++){
        const dy=.69+(row+.5)*.06/28-p.y
        if(Math.abs(dy)>r)continue
        for(let col=0;col<12;col++){
          const dx=((col-5.5)*.0026-.015625-p.x)*16/9
          if(dx*dx+dy*dy<=r*r)mask[row*12+col]=1
        }
      }
    }
    const fraction=mask.reduce((sum,v)=>sum+v,0)/mask.length
    covered=fraction>(covered ? .075 : .16)
  }
  function paintGround(){
    checkOpening()
    ground.clearRect(0,0,artWidth,artHeight)
    // Same winding joins overlapping circles. Fill the union only once.
    ground.beginPath()
    const perchCore=new Path2D()
    for(const p of settled){
      const x=(.5+p.x)*artWidth,y=p.y*artHeight,r=p.d*artHeight*snowRadius
      ground.moveTo(x+r,y)
      ground.arc(x,y,r,0,Math.PI*2)
      ground.closePath()
      if(p.onPerch){
        perchCore.moveTo(x+r*.87,y)
        perchCore.arc(x,y,r*.87,0,Math.PI*2)
      }
    }
    ground.save()
    ground.shadowColor='rgba(62,49,62,.35)'
    ground.shadowOffsetY=Math.max(1,layer.height*.003)
    ground.shadowBlur=Math.max(1,layer.height*.004)
    ground.fillStyle=powder
    ground.filter='blur('+Math.max(.45,layer.height*.0015)+'px)'
    ground.fill('nonzero')
    // Fill the core of the actual deposits behind the translucent powder.
    // Sweeping or rebuilding the ledge removes or restores both together.
    ground.globalCompositeOperation='destination-over'
    ground.shadowColor='transparent'
    ground.fill(perchCore)
    ground.restore()
    dirty=false
  }
  // Surface profiles in the 1920 × 1080 painting. Each centre is inset
  // into the masonry so that even a single new deposit has a contact patch.
  const perch=[[758,635],[777,622],[791,622],[817,632]]
  const ledges=[
    [[896,805],[921,802],[950,804],[972,802]],
    [[839,239],[855,224],[878,212],[892,195],[905,173],[910,165]],
    [[942,167],[957,185],[975,209],[1000,224],[1013,237]],
    [[1027,287],[1043,271],[1061,255],[1079,226],[1086,215]],
    [[1111,215],[1128,234],[1147,257],[1167,268],[1185,281]],
    perch,
    [[810,507],[826,500],[847,491]],
    [[978,800],[1000,796],[1020,793]],
    [[1025,776],[1045,774],[1061,770]],
    [[1066,751],[1083,749],[1098,747]],
    [[1098,718],[1119,717],[1140,715]],
    [[1111,684],[1137,682],[1173,682]],
    [[1114,645],[1143,645],[1172,645]]
  ]
  function settle(i,x,extra=0){
    const line=ledges[i]
    const j=line.findIndex(([end],j)=>j>0 && end>=x)
    if(j<1)return
    const [a,b]=line[j-1],[c,d]=line[j]
    const y=b+(d-b)*(x-a)/(c-a)
    const t=(x-line[0][0])/(line.at(-1)[0]-line[0][0])
    const size=i===0?20:i<5?16:i<7?13:10
    const r=size*(.62+.38*Math.sin(Math.PI*t)+.21*Math.random())+extra
    settled.push({x:x/1920-.5,y:y/1080,d:r/(1080*snowRadius),alpha:.94,sprite:light,onPerch:line===perch})
    dirty=true
  }
  function seed(){
    ledges.forEach((line,i)=>{
      const left=line[0][0],right=line.at(-1)[0]
      const count=Math.ceil((right-left)/7)
      for(let k=0;k<=count;k++)settle(i,left+(right-left)*k/count)
    })
    seeded=true
  }
  function land(p){
    if(settled.length>=460)return
    const x=(.5+(p.x-.5)*width/artWidth)*1920
    const hits=[]
    ledges.forEach((line,i)=>{
      if(x>=line[0][0]&&x<=line.at(-1)[0])hits.push(i)
    })
    if(hits.length)settle(hits[Math.floor(Math.random()*hits.length)],x,Math.random()*4)
  }
  function sweep(prev,hand,speed){
    if(!active||document.hidden||document.body.dataset.panel==='contact')return
    const unit=Math.min(width,height)
    const rect=art.getBoundingClientRect()
    const dx=hand.x-prev.x,dy=hand.y-prev.y
    const length=Math.hypot(dx,dy)
    if(!length)return
    const radius=Math.max(unit*.14,Math.min(unit*.28,hand.radius*1.45))
    // Sweep the entire path between samples, including fast hand passes.
    for(let j=settled.length-1;j>=0;j--){
      const p=settled[j]
      const x=rect.left+(.5+p.x)*rect.width,y=rect.top+p.y*rect.height
      const t=Math.max(0,Math.min(1,((x-prev.x)*dx+(y-prev.y)*dy)/(length*length)))
      if(Math.hypot(x-prev.x-t*dx,y-prev.y-t*dy)>radius)continue
      settled.splice(j,1)
      dirty=true
      if(reduced.matches)continue
      const kick=Math.min(unit*1.6,speed)*(.4+Math.random()*.65)
      const spread=(Math.random()-.5)*unit*.62
      gusts.push({...p,x,y,d:p.d*rect.height*.43,born:time,life:.45+Math.random()*.42,
        vx:(dx*kick-dy*spread)/length,vy:(dy*kick+dx*spread)/length-unit*.12})
    }
    if(dirty)paintGround()
  }
  // Soft edges and a cool rim keep white snow visible on the pale paper.
  function flake(white){
    const stamp=document.createElement('canvas')
    stamp.width=stamp.height=48
    const c=stamp.getContext('2d')
    const g=c.createRadialGradient(24,24,0,24,24,24)
    g.addColorStop(0,white?'#fff':'#a8a6d1')
    g.addColorStop(.45,white?'#fff':'#b7b7dd')
    g.addColorStop(.62,white?'#fbfcffb8':'#c1c4e1a0')
    g.addColorStop(.76,'#d7dcf228')
    g.addColorStop(1,'#d7dcf200')
    c.fillStyle=g
    c.fillRect(0,0,48,48)
    return stamp
  }
  const light=flake(true),shade=flake(false)
  function resize(){
    width=scene.clientWidth
    height=scene.clientHeight
    const scale=Math.min(devicePixelRatio,2)
    canvas.width=Math.round(width*scale)
    canvas.height=Math.round(height*scale)
    ctx.setTransform(scale,0,0,scale,0,0)
    artWidth=art.clientWidth
    artHeight=art.clientHeight
    layer.width=Math.ceil(artWidth*scale)
    layer.height=Math.ceil(artHeight*scale)
    ground.setTransform(scale,0,0,scale,0,0)
    dirty=true
    if(!seeded)seed()
    // Fill the sky from the first Home frame, independently of gesture input.
    const n=Math.min(480,Math.max(64,Math.round(width*height/4600)))
    while(particles.length<n){
      particles.push({phase:Math.random(),duration:6+Math.random()*6,cycle:-1})
    }
    particles.length=n
    draw()
  }
  function draw(){
    ctx.clearRect(0,0,width,height)
    for(const p of particles){
      const age=p.phase+time/p.duration
      const cycle=Math.floor(age)
      if(cycle!==p.cycle){
        if(p.cycle>=0)land(p)
        p.cycle=cycle
        p.x=Math.random()
        p.wind=Math.random()*Math.PI*2
        p.size=4+Math.pow((12-p.duration)/6,2)*11
        p.alpha=.52+.46*Math.random()
        p.sprite=Math.random()<.88?light:shade
      }
      const t=age-cycle
      let d=p.size,x=width*p.x+Math.sin(p.wind+t*7)*d*1.3,y=(height+2*d)*t-d
      let alpha=p.alpha
      if(camera){
        // Large, fast flakes are close to the viewer and pass the lens first.
        const z=1500-(d-4)*85,depth=z-camera.z
        if(depth<85||!camera.fade)continue
        const scale=z/depth
        const sx=(camera.x*1500/depth+camera.a)*camera.fit
        const sy=(camera.y*1500/depth+camera.b)*camera.fit
        x=width/2+(x-width/2)*scale-sx
        y=height/2+(y-height/2)*scale-sy
        d*=scale
        alpha*=camera.fade*Math.min(1,(depth-85)/145)
        // Tile the moving field at the edges, without wrapping it mid-screen.
        const span=(width+2*p.size)*scale,drop=(height+2*p.size)*scale
        x=((x+d)%span+span)%span-d
        y=((y+d)%drop+drop)%drop-d
        if(x>width+d||y>height+d)continue
      }
      ctx.globalAlpha=alpha
      ctx.drawImage(p.sprite,x-d/2,y-d/2,d,d)
    }
    if(dirty)paintGround()
    for(let i=gusts.length-1;i>=0;i--){
      const p=gusts[i],age=time-p.born,u=age/p.life
      if(u>=1){gusts.splice(i,1);continue}
      const travel=(1-Math.exp(-3*age))/3
      ctx.globalAlpha=p.alpha*(1-u*u)
      ctx.drawImage(p.sprite,p.x+p.vx*travel-p.d/2,p.y+p.vy*travel+70*age*age-p.d/2,p.d,p.d)
    }
  }
  function tick(now){
    time+=Math.min(.05,Math.max(0,(now-previous)/1000))
    previous=now
    draw()
    frame=requestAnimationFrame(tick)
  }
  function sync(){
    cancelAnimationFrame(frame)
    if(!active||document.hidden)return
    resize()
    previous=performance.now()
    if(!reduced.matches)frame=requestAnimationFrame(tick)
  }
  window.addEventListener('resize',sync)
  document.addEventListener('visibilitychange',sync)
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-panel']})
  reduced.addEventListener('change',sync)
  function setCamera(view){
    camera=view
    layer.style.opacity=view.fade
    if(active&&reduced.matches)draw()
  }
  return {get covered(){return covered},sweep,setCamera,setActive(enabled){
    active=enabled
    gusts.length=0
    sync()
  }}
}

