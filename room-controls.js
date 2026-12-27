import {createRoomGestures,onHead,petStroke,roomHand} from './room-gestures.js?v=093131614fd7'

const order=['phone','chime','bb']

export function createRoomControls(entry){
  const detect=createRoomGestures()
  const pointer=petStroke()
  const bb=document.querySelector('#bb-page')
  const print=bb.querySelector('img')
  const still=print.getAttribute('src')
  const pet=document.querySelector('#pet-bb')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let finger=null

  function reset(){
    window.scrollTo({top:0,behavior:'instant'})
    detect.reset()
    pointer.reset()
    finger=null
    delete document.body.dataset.swipe
    if(bb.hasAttribute('data-awake')){
      bb.removeAttribute('data-awake')
      print.src=still
      print.alt='等待抚摸的 BB'
    }
  }
  function act(action){
    const room=document.body.dataset.revealed
    if(entry.active||!room)return false
    if(action==='pet'){
      if(room!=='bb'||bb.hasAttribute('data-awake'))return false
      // Assign the original animated WebP only on contact. Keep the same
      // image element so the room's reveal animation is never replayed.
      print.src=print.dataset.motion
      print.alt='左右歪头的 BB'
      bb.setAttribute('data-awake','')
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
  print.addEventListener('pointerdown',e=>{
    if(e.button!==0||entry.active||bb.hasAttribute('data-awake'))return
    finger=e.pointerId
    print.setPointerCapture(finger)
    pointer.reset()
    stroke(e)
  })
  function stroke(e){
    if(finger!==e.pointerId||entry.active||bb.hasAttribute('data-awake'))return
    const unit=Math.min(innerWidth,innerHeight)
    const x=(e.clientX-innerWidth/2)/unit,y=(e.pageY-innerHeight/2)/unit
    if(onHead(x,y)&&pointer.move(x,y,e.timeStamp))act('pet')
  }
  print.addEventListener('pointermove',stroke)
  print.addEventListener('lostpointercapture',()=>{finger=null})

  return {
    reset,
    clearHands:()=>detect.reset(),
    update(result,now,width,height){
      const room=document.body.dataset.revealed
      if(!room||entry.active)return false
      const hands=result.landmarks.map((lm,i)=>roomHand(lm,result.worldLandmarks[i],width,height)).filter(Boolean)
      const action=detect.update(hands,now,room==='bb'&&window.scrollY<2)
      return action?act(action):false
    }
  }
}
