import fs from 'node:fs'
import {verify} from './journal.mjs'
import {rpc} from './rpc.mjs'
const j=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
const s=await verify(j)
console.log('Local verification passed',j.key,s.head,s.status,s.expiry)
if(process.argv.includes('--rpc')){
 if(Number(rpc('eth_chainId'))!==196)throw Error('Network mismatch')
 const block=rpc('eth_blockNumber')
 for(const data of s.inputs){
 const answer=rpc('eth_call',[{to:'0x786c617965720000000000000000000000000101',data},block])
 if(BigInt(answer)!==1n)throw Error('Rejected')
 }
 console.log('X Layer verified',s.inputs.length,'signatures at',Number(block))
}
