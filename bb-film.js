// Keep the lightweight poster in the aperture until the first unlock. Both
// the hosted MP4 and the offline Blob are resolved on demand and reused.
export function createFilm(button,source){
  const media=button.querySelector('.work-media')
  const play=document.querySelector('#bb-play')
  const sound=document.querySelector('#bb-sound')
  const full=document.querySelector('#bb-fullscreen')
  const seek=document.querySelector('#bb-seek')
  const time=document.querySelector('#bb-time')
  const film=document.createElement('video')
  film.id='bb-film'
  film.playsInline=true
  film.muted=true
  film.preload='none'
  film.setAttribute('aria-label','Baoboo')
  film.poster=media.querySelector('img').src
  const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
  function progress(){
    if(!Number.isFinite(film.duration))return
    const duration=Math.ceil(film.duration)
    const current=film.ended?duration:Math.floor(film.currentTime)
    seek.max=film.duration
    seek.value=film.currentTime
    seek.style.setProperty('--played',100*film.currentTime/film.duration+'%')
    time.textContent=clock(current)+' / '+clock(duration)
    seek.setAttribute('aria-valuetext',time.textContent)
  }
  function status(){
    const label=film.error?'重试':film.ended?'重新播放':film.paused?'播放':'暂停'
    play.title=label
    play.setAttribute('aria-label',label)
    play.toggleAttribute('data-playing',!film.paused&&!film.ended&&!film.error)
    if(film.error)time.textContent='加载失败，点击重试'
    sound.setAttribute('aria-pressed',String(!film.muted))
    sound.title=film.muted?'开启原声':'静音'
  }
  function start(){
    if(!film.isConnected)return
    if(film.error)film.load()
    film.play().catch(error=>{
      // Camera gestures do not necessarily count as a browser activation.
      if(error.name==='NotAllowedError'&&!film.muted&&film.isConnected){
        film.muted=true
        start()
      }else status()
    })
  }
  for(const event of ['play','pause','ended','volumechange','error'])film.addEventListener(event,status)
  for(const event of ['loadedmetadata','timeupdate','ended'])film.addEventListener(event,progress)
  play.onclick=()=>film.paused||film.ended||film.error?start():film.pause()
  sound.onclick=()=>{film.muted=!film.muted}
  seek.oninput=()=>{if(Number.isFinite(film.duration))film.currentTime=Number(seek.value)}
  // Fullscreen uses the unmasked video and the browser's own controls.
  full.hidden=!document.fullscreenEnabled
  full.onclick=()=>film.requestFullscreen().catch(()=>{full.hidden=true})
  document.addEventListener('fullscreenchange',()=>{
    film.controls=document.fullscreenElement===film
  })
  for(const event of ['pointerdown','pointermove','click','keydown']){
    film.addEventListener(event,e=>e.stopPropagation())
  }
  const pause=()=>film.pause()
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  window.addEventListener('pagehide',pause)
  // The trip back to the castle begins before the room itself is removed.
  new MutationObserver(()=>{
    if(document.body.classList.contains('is-entry'))pause()
  }).observe(document.body,{attributes:true,attributeFilter:['class']})
  // Keep the moving outline dark while play() is pending, including retries.
  const outline=button.querySelector('.bb-line')
  film.addEventListener('playing',()=>{
    if(film.isConnected&&!film.paused)outline.style.removeProperty('stroke')
  })
  function set(open){
    outline.style.stroke=open?'currentColor':''
    if(!open){
      pause()
      film.remove()
      return
    }
    if(!film.src)film.src=source()
    else if(film.readyState)film.currentTime=0
    media.append(film)
    status()
    progress()
    start()
  }
  return {set}
}
