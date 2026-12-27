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
  const dx=Math.abs(tip.x-base.x),up=base.y-tip.y
  return {
    ...palm,size,
    // The fingers remain extended even when the model calls tightly held
    // fingers "None". Upright swipes translate the palm. Stroking turns the
    // fingertips from side to side with almost no vertical palm travel.
    upright:up>size*.46&&dx<up*.96,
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

function swipe(history,h,now,stroking,track){
  for(const from of history){
    const ms=now-from.time
    if(ms<90)break
    const dx=h.x-from.x,dy=h.y-from.y,ax=Math.abs(dx)
    const reach=Math.max(.19,Math.min(.32,(h.size+from.size)*.53))
    // For a downward sweep the fingers can point up or sideways. While a
    // palm is stroking BB, only a clear downward translation can navigate.
    if(dy>Math.max(reach,.224,ms*.00055)&&dy>ax*1.28&&from.y<.09)return 'down'
    if(!stroking&&h.upright&&from.upright&&ax>Math.max(.105,ms*.00035)&&ax>Math.abs(dy)*2){
      // Keep the same origin through pauses, reversals and brief tracking gaps.
      track.start=from
      track.reach=Math.max(.44,Math.min(.53,(h.size+from.size)*1.15))
      break
    }
  }
  return ''
}

export function createRoomGestures(preview=()=>{}){
  let tracks=[],quietUntil=0,owner=null
  function reset(until=0){tracks=[];quietUntil=until;owner=null}
  function update(hands,now,bb){
    if(now<quietUntil)return ''
    // Match by position. A palm seen edge-on can change Left/Right labels
    // several times during a single stroke, or drop out during a fast swipe.
    tracks=tracks.filter(t=>now-t.time<300)
    if(owner&&!tracks.includes(owner)){
      owner=null
      preview(0)
    }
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
      if(bb&&!owner){
        const contact=onHead(h.touchX,h.touchY)
        if(contact&&h.flat)t.strokingUntil=now+370
        // Fingers can travel just beyond the edge before turning back.
        // Count that turn only after the hand has touched the crown.
        if(now<t.strokingUntil&&h.touchY>-.32&&h.touchY<.07){
          const x=Math.max(-.24,Math.min(.24,h.touchX))
          if(t.pet.move(x,h.touchY,now)&&contact)action='pet'
        }
      }
      if(!owner&&!action){
        action=swipe(t.history,h,now,now<t.strokingUntil,t)
        if(t.start)owner=t
      }
      if(owner===t){
        const dx=h.x-t.start.x,ax=Math.abs(dx)
        if(!h.upright||now<t.strokingUntil||Math.abs(h.y-t.start.y)>Math.max(.10,ax*.62)||ax<.045){
          owner=null
          t.start=null
          t.history=[]
          preview(0)
        }else{
          const fraction=Math.max(0,(ax-.10)/(t.reach-.10))
          preview(Math.sign(dx)*Math.min(1,fraction*.82))
          if(fraction>=1)action=dx<0?'left':'right'
        }
      }
      if(h.upright||h.flat)t.history.push({...h,time:now})
    }
    if(action)reset(now+560)
    return action
  }
  return {update,reset}
}
