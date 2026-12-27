import {createRoomGestures,onHead,petStroke,roomHand} from './room-gestures.js?v=82e6dafafdd6'

const order=['phone','chime','bb']

export function createRoomControls(entry,wake){
  const detect=createRoomGestures()
  const pointer=petStroke()
  const bb=document.querySelector('#bb-art')
  const awake=()=>bb.getAttribute('aria-pressed')==='true'
  const pet=document.querySelector('#pet-bb')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let finger=null,moved=false

  function reset(){
    window.scrollTo({top:0,behavior:'instant'})
    detect.reset()
    pointer.reset()
    finger=null
    delete document.body.dataset.swipe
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
      window.scrollBy({top:Math.round(innerHeight*.85),behavior:reduced.matches?'instant':'smooth'})
      return true
    }
    const step=action==='left'?1:-1
    entry.visit(order[(order.indexOf(room)+step+order.length)%order.length])
    if(!reduced.matches)document.body.dataset.swipe=action
    detect.reset(performance.now()+560)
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
    clearHands:()=>detect.reset(),
    update(result,now,width,height){
      const room=document.body.dataset.revealed
      if(!room||entry.active)return false
      const hands=result.landmarks.map((lm,i)=>roomHand(lm,result.worldLandmarks[i],width,height)).filter(Boolean)
      const action=detect.update(hands,now,room==='bb'&&!awake()&&window.scrollY<2)
      return action?act(action):false
    }
  }
}
