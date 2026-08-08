/**
 * build-preview.cjs — Artifact納品用の1枚ページを index.html から機械生成する
 * 使い方: node build-preview.cjs [出力先パス]
 * ・Artifactは <!doctype><head></head><body> を自動で被せるため、doctype/html/head/body タグを出さない
 * ・guide.html は別ファイルを開けないので、本文に折り込んで「使い方ガイド」ボタンで開く形にする
 * ・index.html を直せば必ずここから作り直す（プレビューを手で書かない＝二重管理の禁止）
 */
const fs = require('fs'), path = require('path');
const DIR = __dirname;
const out = process.argv[2] || path.join(DIR, 'preview.html');

const read = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const pick = (src, tag) => {
  const m = src.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  if (!m) throw new Error(`${tag} が見つかりません`);
  return m[1];
};

const idx = read('index.html');
const guide = read('guide.html');

const style = pick(idx, 'style');
const guideStyle = pick(guide, 'style');

// 本体スクリプトは id="app" で特定する（headのGAタグを拾わないため）
const appM = idx.match(/<script id="app">([\s\S]*?)<\/script>/i);
if (!appM) throw new Error('本体スクリプト <script id="app"> が見つかりません');
const script = appM[1];

// bodyからは script を全部落とす（GA・feedback.js・share.js＝Artifactでは全遮断されるため）
let body = pick(idx, 'body').replace(/<script[\s\S]*?<\/script>/gi, '');
// 共通フッター（外部リンク・LINE導線）もプレビューでは不要なので落とす
body = body.replace(/<!-- HEALTH ARCHI 共通フッター[\s\S]*?<\/footer>/i, '');

// ガイド本文（.wrap の中身）を取り出し、戻るリンクは閉じるボタンに置き換える
const gm = guide.match(/<div class="wrap">([\s\S]*?)<\/div>\s*<\/body>/i);
const guideBody = (gm ? gm[1] : '')
  .replace(/<a class="back" href="index\.html">[^<]*<\/a>/i,
           '<button class="back" id="g-close2">とじる</button>')
  .replace(/href="index\.html"/g, 'href="#" onclick="return false"');

// 本体の「📖 使い方ガイド」リンクを、内蔵ガイドを開くボタンへ差し替える
body = body.replace(
  /<a class="guide" href="guide\.html"[^>]*>([\s\S]*?)<\/a>/i,
  '<button class="guide" id="g-open">$1</button>'
);

const page = `<title>資金計画まるみえシート｜HEALTH ARCHI</title>
<style>
${style}
/* --- ガイド内蔵（プレビュー用に自動生成） --- */
#g-wrap{position:fixed;inset:0;background:#F8FAFC;z-index:80;overflow:auto;display:none}
#g-wrap.on{display:block}
#g-bar{position:sticky;top:0;background:#1B2B4B;color:#fff;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px}
#g-bar .t{font-weight:700}
#g-bar button,#g-wrap .back{background:#C85400;color:#fff;border:none;border-radius:8px;min-height:48px;padding:0 20px;font-weight:700;font-size:16px;cursor:pointer;font-family:inherit}
button.guide{background:transparent;color:#fff;border:2px solid rgba(255,255,255,.5);border-radius:8px;padding:0 14px;font-size:14px;min-height:48px;font-family:inherit;cursor:pointer;white-space:nowrap}
${guideStyle.replace(/^\s*:root\{[^}]*\}/m,'').replace(/^\s*\*\{[^}]*\}/m,'').replace(/^\s*body\{[^}]*\}/m,'')}
#g-wrap .wrap{max-width:760px;margin:0 auto;padding:24px 16px 64px}
</style>
${body}
<div id="g-wrap">
  <div id="g-bar"><span class="t">使い方ガイド</span><button id="g-close">とじる</button></div>
  <div class="wrap">${guideBody}</div>
</div>
<script>
${script}
</script>
<script>
(function(){
  var w=document.getElementById('g-wrap');
  var open=function(){w.classList.add('on');w.scrollTop=0;};
  var close=function(){w.classList.remove('on');};
  var o=document.getElementById('g-open'); if(o)o.addEventListener('click',open);
  var c=document.getElementById('g-close'); if(c)c.addEventListener('click',close);
  var c2=document.getElementById('g-close2'); if(c2)c2.addEventListener('click',close);
})();
</script>`;

fs.writeFileSync(out, page, 'utf8');
console.log('生成:', out, '(', page.length, 'bytes )');
