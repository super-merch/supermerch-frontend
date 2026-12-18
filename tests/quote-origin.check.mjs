import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classify} from '../src/lib/quoteOrigin.mjs';
test('allow only direct Google referrals without campaign markers',()=>{
 assert.equal(classify('https://www.google.com.au/search?q=test',''),'google');
 for(const ref of ['https://google.com.evil.test','https://ads.google.com','http://google.com',''])assert.equal(classify(ref,''),'other');
 for(const tag of ['?gclid=x','?utm_medium=cpc','?gbraid=x'])assert.equal(classify('https://google.com',tag),'other');
 assert.equal(classify('invalid',''),undefined);
});
test('consent gates capture, withdrawal clears it, denied storage fails closed',async()=>{
 const {readFile}=await import('node:fs/promises');
 const code=(await readFile(new URL('../src/lib/analytics.js',import.meta.url),'utf8'))
  .replaceAll('import.meta.env.','({}).')
  .replace('./quoteOrigin.mjs',new URL('../src/lib/quoteOrigin.mjs',import.meta.url).href);
 let saved;
 globalThis.window={location:{reload(){},hostname:'localhost',search:''},localStorage:{getItem:()=>saved,setItem:(_,x)=>{saved=x}}};
 globalThis.document={referrer:'https://google.com.au/'};
 const api=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
 api.initAnalytics();assert.equal(api.quoteSearchOrigin(),undefined);
 api.grantAnalyticsConsent();assert.equal(api.quoteSearchOrigin(),'google');
 api.declineAnalyticsConsent();assert.equal(api.quoteSearchOrigin(),undefined);
 window.performance={getEntriesByType:()=>[{name:'https://example.test/?gclid=paid'}]};
 api.grantAnalyticsConsent();assert.equal(api.quoteSearchOrigin(),'other');
 window.localStorage.getItem=()=>{throw Error()};assert.equal(api.quoteSearchOrigin(),undefined);
});
