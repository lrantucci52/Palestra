// D1 (database di Cloudflare) finto per i test, sopra SQLite di node (node:sqlite): stessa forma usata dal server
// (prepare/bind/first/all/run, batch in un'unica transazione). Uso: const DB=require('./d1_finto')();
module.exports=function(){
  const {DatabaseSync}=require('node:sqlite');
  const db=new DatabaseSync(':memory:');
  const conta={letture:0,scritture:0,richieste:0};
  const stmt=(sql,args)=>({
    bind:(...a)=>stmt(sql,a),
    _run(){const p=db.prepare(sql);conta.richieste++;
      if(/^\s*(SELECT)/i.test(sql)){const rows=p.all(...(args||[]));conta.letture+=rows.length;return {results:rows,meta:{changes:0}};}
      if(/\bRETURNING\b/i.test(sql)){const rows=p.all(...(args||[]));conta.scritture+=rows.length;return {results:rows,meta:{changes:rows.length}};}
      const r=p.run(...(args||[]));conta.scritture+=Number(r.changes)||0;return {results:[],meta:{changes:Number(r.changes)||0}};},
    first:async function(){const r=this._run();return r.results[0]||null;},
    all:async function(){return this._run();},
    run:async function(){return this._run();}
  });
  return {
    prepare:sql=>stmt(sql,[]),
    batch:async list=>{db.exec('BEGIN');try{const out=list.map(s=>s._run());db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}},
    _db:db,_conta:conta
  };
};
