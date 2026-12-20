import http from 'node:http'
import {randomInt,randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
const html=readFileSync(new URL('./index.html',import.meta.url))
const pairs='Plage/Piscine Chat/Chien Café/Thé Train/Métro Pizza/Burger Guitare/Piano Neige/Glace Vélo/Trottinette Forêt/Jungle Lune/Soleil Douche/Bain Bonbon/Chocolat Abeille/Guêpe Avion/Hélicoptère Crêpe/Gaufre Bateau/Sous-marin Oreiller/Coussin Miel/Confiture École/Collège Restaurant/Cantine Lunettes/Jumelles Chaussette/Chausson Bus/Tramway Pêche/Abricot Montagne/Colline Cinéma/Théâtre Lion/Tigre Pluie/Orage Souris/Hamster Boulangerie/Pâtisserie'.split(' ')
const rooms=new Map(), limits=new Map()
const ids=[0,1,2,3]
function shuffle(list){
 const a=list.slice()
 for(let i=a.length-1;i;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
export function roles(n,last){
 const a=[]
 while(a.length<n){
  let group
  do group=shuffle(ids);while(group[0]===(a.at(-1)??last))
  a.push(...group)
 }
 return a.slice(0,n)
}
function check(ok,msg='Action indisponible'){if(!ok)throw Error(msg)}
const clean=x=>String(x??'').trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const active=p=>Date.now()-p.seen<15000
function phase(r,name){r.stage=name;r.step++}
function round(r){
 r.num++; r.turn=0;r.votes={};r.ready=[];r.result=null
 r.pair=shuffle(r.deck.pop().split('/'))
 r.special=r.plan[r.num-1]
 r.first=(r.first+1)%4
 phase(r,'card')
}
function finish(r,guess=''){
 const win=!r.caught||!!guess&&clean(guess)===clean(r.pair[0])
 const gains=ids.map(i=>i===r.special?(win?3:0):(!win?2:0))
 ids.forEach(i=>r.players[i].score+=gains[i])
 r.result={win,special:r.special,pair:r.mode? [r.pair[0]]:r.pair,votes:r.votes,gains,guess}
 phase(r,'result')
}
function act(b){
 let {op,code,token}=b,r=rooms.get(code)
 if(op==='create'){
  check(rooms.size<3000,'Réessaie plus tard')
  do code=String(randomInt(100000,1000000));while(rooms.has(code))
  r={code,stage:'lobby',step:0,players:[],mode:0,n:5,first:randomInt(4),host:0}
 }
 check(r,'Code inconnu ou salon expiré')
 if(op==='join'||op==='create'){
  const name=String(b.name??'').trim()
  check(name&&name.length<=18,'Prénom requis (18 caractères max.)')
  check(r.players.length<4&&r.stage==='lobby','Salon complet ou partie en cours')
  check(!r.players.some(p=>clean(p.name)===clean(name)),'Prénom déjà pris')
  token=randomUUID()
  r.players.push({token,name,score:0,seen:Date.now()})
  rooms.set(code,r)
 }
 const me=r.players.findIndex(p=>p.token===token)
 check(me>=0,'Session expirée')
 const ps=r.players
 r.last=ps[me].seen=Date.now()
 if(r.last-ps[r.host].seen>30000)r.host=ps.findIndex(active)
 const host=me===r.host
 const current=()=> (r.first+r.turn)%4
 if(!['create','join','sync'].includes(op)){
  check(r.step===b.step,'Le jeu a avancé')
  if(op==='leave'){
   if(r.stage!=='lobby'){phase(r,'lobby');r.result=null}
   ps.splice(me,1)
   if(!ps.length)rooms.delete(code)
   else if(me===r.host)r.host=0
   else if(me<r.host)r.host--
   return {}
  }
  if(op==='reset'){
   check(host);phase(r,'lobby');r.result=null
   r.players=ps.filter(active);r.host=r.players.indexOf(ps[me])
  }else if(op==='start'){
   check(host&&r.stage==='lobby'&&ps.length===4&&ps.every(active),'Il faut quatre joueurs connectés')
   r.mode=b.mode===1?1:0;r.n=b.n===10?10:5
   r.plan=roles(r.n,r.special);r.deck=shuffle(pairs);r.num=0
   ps.forEach(p=>p.score=0);round(r)
  }else if(op==='ready'){
   check(r.stage==='card'&&!r.ready.includes(me));r.ready.push(me)
   if(r.ready.length===4)phase(r,'talk')
  }else if(op==='done'){
   check(r.stage==='talk'&&current()===me)
   phase(r,++r.turn===4?'vote':'talk')
  }else if(op==='vote'){
   check(r.stage==='vote'&&ids.includes(b.target)&&b.target!==me&&!(me in r.votes))
   r.votes[me]=b.target
   const votes=Object.values(r.votes)
   if(votes.length===4){
    const counts=ids.map(i=>votes.filter(v=>v===i).length)
    r.caught=counts[r.special]>Math.max(...counts.filter((_,i)=>i!==r.special))
    if(r.mode&&r.caught)phase(r,'guess')
    else finish(r)
   }
  }else if(op==='guess'){
   check(r.stage==='guess'&&me===r.special&&typeof b.word==='string'&&b.word.trim()&&b.word.length<=40)
   finish(r,b.word.trim())
  }else if(op==='next'){
   check(host&&r.stage==='result'&&r.num<r.n);round(r)
  }else check(false)
 }
 const {stage,step,mode,n,num,turn,result}=r
 return {code,token,me,host,stage,step,mode,n,num,turn,result,
 players:r.players.map((p,i)=>({name:p.name,score:p.score,online:active(p),owner:i===r.host})),
 current:stage==='talk'?current():undefined,
 card:['card','talk'].includes(stage)?(me===r.special?(mode?null:r.pair[1]):r.pair[0]):undefined,
 mine:stage==='guess'?me===r.special:stage==='card'?r.ready.includes(me):me in (r.votes||{}),
 count:stage==='card'?r.ready.length:Object.keys(r.votes||{}).length}
}
setInterval(()=>{
 limits.clear()
 for(const [k,r] of rooms)if(Date.now()-r.last>7200000)rooms.delete(k)
},60000).unref()
const port=Number(process.env.PORT||3000)
export const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Access-Control-Allow-Origin',process.env.ORIGIN||'*')
 res.setHeader('Access-Control-Allow-Headers','Content-Type')
 if(req.method==='OPTIONS')return res.end()
 if(req.method==='GET'){
  res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html)
 }
 res.setHeader('Content-Type','application/json')
 try{
  check(req.url==='/api'&&req.method==='POST'&&req.headers['content-type']==='application/json')
  let raw=''
  for await(const part of req){raw+=part;check(raw.length<1500)}
  const data=JSON.parse(raw)
  if(['join','create'].includes(data.op)){
   const ip=req.socket.remoteAddress
   limits.set(ip,(limits.get(ip)||0)+1);check(limits.get(ip)<=100,'Patiente une minute')
  }
  res.end(JSON.stringify(act(data)))
 }catch(e){res.statusCode=400;res.end(JSON.stringify({error:e.message}))}
}).listen(port,'0.0.0.0',()=>{
 try{for(const a of Object.values(networkInterfaces()).flat())if(a.family==='IPv4')console.log('CANAP → http://'+a.address+':'+port)}catch{console.log("Port",port)}
})
