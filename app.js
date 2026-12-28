import {homeGestures} from './home-gestures.js?v=fe03ddb12941'
import {pose,gestureControl,isPhonePose,isCompactFist} from './gesture.js?v=dc55d258373b'
import {createCallGuide,phoneOffset} from './call-guide.js?v=7c3e911c3d89'
import {createReceiver} from './receiver.js?v=c7bb5d4bfacf'
import {mountAperture,createBaoboo} from './work-art.js?v=d76389d5ec52'
import {createFilm} from './bb-film.js?v=65912571f567'
import {createEntry} from './entry.js?v=8051f17f6673'
import {createRoomControls} from './room-controls.js?v=9d27d2bafc39'
import {createWindChime} from './wind-chime.js?v=53b0469c7c21'
const params=new URLSearchParams(location.search)
const capture=false
const page=document.querySelector('main')
page.hidden=capture
document.body.classList.toggle('capture',capture)
const gestures=true
// A shared scene link is a destination for Start, never an automatic entry.
const startHome=gestures
let chimeActive=false,bbActive=false,twentyActive=false
const twentyFilm=document.querySelector('#twenty-film')
function stopTwenty(){
  twentyFilm.pause()
  if(twentyFilm.readyState)twentyFilm.currentTime=0
}
const inPhone=()=>gestures&&!entry.active&&!chimeActive&&!bbActive&&!twentyActive
document.body.classList.toggle('has-scenes',gestures)
const paper=document.querySelector('#room-paper')
const subjects={phone:document.querySelector('#telephone'),bb:document.querySelector('#bb-art'),chime:document.querySelector('#chime-art')}
const currentRoom=()=>twentyActive?'twenty':chimeActive?'chime':bbActive?'bb':'phone'
const labels={}
for(const [name,button] of Object.entries(subjects)){
  labels[name]=button.getAttribute('aria-label')
  mountAperture(button,name)
}
const receiver=createReceiver(subjects.phone)
const snowAudio=document.querySelector('#home-snow')
const pickupAudio=document.querySelector('#phone-pickup')
function syncSnow(){
  const home=document.body.matches('.is-entry.exploring:not([data-panel])')
  if(!home||document.hidden)snowAudio.pause()
  else if(snowAudio.paused)snowAudio.play().catch(()=>{})
}
new MutationObserver(syncSnow).observe(document.body,{attributes:true,attributeFilter:['class','data-panel']})
document.addEventListener('visibilitychange',syncSnow)
window.addEventListener('pagehide',()=>snowAudio.pause())
window.addEventListener('pageshow',syncSnow)
const baoboo=createBaoboo(subjects.bb.querySelector('#bb-shape'))
const bbFilm=createFilm(subjects.bb,()=>new URL('./baoboo.mp4',import.meta.url).href)
const chime=createWindChime(document.querySelector('#wind-wheel'),document.querySelector('#roll-guide'),
  subjects.chime,()=>setProject(true))
