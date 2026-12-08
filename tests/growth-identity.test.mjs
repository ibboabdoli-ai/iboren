import assert from 'node:assert/strict';
import { test } from 'node:test';
import { watchGrowthIdentity } from '../app/lib/growth/clientIdentity.ts';

test('switching directly from admin to customer resets the document without requiring logout', () => {
  let emit, resets = 0, unsubscribed = false;
  const stop = watchGrowthIdentity({onAuthStateChange(callback) {
    emit = callback;
    return {data:{subscription:{unsubscribe(){unsubscribed = true;}}}};
  }}, () => {resets++;});
  const admin = {user:{id:'existing-admin'}}, customer = {user:{id:'existing-customer'}};
  emit('INITIAL_SESSION', admin);
  emit('TOKEN_REFRESHED', admin);
  emit('SIGNED_IN', admin); // The SDK may emit this again when a tab regains focus.
  assert.equal(resets,0);
  emit('SIGNED_IN', customer);
  assert.equal(resets,1);
  emit('TOKEN_REFRESHED', customer);
  assert.equal(resets,1);
  emit('SIGNED_OUT', null);
  assert.equal(resets,2);
  stop(); assert.equal(unsubscribed,true);
});

test('anonymous initial load does not reload-loop and a later login refreshes authorization', () => {
  let emit, resets = 0;
  watchGrowthIdentity({onAuthStateChange(callback) {
    emit = callback; return {data:{subscription:{unsubscribe(){}}}};
  }}, () => {resets++;});
  emit('INITIAL_SESSION',null);
  emit('SIGNED_OUT',null);
  assert.equal(resets,0);
  emit('SIGNED_IN',{user:{id:'existing-admin'}});
  assert.equal(resets,1);
});
