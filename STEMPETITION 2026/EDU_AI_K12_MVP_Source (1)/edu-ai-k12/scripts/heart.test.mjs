import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {HEART_PINS, HEART_GROUPS, HEART_CIRCUITS, HEART_CREDIT, sampleHeartPose, skinHeartVertex, loadHeartAsset} from '../public/models/biology/heart-viewer.js';
const base=new URL('../public/models/biology/heart-assets/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',base),'utf8'));
test('packed original heart mesh, textures and animation are intact',()=>{
 const chunks=manifest.parts.map(p=>{const b=readFileSync(new URL(p.file,base));assert.equal(b.length,p.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),p.sha256);return b;});
 const raw=gunzipSync(Buffer.concat(chunks));assert.equal(raw.length,manifest.uncompressedBytes);assert.equal(manifest.vertices,20139);assert.equal(manifest.triangles,34401);assert.equal(manifest.joints,22);assert.equal(manifest.frames,61);assert.equal(manifest.channels,27);
 for(const t of Object.values(manifest.textures)){assert.equal(raw.toString('ascii',t.offset,t.offset+4),'RIFF');assert.equal(raw.toString('ascii',t.offset+8,t.offset+12),'WEBP');}
});
test('browser loader, skinning and original heartbeat animation',async()=>{
 const old=globalThis.fetch;globalThis.fetch=async url=>new Response(readFileSync(url));
 try{
  const a=await loadHeartAsset();assert.equal(a.indices.length,103203);assert.ok(a.indices.every(x=>x<a.m.vertices));assert.ok(a.joint.every(x=>x<a.m.joints));assert.ok(a.poses.every(Number.isFinite));
  const start=sampleHeartPose(a,0),middle=sampleHeartPose(a,.5),end=sampleHeartPose(a,1);
  assert.ok(start.some((x,i)=>Math.abs(x-middle[i])>.01));assert.ok(start.every((x,i)=>Math.abs(x-end[i])<.01));
  assert.equal(new Set(HEART_PINS.map(p=>p.vertex)).size,16);
  for(const pin of HEART_PINS){assert.ok(pin.vertex>=0&&pin.vertex<a.m.vertices);assert.ok(skinHeartVertex(a,start,pin.vertex).every(Number.isFinite));assert.ok(skinHeartVertex(a,middle,pin.vertex).every(Number.isFinite));}
  assert.ok(HEART_CIRCUITS.every(c=>c.route.every(([,i])=>i===null||HEART_PINS[i])));assert.equal(HEART_GROUPS.length,5);assert.match(HEART_CREDIT.licenseUrl,/creativecommons.org\/licenses\/by\/4.0/);
 }finally{globalThis.fetch=old;}
});
