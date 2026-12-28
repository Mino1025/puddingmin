import {createRoomGestures,onHead,petStroke,roomHand} from './room-gestures.js?v=1723bf02c58a'

const order=['phone','bb','chime','twenty']

export function createRoomControls(entry,wake){
  const detect=createRoomGestures()
  const pointer=petStroke()
  const bb=document.querySelector('#bb-art')
  const awake=()=>bb.getAttribute('aria-pressed')==='true'
  const pet=document.querySelector('#pet-bb')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let finger=null,moved=false

  const stage=document.querySelector('#room-stage')
  const reading=()=>document.body.classList.toggle('reading-phone',
    document.body.dataset.revealed==='phone'&&window.scrollY>innerHeight*.45)
  window.addEventListener('scroll',reading,{passive:true})
  window.addEventListener('resize',reading)
  const papers={
    phone:[stage.querySelector('main'),stage.querySelector('#call-guide')],
    chime:[stage.querySelector('#wind-chime')],
    bb:[stage.querySelector('#bb-page')],
    twenty:[stage.querySelector('#twenty-page')]
  }
  let progress=0,slide=null,frame=0,drag=null
  function clearSlide(){
    cancelAnimationFrame(frame)
    frame=0
    if(slide){
      for(const el of slide.elements){
        el.style.removeProperty('translate')
        el.removeAttribute('data-sliding')
      }
      slide=null
    }
    progress=0
    delete stage.dataset.moving
  }
  function render(x){
    const room=document.body.dataset.revealed
    if(!room||entry.active||document.body.dataset.panel){clearSlide();return}
    const direction=Math.sign(x)||slide?.direction
    if(!direction)return
    if(slide?.direction!==direction){
      clearSlide()
      const next=order[(order.indexOf(room)-direction+order.length)%order.length]
      slide={next,direction,elements:[...papers[room],...papers[next]]}
      stage.dataset.moving=''
      for(const el of slide.elements)el.dataset.sliding=''
    }
    progress=x
    const px=Math.round(innerWidth*x)
    for(const el of papers[room])el.style.translate=px+'px 0'
    for(const el of papers[slide.next])el.style.translate=(px-direction*innerWidth)+'px 0'
  }
  function settle(to){
    if(!slide)return
    const start=performance.now(),from=progress
    const duration=reduced.matches?0:Math.max(140,Math.abs(to-from)*440)
    function step(now){
      if(!slide||entry.active||document.body.dataset.panel){clearSlide();return}
      const t=duration?Math.min(1,(now-start)/duration):1
      const ease=Math.abs(from)<.01?t*t*(3-2*t):1-(1-t)**3
      render(from+(to-from)*ease)
      if(t<1){frame=requestAnimationFrame(step);return}
      const next=slide.next
      clearSlide()
      if(to)entry.visit(next)
      detect.reset(performance.now()+(to?520:120))
    }
    step(start)
  }
  // Let the wheel, BB petting area and the player retain their own drags.
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||entry.active||slide||!document.body.dataset.revealed||
      e.target.closest('#wind-wheel,#bb-controls,#pet-bb,#twenty-film'))return
    if(e.target.closest('#bb-art')&&!awake()&&onHead((e.clientX-innerWidth/2)/Math.min(innerWidth,innerHeight),
        (e.clientY-innerHeight/2)/Math.min(innerWidth,innerHeight)))return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    detect.reset()
  })
  stage.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return
    const x=e.clientX-drag.x,y=e.clientY-drag.y
    if(!slide){
      if(Math.abs(y)>10&&Math.abs(y)>Math.abs(x)){drag=null;return}
      if(Math.abs(x)<10||Math.abs(x)<Math.abs(y)*1.5)return
      stage.setPointerCapture(e.pointerId)
      finger=null
    }
    render(Math.max(-1,Math.min(1,x/innerWidth)))
  })
  function release(e){
    if(drag?.id!==e.pointerId||e.type==='lostpointercapture'&&e.target!==stage)return
    drag=null
    if(slide)settle(e.type==='pointerup'&&Math.abs(progress)>=.5?Math.sign(progress):0)
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,release)
  window.addEventListener('pointerup',release)
  window.addEventListener('resize',()=>{drag=null;clearSlide()})

  function reset(){
    drag=null
    clearSlide()
    window.scrollTo({top:0,behavior:'instant'})
    detect.reset()
    pointer.reset()
    finger=null
    moved=false
  }
  function act(action){
    const room=document.body.dataset.revealed
    if(entry.active||!room)return false
    if(action==='pet'){
      if(room==='bb'&&!awake())wake()
      return false
    }
    if(action==='down'){
      // Retain some of the previous screen for context. The browser stops
      // at the end of the current room, even when it has only one screen.
      const top=room==='phone'&&window.scrollY<2
        ?stage.querySelector('#project-title').getBoundingClientRect().top-innerWidth*.0225
        :Math.round(innerHeight*.85)
      window.scrollBy({top,behavior:reduced.matches?'instant':'smooth'})
      return true
    }
    if(frame||drag)return false
    const direction=action==='left'?-1:1
    if(!slide)render(direction*.00001)
    settle(direction)
    return true
  }

  pet.addEventListener('click',()=>act('pet'))
  // The same stroke can be rehearsed with the mouse before enabling a camera.
  bb.addEventListener('pointerdown',e=>{
    if(e.button!==0||entry.active||!e.isPrimary)return
    moved=false
    finger={id:e.pointerId,x:e.clientX,y:e.clientY}
    bb.setPointerCapture(e.pointerId)
    pointer.reset()
    stroke(e)
  })
  function stroke(e){
    if(finger?.id!==e.pointerId||entry.active)return
    if(Math.hypot(finger.x-e.clientX,finger.y-e.clientY)>6)moved=true
    if(awake())return
    const unit=Math.min(innerWidth,innerHeight)
    const x=(e.clientX-innerWidth/2)/unit,y=(e.pageY-innerHeight/2)/unit
    if(onHead(x,y)&&pointer.move(x,y,e.timeStamp))act('pet')
  }
  bb.addEventListener('pointermove',stroke)
  bb.addEventListener('lostpointercapture',()=>{finger=null})
  // The browser also sends a click after a stroke. Don't immediately close it.
  bb.addEventListener('click',e=>{if(e.detail&&moved)e.preventDefault()},true)

  return {
    reset,act,
    clearHands(){detect.reset();if(slide&&!drag&&!frame)settle(0)},
    update(result,now,width,height){
      const room=document.body.dataset.revealed
      if(!room||entry.active)return false
      if(frame||drag)return true
      const hands=result.landmarks.map((lm,i)=>roomHand(lm,result.worldLandmarks[i],width,height)).filter(Boolean)
      const action=detect.update(hands,now,room==='bb',!awake()&&window.scrollY<2)
      return action?act(action):!!slide
    }
  }
}
