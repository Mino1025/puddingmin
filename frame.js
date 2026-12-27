// Trace the actual alpha of the resized ornament. Crossing bare paper costs
// more than following a curved line, so offshoots grow from their stems.
function trace(print){
  const mask=document.createElement('canvas')
  const scale=Math.min(1,880/Math.max(print.width,print.height))
  const w=mask.width=Math.max(1,Math.round(print.width*scale))
  const h=mask.height=Math.max(1,Math.round(print.height*scale))
  const ctx=mask.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(print,0,0,w,h)
  const pixels=ctx.getImageData(0,0,w,h)
  const data=pixels.data
  const costs=new Uint8Array(w*h)
  let start=0,best=Infinity
  for(let i=0;i<costs.length;i++){
    const alpha=data[i*4+3]
    costs[i]=alpha>65?1:alpha>14?3:14
    if(alpha>90){
      const score=Math.abs(i%w-w/2)*2+Math.floor(i/w)
      if(score<best){start=i;best=score}
    }
  }
  // Integer-distance buckets. Entry cost depends only on the destination.
  const buckets=[ [start] ]
  const path=[]
  let lastStroke=0
  costs[start]=0
  function visit(i,d){
    const cost=costs[i]
    if(!cost)return
    costs[i]=0
    ;(buckets[d+cost]??=[]).push(i)
  }
  for(let d=0;d<buckets.length;d++){
    const batch=buckets[d]
    if(!batch)continue
    for(const i of batch){
      const x=i%w,y=Math.floor(i/w)
      // Leave a small margin around the ink for the soft printed edges.
      if(data[i*4+3] || data[(i-1)*4+3] || data[(i+1)*4+3] ||
          data[(i-w)*4+3] || data[(i+w)*4+3]){
        if(data[i*4+3]>=100)lastStroke=d
        ;(path[d]??=[]).push(i*4+3)
      }
      if(x)visit(i-1,d)
      if(x<w-1)visit(i+1,d)
      if(y)visit(i-w,d)
      if(y<h-1)visit(i+w,d)
    }
    buckets[d]=null
  }
  // Tiny flecks far from the vines would otherwise use half the animation
  // after the two visible branches have already joined at the bottom.
  const feather=12
  const end=Math.min(path.length,(lastStroke||path.length)+feather)
  data.fill(0)
  let next=0
  return progress=>{
    if(progress===0){next=0;data.fill(0)}
    const until=progress<.97 ? end*progress/.97 : end+(path.length-end)*(progress-.97)/.03
    // Soften the moving tip of each branch without blurring the artwork.
    for(let i=Math.max(0,next-feather-1);i<until;i++){
      if(!path[i])continue
      const t=Math.min(1,(until-i)/feather)
      const alpha=Math.round(255*t*t*(3-2*t))
      for(const offset of path[i])data[offset]=alpha
    }
    next=Math.ceil(until)
    ctx.putImageData(pixels,0,0)
    return mask
  }
}

