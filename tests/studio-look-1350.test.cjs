// Studio: readable, calm when asked, and its picture never changes the chart.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.ORBIT_GAME_FILE||path.join(__dirname,'../preview/rhyvia-cyber-v1300.html'),'utf8'),js=html.split('<script id="rhStudioScript1330">')[1].split('</script>')[0];
test('buttons that cannot be used now are not a wall of grey',()=>{assert.match(js,/\.st \.acts button:disabled[^{]*\{display:none\}/);assert.match(js,/コピーや反転がここに出ます/);});
test('air and beat only draw',()=>{for(const n of ['air','beatGlow']){const s=js.slice(js.indexOf(' function '+n+'(L){'),js.indexOf('\n }',js.indexOf(' function '+n+'(L){')));assert.ok(s.length>100);assert.doesNotMatch(s,/events|picked|\bseek\(|requestAnimationFrame|draw\(\)|pos\s*=[^=]/);}});
test('calm in the universal design and for reduced motion',()=>{assert.match(js,/\.un \*,\.un \*:after\{animation:none!important/);assert.match(js,/prefers-reduced-motion:reduce\)\{\.st \*,\.st \*:after\{animation:none!important/);});
test('no colour that the designs cannot replace',()=>{const s=js.slice(js.indexOf('/* 1.3.47: readable'),js.indexOf('`;',js.indexOf('/* 1.3.47: readable')));assert.deepEqual([...s.matchAll(/#[0-9a-f]{3,8}\b/gi)].map(m=>m[0]),['#a51f3c']);});
