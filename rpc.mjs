import {execFileSync} from 'node:child_process'
export function rpc(method,params=[]){
const res=JSON.parse(execFileSync('curl',['-sS','--max-time','35','https://rpc.xlayer.tech','-H','Content-Type: application/json','--data-binary',JSON.stringify({id:1,jsonrpc:'2.0',method,params})]).toString())
if(res.error) throw Error(JSON.stringify(res.error))
return res.result}
