import puppeteer from "/home/hatch/workspace/hevy-labs-training-frog/web/node_modules/puppeteer/lib/puppeteer/puppeteer.js";
import fs from "node:fs";
const base=process.env.BASE||"http://localhost:8791";
const shot=n=>new URL("../shots/"+n,import.meta.url).pathname;
fs.mkdirSync(new URL("../shots",import.meta.url),{recursive:true});
const browser=await puppeteer.launch({args:["--no-sandbox","--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream","--autoplay-policy=no-user-gesture-required"]});
const page=await browser.newPage();
await page.setViewport({width:1280,height:900});
const errors=[];
page.on("console",m=>{if(m.type()==="error"&&!/503/.test(m.text()))errors.push(m.text());}); // 503 = local no-key fallback, expected
page.on("pageerror",e=>errors.push(String(e)));
const checks=[];const ok=(name,cond)=>{checks.push([name,!!cond]);console.log((cond?"PASS":"FAIL")+" "+name);};

await page.goto(base,{waitUntil:"networkidle0"});
await page.evaluate(()=>localStorage.removeItem("itm-lang"));
await page.reload({waitUntil:"networkidle0"});
ok("title", (await page.title()).includes("It Matters"));
ok("welcome: lamp + one big button", await page.$("#lampWelcome svg") && await page.$("#startBtn"));
ok("welcome: no role config / no mode pill / table hidden",
  await page.evaluate(()=>!document.getElementById("roleDeaf") && !document.getElementById("modePill")
    && !document.getElementById("table").classList.contains("on")
    && !document.getElementById("practice").classList.contains("on")));
ok("voice picker: female default, tap male, remembered", await page.evaluate(()=>{
  const f=document.getElementById("voiceFemale"),m=document.getElementById("voiceMale");
  const before=f.getAttribute("aria-pressed")==="true";
  m.click();
  const after=m.getAttribute("aria-pressed")==="true"&&localStorage.getItem("itm-voice")==="default-male"
    &&document.getElementById("voiceBtn").textContent.includes("male");
  f.click();
  return before&&after&&localStorage.getItem("itm-voice")==="default-female";
}));
await page.screenshot({path:shot("01-welcome.png")});

// Demo dinner from welcome: table appears, never-mind veil fires
await page.click("#demoBtn");
ok("demo opens table screen", await page.$eval("#table",e=>e.classList.contains("on")));
ok("camera + type form hidden until needed",
  await page.evaluate(()=>!document.getElementById("camDrawer").classList.contains("show")
    && !document.getElementById("typeForm").classList.contains("show")));
await page.waitForFunction(()=>document.querySelectorAll(".msg").length>=5,{timeout:30000});
await page.waitForFunction(()=>document.getElementById("alertBox").classList.contains("show"),{timeout:30000});
ok("never-mind veil fires in demo",true);
ok("lamp alert state", await page.$eval("#lamp",e=>e.className.includes("alert")));
await new Promise(r=>setTimeout(r,700));
await page.screenshot({path:shot("02-demo-alert.png")});
await page.click("#alertOk");
ok("veil dismisses", await page.$eval("#alertBox",e=>!e.classList.contains("show")));
await page.waitForFunction(()=>document.body.innerText.includes("demo dinner. At a real table"),{timeout:40000});
ok("demo completes",true);
await page.screenshot({path:shot("03-table.png")});

// Recap veil
await page.click("#missBtn");
ok("recap veil shows", await page.$eval("#recapBox",e=>e.classList.contains("show")&&e.innerText.includes("What you missed")));
await page.click("#recapOk");
ok("recap dismisses", await page.$eval("#recapBox",e=>!e.classList.contains("show")));

// Type instead (progressive) -> typed never-mind triggers veil
await page.click("#typeToggle");
ok("type form reveals on demand", await page.$eval("#typeForm",e=>e.classList.contains("show")));
await page.type("#typeInput","oh never mind, forget it");
await page.click('#typeForm button[type=submit]');
await page.waitForFunction(()=>document.getElementById("alertBox").classList.contains("show"));
ok("typed never-mind triggers veil",true);
await page.click("#alertOk");

