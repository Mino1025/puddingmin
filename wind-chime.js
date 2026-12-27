import {createFingerRoll} from './finger-roll.js?v=0ff4ac97670e'

function createRollGuide(guide){
  const rings=guide.querySelectorAll('circle')
  rings.forEach(node=>{
    const [x,y]=node.dataset.to.split(' ').map(Number)
    const dx=x-node.cx.baseVal.value,dy=y-node.cy.baseVal.value
    node.style.setProperty('--dx',dx+'px')
    node.style.setProperty('--dy',dy+'px')
  })
  return hand=>{
    if(!hand && !guide.classList.contains('tracking'))return
    guide.classList.toggle('tracking',!!hand)
    // Pick the mirrored palm orientation while open and keep it during the roll.
    if(!hand)guide.classList.remove('mirrored')
    else if(hand.open && Math.abs(hand.screen[4].x-hand.screen[20].x)>.06){
      guide.classList.toggle('mirrored',hand.screen[4].x<hand.screen[20].x)
    }
    const next=hand?.curls.findLastIndex(c=>c<.55)
    // Keep the demonstration on its own timeline, even for a stationary hand.
    rings.forEach((node,i)=>{
      const curl=hand?.curls[i]??0
      node.classList.toggle('folded',curl>=.55)
      node.classList.toggle('next',i===next)
    })
  }
}

export function createWindChime(wheel,guide,button,unlock){
  const roll=createFingerRoll()
  const guideHand=createRollGuide(guide)
  const shape=button.querySelector('#chime-shape')
  let lastHand=-Infinity
  let angle=0,target=0,frame=0,last=0,drag=null
  let audio=null,muted=true
  const pitches=[523.25,659.25,783.99,880,1174.66,987.77,783.99,659.25]

  function chime(step){
    if(muted||!audio||audio.state!=='running')return
    const pitch=pitches[(step%pitches.length+pitches.length)%pitches.length]
    const time=audio.currentTime
    for(const [ratio,level,decay] of [[1,.042,2.2],[2.01,.014,1.35],[3.94,.004,.68]]){
      const tone=audio.createOscillator(),envelope=audio.createGain()
      tone.frequency.value=pitch*ratio
      envelope.gain.setValueAtTime(0,time)
      envelope.gain.linearRampToValueAtTime(level,time+.012)
      envelope.gain.exponentialRampToValueAtTime(.00001,time+decay)
      tone.connect(envelope).connect(audio.destination)
      tone.start(time)
      tone.stop(time+decay+.01)
    }
  }
  async function toggleSound(){
    if(muted){
      audio??=new AudioContext()
      await audio.resume()
    }
    muted=!muted
    wheel.title='拖动旋转，轻点展开或收起照片，空格'+(muted?'开启':'关闭')+'风铃声'
    if(!muted)chime(Math.round(angle/45))
  }

  function paint(next){
    const step=Math.round(next/45)
    if(step!==Math.round(angle/45))chime(step)
    angle=next
    // Both <use> elements reference this path. The photo stays upright.
    shape.setAttribute('transform','rotate('+angle+' 960 540)')
    wheel.setAttribute('aria-valuenow',String((Math.round(angle)%360+360)%360))
  }
  function animate(now){
    // Smooth discrete camera samples at the screen's own refresh rate.
    const dt=Math.min(80,Math.max(0,now-last))
    last=now
    if(Math.abs(target-angle)<.05){
      paint(target)
      frame=0
      return
    }
    paint(angle+(target-angle)*(1-Math.exp(-dt/95)))
    frame=requestAnimationFrame(animate)
  }
  function turn(delta){
    if(!delta)return
    target+=delta
    if(!frame){
      last=performance.now()
      frame=requestAnimationFrame(animate)
    }
  }
  function pointerAngle(e){
    const dx=e.clientX-innerWidth/2,dy=e.pageY-innerHeight/2
    return Math.hypot(dx,dy)<12?null:Math.atan2(dy,dx)
  }
  wheel.onpointerdown=e=>{
    if(e.button!==0||drag)return
    wheel.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,rad:pointerAngle(e),x:e.clientX,y:e.clientY,start:target,moved:false}
    roll.reset()
    guideHand(null)
  }
  wheel.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true
    const rad=pointerAngle(e)
    if(rad!==null && drag.rad!==null){
      const diff=rad-drag.rad
      turn(Math.atan2(Math.sin(diff),Math.cos(diff))*180/Math.PI)
      if(drag.moved&&Math.abs(target-drag.start)>=81)unlock()
    }
    drag.rad=rad
  }
  wheel.onpointerup=e=>{
    if(drag?.id!==e.pointerId||drag.moved)return
    button.click()
    if(muted===(button.getAttribute('aria-pressed')==='true'))toggleSound()
  }
  wheel.onlostpointercapture=()=>{drag=null}
  wheel.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){
      e.preventDefault()
      if(!e.repeat){
        if(e.key==='Enter')button.click()
        else toggleSound()
      }
    }
    if(['ArrowRight','ArrowUp','ArrowLeft','ArrowDown'].includes(e.key)){
      e.preventDefault()
      turn(e.key==='ArrowLeft'||e.key==='ArrowDown'?-15:15)
    }
  }
  return {
    get rolling(){return roll.rolling},
    update(result,now){
      if(drag)return
      const delta=roll.update(result,now)
      turn(delta)
      if(delta&&roll.complete)unlock()
      // Keep the highlights stable through brief tracking gaps.
      const hand=roll.hand
      if(hand)lastHand=now
      if(hand || now-lastHand>280)guideHand(hand)
    },
    reset(leaving=false){
      roll.reset()
      guideHand(null)
      lastHand=-Infinity
      drag=null
      cancelAnimationFrame(frame)
      frame=0
      if(leaving){
        muted=true
        angle=0
        paint(0)
        wheel.title='拖动旋转，轻点展开照片，空格开启风铃声'
      }
      target=angle
    }
  }
}
