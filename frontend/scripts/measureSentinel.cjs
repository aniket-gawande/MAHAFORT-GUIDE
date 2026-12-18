/* Run against a production preview. Requires playwright-core, Chrome and web-vitals v5. */
const fs=require('node:fs');
const path=require('node:path');
const resolve=name=>require.resolve(name,{paths:[process.env.QA_MODULE_ROOT||process.cwd()]});
const {chromium}=require(resolve('playwright-core'));
const vitals=fs.readFileSync(path.join(path.dirname(resolve('web-vitals')),'web-vitals.iife.js'),'utf8');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,channel:process.env.CHROME_BIN?undefined:'chrome'});
 try{
  for(let i=0;i<3;i++){
   const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const page=await ctx.newPage(), metrics={};
   await page.exposeFunction('recordMetric',(name,value)=>{metrics[name]=value;});
   await page.addInitScript({content:vitals+';for(const name of ["CLS","LCP","INP"]) webVitals["on"+name](m=>recordMetric(m.name,m.value),{reportAllChanges:true,durationThreshold:16});'});
   const cdp=await ctx.newCDPSession(page);
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
   await cdp.send('Network.enable');
   await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:95000});
   await page.goto((process.env.PREVIEW_URL||'http://localhost:4181')+'/sentinel?fort=sinhagad',{waitUntil:'domcontentloaded'});
   await page.getByRole('heading',{name:'MahaFort Sentinel'}).waitFor();
   await page.waitForFunction(()=>performance.getEntriesByType('paint').some(e=>e.name==='first-contentful-paint'));
   await page.waitForTimeout(1800);
   await page.getByRole('button',{name:'Use rehearsal forecast'}).click({timeout:45000});
   await page.getByRole('button',{name:'Keep current plan for comparison'}).click();
   await page.getByLabel('Start time (IST)').fill('17:00');
   await page.getByText('How sensitive is the score?').click();
   await page.waitForTimeout(1200);
   await page.goto('about:blank');await page.waitForTimeout(250);
   console.log(JSON.stringify({run:i+1,...metrics}));
   await ctx.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});

