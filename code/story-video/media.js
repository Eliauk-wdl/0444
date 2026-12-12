// The six user-supplied photographs, matched to the approved numbered shot list.
// Frame evaluation stays deterministic: no wall clock, CSS animation or random drift.
const STILL_FILES = [
 '01-cafe-occupied.png', '02-cafe-empty.png', '03-street-running.png',
 '04-street-empty.png', '05-seat24-empty.png', '06-door-closed.png'
];
const STILLS = STILL_FILES.map(file => {
 const img = new Image(); img.src = 'assets/stills/' + file; return img;
});
window.mediaReady = Promise.all(STILLS.map(img => img.decode()));
window.drawColdOpen=function(t){
 const layer=document.getElementById('cold-open'),on=t<3;
 layer.style.display=on?'block':'none';if(!on)return null;
 const ctx=document.getElementById('cold-open-canvas').getContext('2d');
 const close=t>=1.05;
 ctx.fillStyle='#020505';ctx.fillRect(0,0,2560,1440);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 // The same empty seat is shown twice, first as evidence, then closer.
 // Its record and the keyboard sound contradict one another without a monster cut.
 const zoom=close?1.22+(t-1.05)*.018:1.01+t*.014;
 fittedPhoto(ctx,STILLS[1],0,0,2560,1440,zoom,true,.82,.86);
 ctx.fillStyle='rgba(1,5,5,.18)';ctx.fillRect(0,0,2560,1440);
 ctx.fillStyle='rgba(0,0,0,.07)';for(let y=0;y<1440;y+=6)ctx.fillRect(0,y,2560,1);
 const line=document.getElementById('hook-line');
 line.textContent=close?'那现在，谁在打字？':'23号机，已下机。';
 line.style.color=close?'#fff9ec':'#e8b8a6';
 // One cut with a short signal tear, then 100ms of silence and black before 2005.
 if(t>=1.033&&t<1.10){ctx.fillStyle='rgba(160,192,181,.32)';ctx.fillRect(0,440,2560,9)}
 const black=t>=2.9;layer.style.background='#000';
 ctx.canvas.style.visibility=black?'hidden':'visible';
 line.style.visibility=black?'hidden':'visible';document.getElementById('hook-record').style.visibility=black?'hidden':'visible';
 return close?'empty-seat':'checkout-record';
};
const SHOT_CUES = [
 {image:3, at:10, until:15, zoom:1.012},
 {image:4, at:35, until:39.4, zoom:1.012},
 {image:6, at:88.2, until:91.8, zoom:1.018},
 {image:5, at:130, until:133, zoom:1.02}
];

function fittedPhoto(ctx, img, x, y, width, height, zoom=1, cover=false, focusX=.5, focusY=.5) {
 const scale = (cover ? Math.max : Math.min)(width/img.naturalWidth, height/img.naturalHeight)*zoom;
 const w = img.naturalWidth*scale, h=img.naturalHeight*scale;
 const left=x+(width-w)*focusX, top=y+(height-h)*focusY;
 ctx.drawImage(img,left,top,w,h);
 return {left,top,scale};
}

// Map only luminous text onto the supplied CRT; keep the original reflections.
const crtText=document.createElement('canvas');crtText.width=480;crtText.height=360;
function projectCRT(ctx, transform, t) {
 const texture=crtText.getContext('2d');texture.clearRect(0,0,480,360);
 const text='我在。'.slice(0,Math.max(0,Math.min(3,Math.floor((t-130.5)*2))));
 texture.font='32px QQPixelChat';texture.fillStyle='rgba(181,229,220,.82)';
 texture.shadowColor='#78c7bc';texture.shadowBlur=3;texture.fillText(text,36,138);
 if(Math.floor(t*3)%2===0)texture.fillRect(38+text.length*33,149,20,3);
 const corners=[[918,294],[1142,272],[1100,574],[889,521]];
 const pts=corners.map(([x,y])=>[transform.left+x*transform.scale,transform.top+y*transform.scale]);
 function point(u,v){
  return [(1-v)*((1-u)*pts[0][0]+u*pts[1][0])+v*((1-u)*pts[3][0]+u*pts[2][0]),
          (1-v)*((1-u)*pts[0][1]+u*pts[1][1])+v*((1-u)*pts[3][1]+u*pts[2][1])];
 }
 function triangle(src,dst){
  const [[sx0,sy0],[sx1,sy1],[sx2,sy2]]=src;
  const [[dx0,dy0],[dx1,dy1],[dx2,dy2]]=dst;
  const den=sx0*(sy1-sy2)+sx1*(sy2-sy0)+sx2*(sy0-sy1);
  const coeff = values => [
   (values[0]*(sy1-sy2)+values[1]*(sy2-sy0)+values[2]*(sy0-sy1))/den,
   (values[0]*(sx2-sx1)+values[1]*(sx0-sx2)+values[2]*(sx1-sx0))/den,
   (values[0]*(sx1*sy2-sx2*sy1)+values[1]*(sx2*sy0-sx0*sy2)+values[2]*(sx0*sy1-sx1*sy0))/den];
  const [a,c,e]=coeff([dx0,dx1,dx2]),[b,d,f]=coeff([dy0,dy1,dy2]);
  ctx.save();ctx.beginPath();ctx.moveTo(dx0,dy0);ctx.lineTo(dx1,dy1);ctx.lineTo(dx2,dy2);ctx.closePath();ctx.clip();
  ctx.transform(a,b,c,d,e,f);ctx.drawImage(crtText,0,0);ctx.restore();
 }
 for(let y=0;y<6;y++)for(let x=0;x<8;x++){
  const u=x/8,v=y/6,u2=(x+1)/8,v2=(y+1)/6;
  triangle([[u*480,v*360],[u2*480,v*360],[u2*480,v2*360]],[point(u,v),point(u2,v),point(u2,v2)]);
  triangle([[u*480,v*360],[u2*480,v2*360],[u*480,v2*360]],[point(u,v),point(u2,v2),point(u,v2)]);
 }
}

