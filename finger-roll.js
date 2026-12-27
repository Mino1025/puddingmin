// Measure finger extension against its own bone chain. World landmarks make the
// ratios independent of the hand's distance and the rotation of the wrist.
const clamp=x=>Math.max(0,Math.min(1,x))
export function measureRoll(world){
  const distance=(a,b)=>Math.hypot(world[a].x-world[b].x,world[a].y-world[b].y,world[a].z-world[b].z)
  const curl=[8,12,16,20].map(tip=>{
    const path=distance(0,tip-3)+distance(tip-3,tip-2)+distance(tip-2,tip-1)+distance(tip-1,tip)
    return clamp((.94-distance(0,tip)/Math.max(path,.001))/.28)
  })
  const [index,middle,ring,little]=curl
  const thumb=clamp((1.13-distance(4,17)/Math.max(distance(0,9),.001))/.38)
  const fold=(index+middle+ring+little)/4
  const lead=(little+ring-index-middle)/2
  const rolling=lead>.41 && index<.38 && little>.38 && ring>.22
  const progress=fold>.89 && index>.68 ? 1 : .88*fold+.12*thumb*index
  return {open:fold<.14,rolling,progress,lead,curls:[thumb,...curl]}
}

// One leading hand drives a stroke. Match by wrist position because the model
// sometimes swaps Left/Right while a palm turns edge-on.
export function createFingerRoll(){
  let tracks=[],owner=null,peak=0
  function reset(){
    tracks=[]
    owner=null
    peak=0
  }
  function update(result,now){
    const hands=result.worldLandmarks.map((world,i)=>({
      ...measureRoll(world),wrist:result.landmarks[i][0],screen:result.landmarks[i]
    }))
    tracks=tracks.filter(t=>now-t.seen<280)
    const pairs=[]
    for(const t of tracks)for(const h of hands){
      pairs.push({t,h,d:Math.hypot(t.wrist.x-h.wrist.x,t.wrist.y-h.wrist.y)})
    }
    for(const t of tracks)t.hand=null
    for(const {t,h,d} of pairs.sort((a,b)=>a.d-b.d)){
      if(!t.hand && !h.matched && d<.23){
        t.hand=h
        t.wrist=h.wrist
        t.seen=now
        h.matched=true
      }
    }
    for(const h of hands)if(!h.matched)tracks.push({hand:h,wrist:h.wrist,seen:now,armed:false})
    if(owner && !tracks.includes(owner))owner=null
    for(const t of tracks){
      if(!t.hand)continue
      if(t.hand.open)t.armed=true
      else if(t.hand.progress>.8 && t!==owner)t.armed=false
    }
    if(!owner){
      const ready=tracks.filter(t=>t.armed && t.hand?.rolling)
      owner=ready.sort((a,b)=>b.hand.lead-a.hand.lead)[0]
      if(!owner)return 0
      owner.openSince=null
      peak=0
    }
    if(!owner.hand)return 0
    const {progress,open}=owner.hand
    if(open){
      // During a partly completed roll a single blurred frame can look open.
      owner.openSince??=now
      if(peak>.85 || now-owner.openSince>=85)owner=null
      return 0
    }
    owner.openSince=null
    // Only count new movement. Reopening, a stationary fist and brief
    // landmark dropouts preserve the exact angle for the next stroke.
    const gained=progress-peak
    if(gained<.025 && progress!==1)return 0
    peak=progress
    return gained*90
  }
  return {
    update,reset,
    get rolling(){return !!owner},
    get complete(){return !!owner&&peak>=.9},
    get hand(){
      return owner?.hand ?? tracks.find(t=>t.armed && t.hand)?.hand ?? tracks.find(t=>t.hand)?.hand
    }
  }
}
