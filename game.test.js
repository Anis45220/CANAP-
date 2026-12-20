import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
process.env.PORT='0'
const {server,roles}=await import('./server.js')
await new Promise(resolve=>server.listening?resolve():server.once('listening',resolve))
const url='http://127.0.0.1:'+server.address().port+'/api'
async function call(data){
 return (await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})).json()
}
test('CANAP',async t=>{
 t.after(()=>server.close())
 new Function(readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0])
 for(let i=0;i<500;i++){
 const a=roles(i%2?10:5,0)
 assert.notEqual(a[0],0)
 assert(a.every((v,k)=>v!==a[k-1]))
 const counts=[0,1,2,3].map(x=>a.filter(v=>v===x).length)
 assert.equal(Math.max(...counts)-Math.min(...counts),1)
 }
 assert((await call({op:'join',code:'000000',name:'A'})).error)
 const p=[await call({op:'create',name:'A'})],code=p[0].code
 for(const name of ['B','C','D'])p.push(await call({op:'join',code,name}))
 assert((await call({op:'join',code,name:'E'})).error)
 const go=(i,op,extra={})=>call({op,code,token:p[i].token,step:p[i].step,...extra})
 async function sync(){const states=await Promise.all(p.map((_,i)=>go(i,'sync')));p.splice(0,4,...states);assert(p.every(v=>v.stage===p[0].stage&&!v.error))}
 assert((await go(1,'start')).error)
 for(const mode of [0,1]){
 await go(0,'start',{mode,n:5})
 for(let k=0;k<5;k++){
 await sync()
 const j=p.findIndex(v=>p.filter(w=>w.card===v.card).length===1)
 assert(j>=0);assert(p.every(v=>!v.plan&&!v.pair&&!v.votes&&!v.result))
 const word=p[(j+1)%4].card
 await Promise.all(p.map((_,i)=>go(i,'ready')))
 for(let i=0;i<4;i++){await sync();assert.equal(p[0].stage,'talk');await go(p[0].current,'done')}
 await sync()
 for(let i=0;i<4;i++){
 const v=await go(i,'vote',{target:k===0||i===j?(i+1)%4:j})
 assert(!v.error)
 if(i===0){assert(!v.votes);assert((await go(i,'vote',{target:1})).error)}
 }
 await sync()
 if(mode&&k){assert(p[j].mine);await go(j,'guess',{word:k===1?word:'faux'});await sync()}
 assert.equal(p[0].stage,'result')
 assert.equal(p[0].result.win,k===0||mode===1&&k===1)
 await go(0,k===4?'reset':'next')
 }
 await sync()
 }
 await go(0,'leave')
 assert((await go(1,'sync')).host)
})

import vm from 'node:vm'
test('Démo solo et affichage des écrans',()=>{
 const js=readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]
 const env=vm.createContext({app:{querySelector:()=>({insertAdjacentHTML(){}})},hero:{innerHTML:''},document:{addEventListener(){},getElementById(){}},location:{search:''},URLSearchParams,setInterval(){}})
 vm.runInContext(js,env)
 for(const a of ['demo','show','ready','done','v2'])vm.runInContext("app.onclick({target:{closest:()=>({dataset:{a:'"+a+"'}})}})",env)
 assert(env.app.innerHTML.includes('Intrus démasqué'))
 vm.runInContext("demo=false;s.host=true;s.stage='lobby';render()",env)
 assert(env.app.innerHTML.includes('Lancer la partie')||env.app.innerHTML.includes('En attente'))
})