window.renderPhysicalShot = function(t) {
 const cue=SHOT_CUES.find(c=>t>=c.at&&t<c.until);
 const layer=document.getElementById('shot-layer');layer.style.display=cue?'block':'none';
 if(!cue)return null;
 const canvas=document.getElementById('shot-canvas'),ctx=canvas.getContext('2d');
 const img=STILLS[cue.image-1];
 if(!img.complete||!img.naturalWidth)throw new Error('Still image not ready: '+cue.image);
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#030606';ctx.fillRect(0,0,canvas.width,canvas.height);
 // Street images are already 16:9. Keep the 4:3 seat and door images intact.
 const progress=(t-cue.at)/(cue.until-cue.at),zoom=1+(cue.zoom-1)*progress;
 ctx.save();ctx.beginPath();ctx.rect(0,0,canvas.width,canvas.height);ctx.clip();
 const placement=fittedPhoto(ctx,img,0,0,canvas.width,canvas.height,zoom,cue.image===3||cue.image===4);
 if(cue.image===5)projectCRT(ctx,placement,t);
 ctx.restore();
 // An almost imperceptible edge falloff; the supplied image retains its own light.
 const shade=ctx.createRadialGradient(1280,650,500,1280,650,1500);
 shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.20)');ctx.fillStyle=shade;ctx.fillRect(0,0,2560,1440);
 return cue.image;
};

window.drawPhotoMonitor=function(target,t,playback=false){
 const ctx=target.getContext('2d'),w=target.width,h=target.height;
 const img=STILLS[t<6?0:1];if(!img.complete||!img.naturalWidth)throw new Error('CCTV still not ready');
 ctx.fillStyle='#030909';ctx.fillRect(0,0,w,h);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 if(playback){
  // The replay finally includes the foreground chair. Earlier live framing omits it.
  const p=Math.min(1,Math.max(0,(t-163)/5)),zoom=1+p*.14;
  fittedPhoto(ctx,img,0,0,w,h,zoom,false,.68,.68);
 }else{
  const sourceHeight=img.naturalWidth*9/16;
  ctx.drawImage(img,0,0,img.naturalWidth,sourceHeight,0,0,w,h);
 }
 // Time and channel are code-native, readable even when the photograph is scaled.
 const s=w/640;ctx.save();ctx.scale(s,s);
 ctx.fillStyle='rgba(1,7,8,.76)';ctx.fillRect(0,0,640,28);ctx.fillRect(0,326,640,34);
 ctx.font='14px QQPixelUI, Tahoma';ctx.fillStyle='#d4ded9';
 ctx.fillText(playback?'CAM 02 / 历史回放':'CAM 02 / 星河网吧',14,20);
 ctx.fillStyle=playback?'#e2cf86':'#cbded7';
 ctx.fillText(playback?'2005-08-17 23:37:00':'2005-08-17 '+(t<6?'23:47:03':'23:47:45'),14,348);
 ctx.fillStyle=playback?'#d6b76b':'#c56454';ctx.beginPath();ctx.arc(618,14,3,0,Math.PI*2);ctx.fill();
 if(playback){
  ctx.strokeStyle='rgba(224,205,141,.8)';ctx.lineWidth=1;ctx.strokeRect(374,213,156,106);
  ctx.fillStyle='rgba(0,0,0,.8)';ctx.fillRect(374,193,111,20);ctx.fillStyle='#e2cf86';ctx.fillText('23号 / 无人',381,208);
 }
 ctx.fillStyle='rgba(0,0,0,.07)';for(let y=0;y<360;y+=3)ctx.fillRect(0,y,640,1);
 ctx.restore();
};
