const clamp=value=>Math.max(0,Math.min(1,value))
const deadZone=.055
const hold=55
const excursion=(change,range)=>clamp((change-deadZone)/(range-deadZone))

// An opening contributes only the part of its range we have not yet travelled.
// Holding still, folding back or jittering near the peak never adds distance.
// Returning to the starting pose lets the next small motion build on this one.
function stroke(h,arm,side,now){
  const inward=side===1
  const pinching=h.indexGap<.32
  const closed=h.kind==='fist'||h.kind==='pinch'
  const start=inward?pinching||closed:h.kind==='open'
  function begin(){
    const pinch=inward&&pinching
    return {time:now,pinch,base:pinch?h.indexGap:h.amount,peak:0,
      fist:pinch&&h.kind==='fist',confirmed:false}
  }
  if(!arm)return {arm:start?begin():null,delta:0}
  // indexGap is in palm lengths, independent of distance from the camera.
  // For a whole-hand opening use the curl and spread of all four fingers.
  const value=arm.pinch?h.indexGap:h.amount
  if(!Number.isFinite(value))return {delta:0}
  const change=(value-arm.base)*(inward?1:-1)
  if(change<0)arm.base=value
  // A thumb/index pinch with the other fingers folded can look like a fist.
  // In that case accept either opening without adding the two measurements.
  const amount=Math.max(excursion(change,arm.pinch?1.08:.9),arm.fist?excursion(h.amount,.9):0)
  if(arm.peak>.035&&start&&amount<.025){
    return {arm:begin(),delta:0}
  }
  // Ignore an isolated false fist followed immediately by a fully open palm.
  if(!arm.confirmed&&!start&&amount>.8)return {delta:0}
  arm.confirmed=true
  if(now-arm.time<hold)return {arm,delta:0}
  if(amount<1&&amount-arm.peak<.018)return {arm,delta:0}
  const gain=Math.max(0,amount-arm.peak)
  arm.peak+=gain
  return {arm,delta:inward?gain:-gain}
}

export function homeGestures(){
  let tracks=[],sweepUntil=0
  // A few missed video frames must not count the same opening twice.
  // Keep the peak per hand longer than the position used to detect a wave.
  const arms=[null,null]
  function control(hands,unit,now,entry,returnHold=hold){
    const recent=tracks.filter(t=>now-t.at<220)
    const next=[]
    let delta=0,returning=false
    for(const [i,h] of hands.entries()){
      if(!h)continue
      // Match by position even if a moving palm briefly changes handedness.
      const distance=t=>Math.hypot(t.x-h.x,t.y-h.y)
      recent.sort((a,b)=>distance(a)-distance(b))
      const old=recent.shift()
      const fresh={...h,at:now,side:i}
      next.push(fresh)
      let wave=false
      if(old){
        const dt=Math.max(.012,(now-old.at)/1000)
        const speed=distance(old)/dt
        const travel=Math.hypot(h.x-old.anchorX,h.y-old.anchorY)
        wave=distance(old)>unit*.005 && speed>unit*.24 &&
          (travel>unit*.026 || now<sweepUntil)
        if(wave){
          sweepUntil=now+140
          entry.sweep(old,h,speed)
        }
        if(!wave && now-old.since<140){
          fresh.anchorX=old.anchorX
          fresh.anchorY=old.anchorY
          fresh.since=old.since
        }
      }
      fresh.anchorX??=h.x
      fresh.anchorY??=h.y
      fresh.since??=now
      if(entry.active&&entry.covered)continue
      if(!entry.active){
        // Keep the deliberate left-hand close for leaving a room. A slight
        // curl while using the wind chime must not trigger a return.
        if(i!==0)continue
        if(h.kind==='open')fresh.openedAt=old?.openedAt??now
        else if(old?.openedAt!=null&&now-old.openedAt>=hold){
          fresh.openedAt=old.openedAt
          if(h.kind==='fist'){
            fresh.closedAt=old.closedAt??now
            returning=now-fresh.closedAt>=returnHold
          }
        }
        continue
      }
      const last=arms[i]
      const arm=last&&now-last.at<500?last.arm:null
      // A moving sweep can flicker between fist and open on consecutive
      // frames. Only a gesture already started on a steady hand can zoom.
      if(wave&&!arm?.confirmed){
        arms[i]=null
        continue
      }
      const result=stroke(h,arm,i,now)
      arms[i]=fresh
      fresh.arm=result.arm
      delta+=result.delta
    }
    tracks=next.concat(recent.slice(0,2-next.length))
    if(entry.active&&entry.covered){
      arms.fill(null)
      return {delta:0,status:now<sweepUntil?'扫雪中':'挥手扫开拱门上的雪'}
    }
    const status=delta>0?'放大':delta<0?'缩小':next.some(t=>t.side===1&&t.arm)?
      '慢慢张开手指，控制放大幅度':'对准门，右手捏合或握拳后张开'
    return {delta,returning,status}
  }
  return control
}
