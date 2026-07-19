const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

test('چیدمان برای موبایل، دسکتاپ و کاهش حرکت تعریف شده است', () => {
  assert.match(html, /name="viewport"/);
  assert.match(css, /@media\(max-width:560px\)/);
  assert.match(css, /width:min\(760px,100%\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test('مسیر کامل صفحه‌کلید و فوکوس واضح در دسترس است', () => {
  assert.match(css, /:focus-visible/);
  assert.match(js, /e\.key==='Enter'/);
  assert.match(js, /e\.key==='Escape'/);
  assert.match(html, /id="resume-button"/);
  assert.doesNotMatch(html, /<div[^>]+onclick=/);
});
