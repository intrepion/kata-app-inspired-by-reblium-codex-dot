import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {Server} from 'node:http';

test('the built-in preview defaults to a loopback listener',async t=>{
 delete process.env.HOST;delete process.env.PORT;
 const listen=Server.prototype.listen;let requested;
 t.mock.method(Server.prototype,'listen',function(port,host,callback){
  requested=[port,host];return listen.call(this,0,'127.0.0.1',callback);
 });
 const {server}=await import('../../../server.mjs');
 try{
  if(!server.listening)await once(server,'listening',{signal:AbortSignal.timeout(3000)});
  assert.deepEqual(requested,[5197,'127.0.0.1']);
  assert.equal(server.address().address,'127.0.0.1');
  const response=await fetch('http://127.0.0.1:'+server.address().port+'/.gitignore',{signal:AbortSignal.timeout(4000)});
  assert.equal(response.status,404);
  assert.equal(await response.text(),'Not found');
 }finally{await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
});
