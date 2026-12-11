const $=id=>document.getElementById(id),messages=STORY.messages;
const visible=(id,on)=>$(id).style.display=on?'':'none';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const inRange=(t,a,b)=>t>=a&&t<b;
const icons=[['67632x32.png','我的电脑'],['rdp.png','网上邻居'],['30832x32.png','我的文档'],['36032x32.png','回收站'],['ie.png','Internet<br>Explorer'],['qq.png','腾讯QQ'],['haofang.png','浩方对战平台'],['thunder.svg','迅雷'],['kugou.svg','酷狗音乐'],['ttplayer.svg','千千静听'],['mir2.png','传奇'],['cs.png','CS 1.5'],['war3.png','魔兽争霸<br>III'],['ra2.png','红色警戒2']];
$('icons').innerHTML=icons.map(([src,label],i)=>`<div class="icon ${i===6?'long':''}" style="left:${8+(i%2)*119}px;top:${16+Math.floor(i/2)*91}px"><img src="assets/${src}"><span>${label}</span></div>`).join('');
let prevMarkup='';
const pointerKeys=[[0,819,561],[7,819,561],[10,690,382],[14,690,382],[16,699,612],[19,765,545],[20,890,621],[25,738,541],[28,890,621],[39,780,530],[42,945,77],[45,793,338],[51,948,78],[54,890,621],[58,890,621],[64,537,456],[65,537,456],[78,963,82],[84,1110,625],[91,766,535],[101,783,402],[106,812,402],[111,681,530],[117,890,621],[120,730,532],[126,890,621],[129,890,621],[132,828,397],[137,858,394],[140,450,402],[143.8,658,402],[148,770,540],[152,1116,638],[155.5,1168,638],[161,817,450],[163,817,450],[168,918,527],[173,786,540],[179,786,540]];
function pointerAt(t){let a=pointerKeys[0],b=a;for(let i=1;i<pointerKeys.length;i++){b=pointerKeys[i];if(t<b[0])break;a=b}let k=ease((t-a[0])/(b[0]-a[0]||1));return[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]}
function activeChannel(t){if(t>=170)return'next';if(inRange(t,92,106))return'admin';if(inRange(t,132,137))return'seat';return'friend'}
function renderConversation(t){
 const channel=activeChannel(t),end=t>=170;
 const titles={friend:'与 阿杰 聊天中',admin:'与 网管 聊天中',seat:'与 24号机 聊天中',next:'与 新顾客 聊天中'};
 $('chat-title').textContent=titles[channel];$('task-title').textContent=titles[channel];
 $('chat').classList.toggle('screen-unknown',channel==='seat');
 $('contact-name').textContent={friend:'阿杰（100326578）',admin:'网管（星河网吧）',seat:'24号机（局域网用户）',next:'新顾客（刚刚上线）'}[channel];
 const offline=inRange(t,145,170), spoof=t>=112&&t<145;
 $('contact-state').innerHTML=offline?'<span class="state off"></span> 离线':channel==='admin'?'<span class="state away"></span> 网吧管理员':channel==='seat'?'<span class="state off"></span> 身份未验证':'<span class="state"></span> 在线';
 $('contact-avatar').src=channel==='friend'?'assets/av_jie.png':channel==='next'?'assets/av_me.png':'assets/qq.png';
 $('contact-avatar').style.filter=offline?'grayscale(1)':'';
 $('friend-status').innerHTML=offline?'<span class="state off"></span>（离线）':'<span class="state"></span>（在线）';
 $('jie-friend').style.filter=offline?'grayscale(1)':'';$('friend-count').textContent=offline?'3':'4';
 let active=messages.filter(m=>t>=m.at&&((m.channel||'friend')===channel));
 // Keep incoming friend messages and local replies in their original chat.
 let markup=active.map(m=>`<div class="message${m.self?' self':''}${m.red?' red':''}${m.channel==='admin'?' admin':''}${m.file?' file':''}"><div class="message-header">${m.sender}<span class="time">${m.channel==='next'?'23:50:00':'23:'+String(47+Math.floor(m.at/60)).padStart(2,'0')+':'+String(Math.floor(m.at)%60).padStart(2,'0')}</span></div><div class="message-body">${m.text}</div></div>`).join('');
 if(offline&&channel==='friend')markup+='<div class="system-line">系统提示：阿杰已离线。</div>';
 if(markup!==prevMarkup){$('messages').innerHTML=markup;prevMarkup=markup}
 let scroll=Math.max(0,$('messages').scrollHeight-258);$('messages').style.transform=`translateY(${-scroll}px)`;
 const next=messages.find(m=>m.self&&t<m.at&&m.at-t<2.6);
 $('input-text').textContent=next?next.text.slice(0,Math.floor(clamp(1-(next.at-t)/2.6)*next.text.length)):end&&t<172?'别出去。'.slice(0,Math.floor(clamp((t-170)/1.7)*4)):'';
 $('input-caret').style.opacity=Math.floor(t*2)%2===0?'1':'0';
 $('typing-status').style.visibility=messages.some(m=>!m.self&&m.at-t>0&&m.at-t<1.5&&(m.channel||'friend')===channel)?'visible':'hidden';
 $('send').style.boxShadow=messages.some(m=>m.self&&Math.abs(t-(m.at-.15))<.13)?'inset 2px 2px 3px #7c8ba1':'';
 return{channel,visibleMessages:active.length,spoof};
}
window.renderFrame=function(t){
 t=clamp(t,0,180);window.currentTime=t;
 $('screen').style.transform=`scale(${Math.min(innerWidth/1280,innerHeight/720)})`;
 const coldOpen=drawColdOpen(t);
 const physical=renderPhysicalShot(t);
 $('screen').classList.toggle('physical-shot',physical!==null);
 const opened=t>=15,monitor=inRange(t,0,10)||inRange(t,43,52)||inRange(t,163,168);
 visible('chat',opened);$('chat').style.zIndex=t>=170?'57':'40';
 visible('monitor',monitor);$('monitor').classList.toggle('playback',t>=163);
 $('monitor-title').textContent=t<6?'星河网吧 - 店内监控':t<15?'局域网游戏 - 23号机':t>=163?'星河网吧 - 23:37 下机记录':'星河网吧 - 店内监控';
 $('monitor-mode').textContent=t<6?'通道 02 / 实时':t<15?'本地对战':t>=163?'历史回放':'通道 02 / 实时';
 $('monitor-foot').textContent=t>=163?'23号机：23:37:00 正常下机':t<15?'本地连接 / 画面正常':'本地连接 / 画面正常';
 $('monitor-count').textContent=t>=43?'当前就座：0人':t<6?'当前就座：10人':'等待下一局';
 if(monitor)drawMonitor(t,t>=163?'playback':inRange(t,6,15)?'game':'room');
 const rules=inRange(t,66,81)||inRange(t,139,142);
 visible('rules',rules);$('rules').classList.toggle('readback',t>=139);
 ['one','two','three'].forEach((r,i)=>$('rule-'+r).classList.toggle('active',inRange(t,68+i*4,72+i*4)||(t>=139&&i===1)));
 visible('billing',t>=81&&t<156||inRange(t,168,170));
 const count=t>=149?1:2;$('bill-count').textContent=count+' 人';$('seat24').textContent=t>=149?'已下机':'使用中';$('seat24').className=t>=149?'seat-off':'';$('bill-clock').textContent='23:'+String(47+Math.floor(t/60)).padStart(2,'0');$('billing').classList.toggle('alert',inRange(t,149,153));
 visible('confirm',inRange(t,102,106.5)||inRange(t,137,139)||inRange(t,142,145));
 $('confirm-person').style.background=inRange(t,104,106.5)?'#fff0c4':'';
 $('confirm-empty').style.boxShadow=inRange(t,143.7,144.1)?'inset 2px 2px #7f8ba0':'';
 visible('checkout',inRange(t,156,163));visible('seat-typing',false);
 $('seat-dots').textContent='.'.repeat(1+Math.floor(t*2)%3);
 const cap=STORY.captions.find(c=>inRange(t,c.at,c.until));visible('screen-caption',!!cap);$('caption-text').textContent=cap?cap.text:'';
 $('screen-caption').classList.toggle('over-picture',physical!==null);
 $('clock').textContent='23:'+String(47+Math.floor(t/60)).padStart(2,'0');
 $('chat-task').style.visibility=t>=15?'visible':'hidden';$('chat-task').className='task-button'+(opened?' active':'');
 const [x,y]=pointerAt(t);$('pointer').style.transform=`translate(${x}px,${y}px)`;
 const clicks=[15,19.9,27.9,53,57,65,81,143.9,155.6,163];const dt=clicks.map(at=>t-at).find(d=>d>=0&&d<.28);
 $('click-ring').style.opacity=dt===undefined?'0':String(1-dt/.28);$('click-ring').style.transform=`scale(${dt===undefined?1:1+dt*4})`;
 const darkness=t<35?0:t<81?.1:t<149?.22:.12;$('desktop').style.filter=`brightness(${1-darkness}) saturate(${1-darkness*.3})`;
 const glitch=inRange(t,43,43.08)||inRange(t,120,120.08)||inRange(t,145,145.1)||inRange(t,168.4,168.53);
 $('desktop').style.transform=glitch?`translateX(${Math.sin(t*200)*7}px)`:'none';$('scanlines').style.opacity=glitch?'.18':'.035';$('vignette').style.opacity=t<35?'.18':'.5';
 visible('blackout',t<1||inRange(t,168,170)||t>=174);$('blackout').style.opacity=t<1?String(1-ease(t)):'1';
 visible('closing',inRange(t,168,170));
 visible('final-notice',t>=175);$('final-notice').style.opacity=String(1-clamp((t-179)/1));
 visible('audio-credit',t>=175);$('audio-credit').style.opacity=String(1-clamp((t-179.5)/.5));
 if(t>=170){$('desktop').style.filter='brightness(.9)';$('clock').textContent='23:50';$('pointer').style.opacity='0'}else $('pointer').style.opacity=physical===null?'1':'0';
 return{time:t,...renderConversation(t),coldOpen,monitor,physicalImage:physical,monitorImage:monitor&&!(t>=6&&t<10)?(t<6?1:2):null,rules,count,phase:t<35?'escape':t<66?'empty':t<111?'rules':t<149?'impostor':t<170?'checkout':'loop'};
};
window.addEventListener('resize',()=>window.renderFrame(window.currentTime||0));
const url=new URL(location.href);window.sceneReady=Promise.all([document.fonts.ready,window.mediaReady]);if(url.searchParams.has('render')){window.sceneReady.then(()=>window.renderFrame(0))}else{window.sceneReady.then(()=>{let start=performance.now();function tick(now){window.renderFrame((now-start)/1000%180);requestAnimationFrame(tick)}requestAnimationFrame(tick)})}
