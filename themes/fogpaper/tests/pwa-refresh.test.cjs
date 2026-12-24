const { test } = require('node:test');
const assert = require('node:assert/strict');
const {gesture,TRIGGER}=require('../assets/scripts/pwa-refresh.js');
test('only a single gesture meeting the pull distance reloads',()=>{
  const g=gesture(); assert(g.begin(0,0,true));
  assert.equal(g.move(0,TRIGGER-1,true),(TRIGGER-1)/TRIGGER);assert.equal(g.end(),false);
  assert(g.begin(0,0,true));assert.equal(g.move(0,TRIGGER,true),1);
  assert.equal(g.end(),true);assert.equal(g.end(),false);
});
test('blocked origin cannot begin, changing conditions cancel',()=>{
  const g=gesture();assert.equal(g.begin(0,0,false),false);
  assert.equal(g.move(0,TRIGGER,true),null);assert.equal(g.end(),false);
  g.begin(0,0,true);g.move(0,TRIGGER,true);assert.equal(g.move(0,TRIGGER,false),null);assert.equal(g.end(),false);
});
test('horizontal swipe, upward swipe and a cancelled gesture do not reload',()=>{
  const g=gesture();
  g.begin(0,0,true);assert.equal(g.move(100,10,true),null);assert.equal(g.end(),false);
  g.begin(0,0,true);assert.equal(g.move(0,-5,true),null);assert.equal(g.end(),false);
  g.begin(0,0,true);g.move(0,TRIGGER,true);g.cancel();assert.equal(g.end(),false);
});
