import {documents,trips} from './data'
const words=(s:string):string[]=>s.toLowerCase().match(/[a-z]+/g)||[]
const vector=(s:string)=>[/return|send back/i,/deliver|shipping/i,/refund|bank/i].map(r=>+r.test(s))
export function retrieve(fail:boolean){
 const query=fail?'Do you repair watches?':'How many days to send back a delivery?'
 const chunks=documents.flatMap(([file,s])=>{const w=s.split(' ');return Array.from({length:Math.max(1,Math.ceil((w.length-2)/8))},(_,i)=>({id:file+'#'+(i+1),range:[i*8,Math.min(i*8+10,w.length)],text:w.slice(i*8,i*8+10).join(' ')}))})
 const avg=chunks.reduce((n,c)=>n+words(c.text).length,0)/chunks.length
 const q=vector(query)
 const scores=chunks.map(c=>{const t=words(c.text),v=vector(c.text);return {...c,v,semantic:v.reduce((n,x,i)=>n+x*q[i],0)/(Math.hypot(...v)*Math.hypot(...q)||1),bm25:words(query).reduce((n,w)=>{const f=t.filter(x=>x===w).length,df=chunks.filter(x=>words(x.text).includes(w)).length;return n+Math.log(1+(chunks.length-df+.5)/(df+.5))*f*2.2/(f+1.2*(.25+.75*t.length/avg))},0)}})
 const rank=(k:'semantic'|'bm25',s:typeof scores[number])=>s[k]?1/(61+scores.filter(x=>x[k]>s[k]).length):0
 return {query,chunks,ranked:scores.map(s=>({...s,fusion:rank('semantic',s)+rank('bm25',s)})).sort((a,b)=>b.fusion-a.fusion)}
}
export function predict(fail:boolean){
 const train=trips.slice(0,4),test=trips.slice(4),cut=(Math.max(...train.filter(t=>!t[1]).map(t=>t[0]))+Math.min(...train.filter(t=>t[1]).map(t=>t[0])))/2
 const score=(x:number)=>1/(1+Math.exp(cut-x)),load=fail?5.6:8
 return {train,test,cut,accuracy:test.filter(([x,y])=>+(score(x)>=.5)===y).length/test.length,load,score:score(load)}
}
