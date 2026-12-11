const monitorCanvas=document.createElement('canvas');monitorCanvas.width=640;monitorCanvas.height=360;
const mc=monitorCanvas.getContext('2d');
const mono='16px Tahoma, QQPixelUI';
function drawRoom(t,empty=false,playback=false){
 const c=mc;c.clearRect(0,0,640,360);c.fillStyle='#19292a';c.fillRect(0,0,640,360);
 let g=c.createLinearGradient(0,0,0,360);g.addColorStop(0,'#122020');g.addColorStop(1,'#48574c');c.fillStyle=g;c.fillRect(0,0,640,360);
 c.fillStyle='#101d1c';c.fillRect(0,0,640,110);c.fillStyle='#627b62';c.fillRect(267,24,100,14);c.fillStyle='#001c0f';c.fillRect(480,25,83,83);c.strokeStyle='#658474';c.strokeRect(480,25,83,83);
 c.font='12px Tahoma, QQPixelUI';c.fillStyle='#aadba2';c.fillText('出口',505,18);c.fillText('星河网吧 / 走廊',17,23);
 c.strokeStyle='#627565';c.lineWidth=1;
 for(let i=0;i<8;i++){c.beginPath();c.moveTo(320+(i-4)*30,110);c.lineTo((i-2)*170,360);c.stroke()}
 for(let y=130;y<360;y+=42){c.beginPath();c.moveTo(0,y);c.lineTo(640,y);c.stroke()}
 // Two benches of CRT computers, each with a separate chair and cup.
 for(let row=0;row<2;row++)for(let col=0;col<5;col++){
  const x=20+col*121+row*12,y=115+row*113;
  c.fillStyle='#111a17';c.fillRect(x-2,y+43,105,10);c.fillRect(x+2,y+50,6,54);c.fillRect(x+89,y+50,6,54);
  c.fillStyle='#5e6860';c.fillRect(x+20,y,58,43);c.fillStyle='#152c2a';c.fillRect(x+25,y+5,48,31);
  c.fillStyle=empty?'#235d69':'#3d655e';c.fillRect(x+26,y+6,46,29);
  c.fillStyle='#73b2a0';for(let l=0;l<4;l++)c.fillRect(x+30,y+10+l*5,14+(col*7+l*11)%24,1);
  c.fillStyle='#626e64';c.fillRect(x+42,y+43,15,5);c.fillRect(x+24,y+50,52,6);
  c.fillStyle='#8c9484';c.fillRect(x+86,y+25,7,15);
  c.fillStyle='#202925';c.fillRect(x+26,y+65,53,35);c.fillStyle='#414b42';c.fillRect(x+30,y+69,45,25);
  c.fillStyle='#111a16';c.fillRect(x+31,y+100,4,10);c.fillRect(x+70,y+100,4,10);
  const seat=19+row*5+col;
  if(!empty){c.fillStyle=seat===23?'#1b2027':'#202a27';c.beginPath();c.ellipse(x+51,y+57,12,14,0,0,Math.PI*2);c.fill();c.fillRect(x+36,y+68,31,24);c.fillStyle='#54564b';c.fillRect(x+36,y+73,4,20)}
  if(empty&&seat===24&&t>=131&&t<145){c.fillStyle='#b4dfcf';c.fillRect(x+29,y+11,8+Math.floor((t-131)*4)%35,3)}
  c.font='12px Tahoma';c.fillStyle=seat===23?'#e8e6a4':'#b2c7b4';c.fillText(String(seat),x+4,y+71);
 }
 c.fillStyle='#08170fbb';c.fillRect(0,325,640,35);c.fillStyle='#b2dbbf';c.font=mono;c.fillText(playback?'回放 23:37:00':'CAM 02 / '+(empty?'23:47:45':'23:47:03'),14,347);
 c.fillStyle=playback?'#d8ce7d':'#cf5858';c.beginPath();c.arc(603,18,4,0,Math.PI*2);c.fill();
 c.fillStyle='#000';for(let y=0;y<360;y+=3){c.globalAlpha=.16;c.fillRect(0,y,640,1)}c.globalAlpha=1;
 for(let k=0;k<95;k++){let n=Math.sin(k*39.17+Math.floor(t*5)*.91)*43758.54;n-=Math.floor(n);c.fillStyle=`rgba(200,230,220,${n*.06})`;c.fillRect(n*640,(k*47+Math.floor(t*3)*11)%360,1+Math.floor(n*5),1)}
 return monitorCanvas;
}
function drawGame(t){
 const c=mc;c.fillStyle='#283437';c.fillRect(0,0,640,360);c.fillStyle='#9c916f';c.fillRect(0,75,640,200);c.fillStyle='#657c91';c.fillRect(0,0,640,75);c.fillStyle='#272926';c.fillRect(0,275,640,85);
 c.fillStyle='#c2b18a';c.beginPath();c.moveTo(0,30);c.lineTo(205,105);c.lineTo(205,285);c.lineTo(0,350);c.fill();c.fillStyle='#b9a77f';c.beginPath();c.moveTo(640,20);c.lineTo(429,105);c.lineTo(429,285);c.lineTo(640,355);c.fill();
 c.fillStyle='#34332b';c.fillRect(252,99,128,174);c.fillStyle='#827452';c.fillRect(270,120,90,150);c.strokeStyle='#d8cb9b';c.strokeRect(270,120,90,150);
 c.fillStyle='#3c423e';c.beginPath();c.moveTo(400,360);c.lineTo(435,220);c.lineTo(477,219);c.lineTo(500,360);c.fill();c.fillStyle='#1d2223';c.fillRect(434,177,29,83);c.fillStyle='#777a6e';c.fillRect(440,175,15,84);
 c.strokeStyle='#8ff56c';c.lineWidth=1;c.beginPath();c.moveTo(315,180);c.lineTo(325,180);c.moveTo(320,175);c.lineTo(320,185);c.stroke();
 c.font='14px Tahoma';c.fillStyle='#e6db7c';c.fillText('23 / local match',14,24);c.fillText('100 +     100',18,343);c.fillText('30 / 90',528,343);c.fillText('02:17',292,24);
 c.font='12px Tahoma, QQPixelUI';c.fillStyle='#9df38a';c.fillText('星河网吧局域网 / 等待队友...',17,303);
 return monitorCanvas;
}
window.drawMonitor=function(t,kind){const target=document.getElementById('monitor-canvas');if(kind!=='game')return drawPhotoMonitor(target,t,kind==='playback');const ctx=target.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(drawGame(t),0,0,target.width,target.height)};
