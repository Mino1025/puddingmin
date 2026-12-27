import {homeGestures} from './home-gestures.js?v=afb88e734cbd'
import {pose,gestureControl,isPhonePose,isCompactFist} from './gesture.js?v=dc55d258373b'
import {createCallGuide,phoneOffset} from './call-guide.js?v=0f0f3b4d6a38'
import {createReceiver} from './receiver.js?v=b1f02008fa6c'
import {createEntry} from './entry.js?v=74e4203b6f79'
import {createRoomControls} from './room-controls.js?v=5e5bfeddfafd'
import {createWindChime} from './wind-chime.js?v=cbf83a5315e3'
const params=new URLSearchParams(location.search)
const capture=false
const page=document.querySelector('main')
page.hidden=capture
document.body.classList.toggle('capture',capture)
const gestures=true
const chime=createWindChime(document.querySelector('#wind-wheel'),document.querySelector('#roll-guide'))
let chimeActive=gestures && params.get('scene')==='chime'
let bbActive=gestures && params.get('scene')==='bb'
const startHome=gestures && !chimeActive && !bbActive && params.get('scene')!=='phone'
const inPhone=()=>gestures&&!entry.active&&!chimeActive&&!bbActive
document.body.classList.toggle('has-scenes',gestures)
const paper=document.querySelector('#room-paper'),chimePrint=document.querySelector('#chime-print')
const telephone=document.querySelector('#telephone')
const receiver=createReceiver(telephone)
document.body.style.setProperty('--room-paper','url("'+paper.src+'")')
document.querySelector('#wind-chime').style.setProperty('--chime-print','url("'+chimePrint.src+'")')
let visit=0
async function displayScene(home){
  document.body.classList.toggle('is-chime',chimeActive)
  document.body.classList.toggle('is-bb',bbActive)
  // Keep the artwork in place on the way back. A late decode from a previous
  // visit must never bring its subject into the next room.
  const current=++visit
  delete document.body.dataset.revealed
  if(home||!gestures)return
  const room=chimeActive?'chime':bbActive?'bb':'phone'
  if(room==='phone')receiver.prepare()
  const artwork=chimeActive?chimePrint:bbActive?document.querySelector('#bb-page img'):telephone
  await Promise.allSettled([paper.decode(),artwork.decode()])
  if(current!==visit)return
  if(!bbActive){
    const target=document.querySelector(chimeActive?'#roll-guide':'#call-guide')
    document.querySelector('#unlock-hand').setAttribute('aria-label',target.getAttribute('aria-label'))
  }
  document.body.dataset.revealed=room
}
displayScene(startHome)
const createControl=gestureControl
const tracked=[]
let homeControl=homeGestures()
let zoom=createControl()
const previewTips=document.querySelector('#preview-tips')
const cameraToggle=document.querySelector('#camera-toggle')
const cameraView=document.querySelector('#camera-view')
const video=document.querySelector('video'), canvas=document.querySelector('body > canvas')
video.classList.toggle('preview',new URLSearchParams(location.search).get('test')!=='0')
const ctx=canvas.getContext('2d'), button=document.querySelector('#camera'), msg=document.querySelector('footer p')
const cameraLabel=button.querySelector('span')
async function loadStartButton(){
  const response=await fetch(new URL('./start-explore.svg?v=fill20',import.meta.url))
  if(!response.ok)throw new Error('Start SVG '+response.status)
  const source=new DOMParser().parseFromString(await response.text(),'image/svg+xml')
  const svg=source.documentElement
  if(svg.localName!=='svg'||!svg.querySelector('path[stroke]'))throw Error('Missing Start stroke')
  // Import the native stroke as well as the twelve outlined letters.
  button.append(document.importNode(svg,true))
}
loadStartButton().catch(console.warn)

