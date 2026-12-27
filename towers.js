// The two spires are a single cutout from the site's current illustration.
// Their common reference plane also carries the HTML buttons and settled snow.
const F=1500, left=648, tileW=680, tileH=2048
const makeCanvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
const mix=(a,b,t)=>a+(b-a)*t
const smooth=(a,b,t)=>{
  const v=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return v*v*(3-2*v)
}

export function mountTowers(scene){
  const castle=scene.querySelector('#tower-source'),foot=scene.querySelector('#tower-foot')
  let surface=scene.querySelector('#tower-surface'),draw,last,image
  // Keep both towers on a single sheet, with the original gap between the spires.
  const silhouette = 'M 761 0 H 1280 V 820 L 1165 889 L 1180 2060 L 778 2060 L 765 826 L 682 785 L 687 552 L 749 462 Z'
  function paperAlpha(paper){
    // A low-resolution matte estimates the cool sky between the warm brush marks.
    // It affects coverage only. The pigment and print texture come from the original.
    const m=makeCanvas(tileW/4,tileH/4),g=m.getContext('2d')
    g.imageSmoothingQuality='high'
    g.drawImage(paper,0,0,m.width,m.height)
    const pixels=g.getImageData(0,0,m.width,m.height)
    const a=pixels.data
    for(let j=0;j<a.length;j+=4){
      const u=(j/4%m.width)*4+left+2,v=Math.floor(j/4/m.width)*4+2
      // Compare with the sky on this scan line, including the ochre horizon.
      const edge=j-j%(4*m.width)
      const blue=a[edge+2]
      const lum=.6*((a[j]-a[j+2])-(a[edge]-blue))+.4*(blue-a[j+2])
      // Retain the four painted openings, including the cool blue lower
      // window that the warm-pigment key would otherwise mistake for sky.
      const aperture=(v>716&&v<824&&u>878&&u<982) ||
        (u>910&&u<985&&v>276&&v<422) || (u>1156&&u<1184&&v>338&&v<448) ||
        (u>894&&u<969&&v>864&&v<960)
      a[j+3]=aperture?255:Math.round(255*smooth(5,32,lum))
    }
    g.putImageData(pixels,0,0)
    return m
  }
  function extractTowers() {
    const layer = makeCanvas(tileW,tileH)
    const c = layer.getContext('2d')
    c.translate(-left,0)
    c.filter = 'blur(3.5px)'
    c.fill(new Path2D(silhouette))
    c.filter = 'none'
    c.globalCompositeOperation = 'source-in'
    // Use one composite to keep the alpha of the whole silhouette.
    const paper = makeCanvas(tileW,tileH)
    const p = paper.getContext('2d')
    p.drawImage(castle,-left,0)
    for(let y=1080;y<tileH;y+=foot.naturalHeight)p.drawImage(foot,600-left,y)
    c.drawImage(paper,left,0)
    c.globalCompositeOperation='destination-in'
    c.drawImage(paperAlpha(paper),left,0,tileW,tileH)
    return layer
  }
  // Both towers share the arch's reference depth. Only the stairs and base have relief.
  function relief(u,v) {
    if(v<=552)return F
    const round = (x,r) => 1-Math.sqrt(1-Math.min(.98,Math.pow((u-x)/r,2)))
    const facade = 75*round(934,296)
    const lower = mix(facade,25+72*round(966,165),smooth(837,1005,v))
    const rise = Math.exp(-Math.pow((v-815+Math.pow(Math.max(u-958,0)/20,2))/46,2))
    const ledge = 30*smooth(962,1045,u)*rise
    return F + (lower-ledge)*smooth(552,638,v)
  }
  // Reproject the painted pixels from their reference view, using their assigned distance.
  // At the rest camera every vertex lands on its original image coordinate.
  function buildMesh() {
    const a = []
    const vertex = (u,v) => a.push(u,v,relief(u,v))
    for(let y=0;y<tileH;y+=8){
      if(y)vertex(left,y)
      for(let x=left;x<=left+tileW;x+=8){
        vertex(x,y)
        vertex(x,y+8)
      }
      if(y+8<tileH)vertex(left+tileW,y+8)
    }
    return new Float32Array(a)
  }
  function renderer(image) {
    const gl = surface.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true})
    if(!gl)return layered(image)
    try {
      const program = gl.createProgram()
      const compile = (type,source) => {
        const shader=gl.createShader(type)
        gl.shaderSource(shader,source)
        gl.compileShader(shader)
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
        gl.attachShader(program,shader)
      }
      compile(gl.VERTEX_SHADER,`
        attribute vec3 art;
        uniform vec3 camera;
        uniform vec2 aim, screen;
        varying vec2 uv;
        void main(){
          uv = (art.xy-vec2(${left}.,0.))/vec2(${tileW}.,${tileH}.);
          float z=art.z;
          float w=z-camera.z;
          vec2 displaced=(art.xy-vec2(960.,540.))*z-camera.xy*1500.;
          gl_Position=vec4((displaced-aim*w)*screen,0.,w);
        }`)
      compile(gl.FRAGMENT_SHADER,`
        precision mediump float;
        varying vec2 uv;
        uniform sampler2D pigment;
        void main(){ gl_FragColor=texture2D(pigment,uv); }`)
      gl.linkProgram(program)
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
      gl.useProgram(program)
      const uniform = name => gl.getUniformLocation(program,name)
      const camera=uniform('camera'), aim=uniform('aim'), screen=uniform('screen')
      const location=gl.getAttribLocation(program,'art')
      gl.enableVertexAttribArray(location)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
      const texture=gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D,texture)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
      const vertices=buildMesh()
      const buffer=gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
      gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
      gl.vertexAttribPointer(location,3,gl.FLOAT,false,0,0)
      const count=vertices.length/3
      scene.dataset.renderer='mesh'
      return c=>{
        gl.viewport(0,0,surface.width,surface.height)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.uniform3f(camera,c.x,c.y,c.z)
        gl.uniform2f(aim,c.a,c.b)
        gl.uniform2f(screen,c.fit*2/c.width,-c.fit*2/c.height)
        gl.drawArrays(gl.TRIANGLE_STRIP,0,count)
      }
    }catch(e){
      console.info('Using multiplane canvas',e.message)
      return layered(image)
    }
  }
  // Canvas fallback uses the same single sheet and arch position as WebGL.
  function layered(image){
    // A canvas cannot change context type after shader compilation fails.
    const plane=makeCanvas(1,1)
    plane.id=surface.id
    plane.setAttribute('aria-hidden','true')
    surface.replaceWith(plane)
    surface=plane
    const g=plane.getContext('2d')
    scene.dataset.renderer='planes'
    return c=>{
      const k=c.fit*c.mag
      g.setTransform(plane.width/c.width,0,0,plane.height/c.height,0,0)
      g.clearRect(0,0,c.width,c.height)
      g.drawImage(image,c.width/2+c.ox+(left-960)*k,c.height/2+c.oy-540*k,tileW*k,tileH*k)
    }
  }
  function paint(c){
    last=c
    if(!draw||!c)return
    const ratio=Math.min(devicePixelRatio,2)
    const w=Math.round(c.width*ratio),h=Math.round(c.height*ratio)
    if(surface.width!==w||surface.height!==h){
      surface.width=w
      surface.height=h
    }
    draw(c)
  }
  function ready(){
    // Either PNG may finish first. Don't bake an incomplete layer into the texture.
    if(draw||!castle.complete||!foot.complete||!castle.naturalWidth||!foot.naturalHeight)return
    // Direct file previews may deny pixel reads. The original image and
    // its registered click targets still move together in that case.
    if(location.protocol==='file:'&&!castle.src.startsWith('data:'))return
    image=extractTowers()
    draw=renderer(image)
    paint(last)
  }
  surface.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    delete scene.dataset.renderer
  })
  surface.addEventListener('webglcontextrestored',()=>{
    if(image){draw=renderer(image);paint(last)}
  })
  for(const asset of [castle,foot])asset.addEventListener('load',ready,{once:true})
  ready()
  return paint
}
