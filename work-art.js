import {baoboo,somnaria} from './work-shapes.js?v=2169f5f8d1c1'

// One SVG path drives both the opening in the paper and the ink on top.
// The same mask works on an image or a video, in original 1920 × 1080 units.
export function mountAperture(button,name){
  const shape=name+'-shape',edge=name+'-feather',field=name+'-field',mask=name+'-aperture'
  // Scale the two instances together. The media and the rotating path keep their coordinates.
  const crop=name==='phone'?'x="515" y="289.6875" width="890" height="500.625"':'x="441" y="247.5" width="1038" height="585"'
  const size=name==='chime'?'transform="translate(960 540) scale(1.16) translate(-960 -540)"':''
  button.insertAdjacentHTML('beforeend',`
    <svg viewBox="420 236.25 1080 607.5" aria-hidden="true">
      <defs>
        <path id="${shape}" fill-rule="evenodd"/>
        <filter id="${edge}" filterUnits="userSpaceOnUse" x="650" y="226" width="620" height="550" color-interpolation-filters="sRGB">
          <feGaussianBlur stdDeviation="3.3"/>
        </filter>
        <filter id="${field}" color-interpolation-filters="sRGB">
          <feGaussianBlur stdDeviation="2.5"/>
        </filter>
        <mask id="${mask}" maskUnits="objectBoundingBox" maskContentUnits="objectBoundingBox"
              x="0" y="0" width="1" height="1" mask-type="alpha">
          <g transform="scale(.000925925926 .001646090535) translate(-420 -236.25)">
            <rect class="photo-field" ${crop} filter="url(#${field})"/>
            <use href="#${shape}" ${size} filter="url(#${edge})"/>
          </g>
        </mask>
      </defs>
      <use class="work-line ${name}-line" ${size} href="#${shape}"/>
    </svg>`)
  button.querySelector('.work-media').style.mask='url(#'+mask+')'
  const path=button.querySelector('path')
  if(name==='bb')path.setAttribute('d',baoboo)
  if(name==='chime')path.setAttribute('d',somnaria)
  return path
}

// Mobile IdleA, the same twelve samples and holds as the processed WebP.
// Milliseconds, then projected rotation and x/y offsets for head and feet.
const idleA=[
  [267,0,0,0,0,0,0],
  [100,-11.14,-14.86,1.75,-5.41,-.49,-.57],
  [133,-21.7,-28.76,5.83,-10.26,-1.03,-.33],
  [300,-28.13,-38.2,9.97,-15.25,-2.12,5.44],
  [100,-21.33,-31.16,6.5,-15.51,-1.7,.46],
  [67,-7.62,-15.85,2.1,-15.7,-.95,-1.11],
  [66,.97,-4.24,.66,-10.62,-.58,-.67],
  [134,11,11.44,.89,-2.17,-.18,1.86],
  [666,21.28,27.95,4.19,5.08,.6,3.96],
  [334,14.87,17.81,1.83,.92,.11,3.29],
  [200,4.25,4.6,.16,-.29,-.03,3.29],
  [533,-10.43,-12.15,1.4,-.15,-.01,3.29]
]

function pose([,angle,dx,dy,tilt,fx,fy]){
  if(!angle)return baoboo
  const head=new DOMMatrix().translate(957+dx,568+dy).rotate(angle).translate(-957,-568)
  const feet=new DOMMatrix().translate(956+fx,679+fy).rotate(tilt).translate(-956,-679)
  // Keep the original Bézier handles. Blend the two joints at the lower cheeks.
  return baoboo.replace(/([\d.]+) ([\d.]+)/g,(_,x,y)=>{
    const point=new DOMPoint(+x,+y)
    const h=head.transformPoint(point),f=feet.transformPoint(point)
    const t=Math.min(1,Math.max(0,(y-610)/59))
    return (h.x+(f.x-h.x)*t).toFixed(2)+' '+(h.y+(f.y-h.y)*t).toFixed(2)
  })
}

export function createBaoboo(path){
  const frames=idleA.map(pose)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let timer
  function show(i){
    path.setAttribute('d',frames[i])
    timer=setTimeout(()=>show((i+1)%frames.length),idleA[i][0])
  }
  function set(awake){
    clearTimeout(timer)
    if(awake&&!reduced.matches)show(0)
    else path.setAttribute('d',baoboo)
  }
  reduced.addEventListener('change',()=>set(path.closest('button').getAttribute('aria-pressed')==='true'))
  return {set}
}
