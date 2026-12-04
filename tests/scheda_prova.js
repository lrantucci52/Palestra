// Dati di prova per i test: la vecchia scheda d'esempio (tre giorni da cinque esercizi).
// L'app alla prima apertura non mette piu' nulla (la scheda la crea l'utente): i test che partono "da zero" ma
// hanno bisogno di giorni ed esercizi usano questa. Uso: await require('./scheda_prova').semina(pg) prima di pg.goto.
const SCHEDA=[
  {id:'g1',nome:'Giorno A — Push',colore:'#f97316',esercizi:[
    {id:'e1',nome:'Panca Piana',serie:4,rep:'8-10',note:''},{id:'e2',nome:'Panca Inclinata',serie:3,rep:'10-12',note:''},
    {id:'e3',nome:'Lento Avanti',serie:4,rep:'8-10',note:''},{id:'e4',nome:'Alzate Laterali',serie:3,rep:'12-15',note:''},
    {id:'e5',nome:'Push Down Tricipiti',serie:3,rep:'12-15',note:''}]},
  {id:'g2',nome:'Giorno B — Pull',colore:'#8b5cf6',esercizi:[
    {id:'e6',nome:'Lat Machine',serie:4,rep:'8-10',note:'Presa larga'},{id:'e7',nome:'Rematore Bilanciere',serie:4,rep:'8-10',note:''},
    {id:'e8',nome:'Pulley Basso',serie:3,rep:'10-12',note:''},{id:'e9',nome:'Curl Bilanciere',serie:4,rep:'8-10',note:''},
    {id:'e10',nome:'Curl Manubri',serie:3,rep:'10-12',note:''}]},
  {id:'g3',nome:'Giorno C — Legs',colore:'#10b981',esercizi:[
    {id:'e11',nome:'Squat',serie:4,rep:'8-10',note:''},{id:'e12',nome:'Leg Press',serie:4,rep:'10-12',note:''},
    {id:'e13',nome:'Leg Curl',serie:3,rep:'12-15',note:''},{id:'e14',nome:'Leg Extension',serie:3,rep:'12-15',note:''},
    {id:'e15',nome:'Calf Raises',serie:4,rep:'15-20',note:''}]}];
module.exports={SCHEDA,
  // solo se non c'e' ancora una scheda (prima apertura, o il test ha scritto solo le impostazioni): i dati gia'
  // presenti restano, cosi' i test che "riaprono" l'app trovano i loro dati
  semina:pg=>pg.addInitScript(s=>{var d={};try{d=JSON.parse(localStorage.getItem('gymboard-v1')||'{}')||{};}catch(e){}
    if(d.programmi&&d.programmi.length||d.scheda&&d.scheda.length)return;d.scheda=s;localStorage.setItem('gymboard-v1',JSON.stringify(d));},SCHEDA)};
