// Lightweight entry: surface import/render failures and timeouts.
import {failStartup,setStartupDetail} from './startup-status.js?rev=0.4.4';
const status=document.getElementById('modelStatus');
window.addEventListener('error',event=>failStartup(event.error||event.message));
window.addEventListener('unhandledrejection',event=>failStartup(event.reason));
const started=performance.now();
const watch=setInterval(()=>{if(status.textContent==='Ready'||status.textContent.includes('failed'))clearInterval(watch);else if(performance.now()-started>90000){clearInterval(watch);failStartup('Loading timed out. Retry.');}},1000);
setStartupDetail('アプリを準備しています');
import('./main.js?release=0.4.4').catch(failStartup);
