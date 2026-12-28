import {mountTowers} from './towers.js?v=a6e507ef2220'

const clamp=v=>Math.max(0,Math.min(1,v))
const smooth=(a,b,t)=>{
  const v=clamp((t-a)/(b-a))
  return v*v*(3-2*v)
}
// Centres of the painted openings relative to the 1920 x 1080 artwork.
const gates={
  phone:{x:-29,y:236},
  chime:{x:-12,y:-183},
  bb:{x:211,y:-146},
  twenty:{x:-29,y:372}
}

export function createCamera(scene,snow){
  const art=scene.querySelector('#keyhole')
  const frameLayers=document.querySelectorAll('#frame-layer,#home-labels')
  // Click targets and the zoom lens share the centre of each painted opening.
  for(const button of art.querySelectorAll('[data-gate]')){
    const anchor=gates[button.dataset.gate]
    button.style.left=(50+anchor.x/19.2)+'%'
    button.style.top=(50+anchor.y/10.8)+'%'
  }
  const sky=scene.querySelector('#entry-paper')
  let gate=gates.phone,width,height,fit,towers
  let focusX=gate.x,focusY=gate.y,startX,startY,turnAt=0,progress=0
  function resize(){
    width=scene.clientWidth
    height=scene.clientHeight
    fit=Math.min(width*2.65/1920,height/1080)
  }
  function aim(destination,retarget=false){
    if(gate===gates[destination])return
    // A click can change destinations while the wheel is partway in.
    // Start the new arc at the current sight line to avoid a vertical jump.
    startX=focusX
    startY=focusY
    turnAt=retarget?progress:0
    gate=gates[destination]
  }
  function close(){
    for(const layer of frameLayers)layer.style.removeProperty('--frame-visibility')
    scene.style.filter=scene.style.scale=scene.style.opacity=''
    art.style.translate=art.style.transform=sky.style.translate=''
    gate=gates.phone
    focusX=gate.x
    focusY=gate.y
    turnAt=progress=0
  }
  // Defocus the live illustration and dissolve into the full-size room paper.
  // The same camera progress drives the reverse trip and an interrupted zoom.
  function reveal(p){
    const shortSide=Math.min(width,height)
    const blur=Math.min(54,shortSide*.042)*smooth(.62,.95,p)
    const fade=smooth(.68,.99,p)
    scene.style.filter=blur?'blur('+blur+'px)':''
    // Keep the translucent edges of the blur outside the viewport.
    scene.style.scale=blur?shortSide/(shortSide-5*blur):''
    scene.style.opacity=fade?1-fade:''
    const visibility=1-smooth(.59,.89,p)
    for(const layer of frameLayers)layer.style.setProperty('--frame-visibility',visibility)
  }
  function paint(p,mx,my){
    if(!width||!height)return
    towers??=mountTowers(scene)
    // A shallow lateral arc straightens on the selected opening. The shared
    // reference plane is 1500 units away. The sky recedes beyond the spires.
    const approach=smooth(.05,.695,p)
    const mag=Math.exp(.33*p+2.12*p*p)
    const follow=1-smooth(.44,.745,p)
    const arc=Math.sin(Math.PI*approach)
    const turn=turnAt?smooth(turnAt,Math.min(turnAt+.24,.66),p):1
    progress=p
    focusX=turn===1?gate.x:startX+(gate.x-startX)*turn
    focusY=turn===1?gate.y:startY+(gate.y-startY)*turn
    const tx=focusX*approach+arc*45,ty=focusY*approach-arc*27
    const x=tx*(1-1/mag)+follow*(mx*149+104*arc)
    const y=ty*(1-1/mag)+follow*(my*64-58*arc)
    const z=1500*(1-1/mag)
    const a=(tx-x)*mag+mx*follow*15,b=(ty-y)*mag+my*follow*9
    const ox=(-tx*mag-mx*follow*15)*fit,oy=(-ty*mag-my*follow*9)*fit
    const camera={x,y,z,a,b,ox,oy,mag,fit,width,height,fade:1-smooth(.46,.736,p)}
    towers(camera)
    snow.setCamera(camera)
    // Keep deposits, the three openings and hand hit-testing registered.
    art.style.translate='calc(-50% + '+ox+'px) calc(-50% + '+oy+'px)'
    art.style.transform='scale('+mag+')'
    const skyX=(-x*1500/(4600-z)-a)*fit*.08
    const skyY=(-y*1500/(4600-z)-b)*fit*.08
    sky.style.translate=skyX+'px '+skyY+'px'
    if(scene.dataset.opening)reveal(p)
  }
  return {resize,aim,close,paint}
}
