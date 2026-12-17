import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// Jalankan pada build lokal di 127.0.0.1:3197.
// Seluruh respons API disimulasikan, tanpa akun, data, atau pengiriman ujian nyata.
const out = fileURLToPath(new URL("../../pengujian/screenshot_sesudah/", import.meta.url));
await mkdir(out, { recursive: true });
const base = "http://127.0.0.1:3197";
const browser = await chromium.launch({ channel: "chrome" });
const desktop = { width: 1366, height: 900 };
const page = await browser.newPage({ viewport: desktop, reducedMotion: "reduce",
  userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + browser.version() + " Safari/537.36" });
page.setDefaultTimeout(7000);
const errors = [];
page.on("pageerror", e => { errors.push(e.message); console.error(e.stack) });
const bird = { id: "burung", status: "ditandai", level_bloom: "C3", ronde_saat_ini: 3,
  pertanyaan: String.raw`Seekor burung terbang dengan kecepatan \vec{v_1} = 3\hat{i} + 4\hat{j} m/s relatif terhadap udara. Angin bertiup dengan kecepatan \vec{v_2} = -2\hat{i} + 2\hat{j} m/s relatif terhadap tanah. Besar kecepatan burung relatif terhadap tanah adalah ...`,
  pilihan: { A:"5 m/s", B:"\\sqrt{10} m/s", C:"\\sqrt{5} m/s", D:"\\sqrt{37} m/s" },
  created_at: new Date().toISOString() };
const list = [bird, ...Array.from({ length: 42 }, (_, i) => ({ ...bird, id: "contoh-"+i,
  created_at: new Date(Date.now() - (i+1)*14400000).toISOString(),
  status: ["diterima","ditandai","diterima","ditolak","diterima"][i%5], level_bloom:"C"+(1+i%6) }))];