// Practice turns (demo mode buttons play sample lines)
ok("mic toggle defaults on", await page.$eval("#speakBtn",e=>e.getAttribute("aria-pressed")==="true"&&e.innerText.includes("Listening")));
await page.click("#speakBtn"); // pause
ok("tap pauses listening", await page.$eval("#speakBtn",e=>e.getAttribute("aria-pressed")==="false"&&e.innerText.includes("Paused")));
await page.click("#speakBtn"); // resume -> sample line
await page.waitForFunction(()=>document.body.innerText.includes("dumpling incident"));
ok("tap resumes + sample line",true);
ok("lamp soft while family captions", await page.$eval("#lamp",e=>e.className.includes("soft")));
await page.click("#fontBtn");
ok("caption size grows", await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue("--capscale").trim()!==""));
ok("signing watch defaults on, no confirm step", await page.$eval("#signBtn",e=>e.getAttribute("aria-pressed")==="true"&&e.innerText.includes("Watching for signing")&&!document.body.innerText.includes("Tap again when you're done")));
await page.waitForFunction(()=>document.body.innerText.includes("biggest bowl"),{timeout:5000});
ok("signed line auto-published + voiced label", await page.evaluate(()=>document.body.innerText.includes("spoken aloud")));
ok("no preset family names anywhere", await page.evaluate(()=>!/Grandma|Cousin/.test(document.body.innerText) && !document.querySelector('[data-seat="Grandma"]')));
ok("dynamic seats: 3 voices + You head of table", await page.evaluate(()=>{
  const seats=[...document.querySelectorAll("#seatRing .seat")];
  return seats.length===3 && !!document.querySelector(".seat.you")
    && seats.every(el=>/^Voice \d$/.test(el.querySelector(".nm").textContent));
}));
ok("different voices, different bubble colors", await page.evaluate(()=>{
  const cols=new Set([...document.querySelectorAll(".msg.hearing[data-spk]")].map(el=>el.style.getPropertyValue("--spk")));
  const spks=new Set([...document.querySelectorAll(".msg.hearing[data-spk]")].map(el=>el.dataset.spk));
  return cols.size===3 && spks.size===3;
}));
ok("same voice reuses its seat (low voice spoke twice)", await page.evaluate(()=>{
  const low=[...document.querySelectorAll(".msg.hearing[data-spk]")].filter(el=>/never mind|frozen dumplings/.test(el.innerText));
  return low.length===2 && low[0].dataset.spk===low[1].dataset.spk;
}));
ok("seat tap renames voice + past lines", await page.evaluate(()=>{
  window.__origPrompt=window.prompt;window.prompt=()=>"Auntie";
  document.querySelector("#seatRing .seat").click();
  window.prompt=window.__origPrompt;
  return document.querySelector("#seatRing .seat .nm").textContent==="Auntie"
    && [...document.querySelectorAll(".msg .who .nm")].some(el=>el.textContent==="Auntie");
}));
await page.click("#toastBtn");
ok("toast moment", await page.evaluate(()=>document.body.innerText.includes("glasses up")));
await page.click("#signBtn"); // pause watching
ok("tap pauses signing watch", await page.$eval("#signBtn",e=>e.getAttribute("aria-pressed")==="false"&&e.innerText.includes("Signing paused")));
await page.click("#signBtn"); // resume
ok("tap resumes signing watch", await page.$eval("#signBtn",e=>e.getAttribute("aria-pressed")==="true"));

