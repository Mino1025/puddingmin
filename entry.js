import {mountFrame} from './frame.js?v=bd387435b0f0'
import {createSnow} from './snow.js?v=101e427e0f3a'
import {createCamera} from './entrance-camera.js?v=2d6f8eeefb57'

const limit=v=>Math.max(-1,Math.min(1,v))
const threshold=Math.log(1.85)
const duration=2060
const travelCurve=t=>t*(.5+1.5*t-t*t)

export function createEntry(start,change){
  const scene=document.querySelector('#entry'),art=scene.querySelector('#keyhole')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let active=start,travel=null,previous=1,pinch=0,drag,moved=false,wheelDirection=0
  let destination='phone',distance=0,p=0,mx=0,my=0,lookX=0,lookY=0,hand=false
  let frame=0,last=0,spanStart=0
  let originX=0,originY=0
  document.body.classList.toggle('is-entry',active)
  mountFrame(document.querySelector('#frame-layer'))
  let exploring=false
  const snow=createSnow(scene)
  const camera=createCamera(scene,snow)
  // The hand cue starts on click, without restarting the opening ornament.
  function explore(){
    if(exploring||!active)return
    exploring=true
    document.body.classList.add('exploring')
  }
  const gates=[...art.querySelectorAll('button[data-gate]')]
  let aimed=null,pinchGate='phone'

  // Use the projected button bounds so hover, fingers and the shot agree,
  // even after the viewport changes or the foreground moves.
  function nearby(x,y,margin=0){
    let closest=null,best=Infinity
    for(const button of gates){
      const b=button.getBoundingClientRect()
      const dx=x-b.left-b.width/2,dy=y-b.top-b.height/2
      if(Math.abs(dx)>b.width/2+margin||Math.abs(dy)>b.height/2+margin)continue
      const score=Math.hypot(dx,dy)
      if(score<best){best=score;closest=button}
    }
    return closest
  }
  function select(button){
    if(aimed===button)return
    aimed?.classList.remove('aimed')
    aimed=button
    aimed?.classList.add('aimed')
  }
  const selected=()=>distance?destination:aimed?.dataset.gate||'phone'

  function refresh(){
    if(!active)return
    camera.resize()
    camera.paint(p,mx,my)
  }
  refresh()
  snow.setActive(active)
  new ResizeObserver(refresh).observe(scene)

  function show(home,next='phone'){
    cancelAnimationFrame(frame)
    active=home
    travel=null
    hand=moved=false
    distance=p=mx=my=lookX=lookY=pinch=wheelDirection=frame=last=0
    drag=null
    previous=1
    destination=next
    camera.close()
    document.body.classList.toggle('is-entry',home)
    scene.classList.remove('leaving','returning','approaching')
    art.inert=false
    delete scene.dataset.opening
    select(null)
    if(home){
      mx=lookX=originX
      my=lookY=originY
    }
    refresh()
    snow.setActive(home)
    change(home,next)
  }
  function schedule(){
    if(active&&!frame)frame=requestAnimationFrame(tick)
  }
  function tick(now){
    frame=0
    if(!active)return
    const dt=last?Math.min(65,now-last):16
    last=now
    const ease=(v,end,ms)=>Math.abs(end-v)<.0001||reduced.matches?end:end+(v-end)*Math.exp(-dt/ms)
    const target=distance/threshold*.62
    if(travel){
      const {from,to,began}=travel
      const t=Math.max(0,(now-began)/(duration*Math.abs(to-from)))
      if(t>=1||reduced.matches)return show(to===0,destination)
      // One time curve and one projection in both directions, including the
      // original sight line. A reverse trip runs from the room back to p=0.
      p=from+(to-from)*travelCurve(t)
    }else{
      mx=ease(mx,lookX,165)
      my=ease(my,lookY,165)
      p=ease(p,target,105)
    }
    scene.classList.toggle('approaching',p>.29)
    camera.paint(p,mx,my)
    if(travel||p!==target||mx!==lookX||my!==lookY)schedule()
    else last=0
  }
  function fly(to,next){
    // Re-establish the room behind the opening before the first return
    // frame. Keep its URL and controls' state until the flight finishes.
    if(to===0&&!active){
      p=1
      active=true
      mx=lookX=originX
      my=lookY=originY
      document.body.classList.add('is-entry')
    }else if(!travel){
      originX=mx
      originY=my
    }
    if(reduced.matches||Math.abs(to-p)<.001)return show(to===0,next)
    destination=next
    select(null)
    drag=null
    pinch=spanStart=0
    scene.dataset.opening=next
    art.inert=true
    scene.classList.toggle('leaving',to===1)
    scene.classList.toggle('returning',to===0)
    scene.classList.toggle('approaching',p>.29)
    camera.aim(next,true)
    refresh()
    if(to===0&&p===1)snow.setActive(true)
    travel={from:p,to,began:performance.now()}
    schedule()
  }
  function enter(next='phone'){
    if(exploring&&active&&!travel)fly(1,next)
  }
  function returnHome(){
    if(active||travel||!document.body.classList.contains('has-scenes'))return
    fly(0,destination)
  }
  function zoom(step,next='phone'){
    if(!exploring||!active||travel||!step||!Number.isFinite(step))return
    if(!distance&&step>0){
      destination=next
      camera.aim(next)
    }
    distance=Math.max(0,distance+step)
    if(distance>=threshold-1e-8)return enter(destination)
    if(!distance)wheelDirection=0
    schedule()
  }
  function look(x,y,isHand=false){
    if(!exploring||!active||travel)return
    hand=isHand
    if(reduced.matches)x=y=0
    if(x===lookX&&y===lookY)return
    lookX=limit(x)
    lookY=limit(y)
    schedule()
  }
  function releaseHand(){
    select(null)
    if(hand)look(0,0)
  }
  function track(palm){
    if(!active||travel)return
    if(!palm)return releaseHand()
    if(!distance){
      const margin=Math.min(74,Math.min(innerWidth,innerHeight)*.075)
      select(nearby(palm.x,palm.y,margin))
    }
    if(selected()!=='phone'||!snow.covered){
      look((2*palm.x/innerWidth-1)*.65,(2*palm.y/innerHeight-1)*.65,true)
    }else if(hand)look(0,0)
  }
  reduced.addEventListener('change',()=>look(0,0))
  const target=el=>el.closest?.('[data-gate]')?.dataset.gate||'phone'
  for(const button of gates){
    button.onclick=e=>{if(!moved||!e.detail)enter(button.dataset.gate)}
  }
  function span(touches){
    const [a,b]=touches
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  }
  window.addEventListener('touchstart',e=>{
    spanStart=!active && e.touches.length===2 && document.body.classList.contains('has-scenes') ? span(e.touches):0
  },{passive:true})
  window.addEventListener('touchmove',e=>{
    if(active||!spanStart||e.touches.length!==2)return
    e.preventDefault()
    if(span(e.touches)<spanStart*.78)returnHome()
  },{passive:false})
  window.addEventListener('wheel',event=>{
    if(!exploring||event.ctrlKey)return
    if(travel){event.preventDefault();return}
    // Only the castle uses wheel zoom. Rooms keep native vertical scrolling.
    if(!active||!event.deltaY)return
    event.preventDefault()
    const delta=event.deltaY*(event.deltaMode===1?20:event.deltaMode===2?innerHeight:1)
    // Accept both a forward scroll and the site's existing wheel-up zoom.
    // Once moving, reversing the wheel brings the camera back out.
    wheelDirection||=Math.sign(delta)
    const rate=wheelDirection<0 ? .0035 : .00064
    zoom(wheelDirection*limit(delta/180)*180*rate,target(event.target))
  },{passive:false})

  scene.addEventListener('pointerdown',e=>{
    if(!exploring||!e.isPrimary||travel)return
    moved=false
    if(e.pointerType!=='mouse')drag={id:e.pointerId,x:e.clientX,y:e.clientY,at:e.clientY,next:target(e.target)}
  })
  scene.addEventListener('pointermove',e=>{
    if(!exploring||travel||!e.isPrimary)return
    if(e.pointerType==='mouse')look(2*e.clientX/innerWidth-1,2*e.clientY/innerHeight-1)
    else if(drag?.id===e.pointerId&&!pinch){
      if(!moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return
      moved=true
      look((e.clientX-drag.x)*2/innerWidth,0)
      zoom((drag.at-e.clientY)/innerHeight*.98,drag.next)
      drag.at=e.clientY
    }
  })
  function release(e){
    if(drag?.id===e.pointerId){drag=null;look(0,0)}
  }
  scene.addEventListener('pointerup',release)
  scene.addEventListener('pointercancel',release)
  document.documentElement.addEventListener('pointerleave',()=>{if(!hand)look(0,0)})
  function trackPinch({touches}){
    if(!exploring||touches.length!==2){pinch=0;return}
    const [a,b]=touches
    const span=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
    moved=true
    drag=null
    if(!pinch){
      const middle=nearby((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2,12)
      pinchGate=middle?.dataset.gate||target(a.target)
    }else zoom(Math.log(span/pinch),pinchGate)
    pinch=span
  }
  for(const type of ['touchstart','touchmove','touchend','touchcancel']){
    scene.addEventListener(type,trackPinch,{passive:true})
  }
  window.addEventListener('keydown',event=>{
    if(event.repeat)return
    if(event.key==='Backspace'&&(!active||travel)){event.preventDefault();returnHome()}
    if(event.key==='Escape'&&active&&travel?.to!==0&&(travel||distance)){
      event.preventDefault()
      fly(0,destination)
    }
    if(event.key==='Enter'&&event.target===document.body)enter(selected())
  })
  return {
    explore,returnHome,track,
    get covered(){return selected()==='phone'&&snow.covered},
    get active(){return active},
    get exploring(){return exploring},
    get travelling(){return !!travel},
    advance(amount){zoom(amount*threshold,selected())},
    sweep(from,to,speed){if(active&&!travel)snow.sweep(from,to,speed)},
    visit(destination){if(exploring&&!travel)show(false,destination)},
    releaseHand(){previous=1;releaseHand()},
    update(scale){
      zoom(Math.log(scale/previous),selected())
      previous=scale
    }
  }
}