document.body.style.setProperty('--room-paper','url("'+paper.src+'")')
let visit=0
async function displayScene(home){
  document.body.classList.toggle('is-chime',chimeActive)
  document.body.classList.toggle('is-bb',bbActive)
  document.body.classList.toggle('is-twenty',twentyActive)
  if(!twentyActive)stopTwenty()
  // Keep the artwork in place on the way back. A late decode from a previous
  // visit must never bring its subject into the next room.
  const current=++visit
  const lateral=!home&&!!document.body.dataset.revealed
  document.body.toggleAttribute('data-lateral',lateral)
  delete document.body.dataset.revealed
  if(home||!gestures)return
  const room=currentRoom()
  if(twentyActive){
    document.body.dataset.revealed=room
    if(!twentyFilm.src)twentyFilm.src=new URL('./twenty.mp4',import.meta.url).href
    twentyFilm.play().catch(()=>{}) // Native controls remain available when autoplay is blocked.
    return
  }
  const artwork=subjects[room].querySelector('.work-media > *')
  if(!lateral)await Promise.allSettled([paper.decode(),artwork.decode?.(),document.fonts.load('22px "Bootzy TM"')])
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
const zoomHintKey='puddingmin.homeZoomLearned'
try{
  if(localStorage.getItem(zoomHintKey)==='1')document.body.classList.add('learned-zoom')
}catch{} // Storage can be unavailable in private or local previews.
let zoom=createControl()
const previewTips=document.querySelector('#preview-tips')
const cameraToggle=document.querySelector('#camera-toggle')
const cameraView=document.querySelector('#camera-view')
const video=document.querySelector('#camera-view video'), canvas=document.querySelector('body > canvas')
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
// Keep the first paint independent of camera permissions and work-page media.
async function prepareHome(){
  if(!gestures)return loadStartButton().catch(console.warn)
  const sky=new Image()
  const css=getComputedStyle(document.getElementById('entry-paper')).backgroundImage
  sky.src=css.slice(5,-2)
  const layers=[sky,...document.querySelectorAll('#tower-source,#tower-foot,#entry-frame img')]
  await Promise.all([
    loadStartButton(),...layers.map(image=>image.decode()),
    document.fonts.load('22px "Bootzy TM"').catch(console.warn),
    splash.querySelector('img').decode().catch(console.warn),
    waveReady,window.homeBirdReady
  ])
}
const homeReady=prepareHome()

const idleHint=Array.from(msg.childNodes)
const homeHint=[document.createTextNode('对准门窗放大 · 红门电话 · 黄门风铃 · 橙门 BB · 下方蓝窗 twenty')]
const phoneHint=[document.createTextNode('伸出拇指和小指，收起中间三指，在电话附近稍停')]
const chimeHint=[document.createTextNode('从小指到拇指依次卷起，再张开 · 也可拖动圆环旋转')]
const bbHint=[document.createTextNode('任意一只手放平，在 BB 头顶来回抚摸，播放视频')]
const filmHint=[document.createTextNode('已展开 · 按 Esc 收起视频')]
const projectHint=[document.createTextNode('已解锁 · 按 Esc 收起照片')]
let unlocked=false
const currentHint=()=>entry.active?homeHint:twentyActive?filmHint:unlocked?(bbActive?filmHint:projectHint):chimeActive?chimeHint:bbActive?bbHint:gestures?phoneHint:idleHint
function setProject(open,calling=false){
  // The picture stays open when the hand comes down. A second gesture
  // only moves the receiver and never restarts the picture transition.
  const room=currentRoom()
  if(room==='twenty')return
  if(room==='phone'){
    if(open&&(!unlocked||calling&&!subjects.phone.hasAttribute('data-lifted'))){
      pickupAudio.currentTime=0
      pickupAudio.play().catch(()=>{})
    }
    receiver.set(calling,!open)
  }
  if(unlocked===open)return
  unlocked=open
  if(open)document.body.classList.add('has-unlocked-work')
  document.body.classList.toggle('unlocked',open)
  subjects[room].setAttribute('aria-pressed',String(open))
  subjects[room].setAttribute('aria-label',open?(room==='bb'?'收起 Baoboo 视频':'收起展览现场照片'):labels[room])
  if(room==='bb'){
    baoboo.set(open)
    bbFilm.set(open)
  }
  msg.replaceChildren(...currentHint())
  if(!open&&!stream)draw()
}
for(const [name,button] of Object.entries(subjects)){
  button.addEventListener('click',e=>{
    if(!e.defaultPrevented&&document.body.dataset.revealed===name&&!entry.active&&!entry.travelling)setProject(!unlocked)
  })
}
let panelAfterReturn=null
const entry=createEntry(startHome,(home,destination)=>{
  setProject(false)
  chime.reset(true)
  roomControls.reset()
  chimeActive=!home && destination==='chime'
  bbActive=!home && destination==='bb'
  twentyActive=!home && destination==='twenty'
  displayScene(home)
  markPage(home?"home":"works")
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
  if(home&&panelAfterReturn){
    const nextPanel=panelAfterReturn
    panelAfterReturn=null
    navigate(nextPanel)
  }
})
const roomControls=createRoomControls(entry,()=>setProject(true))

// Navigation stays independent of the camera and shares the room transitions.
const nav=document.querySelector('#home-labels')
const panelEntry={active:false,sweep(){}}
const panelHands=result=>{
  const pair=[null,null]
  result.landmarks.forEach((lm,i)=>{
    const index=Number(result.handedness[i][0].categoryName==='Right')
    pair[index]=pose(result.worldLandmarks[i],result.gestures[i][0],lm[9].x,lm[9].y)
  })
  return pair
}
function markPage(name){
  for(const link of nav.querySelectorAll('button')){
    if(link.dataset.page===name)link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
}
// Fold the lower right corner across x + 0.5y = c in paper coordinates.
// Reflect the back across the same crease as the clipping edge of the front.
let leavingContact=false
async function flyLetter(){
  const letter=document.querySelector('#letter')
  const sheet=letter.querySelector('.stationery')
  const animations=[]
  try{
    // If another link is chosen mid-opening, finish releasing the paper first.
    const opening=letter.getAnimations({subtree:true})
    const drop=opening.find(a=>a.animationName==='mail-drop')
    if(drop&&drop.playState!=='finished'){
      const remaining=drop.effect.getComputedTiming().endTime-drop.currentTime
      for(const a of opening)a.playbackRate=Math.max(1,remaining/420)
      await drop.finished
    }
    const front=document.createElement('span'),back=document.createElement('span')
    front.className='paper-face'
    back.className='paper-reverse'
    sheet.append(front,back)
    letter.classList.add('departing')
    const slope=.5*sheet.offsetWidth/sheet.offsetHeight
    const k=2/(1+slope*slope)
    const edge=c=>(c*100)+'% 0,'+((c-.5)*100)+'% 100%'
    const reflect=c=>'translate('+k*c*100+'%,'+2*k*c*slope*slope*100+'%) matrix('+
      [1-k,-k*slope,-k*slope,1-k*slope*slope,0,0].join(',')+')'
    const timing={duration:485,easing:'cubic-bezier(.32,.03,.24,1)',fill:'both'}
    animations.push(front.animate([1.5,.93].map(c=>({
      clipPath:'polygon(0 0,'+edge(c)+',0 100%)'
    })),timing))
    animations.push(back.animate([1.5,.93].map(c=>({
      clipPath:'polygon(100% 0,'+edge(c)+',100% 100%)',
      transform:reflect(c)
    })),timing))
    // Lift the folded edge, then bank and recede towards the upper left.
    const flight=sheet.animate([
      {translate:'0 0',rotate:'0deg',scale:1},
      {offset:.22,translate:'1vw -5dvh',rotate:'1 -.3 .6 15deg',scale:.98},
      {offset:.45,translate:'-7vw -17dvh',rotate:'1 -.5 .6 38deg',scale:.85},
      {offset:.7,translate:'-27vw -31dvh',rotate:'1 -.6 .4 55deg',scale:.59},
      {translate:'-63vw -62dvh',rotate:'1 -.45 -.3 74deg',scale:.24}
    ],{delay:135,duration:810,easing:'cubic-bezier(.38,0,.64,.78)',fill:'both'})
    animations.push(flight)
    await flight.finished
  }finally{
    for(const a of animations)a.cancel()
    letter.classList.remove('departing')
    sheet.querySelectorAll('.paper-face,.paper-reverse').forEach(el=>el.remove())
  }
}
async function navigate(name){
  if(!entry.exploring||leavingContact)return
  if(document.body.dataset.panel==='contact'&&name!=='contact'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    leavingContact=true
    try{await flyLetter()}catch(error){
      if(error.name!=='AbortError')console.warn('Contact exit',error)
    }finally{leavingContact=false}
  }
  if(entry.travelling)return
  const body=document.body
  const panel=name==='contact'||name==='about'
  const fromPanel=body.dataset.panel
  if(fromPanel==='about'){
    if(name==='about')return
    clearAbout()
  }
  // Use the existing return flight. Only open the letter once the castle is home.
  if(panel&&!entry.active){
    panelAfterReturn=name
    delete body.dataset.panel
    roomControls.reset()
    entry.returnHome()
    return
  }
  if(fromPanel===name&&name==='contact'){replayLetter();return}
  homeControl=homeGestures()
  roomControls.reset()
  setProject(false)
  for(const el of document.querySelectorAll('#entry,#room-stage,#camera-frame,#camera'))el.inert=panel
  if(panel){
    body.dataset.panel=name
    markPage(name)
    if(name==='about'){
      entry.releaseHand()
      entry.advance(-1)
      startAbout()
    }
    if(name==='contact'){
      entry.releaseHand()
      entry.advance(-1)
      replayLetter()
    }
  }else{
    delete body.dataset.panel
    if(name==='home'&&!entry.active)entry.returnHome()
    if(name==='works'&&entry.active)entry.visit('phone')
    markPage(name)
  }
  const next=new URL(location.href)
  if(panel)next.searchParams.set('scene',name)
  else if(name==='home')next.searchParams.delete('scene')
  else next.searchParams.set('scene',currentRoom())
  history.replaceState(null,'',next)
}
function replayLetter(){
  if(leavingContact)return
  const letter=document.querySelector('#letter')
  letter.classList.remove('opening')
  void letter.offsetWidth
  letter.classList.add('opening')
}
nav.addEventListener('click',e=>{
  const name=e.target.closest('button')?.dataset.page
  if(name)navigate(name)
})
document.querySelector('#letter').onclick=replayLetter
// Do not let the castle's window-level zoom handler move the paper backdrop.
document.querySelector('#contact-page').addEventListener('wheel',event=>event.stopPropagation(),{passive:true})
for(const cue of document.querySelectorAll('.side-guide')){
  cue.onclick=()=>roomControls.act(cue.dataset.direction)
}
window.addEventListener('keydown',e=>{
  if(document.body.dataset.panel){
    if(['Escape','Backspace'].includes(e.key)){e.preventDefault();navigate('home')}
    if(e.target===document.body||e.key==='Escape'||e.key==='Backspace')e.stopImmediatePropagation()
  }else if(!entry.active&&!entry.travelling&&!e.target.closest('#bb-controls,#twenty-film')&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    roomControls.act(e.key==='ArrowLeft'?'right':'left')
  }
},true)
if(gestures)markPage('home')
else document.querySelector('#room-stage').inert=false

// Only the first Start unlocks interaction. A camera retry keeps the current page.
function startExploring(){
  if(!gestures||entry.exploring)return
  entry.explore()
  for(const el of document.querySelectorAll('#keyhole,#room-stage,#home-labels'))el.inert=false
  const scene=params.get('scene')
  if(scene==='twenty'||Object.hasOwn(subjects,scene))entry.visit(scene)
  else if(scene==='about'||scene==='contact')navigate(scene)
  syncSnow()
  if(scene==='phone'&&params.get('demo')==='1')previewPhone()
}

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
// One target per printed fingertip. The two hands may arrive separately.
const about=document.querySelector('#about-page')
const exitCue=document.querySelector('#home-gesture').cloneNode(true)
exitCue.id='about-exit'
exitCue.setAttribute('aria-label','握拳缩小，返回首页')
about.append(exitCue)
const fistSince=[null,null]
let waitForRelease=false
function exitAbout(){
  if(about.hasAttribute('data-closing'))return
  about.dataset.closing=''
  openAboutTimer=setTimeout(()=>{
    navigate('home')
    // Releasing the exit fist must not zoom straight back into a window.
    waitForRelease=true
  },matchMedia('(prefers-reduced-motion: reduce)').matches?0:360)
}
const row=about.querySelector('.about-rings')
const flyer=about.querySelector('canvas')
const rings=letters.map((letter,i)=>{
  const ring=document.createElement('button')
  ring.type='button'
  ring.setAttribute('aria-label',letter+' '+(i+1))
  ring.onclick=()=>{
    if(!stream&&about.dataset.phase==='align'&&i===placed.indexOf(false)){
      placeLetter(i)
      paintAbout()
    }
  }
  row.append(ring)
  return ring
})
const placed=letters.map(()=>false),nearSince=[],spots=[]
let flightFrame,openAboutTimer
function measureAbout(){
  rings.forEach((ring,i)=>{
    const box=row.getBoundingClientRect()
    const r=parseFloat(getComputedStyle(ring).width)/2
    spots[i]={x:box.left+r+i*(box.width-2*r)/9,y:box.top+box.height/2,r}
  })
}
function clearAbout(){
  cancelAnimationFrame(flightFrame)
  clearTimeout(openAboutTimer)
  delete about.dataset.closing
  fistSince.fill(null)
  waitForRelease=false
  delete about.dataset.phase
  placed.fill(false)
  nearSince.length=0
  tracked.length=points.length=0
  ctx.clearRect(0,0,w,h)
  flyer.hidden=true
  for(const ring of rings){
    ring.className=''
    ring.disabled=true
  }
  window.aboutBirdFrame?.(28)
}
function startAbout(){
  clearAbout()
  about.dataset.phase='flight'
  measureAbout()
  const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
  const bird=document.querySelector('#home-bird')
  const start=bird?.getBoundingClientRect()
  const began=performance.now()
  const ink=flyer.getContext('2d')
  function fly(now){
    const t=motion?Math.max(now-began,0):2600
    const first=spots[0],last=spots[9]
    const u=Math.min(1,t/710),pass=(t-710)/1480
    const x0=start?start.left+start.width/2:w*.4
    const y0=start?start.top+start.height*.4:h*.56
    const lift=Math.min(h*.15,w*.12)
    const turn=u*u*(3-2*u)
    const x=t<710?x0+(first.x-x0)*turn:
      first.x+(last.x-first.x)*pass+Math.max(0,pass-1)**2*w*4
    const y=t<710?y0+(first.y-first.r*1.6-y0)*turn-lift*Math.sin(u*Math.PI):
      first.y-first.r*(1.6+.46*Math.sin(pass*Math.PI*3))-Math.max(0,pass-1)*h*.7
    if(bird&&window.aboutBirdFrame&&motion){
      window.aboutBirdFrame(7+Math.floor(t/66)%6)
      ink.clearRect(0,0,384,216)
      ink.drawImage(bird,0,0)
      flyer.hidden=false
      flyer.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-40%) scaleX('+(u<.78?-1:1)+')'
    }
    for(let i=0;i<10;i++)if(pass*9>=i)rings[i].classList.add('shown')
    if(t<2600)flightFrame=requestAnimationFrame(fly)
    else{
      flyer.hidden=true
      about.dataset.phase='align'
      rings.forEach(ring=>ring.disabled=false)
    }
  }
  fly(began)
}
function placeLetter(i){
  placed[i]=true
  rings[i].classList.add('filled')
  rings[i].disabled=true
  if(placed.every(Boolean)){
    about.dataset.phase='complete'
    openAboutTimer=setTimeout(()=>{
      about.dataset.phase='open'
      tracked.length=points.length=0
    },650)
  }
}
function paintAbout(result){
  ctx.clearRect(0,0,w,h)
  ctx.globalAlpha=1
  const now=performance.now(),tips=[]
  if(result&&video.videoWidth&&about.dataset.phase==='align'){
    const hands=result.landmarks.map((hand,i)=>({hand,right:result.handedness[i][0].categoryName==='Right'}))
    if(hands.length===2){
      hands.sort((a,b)=>b.hand[0].x-a.hand[0].x)
      hands[0].right=false
      hands[1].right=true
    }
    const s=Math.min(w/video.videoWidth,h/video.videoHeight)
    for(const {hand,right} of hands)tipIds.forEach((id,j)=>{
      const {x,y}=hand[id]
      tips[right?5+j:4-j]=[w/2+(.5-x)*video.videoWidth*s,h/2+(y-.5)*video.videoHeight*s]
    })
  }
  spots.forEach(({x,y,r},i)=>{
    const tip=tips[i]
    if(!placed[i]&&tip){
      const p=points[i]=tip.map((v,k)=>tracked[i]?points[i][k]*.35+v*.65:v)
      tracked[i]=true
      if(Math.abs(p[0]-x)<r*1.22&&Math.abs(p[1]-y)<r*2.1){
        nearSince[i]??=now
        if(now-nearSince[i]>110)placeLetter(i)
      }else nearSince[i]=null
      if(!placed[i])circle(i,...p,r)
    }else{
      tracked[i]=false
      nearSince[i]=null
    }
    if(placed[i])circle(i,x,y,r)
  })
}
about.addEventListener('wheel',event=>event.stopPropagation(),{passive:true})
window.addEventListener('resize',()=>{
  if(about.dataset.phase){
    measureAbout()
    paintAbout()
  }
})
function draw(result){
  if(document.body.dataset.panel==='about'&&about.dataset.phase!=='open'){
    updatePreviewTips(result?.landmarks)
    paintAbout(result)
    return
  }
  if(document.body.dataset.panel){
    if(!result)return
    const hands=panelHands(result),now=performance.now()
    const returning=homeControl(hands,1,now,panelEntry).returning
    if(document.body.dataset.panel==='about'){
      hands.forEach((hand,i)=>{
        if(hand?.kind==='fist')fistSince[i]??=now
        else fistSince[i]=null
      })
      if(returning||fistSince.some(start=>start!=null&&now-start>=240))exitAbout()
    }else if(returning)navigate('home')
    return
  }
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
      // before a fist can arm the return gesture.
      if(calling && atTop && isPhonePose(tips,Math.min(w,h),result.worldLandmarks[i])){
        const offset=phoneOffset(tips,w,h)
        if(!phone||offset<phone.offset)phone={indices,tips,offset}
      }else if(gestures){
        const x=[0,5,9,13,17].reduce((a,j)=>a+hand[j].x,0)/5
        const y=[0,5,9,13,17].reduce((a,j)=>a+hand[j].y,0)/5
        const world=result.worldLandmarks[i]
        const current=pose(world,result.gestures[i][0],w/2+(.5-x)*video.videoWidth*s,h/2+(y-.5)*video.videoHeight*s)
        if(calling && current.kind==='fist' && !isCompactFist(world))continue
        poses[+rightGroup]=current
        poses[+rightGroup].radius=Math.hypot((hand[5].x-hand[17].x)*video.videoWidth,(hand[5].y-hand[17].y)*video.videoHeight)*s
      }
    }
    if(chimeActive&&!entry.travelling&&atTop)chime.update(result,now)
    if(gestures && !entry.active){
      const unit=Math.min(w,h)
      // A relaxed phone shape can also look like the end of a downward
      // swipe. Discard its approach so moving into place is never a command.
      const rolling=chimeActive&&chime.rolling
      if(phone||rolling)roomControls.clearHands()
      else if(roomControls.update(result,now,video.videoWidth*s/unit,video.videoHeight*s/unit))return
      // A clenched hand only arms the return. Opening it completes the gesture.
      const {returning}=homeControl(phone||rolling?[null,null]:poses,unit,now,entry)
      if(returning&&!entry.travelling)return entry.returnHome()
    }
    if(!twentyActive&&!chimeActive&&!bbActive&&!unlocked)msg.textContent=hands.length?'已识别 '+hands.length+' 只手':entry.active?homeHint[0].textContent:gestures?phoneHint[0].textContent:'请将手放入画面'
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
  if(twentyActive||chimeActive||bbActive||entry.travelling){
    ctx.globalAlpha=1
    return
  }
  if(gestures && entry.active){
    if(result){
      if(waitForRelease){
        waitForRelease=poses.some(hand=>hand?.kind==='fist')
        return
      }
      entry.track(poses[1]||poses[0])
      const {delta,status}=homeControl(poses,Math.min(w,h),performance.now(),entry)
      entry.advance(delta)
      // Only a camera gesture that actually enters a window teaches zoom.
      // Reduced motion skips the flight and opens the room immediately.
      if(delta>0&&(entry.travelling||!entry.active)&&!document.body.classList.contains('learned-zoom')){
        document.body.classList.add('learned-zoom')
        try{localStorage.setItem(zoomHintKey,'1')}catch{}
      }
      msg.textContent=status
    }
  }else if(gestures){
    if(match.trigger)return setProject(true,true)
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
  startExploring()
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
    if(twentyActive||chimeActive||bbActive)msg.replaceChildren(...currentHint())
    loop()
  }catch(e){
    stop()
    msg.setAttribute('role','alert')
    msg.textContent=model?'请检查摄像头权限及设备是否可用':'手部模型加载失败，请刷新重试'
    console.error(e)
  }finally{button.disabled=false}
}
homeReady.then(async()=>{
  clearTimeout(slowLoad)
  delete document.body.dataset.loading
  document.dispatchEvent(new Event('home-ready'))
  button.inert=true
  button.disabled=false
  if(gestures&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    splash.querySelector('div').animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'})
    const fade=splash.animate([{opacity:1},{opacity:0}],{
      delay:90,duration:720,easing:'ease-in-out',fill:'forwards'
    })
    await fade.finished.catch(()=>{})
  }
  splash.remove()
  button.inert=false
}).catch(error=>{
  clearTimeout(slowLoad)
  console.warn('Home loading failed',error)
  offerRetry()
})
window.onpagehide=stop
window.addEventListener('resize',()=>{if(!stream)draw()})
draw()
async function previewPhone(){
  await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})))
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(inPhone())setProject(true)}))
}
