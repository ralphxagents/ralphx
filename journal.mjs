import {slh_dsa_sha2_128s as slh} from '@noble/post-quantum/slh-dsa.js'
export const hex=a=>Array.from(a,x=>x.toString(16).padStart(2,'0')).join('')
export function bytes(s,n){
 if(typeof s!=='string'||s.length!==2*n||!/^[a-f0-9]+$/.test(s))throw Error('Format hex tidak valid')
 return Uint8Array.from(s.match(/../g),x=>parseInt(x,16))
}
export const hash=async x=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x))))
export const digest=(key,index,previous,event)=>hash(['PermitLab/local/0.1',196,key,index,previous,event])
export const skill=['block-brief',1,'height','transactions','gasUsed','gasLimit','hash']
export async function verify(j){
 const key=bytes(j.key,32)
 if(!Array.isArray(j.entries)||!j.entries.length||j.entries.length>24)throw Error('Jumlah entri tidak valid')
 let head='',status='REGISTERED',name,expiry=0,at=0,inputs=[]
 for(const [i,{event:e,sig}] of j.entries.entries()){
  if(!Array.isArray(e)||!Number.isSafeInteger(e[1])||e[1]<at||e[1]>8640000000000000)throw Error('Waktu tidak valid')
  at=e[1]
  const msg=await digest(j.key,i,head,e)
  if(!slh.verify(bytes(sig,7856),msg,key))throw Error('Tanda tangan tidak valid #'+(i+1))
  if(i===0&&e[0]==='register'&&e.length===3&&typeof e[2]==='string'&&/^[a-zA-Z0-9 _.-]{1,32}$/.test(e[2]))name=e[2]
  else if(i>0&&e[0]==='grant'&&e.length===4&&e[2]===hex(await hash(skill))&&[60,600,3600].includes(e[3])){
   expiry=at+1000*e[3];status='GRANTED'
  }else if(i>0&&e[0]==='revoke'&&status==='GRANTED'&&e.length===2){expiry=0;status='REVOKED'}
  else throw Error('Urutan atau isi izin tidak valid')
  head=hex(await hash([hex(msg),sig]))
  inputs.push('0x'+j.key+hex(msg)+sig)
 }
 return {name,head,expiry,status,inputs}
}
