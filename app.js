const $ = id => document.getElementById(id);
const canvas = $('editorCanvas'), ctx = canvas.getContext('2d');
let photos = [], current = 0, filter = 'none', zoom = 1, drawing = false, isDrawing = false;
let overlays = [], strokes = [], musicUrl = null, musicFile = null, renderScale = 1;
const filters = {
  none: 'none', warm: 'sepia(.22) saturate(1.25) contrast(1.04)',
  mono: 'grayscale(1) contrast(1.08)', vintage: 'sepia(.48) contrast(.92) saturate(.8)',
  cool: 'hue-rotate(15deg) saturate(.85) brightness(1.05)', vivid: 'saturate(1.65) contrast(1.12)'
};
const adjustmentIds = ['brightness','contrast','saturation','blur'];
const defaultAdjust = {brightness:100,contrast:100,saturation:100,blur:0};
function currentPhoto(){ return photos[current]; }
function toast(msg){ const el=$('toast'); el.textContent=msg; el.classList.add('show'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),2600); }
function loadFiles(fileList){
  const files=[...fileList].filter(f=>f.type.startsWith('image/'));
  if(!files.length){toast('Please choose image files.');return;}
  files.forEach(file=>{
    const url=URL.createObjectURL(file), img=new Image();
    img.onload=()=>{photos.push({file,url,img,name:file.name}); if(photos.length===1){current=0;showEditor();} renderThumbs();};
    img.src=url;
  });
  $('photoInput').value=''; $('emptyInput').value='';
}
$('photoInput').addEventListener('change',e=>loadFiles(e.target.files));
$('emptyInput').addEventListener('change',e=>loadFiles(e.target.files));
function showEditor(){
  $('emptyState').style.display='none';canvas.style.display='block';
  overlays=[];strokes=[];filter='none';resetAdjustments();render();
}
function renderThumbs(){
  $('photoCount').textContent=`${photos.length} photo${photos.length===1?'':'s'}`;
  $('thumbs').innerHTML='';
  photos.forEach((p,i)=>{const b=document.createElement('button');b.className='thumb'+(i===current?' active':'');b.innerHTML=`<img src="${p.url}" alt="">`;b.title=p.name;b.onclick=()=>{current=i;overlays=[];strokes=[];filter='none';resetAdjustments();render();renderThumbs();};$('thumbs').appendChild(b);});
}
function cssFilter(){
  const b=+$('brightness').value,c=+$('contrast').value,s=+$('saturation').value,bl=+$('blur').value;
  return `${filters[filter]} brightness(${b}%) contrast(${c}%) saturate(${s}%) blur(${bl}px)`;
}
function render(){
  const p=currentPhoto();if(!p)return;
  const maxW=1400,maxH=1000,ratio=Math.min(maxW/p.img.width,maxH/p.img.height,1);
  canvas.width=Math.round(p.img.width*ratio);canvas.height=Math.round(p.img.height*ratio);renderScale=ratio;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.save();ctx.filter=cssFilter();ctx.drawImage(p.img,0,0,canvas.width,canvas.height);ctx.restore();
  strokes.forEach(s=>{ctx.save();ctx.strokeStyle=s.color;ctx.lineWidth=s.size*renderScale;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();s.points.forEach((pt,i)=>{const x=pt.x*canvas.width,y=pt.y*canvas.height;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();ctx.restore();});
  overlays.forEach(o=>{ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${o.size*renderScale}px sans-serif`;ctx.fillStyle=o.color;ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=4*renderScale;ctx.fillText(o.text,o.x*canvas.width,o.y*canvas.height);ctx.restore();});
  canvas.style.transform=`scale(${zoom})`;
}
function resetAdjustments(){adjustmentIds.forEach(id=>{$(id).value=defaultAdjust[id];updateOutput(id);});}
function updateOutput(id){const val=$(id).value;$(id+'Out').textContent=id==='blur'?`${val}px`:`${val}%`;}
adjustmentIds.forEach(id=>$(id).addEventListener('input',()=>{updateOutput(id);render();}));
document.querySelectorAll('.filter-option').forEach(btn=>btn.addEventListener('click',()=>setFilter(btn.dataset.filter)));
document.querySelectorAll('.preset').forEach(btn=>btn.addEventListener('click',()=>{setFilter(btn.dataset.filter);document.querySelector('[data-panel="adjust"]').click();}));
function setFilter(f){filter=f;document.querySelectorAll('.filter-option').forEach(b=>b.classList.toggle('selected',b.dataset.filter===f));render();}
$('resetAdjust').onclick=()=>{resetAdjustments();setFilter('none');};
$('resetBtn').onclick=()=>{if(!currentPhoto()){toast('Choose a photo first.');return;}overlays=[];strokes=[];resetAdjustments();setFilter('none');render();toast('Edits reset.');};
document.querySelectorAll('.tool-tab').forEach(btn=>btn.onclick=()=>{document.querySelectorAll('.tool-tab').forEach(b=>b.classList.remove('active'));document.querySelectorAll('.tool-panel').forEach(p=>p.classList.remove('active'));btn.classList.add('active');$('panel-'+btn.dataset.panel).classList.add('active');});
$('addTextBtn').onclick=()=>{if(!currentPhoto())return toast('Choose a photo first.');const text=$('overlayText').value.trim();if(!text)return toast('Enter some text first.');overlays.push({text,color:$('textColor').value,size:+$('textSize').value,x:.5,y:.82});render();$('overlayText').value='';toast('Text added to photo.');};
$('emojiGrid').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(!currentPhoto())return toast('Choose a photo first.');overlays.push({text:b.textContent,color:'#fff',size:68,x:.5,y:.5});render();});
$('drawToggle').onclick=()=>{drawing=!drawing;$('drawToggle').textContent=drawing?'✓ Drawing enabled':'✎ Enable drawing';canvas.style.cursor=drawing?'crosshair':'default';};
function pointerPos(e){const r=canvas.getBoundingClientRect();return{x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};}
canvas.addEventListener('pointerdown',e=>{if(!drawing)return;isDrawing=true;canvas.setPointerCapture(e.pointerId);strokes.push({color:$('brushColor').value,size:+$('brushSize').value,points:[pointerPos(e)]});render();});
canvas.addEventListener('pointermove',e=>{if(!isDrawing)return;strokes[strokes.length-1].points.push(pointerPos(e));render();});
canvas.addEventListener('pointerup',()=>isDrawing=false);canvas.addEventListener('pointercancel',()=>isDrawing=false);
$('clearDrawing').onclick=()=>{strokes=[];render();};
function exportCanvas(){if(!currentPhoto()){toast('Choose a photo first.');return null;}const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;out.getContext('2d').drawImage(canvas,0,0);return out;}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function saveImage(){const out=exportCanvas();if(!out)return;out.toBlob(blob=>downloadBlob(blob,'photo-studio-edit.png'),'image/png');toast('Your edited photo is downloading.');}
$('saveBtn').onclick=saveImage;$('topSaveBtn').onclick=saveImage;
$('zoomIn').onclick=()=>{zoom=Math.min(1.5,zoom+.1);$('zoomValue').textContent=Math.round(zoom*100)+'%';render();};
$('zoomOut').onclick=()=>{zoom=Math.max(.5,zoom-.1);$('zoomValue').textContent=Math.round(zoom*100)+'%';render();};
$('fitBtn').onclick=()=>{zoom=1;$('zoomValue').textContent='100%';render();};
$('musicInput').onchange=e=>{musicFile=e.target.files[0];if(!musicFile)return;musicUrl=URL.createObjectURL(musicFile);$('musicAudio').src=musicUrl;$('musicName').textContent=musicFile.name;toast('Music added for your slideshow.');};
$('musicVolume').oninput=e=>{$('volumeOut').textContent=e.target.value+'%';$('musicAudio').volume=e.target.value/100;};
$('duration').oninput=e=>$('durationOut').textContent=e.target.value+'s';
async function makeVideo(){
  if(!photos.length)return toast('Add at least one photo first.');
  if(!canvas.captureStream||!window.MediaRecorder)return toast('Video export is not supported in this browser. Try the latest Chrome or Edge.');
  const status=$('videoStatus'),btn=$('makeVideoBtn');btn.disabled=true;btn.textContent='Creating…';status.textContent='Preparing slideshow…';
  const w=1280,h=720,vc=document.createElement('canvas');vc.width=w;vc.height=h;const vctx=vc.getContext('2d');
  const stream=vc.captureStream(30);let audioCtx=null,source=null,dest=null;
  try{
    if(musicUrl && window.AudioContext){audioCtx=new AudioContext();await audioCtx.resume();source=audioCtx.createMediaElementSource($('musicAudio'));dest=audioCtx.createMediaStreamDestination();source.connect(dest);source.connect(audioCtx.destination);dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));$('musicAudio').currentTime=0;$('musicAudio').volume=+$('musicVolume').value/100;await $('musicAudio').play().catch(()=>{});}
    const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'';
    const recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined),chunks=[];
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    const stopped=new Promise(resolve=>recorder.onstop=resolve);recorder.start(250);
    const duration=+$('duration').value*1000;
    for(let i=0;i<photos.length;i++){
      const img=photos[i].img;vctx.fillStyle='#111';vctx.fillRect(0,0,w,h);
      const scale=Math.min(w/img.width,h/img.height),dw=img.width*scale,dh=img.height*scale;
      vctx.drawImage(img,(w-dw)/2,(h-dh)/2,dw,dh);
      status.textContent=`Rendering photo ${i+1} of ${photos.length}…`;
      await new Promise(r=>setTimeout(r,duration));
    }
    recorder.stop();await stopped; $('musicAudio').pause();stream.getTracks().forEach(t=>t.stop());if(audioCtx)await audioCtx.close();
    const blob=new Blob(chunks,{type:'video/webm'});downloadBlob(blob,'photo-studio-slideshow.webm');status.textContent='Video ready — download started!';toast('Slideshow video created.');
  }catch(err){console.error(err);status.textContent='Could not create video. Try again in Chrome or Edge.';toast('Video export failed.');}
  finally{btn.disabled=false;btn.textContent='▶ Create video';}
}
$('makeVideoBtn').onclick=makeVideo;
$('postBtn').onclick=async()=>{const out=exportCanvas();if(!out)return;out.toBlob(async blob=>{const file=new File([blob],'photo-studio-edit.png',{type:'image/png'});if(navigator.share&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:'My Photo Studio creation'});}catch(e){if(e.name!=='AbortError')toast('Sharing was not available.');}}else{saveImage();toast('Saved locally. You can now upload it to your social platform.');}},'image/png');};
$('musicAudio').volume=.7;
