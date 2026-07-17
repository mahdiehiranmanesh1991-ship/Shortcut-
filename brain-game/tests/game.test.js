const test = require('node:test');
const assert = require('node:assert/strict');
const {calculateScore, generateQuestion, createCardPairs, readRecord, isTimeUp} = require('../app.js');

test('امتیاز با سختی و زنجیره افزایش می‌یابد و پاسخ غلط صفر است',()=>{assert.equal(calculateScore(false,9,'hard'),0);assert.ok(calculateScore(true,4,'hard')>calculateScore(true,0,'easy'));});
test('سؤال تولیدشده پاسخ و چهار گزینه معتبر دارد',()=>{const q=generateQuestion('normal',()=>.42);assert.equal(q.choices.length,4);assert.ok(q.choices.includes(q.answer));assert.equal(new Set(q.choices).size,4);});
test('هر کارت دقیقاً یک جفت دارد',()=>{const cards=createCardPairs(6,Math.random);assert.equal(cards.length,12);for(const pair of new Set(cards.map(c=>c.pair)))assert.equal(cards.filter(c=>c.pair===pair).length,2);});
test('زمان صفر و منفی پایان یافته است',()=>{assert.equal(isTimeUp(1),false);assert.equal(isTimeUp(0),true);assert.equal(isTimeUp(-1),true);});
test('رکورد معتبر از ذخیره‌ساز بازیابی می‌شود',()=>{assert.equal(readRecord({getItem:()=> '875'}),875);assert.equal(readRecord({getItem:()=> 'bad'}),0);});
