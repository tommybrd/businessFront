// The separate thread itself (see crunch.js).
import {serve} from './crunch.js';
const on=serve(m=>postMessage(m));let q=Promise.resolve();
onmessage=e=>{q=q.then(()=>on(e.data));};
setInterval(()=>postMessage({beat:true}),1000);