const idleHint=Array.from(msg.childNodes)
const homeHint=[document.createTextNode('对准一扇门放大 · 红门电话 · 黄门风铃 · 橙门 BB')]
const phoneHint=[document.createTextNode('伸出拇指和小指，收起中间三指，在电话附近稍停')]
const chimeHint=[document.createTextNode('跟随圆圈，从小指到拇指依次卷起，再张开 · 也可拖动圆环旋转')]
const bbHint=[document.createTextNode('任意一只手放平，在 BB 头顶来回抚摸')]
const project=document.querySelector('#project')
const projectHint=[document.createTextNode('已解锁 · 按 Esc 返回电话')]
let unlocked=false
const currentHint=()=>entry.active?homeHint:chimeActive?chimeHint:bbActive?bbHint:unlocked?projectHint:gestures?phoneHint:idleHint
function setProject(open){
  // The receiver can be picked up again while the project remains visible.
  receiver.set(open,!open)
  if(unlocked===open)return
  unlocked=open
  document.body.classList.toggle('unlocked',open)
  project.setAttribute('aria-hidden',String(!open))
  msg.replaceChildren(...currentHint())
  // Preserve the current fingertip frame as the project slides into view.
  if(!open&&!stream)draw()
}
project.addEventListener('click',()=>setProject(false))
const entry=createEntry(startHome,(home,destination)=>{
  setProject(false)
  chime.reset()
  roomControls.reset()
  chimeActive=!home && destination==='chime'
  bbActive=!home && destination==='bb'
  displayScene(home)
  const url=new URL(location.href)
  if(home)url.searchParams.delete('scene')
  else url.searchParams.set('scene',destination)
  url.searchParams.delete('demo')
  history.replaceState(null,'',url)
  if(gestures)guide.reset()
  homeControl=homeGestures()
  zoom=createControl()
  page.style.transform=''
  msg.removeAttribute('role')
  msg.replaceChildren(...currentHint())
  tracked.length=0
  points=[]
  draw()
},chimeActive?'chime':bbActive?'bb':'phone')
const roomControls=createRoomControls(entry)
if(gestures)msg.replaceChildren(...currentHint())
const letters=[...'puddingmin']
const guideElement=document.querySelector('#call-guide')
const guide=createCallGuide(guideElement)
const {tipIds}=guide
guideElement.style.display=gestures?'':'none'
if(!capture){
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||entry.travelling||e.key!=='Escape')return
    if(unlocked)setProject(false)
    else if(!entry.active)entry.returnHome()
  })
}
let model,stream,last=-1,frame,points=[],w,h,r,homeY
function resize(){
  w=innerWidth; h=innerHeight
  roomControls.clearHands()
  canvas.width=w*devicePixelRatio; canvas.height=h*devicePixelRatio
  ctx.scale(devicePixelRatio,devicePixelRatio)
  ctx.imageSmoothingQuality='high'
  r=capture ? .525*Math.min(w/(w<740?11.5:22.5),h/9) : Math.min(h*.0336,w/24)
  homeY=capture?h*.46:(w<700 && h>w?h*.155:h*.105)
  if(gestures)guide.resize()
  // Leave a gap between the idle letters and the thumb target on short screens.
  const limit=gestures?guide.targets[0].y-guide.targets[0].radius-10:h
  homeY=Math.max(r,Math.min(homeY,limit-r))
  points=[]
}
resize()
window.onresize=resize
// The ten squares preserve the individual printed glyphs, edges and halos.
const fingerArt=document.querySelector('#finger-art')
// Start remains responsive while the fingertip sheet is downloading.
if(!gestures)await fingerArt.decode()
function circle(index,x,y,radius){
  const tile=fingerArt.naturalHeight
  if(!fingerArt.complete||!tile)return
  const size=radius*tile/84
  ctx.drawImage(fingerArt,index*tile,0,tile,tile,x-size/2,y-size/2,size,size)
}
function updatePreviewTips(hands=[]){
  // Mirror the video and account for the centred object-fit:cover crop.
  const {width,height}=previewTips.viewBox.baseVal
  const scale=Math.max(width/video.videoWidth,height/video.videoHeight)
  let count=0
  for(const hand of hands)for(const id of tipIds){
    let dot=previewTips.children[count++]
    if(!dot){
      dot=document.createElementNS('http://www.w3.org/2000/svg','circle')
      dot.setAttribute('r',4.5)
      previewTips.append(dot)
    }
    dot.setAttribute('cx',width/2+(.5-hand[id].x)*video.videoWidth*scale)
    dot.setAttribute('cy',height/2+(hand[id].y-.5)*video.videoHeight*scale)
  }
  while(previewTips.childElementCount>count)previewTips.lastElementChild.remove()
}
function draw(result){
  updatePreviewTips(result?.landmarks)
  const targets=[],poses=[null,null]
  const now=performance.now(),calling=inPhone(),atTop=window.scrollY<2
  let phone=null
  if(result){
    // In the phone room fit the full camera into the screen. A wide webcam
    // on a portrait display must not push both ends of the gesture offscreen.
    const s=(calling?Math.min:Math.max)(w/video.videoWidth,h/video.videoHeight)
    const hands=result.landmarks.map((hand,i)=>({hand,i,label:result.handedness[i][0].categoryName}))
    if(hands.length===2 && hands[0].label===hands[1].label){
      hands.sort((a,b)=>b.hand[0].x-a.hand[0].x)
      hands[0].label='Left'; hands[1].label='Right'
    }
    for(const {hand,i,label} of hands){
      // Keep the letter ordering seen in the mirrored preview.
      const rightGroup=label==='Right'
      const indices=tipIds.map((_,j)=>rightGroup?5+j:4-j)
      const tips=tipIds.map(id=>{
        const {x,y}=hand[id]
        return [w/2+(.5-x)*video.videoWidth*s,h/2+(y-.5)*video.videoHeight*s]
      })
      indices.forEach((index,j)=>{targets[index]=tips[j]})
      // The pose can be reported as a fist. Reserve it for the phone
      // before the left-hand close for returning home is considered.
      if(calling && atTop && isPhonePose(tips,Math.min(w,h),result.worldLandmarks[i])){
        const offset=phoneOffset(tips,w,h)
        if(!phone||offset<phone.offset)phone={indices,tips,offset}
      }else if(gestures){
        const x=[0,5,9,13,17].reduce((a,j)=>a+hand[j].x,0)/5
        const y=[0,5,9,13,17].reduce((a,j)=>a+hand[j].y,0)/5
        const world=result.worldLandmarks[i]
        const current=pose(world,result.gestures[i][0],w/2+(.5-x)*video.videoWidth*s,h/2+(y-.5)*video.videoHeight*s)
        if(calling && !rightGroup && current.kind==='fist' && !isCompactFist(world))continue
        poses[+rightGroup]=current
        poses[+rightGroup].radius=Math.hypot((hand[5].x-hand[17].x)*video.videoWidth,(hand[5].y-hand[17].y)*video.videoHeight)*s
      }
    }
    if(gestures && !entry.active){
      const unit=Math.min(w,h)
      // A relaxed phone shape can also look like the end of a downward
      // swipe. Discard its approach so moving into place is never a command.
      if(phone)roomControls.clearHands()
      else if(roomControls.update(result,now,video.videoWidth*s/unit,video.videoHeight*s/unit))return
      // Allow a short close while changing shape in the telephone room.
      const {returning}=homeControl([phone?null:poses[0],null],unit,now,entry,calling?260:undefined)
      if(returning)return entry.returnHome()
    }
    if(chimeActive&&!entry.travelling&&atTop)chime.update(result,now)
    else if(!bbActive&&!unlocked)msg.textContent=hands.length?'已识别 '+hands.length+' 只手':entry.active?homeHint[0].textContent:gestures?phoneHint[0].textContent:'请将手放入画面'
  }
  const match=calling?guide.update(phone,now,w,h):null
  ctx.clearRect(0,0,w,h)
  letters.forEach((_,i)=>{
    const cols=capture && w<740?5:10
    const home=[w/2+(i%cols-(cols-1)/2)*2.12*r,homeY+(cols===5?(i<5?-1:1)*1.1*r:0)]
    const target=targets[i]||home
    const radius=phone?.indices.includes(i)?guide.targets[0].radius:r
    points[i]=target.map((v,k)=>{
      const old=targets[i] && !tracked[i] ? v : (points[i]?.[k]??v)
      return Math.max(radius,Math.min((k?h:w)-radius,old+(v-old)*.55))
    })
    tracked[i]=!!targets[i]
    if(!targets[i]&&gestures)return
    ctx.globalAlpha=result&&!targets[i] ? .25 : 1
    circle(i,...points[i],radius)
  })
  if(chimeActive||bbActive||entry.travelling){
    ctx.globalAlpha=1
    return
  }
  if(gestures && entry.active){
    if(result){
      entry.track(poses[1]||poses[0])
      const {delta,status}=homeControl(poses,Math.min(w,h),performance.now(),entry)
      entry.advance(delta)
      msg.textContent=status
    }
  }else if(gestures){
    if(match.trigger)return setProject(true)
    if(result&&match.released)receiver.set(false)
    if(result&&!unlocked)msg.textContent=match.inside?'电话手势 · 保持片刻':phone?'将手移至电话附近':phoneHint[0].textContent
  }
  ctx.globalAlpha=1
}
function loop(){
  if(video.readyState>=2 && video.currentTime!==last){
    last=video.currentTime
    draw(gestures?model.recognizeForVideo(video,performance.now()):model.detectForVideo(video,performance.now()))
  }
  frame=requestAnimationFrame(loop)
}
function stop(){
  cancelAnimationFrame(frame)
  receiver.set(false)
  entry.releaseHand()
  roomControls.clearHands()
  chime.reset()
  if(gestures)guide.reset()
  stream?.getTracks().forEach(t=>t.stop())
  homeControl=homeGestures()
  zoom=createControl(); stream=null; video.srcObject=null; last=-1; points=[]
  cameraLabel.textContent='start explore'
  button.setAttribute('aria-pressed','false')
  setCameraExpanded(true)
  msg.removeAttribute('role')
  msg.replaceChildren(...currentHint())
  draw()
}
// The arrow only folds the preview. The recognizer keeps receiving frames
// from the same video track across room changes and while the bar is folded.
function setCameraExpanded(expanded){
  cameraToggle.setAttribute('aria-expanded',String(expanded))
  cameraToggle.setAttribute('aria-label',expanded?'收起摄像头预览':'展开摄像头预览')
  cameraToggle.title=expanded?'收起预览，保留手势识别':'展开预览，手势识别中'
  cameraView.inert=!expanded
}
cameraToggle.onclick=()=>setCameraExpanded(cameraToggle.getAttribute('aria-expanded')!=='true')
cameraView.onclick=()=>{if(stream)stop()}
button.onclick=async()=>{
  if(stream)return stop()
  button.disabled=true
  if(gestures)entry.explore()
  msg.removeAttribute('role')
  msg.textContent='正在启动手部识别…'
  try{
    if(!model){
      const base='./vision'
      const {GestureRecognizer,HandLandmarker,FilesetResolver}=await import(base+'/vision_bundle.js')
      model=await (gestures?GestureRecognizer:HandLandmarker).createFromOptions(await FilesetResolver.forVisionTasks(base+'/wasm'),{
        baseOptions:{modelAssetPath:'./gesture.task'},runningMode:'VIDEO',numHands:2
      })
    }
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280}},audio:false})
    video.srcObject=stream
    stream.getVideoTracks()[0].onended=stop
    try{
      await video.play()
    }catch(error){
      // A camera can finish loading after the initial play request.
      if(error.name!=='AbortError'||!stream?.active||video.srcObject!==stream)throw error
      await video.play()
    }
    cameraLabel.textContent='stop exploring'
    button.setAttribute('aria-pressed','true')
    if(chimeActive||bbActive)msg.replaceChildren(...currentHint())
    loop()
  }catch(e){
    stop()
    msg.setAttribute('role','alert')
    msg.textContent=model?'请检查摄像头权限及设备是否可用':'手部模型加载失败，请刷新重试'
    console.error(e)
  }finally{button.disabled=false}
}
window.onpagehide=stop
window.addEventListener('resize',()=>{if(!stream)draw()})
draw()
if(inPhone() && params.get('demo')==='1'){
  await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})))
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(inPhone())setProject(true)}))
}
