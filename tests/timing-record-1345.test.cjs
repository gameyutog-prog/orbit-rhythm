// The copied timing record must work after the sound has stopped and hold no song name.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.ORBIT_GAME_FILE||path.join(__dirname,'../preview/rhyvia-cyber-v1300.html'),'utf8'),a=html.indexOf('// Timing record of the last play'),src=html.slice(a,html.indexOf('// A key may play any note that visibly',a)),text=src.slice(src.indexOf('function recText1345'),src.indexOf('function recButton1345'));
test('the record is read without the audio engine and without the song',()=>{assert.ok(text.length>500);assert.doesNotMatch(text,/\bA\.|now\(|trackId|customName|title/);});
test('nothing of it is sent anywhere',()=>assert.doesNotMatch(src,/fetch|XMLHttp|sendBeacon|localStorage/));
test('a press passes through unchanged',()=>assert.match(html,/const done=play\(l,id,f,angle,stamp,\.\.\.more\);try\{recPress1345\([^}]*\}catch\{\}return done/));