// End dinner -> after-dinner screen with tonight's cards
await page.click("#endBtn");
await page.waitForFunction(()=>document.getElementById("practice").classList.contains("on"));
ok("end dinner opens after-dinner screen",true);
ok("tonight's practice cards", await page.$$eval(".pcard",els=>els.length>=3));
await new Promise(r=>setTimeout(r,700));
await page.screenshot({path:shot("06-after-dinner.png")});
await page.click("#starterBtn");
ok("starter cards", await page.$$eval(".pcard",els=>els.length===5));
await page.evaluate(()=>document.querySelector(".pcard button").click());
await page.waitForFunction(()=>document.body.innerText.includes("sign just now"),{timeout:8000});
ok("avatar graceful fallback",true);
await page.click("#backBtn");
ok("back to table", await page.$eval("#table",e=>e.classList.contains("on")));

// Tablet table (user's device class) + no long-press context menu on turns
await page.setViewport({width:1180,height:820});await page.goto(base,{waitUntil:"networkidle0"});
await page.click("#mockBtn");
await new Promise(r=>setTimeout(r,600));
await page.screenshot({path:shot("07-tablet.png")});
await page.waitForFunction(()=>document.body.innerText.includes("Both directions are already on"),{timeout:5000});
await page.waitForFunction(()=>document.querySelectorAll(".msg.hearing").length>=1&&document.querySelectorAll(".msg.deaf").length>=1,{timeout:8000});
ok("mock: both directions land without pressing anything",true);
ok("mock: seat appears only when a voice arrives", await page.evaluate(()=>document.querySelectorAll("#seatRing .seat").length>=1));
ok("lamp bright + You seat lit when Deaf member signs", await page.evaluate(()=>document.getElementById("lamp").className.includes("bright")&&document.querySelector('.seat.you').classList.contains("on")));
ok("tablet table renders, big lamp", await page.evaluate(()=>document.getElementById("lamp").getBoundingClientRect().width>=140));
ok("voice pipeline: prefetch/cache/queue present", await page.evaluate(()=>
  typeof speakAloud==="function"&&typeof prefetchVoice==="function"&&typeof warmVoice==="function"
  &&typeof fetchVoice==="function"&&TABLE_PHRASES.length>=6));
ok("turn buttons suppress context menu", await page.evaluate(()=>{
  const b=document.getElementById("speakBtn");
  const ev=new MouseEvent("contextmenu",{bubbles:true,cancelable:true});
  b.dispatchEvent(ev);return ev.defaultPrevented;
}));

// Mobile welcome
await page.setViewport({width:390,height:844});await page.goto(base,{waitUntil:"networkidle0"});
await page.screenshot({path:shot("04-mobile.png")});
ok("mobile welcome renders", await page.$("#startBtn"));

// Live start with fake media + 503 session -> graceful practice fallback, no dead end
await page.setViewport({width:1280,height:900});await page.goto(base,{waitUntil:"networkidle0"});
await page.click("#startBtn");
await page.waitForFunction(()=>document.body.innerText.includes("practice mode"),{timeout:15000});
ok("live failure falls back gracefully (no dead end)",true);
ok("turns enabled after fallback", await page.evaluate(()=>!document.getElementById("speakBtn").disabled&&!document.getElementById("signBtn").disabled));
await page.screenshot({path:shot("05-live-fallback.png")});


// Chinese interface: switch, remember, demo lines localized, switch back
await page.setViewport({width:1280,height:900});await page.goto(base,{waitUntil:"networkidle0"});
await page.click("#welcome [data-lang-toggle]");
ok("zh: welcome in Chinese", await page.evaluate(()=>
  document.body.innerText.includes("拉把椅子坐下")&&document.body.innerText.includes("坐下来吃饭")
  &&document.body.innerText.includes("别再说")&&localStorage.getItem("itm-lang")==="zh"
  &&document.documentElement.lang==="zh-CN"));
await page.screenshot({path:shot("08-welcome-zh.png")});
await page.reload({waitUntil:"networkidle0"});
ok("zh: choice remembered after reload", await page.evaluate(()=>
  document.body.innerText.includes("坐下来吃饭")&&document.querySelector("#welcome [data-lang-toggle]").textContent==="EN"));
