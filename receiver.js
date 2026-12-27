import {crown,cordOutside,base,earpiece,handle,cradle,cordInside,plug,gaps} from './phone-shape.js?v=55bfa46e96ef'

// The handset follows the eight poses of the earlier lift, fitted to the
// Illustrator outline. Keep the base fixed and stretch only the coiled lead.
const poses=[
  [0,0,0],[0,-7,-.6],[0,-23,-2.3],[-2,-49,-5.6],
  [-6,-81,-9],[-10,-111,-12.7],[-13,-132,-15.9],[-12,-126,-15.1]
]
// Reduce the tilt with the rise so both ends lift about half as far.
const liftScale=.5
const keys=[543.284,561.446,579.609].flatMap(y=>
  [962.878,988.575,1014.271].map(x=>'M'+x+' '+y+'h19.293v14.186h-19.293Z')
).join('')

function outline([dx,dy,degrees]){
  if(!degrees)return crown+cordOutside+base+earpiece+'Z'+gaps+keys
  const a=degrees*liftScale*Math.PI/180,s=Math.sin(a),c=Math.cos(a)-1
  function move(d,lead=false){
    return d.replace(/([\d.]+) ([\d.]+)/g,(_,u,v)=>{
      const x=Number(u),y=Number(v)
      const t=lead?Math.min(1,Math.max(0,(x-762)*.0034+(628-y)*.0092)):1
      const X=x+t*(dx+(x-1000)*c-(y-492)*s)
      const Y=y+t*(dy*liftScale+(x-1000)*s+(y-492)*c)
      return X.toFixed(2)+' '+Y.toFixed(2)
    })
  }
  return move(crown)+move(cordOutside,true)+base+cradle+plug+
    move(cordInside,true)+move(handle+earpiece)+'Z'+keys
}

export function createReceiver(button){
  const shape=button.querySelector('#phone-shape')
  // The aperture and its outline share this path in 1920 × 1080 artwork units.
  // Offset every pose together, leaving the photo and reveal rectangle fixed.
  shape.setAttribute('transform','translate(0 24)')
  const frames=poses.map(outline)
  const delays=[160,100,90,80,80,80,100] // original intervals between poses, ms
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let index=-1,target=0,timer
  function show(i){
    if(i===index)return
    index=i
    shape.setAttribute('d',frames[i])
    button.dataset.pose=i
  }
  function step(){
    if(index===target)return
    const next=index+Math.sign(target-index)
    timer=setTimeout(()=>{
      show(next)
      step()
    },delays[Math.min(index,next)])
  }
  function set(raised,instant=false){
    const end=raised?frames.length-1:0
    if(end===target&&!instant)return
    clearTimeout(timer)
    target=end
    button.toggleAttribute('data-lifted',raised)
    if(instant||reduced.matches)show(end)
    else step()
  }
  show(0)
  return {set}
}
