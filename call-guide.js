// Use the middle of the two extended fingers as a single, forgiving aim
// point. The three curled fingers do not have to hit individual circles.
export function phoneOffset(tips,width,height){
  return Math.hypot((tips[0][0]+tips[4][0])/(2*width)-.5,
                    (tips[0][1]+tips[4][1])/(2*height)-.5)
}

export function createPhoneHold(){
  let anchor,held,lastSeen,lastSample,latched
  function reset(){
    anchor=null
    held=0
    lastSeen=lastSample=-Infinity
    latched=false
  }
  reset()
  function update(hand,now,unit){
    // A brief loss of landmarks pauses the hold. Only a genuine release
    // lets the same hand unlock again after closing the artwork.
    // A lowered hand can still have the thumb and little finger extended.
    // Use the last valid position for both that case and a lost hand.
    if(!hand||hand.offset>(anchor ? .33 : .30)){
      if(hand||now-lastSeen>160){anchor=null;held=0}
      const released=now-lastSeen>230
      if(released)latched=false
      lastSample=now
      return {inside:false,trigger:false,released,coasting:!!anchor}
    }
    const {tips}=hand
    const dt=now-lastSample
    const gap=now-lastSeen
    lastSample=lastSeen=now
    const drift=i=>Math.hypot(tips[i][0]-anchor[i][0],tips[i][1]-anchor[i][1])
    // Reject a hand passing through, or switching from one hand to another.
    // A shaky curled fingertip cannot erase progress.
    if(!anchor||gap>290||dt<0||Math.max(drift(0),drift(4))>unit*.115){
      anchor=tips
      held=0
    }else held+=Math.min(dt,110)
    const trigger=held>=300&&!latched
    if(trigger)latched=true
    return {inside:true,trigger}
  }
  return {reset,update}
}

export function createCallGuide(svg){
  const rings=Array.from(svg.querySelectorAll('circle'))
  const base=rings.map(node=>({
    x:node.cx.baseVal.value,y:node.cy.baseVal.value,r:node.r.baseVal.value
  }))
  const hold=createPhoneHold()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const targets=base.map(()=>({}))
  let unit,originX,originY,rest,lastFrame=null

  function position(i,x,y,radius,lit){
    const node=rings[i],target=targets[i]
    node.cx.baseVal.value=(x-originX)/unit
    node.cy.baseVal.value=(y-originY)/unit
    node.r.baseVal.value=radius/unit
    node.classList.toggle('aligned',lit)
    target.x=x
    target.y=y
    target.radius=radius
  }
  function reset(){
    hold.reset()
    svg.classList.remove('tracking')
    lastFrame=null
    rest.forEach(({x,y,radius},i)=>position(i,x,y,radius,false))
  }
  function resize(){
    const frame=svg.getBoundingClientRect(),view=svg.viewBox.baseVal
    unit=frame.width/view.width
    originX=frame.left-view.x*unit
    originY=frame.top+window.scrollY-view.y*unit
    rest=base.map(({x,y,r})=>({x:originX+unit*x,y:originY+unit*y,radius:unit*r}))
    reset()
  }
  function update(hand,now,width,height){
    const size=Math.min(width,height)
    const state=hold.update(hand,now,size)
    if(state.coasting||(!hand&&lastFrame===null))return state
    svg.classList.toggle('tracking',!!hand)
    const dt=lastFrame===null?16:now-lastFrame
    lastFrame=now
    const weight=reduced.matches?1:1-Math.exp(-dt/(hand?66:95))
    let settled=true
    const tips=hand?.tips
    const span=tips?Math.hypot(tips[0][0]-tips[4][0],tips[0][1]-tips[4][1]):0
    const radius=tips?Math.min(rest[0].radius,Math.max(size*.016,span*.055)):rest[0].radius
    // Beyond the capture area keep the pattern over the phone, so the
    // person sees where to move. In range, fit all five original rings.
    const dx=tips&&!state.inside?(width-tips[0][0]-tips[4][0])/2:0
    const dy=tips&&!state.inside?(height-tips[0][1]-tips[4][1])/2:0
    targets.forEach((target,i)=>{
      const x=tips?Math.max(radius,Math.min(width-radius,tips[i][0]+dx)):rest[i].x
      const y=tips?Math.max(radius,Math.min(height-radius,tips[i][1]+dy)):rest[i].y
      const ease=(v,end)=>Math.abs(end-v)<.2?end:v+(end-v)*weight
      const u=ease(target.x,x),v=ease(target.y,y),r=ease(target.radius,radius)
      const lit=state.inside&&(state.trigger||Math.hypot(x-u,y-v)<radius*1.4)
      position(i,u,v,r,lit)
      if(u!==x||v!==y||r!==radius)settled=false
    })
    if(!hand&&settled)lastFrame=null
    return state
  }
  return {tipIds:rings.map(c=>Number(c.dataset.tip)),targets,resize,reset,update}
}
