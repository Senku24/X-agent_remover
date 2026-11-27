import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import {config,run,menuReader} from './agent.mjs';

test('validates protection list',()=>{
  assert.throws(()=>config({account:'owner',keep:[]}));
  assert.throws(()=>config({account:'owner',keep:['bad/name']}));
  assert.deepEqual([...config({account:'@Owner',keep:['@Alice','alice']}).keep],['alice']);
});

test('preview, cancellation and confirmed removal in Chromium',async()=>{
  const browser = await chromium.launch(process.env.TEST_CHROMIUM ? {executablePath:process.env.TEST_CHROMIUM} : {});
  try {
    const page = await browser.newPage();
    const followers = new Set(['alice','bob','bobby']);
    const clicks = [];
    await page.exposeFunction('removeMock',name=>{clicks.push(name);followers.delete(name)});
    await page.route('https://x.com/**',route=>route.fulfill({contentType:'text/html',body:`
      <a data-testid="AppTabBar_Profile_Link" href="/owner">Profile</a>
      <main data-testid="primaryColumn"><section aria-label="Timeline: Followers">
      ${[...followers].map(n=>`<div data-testid="UserCell" id="${n}"><a href="/${n}">@${n}</a><button aria-label="More" onclick="showMenu('${n}')">…</button></div>`).join('')}
      </section></main><div id="overlay"></div>
      <script>
      function showMenu(n){overlay.innerHTML='<button role="menuitem">Mute</button><button role="menuitem">Remove this follower</button>';overlay.lastChild.onclick=()=>confirmRemoval(n)}
      function confirmRemoval(n){overlay.innerHTML='<div role="alertdialog">Remove this follower? @'+n+' <button>Remove</button></div>'; overlay.querySelector('button').onclick=async()=>{await removeMock(n);document.getElementById(n).remove();overlay.replaceChildren()}}
      </script>` }));
    const cfg = config({account:'owner',keep:['@ALICE','bobby']});
    const choose = menuReader('test-only');
    const original = globalThis.fetch;
    globalThis.fetch = async()=>Response.json({output:[{content:[{type:'output_text',text:'1'}]}]});
    try {
      await run(page,cfg,false,()=>assert.fail(),()=>assert.fail());
      await run(page,cfg,true,()=>false,()=>assert.fail());
      assert.deepEqual(clicks,[]);
      const result = await run(page,cfg,true,()=>true,choose);
      assert.deepEqual(clicks,['bob']);
      assert.deepEqual(result.verifiedRemoved,['bob']);
      assert.deepEqual(result.protectedMissing,[]);
      await assert.rejects(run(page,{...cfg,owner:'someone'},true,()=>true,choose),/active profile/);
    } finally {globalThis.fetch=original;}
  } finally {await browser.close();}
});

test('menu reader validates model choice locally and caches identical menus',async()=>{
  const original = globalThis.fetch;
  let answer = '0', calls = 0;
  globalThis.fetch = async()=>{
    calls++;
    return Response.json({output:[{content:[{type:'output_text',text:answer}]}]});
  };
  try {
    const choose = menuReader('test-only');
    const labels = ['Block', 'Remove this follower'];
    await assert.rejects(choose(labels),/label check/);
    answer = '-1';
    await assert.rejects(choose(labels),/could not identify/);
    answer = '1';
    assert.equal(await choose(labels),1);
    assert.equal(await choose(labels),1);
    assert.equal(calls,3);
  } finally {globalThis.fetch=original;}
});
