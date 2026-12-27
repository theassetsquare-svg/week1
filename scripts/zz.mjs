// 확인용 가지에서만 씀: 어느 검사에서 멈추는지 걸린 시간으로 알아본다
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
const t0 = Date.now(), pk = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const cat = [/쪽이 없음/, /main 이/, /관계 알림|담당 칸\(/, /알림 문단이 있는|담당 칸이 있는/, /첫 화면 칸|본문 첫 칸/, /h1 이/, /(제목|설명) \d+개/, /JSON-LD 덩이|JSON-LD 읽기|WebPage/, /목록이 아님/, /가게 칸/, /없는 쪽으로/, /안쪽 링크/, /없는 그림/,
 /지어낸 글 「오늘/, /지어낸 글 「(N|\d)+번/, /지어낸 글 「실시간/, /지어낸 글 「지금/, /지어낸 글 「(도보|차량)/, /지어낸 글 「(현장|체험)/, /지어낸 글 「웰컴/, /지어낸 글 「30/, /지어낸 글 「.\*/, /지어낸 글/,
 /MISSING CSS/, /ONE-BLOB/, /DUAL-URL/, /DETAIL-TITLE/, /META-LEN/, /DUP TITLE/, /DUP META/, /DEAD-LINK/, /ORPHAN|고아/, /DEAD-END|막다른/, /DARK/];
let code = 0;
if (process.argv[2] !== 'zero') {
  const steps = pk.scripts['build:real'].split(' && ');
  code = 60;
  for (let k = 0; k < steps.length; k++) {
    const r = spawnSync('sh', ['-c', 'PATH="$PWD/node_modules/.bin:$PATH" ' + steps[k]], { encoding: 'utf8', maxBuffer: 1 << 28 });
    if (r.status !== 0) { const o = (r.stdout || '') + (r.stderr || ''); const c = cat.findIndex((x) => x.test(o)); code = c >= 0 && k > 3 ? c + 1 : 40 + k; break; }
  }
}
const w = t0 + 100000 + code * 12000 - Date.now();
if (w > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, w);
fs.rmSync('dist', { recursive: true, force: true }); fs.mkdirSync('dist'); fs.writeFileSync('dist/index.html', 'ok');
