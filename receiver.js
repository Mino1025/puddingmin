// Use the eight original Photoshop poses in both directions. The position is
// the frame on screen, so switching direction never jumps to the opposite end.
export function createReceiver(image){
  const idle=image.alt
  const sources=[image.getAttribute('src'),...image.dataset.frames.split(' '),image.dataset.raised]
  const delays=[160,100,90,80,80,80,100] // original intervals between poses, ms
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let frames,index=0,target=0,timer

  function prepare(){
    if(frames)return
    frames=sources.map(src=>{
      const frame=new Image()
      frame.src=src
      frame.decode().catch(()=>{})
      return frame
    })
  }
  function show(i){
    if(i===index)return
    index=i
    image.src=sources[i]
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
    const end=raised?sources.length-1:0
    if(end===target&&!instant)return
    clearTimeout(timer)
    target=end
    image.toggleAttribute('data-lifted',raised)
    image.alt=raised?'听筒已提起的复古按键电话':idle
    if(instant||reduced.matches)show(end)
    else step()
  }
  return {prepare,set}
}