await page.click("#mockBtn");
await page.waitForFunction(()=>document.body.innerText.includes("两个方向都已经开着了"),{timeout:5000});
await page.waitForFunction(()=>document.querySelectorAll(".msg.hearing").length>=1&&document.querySelectorAll(".msg.deaf").length>=1,{timeout:8000});
ok("zh: mock lines + seats localized", await page.evaluate(()=>
  /声音 \d/.test(document.body.innerText)&&document.body.innerText.includes("已经念给全桌听了")
  &&document.body.innerText.includes("正在听")));
await new Promise(r=>setTimeout(r,600));
await page.screenshot({path:shot("09-table-zh.png")});
await page.click("#table [data-lang-toggle]");
ok("en: switch back restores English", await page.evaluate(()=>
  document.body.innerText.includes("Listening")&&localStorage.getItem("itm-lang")==="en"));


// Lamp prominence + self-review fixes
await page.setViewport({width:1280,height:900});await page.goto(base,{waitUntil:"networkidle0"});
await page.evaluate(()=>{localStorage.setItem("itm-lang","en");});
await page.reload({waitUntil:"networkidle0"});
ok("lamp: one shared artwork, welcome lamp is big", await page.evaluate(()=>
  document.querySelectorAll('use[href="#lampArt"]').length>=5
  &&document.getElementById("lampWelcome").getBoundingClientRect().width>=300));
ok("lamp: favicon + theme-color present", await page.evaluate(()=>
  !!document.querySelector('link[rel="icon"]')&&!!document.querySelector('meta[name="theme-color"]')));
await page.click("#mockBtn");
await new Promise(r=>setTimeout(r,400));
ok("lamp: table lamp bigger + mini lamp rides in dock", await page.evaluate(()=>
  document.getElementById("lamp").getBoundingClientRect().width>=220
  &&!!document.getElementById("miniLamp")
  &&document.getElementById("statusText").textContent.length>0));
ok("lamp: room glow follows lamp state", await page.evaluate(()=>{
  setLamp("bright");const b=document.body.classList.contains("lamp-bright")
    &&document.getElementById("miniLamp").className.baseVal.includes("bright");
  setLamp("soft");const so=document.body.classList.contains("lamp-soft");
  setLamp("");return b&&so&&!document.body.className.includes("lamp-");
}));
ok("lamp: celebrate moment survives state change", await page.evaluate(()=>{
  celebrate();setLamp("soft");
  const kept=document.getElementById("lamp").classList.contains("celebrate");
  document.getElementById("lamp").classList.remove("celebrate");setLamp("");
  return kept;
}));
await page.click("#missBtn");
ok("recap veil has the lamp too", await page.evaluate(()=>
  document.getElementById("recapBox").classList.contains("show")
  &&!!document.querySelector("#recapBox .lamp svg use")));
await page.keyboard.press("Escape");
ok("Esc closes recap", await page.$eval("#recapBox",e=>!e.classList.contains("show")));
await page.click("#endBtn");
await page.waitForFunction(()=>document.getElementById("practice").classList.contains("on"));
ok("practice: lamp present + lang switch present", await page.evaluate(()=>
  document.getElementById("lampPractice").getBoundingClientRect().width>=180
  &&!!document.querySelector("#practice [data-lang-toggle]")));
await page.screenshot({path:shot("06-after-dinner.png")});
await page.goto(base,{waitUntil:"networkidle0"});
await page.click("#demoBtn");
await new Promise(r=>setTimeout(r,800));
const firstRun=await page.evaluate(()=>document.querySelectorAll(".msg").length);
await page.goto(base,{waitUntil:"networkidle0"});
await page.click("#demoBtn");
await new Promise(r=>setTimeout(r,800));
ok("demo restart starts a fresh table", await page.evaluate(n=>
  document.querySelectorAll(".msg").length<=n+1,firstRun));

ok("console zero errors", errors.length===0);
if(errors.length)console.log("ERRORS:",errors);
await browser.close();
const failed=checks.filter(c=>!c[1]);
console.log(`\n${checks.length-failed.length}/${checks.length} checks passed`);
process.exit(failed.length?1:0);