// Keep the nine-slice print fixed to the viewport. The temporary top canvas
// traces it once per visit, independently of the zoom of the castle.
export function mountFrame(layer){
  const canvas=layer.querySelector('#entry-frame')
  const image=canvas.querySelector('img')
  const labels=document.querySelectorAll('#home-labels span')
  const ctx=canvas.getContext('2d')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let growth,reveal,frame,started,finished=false
  // The two vines reach Works/About at ~12% of the trace and the outer
  // corners at ~34%. Fade each pair together as the ink passes underneath.
  function showLabels(progress){
    labels.forEach((label,index)=>{
      const outer=index===0||index===labels.length-1
      const start=outer ? .30 : .08
      const t=Math.max(0,Math.min(1,(progress-start)/.13))
      label.style.opacity=t*t*(3-2*t)
    })
  }
  function finish(visible=true){
    cancelAnimationFrame(frame)
    growth?.remove()
    growth=null
    canvas.style.opacity=''
    showLabels(visible?1:0)
    finished=visible
    if(!visible)started=undefined
  }
  function animate(){
    if(finished||reduced.matches||document.body.dataset.panel==='contact')return finish()
    try{
      reveal??=trace(canvas)
    }catch(error){
      if(error.name!=='SecurityError')throw error
      // Some browsers restrict pixel reads on an unpacked file:// preview.
      reveal=false
    }
    cancelAnimationFrame(frame)
    if(reveal&&!growth){
      growth=document.createElement('canvas')
      growth.id='frame-growth'
      layer.append(growth)
    }
    const w=canvas.width,h=canvas.height
    if(growth){
      growth.width=w
      growth.height=h
      reveal(0)
    }
    const out=growth?.getContext('2d')
    canvas.style.opacity='0'
    started??=performance.now()
    function paint(now){
      const t=Math.max(0,(now-started)/(reveal?3200:1000))
      if(t>=1||document.body.dataset.panel==='contact')return finish()
      const progress=t-.045*Math.sin(2*Math.PI*t)
      showLabels(progress)
      if(out){
        out.globalCompositeOperation='copy'
        out.drawImage(canvas,0,0)
        out.globalCompositeOperation='destination-in'
        out.drawImage(reveal(progress),0,0,w,h)
      }else canvas.style.opacity=progress
      frame=requestAnimationFrame(paint)
    }
    frame=requestAnimationFrame(paint)
  }
  function render(){
    if(!layer.clientWidth||!layer.clientHeight){
      return finish(false)
    }
    // ResizeObserver can run as soon as the PNG header supplies its dimensions.
    // Only cache a painted canvas when the full image is available.
    if(!image.complete)return
    if(!image.naturalWidth)return finish()
    const dpr=Math.min(devicePixelRatio,2)
    const w=Math.round(layer.clientWidth*dpr),h=Math.round(layer.clientHeight*dpr)
    if(canvas.width===w&&canvas.height===h&&canvas.dataset.painted){
      if(!finished&&!growth)animate()
      return
    }
    reveal=null
    canvas.width=w
    canvas.height=h
    canvas.dataset.painted='true'
    const s=Math.min(w/1470,h/1080)
    const a=Math.round(350*s),b=Math.round(260*s)
    const cols=[0,350,1570,1920],rows=[0,260,820,1080]
    const xs=[0,a,w-a,w],ys=[0,b,h-b,h]
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      if(i===1&&j===1)continue
      const sw=cols[i+1]-cols[i],sh=rows[j+1]-rows[j]
      const dw=xs[i+1]-xs[i],dh=ys[j+1]-ys[j]
      const ratio=i===1?dw/(sw*s):j===1?dh/(sh*s):1
      const count=2*Math.floor(ratio/2)+1
      for(let k=0;k<count;k++){
        const x=n=>xs[i]+Math.round(dw*(i===1?n/count:n-k))
        const y=n=>ys[j]+Math.round(dh*(j===1?n/count:n-k))
        const flipX=i===1&&k%2,flipY=j===1&&k%2
        ctx.setTransform(flipX?-1:1,0,0,flipY?-1:1,x(k+Number(flipX)),y(k+Number(flipY)))
        ctx.drawImage(image,cols[i],rows[j],sw,sh,0,0,x(k+1)-x(k),y(k+1)-y(k))
      }
    }
    // The exported plate stores added light, with a peak alpha of about 50/255.
    // Convert it once to a translucent print so pale paper won't clip the
    // filigree to white when the room behind the opening fills the viewport.
    ctx.resetTransform()
    ctx.globalCompositeOperation='lighter'
    ctx.drawImage(canvas,0,0)
    ctx.globalAlpha=.8
    ctx.drawImage(canvas,0,0)
    ctx.globalAlpha=1
    const frost=ctx.createLinearGradient(0,0,0,h)
    frost.addColorStop(0,'#e3ebff')
    frost.addColorStop(.55,'#edf1ff')
    frost.addColorStop(1,'#fffef7')
    ctx.globalCompositeOperation='source-in'
    ctx.fillStyle=frost
    ctx.fillRect(0,0,w,h)
    animate()
  }
  reduced.addEventListener('change',()=>{if(reduced.matches)finish(!!layer.clientWidth)})
  image.addEventListener('load',render,{once:true})
  image.addEventListener('error',render,{once:true})
  new ResizeObserver(render).observe(layer)
  render()
}
