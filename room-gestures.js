import {measureRoll} from './finger-roll.js?v=0ff4ac97670e'

// Mirror once, just like the live fingertip overlay. Screen centre is the
// origin and one unit is the shorter viewport dimension (BB is .518 units).
export function roomHand(landmarks,world,width,height){
  const centre=ids=>{
    let x=0,y=0
    for(const id of ids){
      x+=.5-landmarks[id].x
      y+=landmarks[id].y-.5
    }
    return {x:x*width/ids.length,y:y*height/ids.length}
  }
  const palm=centre([0,5,9,13,17])
  const base=centre([5,9,13,17]),tip=centre([8,12,16,20])
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const size=Math.max(distance(centre([0]),base),distance(centre([5]),centre([17])))
  if(size<.043||measureRoll(world).progress>.49)return null
  // Measure in mirrored screen pixels. Translation cancels out at the wrist.
  const wrist=centre([0]),knuckles=centre([5,9,13,17,6,10,14,18])
  const tilt=Math.atan2(knuckles.x-wrist.x,wrist.y-knuckles.y)*180/Math.PI
  const dx=Math.abs(tip.x-base.x),up=base.y-tip.y
  return {
    ...palm,size,tilt,
    raised:up>size*.23&&Math.abs(tilt)<68,
    flat:dx>size*.35&&dx>Math.abs(up)*.9,
    touchX:palm.x*.3+tip.x*.7,touchY:palm.y*.3+tip.y*.7
  }
}

// The transparent margins of the original BB print are not part of its head.
export const onHead=(x,y)=>Math.abs(x)<.235 && y>-.275 && y<.05

// One pass across the crown and a return. Small reversals caused by jitter
// do not move the turning point. A single pass or a stationary palm is ignored.
export function petStroke(){
  let start,peak,dir=0
  function reset(){start=peak=null;dir=0}
  function move(x,y,time){
    if(!start||time-start.time>1200||time-peak.last>330||Math.abs(y-start.y)>.15){
      start={x,y,time}
      peak={x,last:time}
      dir=0
      return false
    }
    peak.last=time
    if(!dir&&Math.abs(x-start.x)>.077)dir=Math.sign(x-start.x)
    if(!dir)return false
    if((x-peak.x)*dir>0)peak.x=x
    if((peak.x-x)*dir<.069||time-start.time<170)return false
    reset()
    return true
  }
  return {move,reset}
}

function swipe(history,h,now){
  for(const from of history){
    const ms=now-from.time
    if(ms<90)break
    const dx=h.x-from.x,dy=h.y-from.y,ax=Math.abs(dx)
    const reach=Math.max(.19,Math.min(.32,(h.size+from.size)*.53))
    // For a downward sweep the fingers can point up or sideways. While a
    // palm is stroking BB, only a clear downward translation can navigate.
    if(dy>Math.max(reach,.224,ms*.00055)&&dy>ax*1.28&&from.y<.09)return 'down'

  }
  return ''
}

export function createRoomGestures(){
  let tracks=[],quietUntil=0
  function reset(until=0){tracks=[];quietUntil=until}
  function update(hands,now,bb){
    if(now<quietUntil)return ''
    // Match by position. A palm seen edge-on can change Left/Right labels
    // several times during a single stroke, or drop out during a fast swipe.
    tracks=tracks.filter(t=>now-t.time<300)
    const pairs=[]
    for(const t of tracks)for(const h of hands){
      const d=Math.hypot(t.x-h.x,t.y-h.y)
      if(d<.24+(now-t.time)*.0037)pairs.push({t,h,d})
    }
    const matched=new Map(),used=new Set()
    for(const {t,h} of pairs.sort((a,b)=>a.d-b.d)){
      if(used.has(t)||matched.has(h))continue
      matched.set(h,t)
      used.add(t)
    }
    let action=''
    for(const h of hands){
      let t=matched.get(h)
      if(!t){
        t={history:[],pet:petStroke(),strokingUntil:0}
        tracks.push(t)
      }
      t.x=h.x;t.y=h.y;t.time=now
      t.history=t.history.filter(p=>now-p.time<490)
      if(bb){
        const contact=onHead(h.touchX,h.touchY)
        if(contact&&h.flat&&(!h.raised||t.origin==null))t.strokingUntil=now+370
        // Fingers can travel just beyond the edge before turning back.
        // Count that turn only after the hand has touched the crown.
        if(now<t.strokingUntil&&h.touchY>-.32&&h.touchY<.07){
          const x=Math.max(-.24,Math.min(.24,h.touchX))
          if(t.pet.move(x,h.touchY,now)&&contact)action='pet'
        }
      }
      if(!action)action=swipe(t.history,h,now)
      // One deliberate outward wrist turn commits one page. Translation, holding
      // the final angle and returning toward vertical never count as turns.
      if(!h.raised||now<t.strokingUntil){
        t.origin=null
      }else if(!action){
        if(t.origin==null&&Math.abs(h.tilt)<=15){
          t.origin=h.tilt
          t.since=now
        }
        if(t.origin!=null){
          const angle=h.tilt-t.origin
          if(Math.abs(angle)<4){
            t.since=now
          }else if(now-t.since>950){
            t.origin=null
          }else if(now-t.since>=55&&Math.abs(angle)>=30&&Math.abs(h.tilt)>=25){
            action=angle<0?'left':'right'
          }
        }
      }
      if(h.raised||h.flat)t.history.push({...h,time:now})
    }
    if(action)reset(now+560)
    return action
  }
  return {update,reset}
}
