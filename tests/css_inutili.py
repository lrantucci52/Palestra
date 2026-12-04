# Toglie dai CSS i selettori che usano classi mai presenti nella pagina o nel codice.
# Lascia intatto tutto il resto (anche la formattazione); stampa cosa toglie.
import re,glob,sys
import os
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','')
code=''.join(open(f).read() for f in glob.glob(ROOT+'js/*.js'))+open(ROOT+'Palestra.html').read()
# classi composte nel codice (es. 'wg-'+id): ogni classe con quel prefisso conta come usata
PREFISSI=set(re.findall(r"(?<![\w-])([A-Za-z_][\w-]*-)'\s*\+",code))
def usata(c):
    if any(c.startswith(p) for p in PREFISSI):return True
    return re.search(r'(?<![\w-])'+re.escape(c)+r'(?![\w-])',code) is not None
def split_sel(sel):
    out=[];depth=0;cur=''
    for ch in sel:
        if ch in '([':depth+=1
        elif ch in ')]':depth-=1
        if ch==','and depth==0:out.append(cur);cur=''
        else:cur+=ch
    out.append(cur);return out
def morta(s):
    s2=re.sub(r'"[^"]*"|\'[^\']*\'','',s)   # niente classi dentro le stringhe (es. url)
    return any(not usata(c) for c in re.findall(r'\.([A-Za-z_][\w-]*)',s2))
tolti=[]
def processa(txt):
    i=0;out='';n=len(txt)
    while i<n:
        # commenti: copiati
        if txt.startswith('/*',i):
            j=txt.index('*/',i)+2;out+=txt[i:j];i=j;continue
        # trova la prossima graffa aperta o chiusa
        j=i;depth=0
        while j<n and txt[j] not in '{}':
            if txt.startswith('/*',j):break
            j+=1
        if j>=n or txt[j]=='}' or txt.startswith('/*',j):
            out+=txt[i:j];i=j
            if j<n and txt[j]=='}':out+='}';i+=1
            continue
        pre=txt[i:j];sel=pre.strip()
        # blocco: trova la graffa di chiusura corrispondente
        k=j+1;d=1
        while k<n and d>0:
            if txt.startswith('/*',k):k=txt.index('*/',k)+2;continue
            if txt[k]=='{':d+=1
            elif txt[k]=='}':d-=1
            k+=1
        body=txt[j+1:k-1]
        if sel.startswith('@'):
            if sel.startswith('@media') or sel.startswith('@supports'):
                nb=processa(body)
                if nb.strip()=='' and body.strip()!='':tolti.append('(blocco vuoto) '+sel);out+=pre[:len(pre)-len(pre.lstrip())] if False else ''
                else:out+=pre+'{'+nb+'}'
            else:out+=pre+'{'+body+'}'
            i=k;continue
        parts=split_sel(sel);keep=[p for p in parts if not morta(p)]
        if len(keep)==len(parts):out+=pre+'{'+body+'}'
        elif keep:
            lead=pre[:len(pre)-len(pre.lstrip())]
            tolti.append('in parte: '+' , '.join(p.strip() for p in parts if morta(p)))
            out+=lead+','.join(p.strip() for p in keep)+'{'+body+'}'
        else:
            tolti.append('regola: '+sel.replace('\n',' '))
            lead=pre[:len(pre)-len(pre.lstrip())]
            # toglie la regola e l'a capo che la segue
            if k<n and txt[k]=='\n':k+=1
            out+=lead.rstrip(' \t') if '\n' not in lead else lead[:lead.rfind('\n')+1]
        i=k
    return out
for f in sorted(glob.glob(ROOT+'css/*.css')):
    t=open(f).read();tolti.clear();nt=processa(t)
    if nt!=t:
        if '--scrivi' in sys.argv:open(f,'w').write(nt)
        print('==',f.split('/')[-1],len(t),'->',len(nt));[print('   ',x[:150]) for x in tolti]
