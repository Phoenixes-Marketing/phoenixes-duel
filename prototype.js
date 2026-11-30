/* Original procedural SFX, no external audio. */
(() => {
  'use strict';
  let ctx=null, enabled=true;
  try { enabled=localStorage.getItem('phoenixes-duel-prototype-sound')!=='off'; } catch {}
  const label=()=>document.querySelectorAll('[data-duel-sound]').forEach(b=>{b.textContent='音效：'+(enabled?'開啟':'關閉');b.setAttribute('aria-pressed',String(enabled));});
  function unlock(){if(!enabled)return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx ||= new A();if(ctx.state==='suspended')ctx.resume().catch(()=>{});}catch{}}
  window.addEventListener('pointerdown',unlock,{passive:true});
  window.addEventListener('keydown',unlock);
  function tone(t,f0,f1,d,vol,type='sine'){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+d+.015);}
  window.PhoenixesSFX={play(kind){if(!enabled||!ctx||ctx.state!=='running')return;try{const t=ctx.currentTime+.003;switch(kind){case 'start':tone(t,196,196,.35,.045,'triangle');tone(t+.07,294,294,.35,.035,'triangle');tone(t+.14,392,588,.42,.035);break;case 'draw':tone(t,740,420,.11,.027,'triangle');break;case 'show':tone(t,220,660,.22,.036,'triangle');tone(t+.07,440,880,.32,.024);break;case 'atk':tone(t,160,420,.17,.04,'triangle');tone(t+.12,420,96,.22,.032,'sine');break;case 'boom':case 'clash':tone(t,125,42,.27,.055,'triangle');break;case 'dmg':tone(t,105,46,.28,.05);break;case 'heal':tone(t,330,660,.18,.03);tone(t+.10,440,880,.24,.027);break;case 'link':tone(t,523,784,.16,.025);break;case 'res':tone(t,659,330,.18,.022);break;case 'turn':tone(t,392,523,.17,.023);break;}}catch{}}};
  document.querySelectorAll('[data-duel-sound]').forEach(b=>b.addEventListener('click',()=>{enabled=!enabled;try{localStorage.setItem('phoenixes-duel-prototype-sound',enabled?'on':'off');}catch{}label();if(enabled){unlock();window.PhoenixesSFX.play('link');}}));
  document.querySelectorAll('[data-duel-fullscreen]').forEach(b=>b.addEventListener('click',async()=>{try{if(document.fullscreenElement){await document.exitFullscreen();}else if(document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();}else{b.textContent='此裝置不支援全螢幕';}}catch{b.textContent='全螢幕暫不可用';}}));
  document.addEventListener('fullscreenchange',()=>document.querySelectorAll('[data-duel-fullscreen]').forEach(b=>b.textContent=document.fullscreenElement?'退出全螢幕':'全螢幕'));
  label();
})();