let mode = "ok", submits = 0;
await page.route("**/*", async route => {
  const req = route.request(), u = new URL(req.url()), path = u.pathname;
  if (u.origin === base && !path.startsWith("/api/")) return route.continue();
  if (!path.startsWith("/api/")) return route.abort();
  const send = (json, status=200) => route.fulfill({ json, status });
  if (path === "/api/siswa/masuk") {
    const {kode_akses, nama_siswa} = req.postDataJSON();
    if (kode_akses === "SALAH123") return send({detail:"Kode akses tidak ditemukan"},404);
    return send({nama_siswa,judul_ujian:"Fisika · Gerak dan vektor",waktu_selesai:new Date(Date.now()+(kode_akses==="SATUMNT" ? 55000 : 280000)).toISOString()});
  }
  if (path.endsWith("/soal")) return send({soal:[bird,...list.slice(1,5)]});
  if (path.endsWith("/submit")) submits++;
  if (path === "/api/butir" && u.search) {
    if (mode === "delay") await new Promise(r=>setTimeout(r,4200));
    if (mode === "fail") return send({},500);
    return send([bird]);
  }
  if (path.endsWith("/history-terakhir")) return send({ items:[], total:0, hitung:{} });
  if (path === "/api/butir") return send(list);
  if (path === "/api/bank-soal") return send(list.filter(b=>b.status==="diterima"));
  return send([]);
});
const see = s=>page.getByText(s,{exact:false}).first().waitFor();
const go = async path=>{await page.goto(base+path);await page.waitForTimeout(400)};
const shot = async (id,target=page)=>{
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(280);
  await target.screenshot({path:out+"T1-"+id+".png",animations:"disabled"});
  console.log(id);
};
const login = async code=>{
  await go("/akses-ujian/"+code);
  await page.fill("#nama","Peserta Uji");
  await page.locator("form button").last().click();
};
try {
  if (!process.argv.includes("--guru")) {
    await go("/login");
    await see("Masuk ke Akun");
    await page.locator("img[alt=BUTIR]").first().evaluate(img=>img.decode());
    await shot("02");
    await shot("03",page.locator("a[href='/']").first().locator("../.."));
    for(const width of [1366,320,390]){
      await page.setViewportSize({width,height:844});
      const select = await page.locator("select").first().boundingBox();
      const title = page.locator("h1").first();
      const heading = await title.boundingBox();
      const card = await title.locator("../../../..").boundingBox();
      assert(select.x >= card.x && select.x + select.width <= card.x + card.width);
      assert(select.y >= card.y && select.y + select.height <= card.y + card.height);
      assert(select.x >= heading.x + heading.width || select.y >= heading.y + heading.height);
      assert.match(await title.evaluate(el=>getComputedStyle(el).fontFamily), /Times New Roman/);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await shot("01");
    await login("SALAH123");
    await see("Kode akses tidak ditemukan");
    await shot("05");
    await page.getByText("Salah kode?",{exact:false}).click();
    await page.waitForURL("**/login?sebagai=siswa");
    await see("Masuk ke Ujian");
    await page.setViewportSize(desktop);
    await login("LIMAMNT");
    await see("kurang dari 5 menit");
    await shot("04");
    await page.getByRole("button",{name:/^A\.?\s*5 m\/s/}).first().click();
    await page.locator("button[aria-current=step] .rounded-full").waitFor();
    await shot("07");
    const submit = page.getByRole("button",{name:"Kumpulkan",exact:true});
    await submit.click();
    await page.getByRole("dialog").waitFor();
    await shot("06");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({state:"hidden"});
    assert(await submit.evaluate(el=>el===document.activeElement));
    assert.equal(submits,0);
    await login("SATUMNT");
    await see("kurang dari 1 menit");
    await shot("04-1menit");
    await go("/panduan");
    assert.equal(await page.locator('a[href="/dashboard"]').count(),0);
  }
  await page.addInitScript(()=>{localStorage.setItem("token","simulasi-lokal");localStorage.setItem("user",JSON.stringify({nama:"Guru Uji",name:"Guru Uji",email:"guru@example.test",role:"guru"}))});
  await go("/panduan");
  await see("Kembali ke Dashboard");
  await shot("12");
  await page.getByText("Kembali ke Dashboard").first().click();
  await page.waitForURL("**/dashboard");
  await page.locator("main .katex").first().waitFor();
  await page.locator("main polyline").first().waitFor();
  const graph = page.locator("main .diagram-line-draw").first();
  assert.equal(await graph.evaluate(el=>getComputedStyle(el).strokeDashoffset),"0px");
  const lines = page.getByRole("button",{name:"Garis",exact:true});
  assert.equal(await lines.getAttribute("aria-pressed"),"true");
  await shot("09");
  await shot("09-garis",lines.locator("../../../.."));
  await page.getByRole("button",{name:"Lilin",exact:true}).click();
  for (const days of [7,30,14]) {
    await page.getByRole("button",{name:days+" hari",exact:true}).click();
    const dates = await page.locator("main .diagram-candle-reveal text").evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
    assert.equal(dates.length,7);
    assert(dates.every((d,i)=>i===0 || d.left>dates[i-1].right));
  }
  await page.locator("main .diagram-candle-reveal rect[tabindex]").nth(10).hover();
  await see("poin persentase");
  await shot("09-detail",lines.locator("../../../.."));
  await page.emulateMedia({reducedMotion:"no-preference"});
  await lines.click();
  await page.waitForTimeout(1250);
  assert.equal(await graph.evaluate(el=>getComputedStyle(el).strokeDashoffset),"0px");
  await shot("08-dashboard",page.locator("main section").filter({has:page.locator(".katex")}).first());
  await go("/butir-ditandai/burung");
  await page.locator("main .katex").first().waitFor();
  assert(await page.locator("main .katex").count()>=9);
  await shot("08");
  await shot("08-detail",page.locator("main .katex").first().locator("xpath=ancestor::section[1]"));
  await go("/materi");
  await see("Daftar Materi");
  await see("BUTIR membagi materi");
  await shot("10");
  await page.getByText("Daftar Materi",{exact:true}).first().evaluate(el=>el.scrollIntoView({block:"center"}));
  await shot("11");
  mode="delay";
  await go("/butir-ditandai");
  await see("Memuat daftar butir");
  await page.waitForTimeout(2400);
  await shot("13");
  await page.locator("article").first().waitFor();
  mode="fail";
  await page.reload();
  await see("Daftar butir belum");
  await shot("13-gagal");
  mode="ok";
  await page.getByText("Coba lagi",{exact:true}).click();
  await page.locator("article").first().waitFor();
  assert.deepEqual(errors,[]);
  console.log("OK");
} catch(e) {
  console.log((await page.locator("body").innerText()).slice(0,950));
  throw e;
} finally { await browser.close() }

