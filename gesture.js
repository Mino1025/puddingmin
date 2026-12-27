function bend(a,b,c){
 const u=[a.x-b.x,a.y-b.y,a.z-b.z],v=[c.x-b.x,c.y-b.y,c.z-b.z]
 const cos=u.reduce((s,n,i)=>s+n*v[i],0)/(Math.hypot(...u)*Math.hypot(...v)||1)
 return Math.acos(Math.max(-1,Math.min(1,cos)))/Math.PI*180
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)

// While the inner fingers are still folding, the classifier can already say
// "fist". Only let that return home if the two outer fingers also closed.
export function isCompactFist(points){
 const palm=Math.max(distance(points[5],points[17]),distance(points[0],points[9])*.85)
 return distance(points[4],points[20])<1.2*palm
}

// A phone pose is often tagged Closed_Fist. Measure the actual fingers,
// independent of the camera label, wrist rotation or the person's hand size.
export function isPhonePose(tips,unit,world){
 const [[tx,ty],index,middle,ring,[px,py]]=tips
 const dx=px-tx,dy=py-ty,span=Math.hypot(dx,dy)
 if(!(span>=unit*.11))return false
 if(world?.length===21){
   const d=(i,j)=>distance(world[i],world[j])
   const width=d(5,17)
   if(width>.001){
     // Compare each finger to its own length, not a template hand. A
     // straight little finger may be spread sideways, away from the wrist.
     const length=i=>d(i-3,i-2)+d(i-2,i-1)+d(i-1,i)
     const little=length(20)
     if(d(4,20)<1.25*width || d(4,5)<.43*width || d(4,17)<.98*width ||
        d(17,20)<.76*little || d(0,20)<d(0,17) || d(16,20)<.4*width)return false
     const reach=[8,12,16].map(i=>d(0,i)/(d(0,i-3)+length(i))).sort((a,b)=>a-b)
     // Two definite curls and a third that can be a little more relaxed.
     return reach[1]<.85 && reach[2]<.945
   }
 }
 // Without a usable 3D palm, compare the five visible tips along/across
 // the thumb–pinky axis. Reflection changes only the sign of "across".
 if(Math.hypot(index[0]-ring[0],index[1]-ring[1])>.51*span)return false
 const side=Math.sign((middle[0]-tx)*dy-(middle[1]-ty)*dx)
 return [index,middle,ring].every(([x,y],i)=>{
   const along=((x-tx)*dx+(y-ty)*dy)/(span*span)
   const across=side*((x-tx)*dy-(y-ty)*dx)/(span*span)
   return Math.abs(along-(.41+.095*i))<.235 && across>.025 && across<.52
 })
}
export function pose(points,gesture,x,y=0){
 const angles=[5,9,13,17].map(i=>bend(points[i],points[i+1],points[i+2])).sort((a,b)=>a-b)
 const angle=(angles[1]+angles[2])/2
 const name=gesture?.score>.6?gesture.categoryName:''
 const dist=distance
 const palm=Math.max(.001,dist(points[0],points[9]))
 const reach=[8,12,16,20].map(i=>dist(points[0],points[i])/palm).sort((a,b)=>a-b)[2]
 const gap=[8,12,16,20].map(i=>dist(points[4],points[i])/palm).sort((a,b)=>a-b)
 const pinch=(gap[1]+gap[2])/2
 const clamp=v=>Math.max(0,Math.min(1,v))
 const amount=Math.min(clamp((angle-74)/88),clamp((pinch-.36)/.94))
 let kind='idle'
 if(name==='Closed_Fist'||angles[2]<80||reach<1.11)kind='fist'
 else if(pinch<.52)kind='pinch'
 else if(reach>1.85 && pinch>.95 || amount>.84 && (name==='Open_Palm'||angles[1]>155))kind='open'
 else if(angle>85&&angle<148&&angles[2]-angles[1]<35)kind='half'
 return {kind,x,y,indexGap:dist(points[4],points[8])/palm,amount:kind==='open'?1:['fist','pinch'].includes(kind)?0:amount}
}
export function gestureControl(){
 let scale=1,drag=null
 const states=[null,null]

 function control(hands,unit,width){
   control.status='手势模式'
   for(let i=0;i<2;i++)if(!hands[i])states[i]=null
   if(drag){
     const g=hands[drag.i]
     if(!g||['open','fist','pinch'].includes(g.kind)){
       drag=null
       states.fill(null)
       control.status='已释放'
     }else{
       const dx=g.x-drag.x
       if(Math.abs(dx)>unit*.003){
         control.pan=Math.max(-width*.45,Math.min(width*.45,control.pan+dx))
         drag.x=g.x
       }
       control.status='抓取 · 张开松手'
     }
     return scale
   }
   const changes=[]
   for(const [i,g] of hands.entries()){
     if(!g)continue
     const {kind,x,amount}=g
     const closed=kind==='fist'||kind==='pinch'
     const s=states[i]??={mode:'idle'}
     let step=0
     if(s.mode==='open'){
       if(kind==='half'){
         s.start??=x
         if(Math.abs(x-s.start)>unit*.025){
           drag={i,x:s.start}
           return control(hands,unit,width)
         }
         control.status='半握 · 横移抓取'
       }else s.start=null
       // Reserve the middle of the stroke for grabbing.
       if(closed||amount<.25 && kind!=='half'){
         const next=amount/.25
         step=next-s.edge
         s.edge=next
         s.mode='closing'
       }
     }else if(s.mode==='closing'){
       const next=Math.min(1,amount/.25)
       step=next-s.edge
       s.edge=next
       if(next===1)s.mode='open'
     }else if(s.mode==='closed'){
       if(Math.abs(amount-s.edge)>.045||kind==='open'||closed){
         step=amount-s.edge
         s.edge=amount
       }
     }
     if(closed){s.mode='closed';s.edge=0;s.start=null}
     if(kind==='open'){s.mode='open';s.edge=1;s.start=null}
     if(i===1 ? step>0 : step<0)changes.push(step)
     else if(closed)control.status=kind==='pinch'?'五指捏拢':'握拳'
   }
   if(changes.length){
     const delta=changes.reduce((a,b)=>a+b,0)/changes.length
     scale=Math.max(.4,Math.min(3,scale*Math.exp(.38*delta)))
     control.status=delta>0?'右手张开 · 放大':delta<0?'左手合拢 · 缩小':'保持'
   }
   return scale
 }
 control.pan=0
 return control
}


