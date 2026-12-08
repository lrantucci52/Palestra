// Playwright per i test di GymBoard: come require('playwright'), ma ogni nuovo contesto (e ogni newPage) parte con la
// schermata delle novita' della v57 gia' vista ('gymboard-novita'), come un telefono che l'ha gia' chiusa: senza, a chi
// ha gia' dei dati coprirebbe l'app all'apertura. Solo t_novita la toglie per provarla.
const pw=require('playwright');
const vista=()=>{try{if(!localStorage.getItem('gymboard-novita'))localStorage.setItem('gymboard-novita','57');}catch(e){}};
for(const t of [pw.chromium,pw.webkit,pw.firefox]){
  if(!t||t._gbNovita)continue;t._gbNovita=true;
  const launch=t.launch.bind(t);
  t.launch=async(...a)=>{
    const b=await launch(...a),nc=b.newContext.bind(b);
    b.newContext=async(...x)=>{const c=await nc(...x);await c.addInitScript(vista);return c;};
    return b;
  };
}
module.exports=pw;
