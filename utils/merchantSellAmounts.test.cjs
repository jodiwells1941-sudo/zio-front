const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, 'merchantSellAmounts.ts'), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const moduleExports = {};
new Function('exports', compiled)(moduleExports);
const { merchantSellAmounts, fiatToAssetAmount, userSellAmounts, merchantBuyNetMultiplier, merchantBuyNetFromBase, merchantBuyBaseFromNet } = moduleExports;
const display = value => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

test('merchant sell quote preserves precision and rounds only at display', () => {
  const fiat = 3000;
  const rate = 129;
  const bonusPercent = 2;
  const chargePercent = 6;
  const principal = fiatToAssetAmount(fiat, rate);
  const values = merchantSellAmounts(principal, 0, principal * chargePercent / 100, principal * bonusPercent / 100);

  assert.equal(display(fiat), '3,000.00');
  assert.equal(principal, 23.25581395);
  assert.equal(display(values.sellAmount), '23.26');
  assert.equal(display(values.bonus), '0.47');
  assert.equal(display(values.charge), '1.40');
  assert.equal(display(values.netTotal), '24.19');
  assert.equal(values.netTotal, 24.18604651);
  assert.equal(values.netTotal, values.sellAmount + values.charge - values.bonus);
});

test('user sell fees and total use the user sell rate without intermediate cents', () => {
  const fiat = 3000;
  const merchantBuyRate = 127;
  const userSellRate = 126;
  const sellingPercent = 3;
  const platformPercent = 5;
  const principal = fiatToAssetAmount(fiat, userSellRate);
  const fees = userSellAmounts(principal, principal * sellingPercent / 100, principal * platformPercent / 100);

  assert.equal(merchantBuyRate > userSellRate, true);
  assert.equal(display(fiat), '3,000.00');
  assert.equal(display(userSellRate), '126.00');
  assert.equal(display(fees.sellAmount), '23.81');
  assert.equal(display(fees.sellingFee), '0.71');
  assert.equal(display(fees.platformCharge), '1.19');
  assert.equal(display(fees.total), '25.71');
  assert.equal(fees.total, 25.71428571);
});

test('merchant buy checkout shows net USD and converts edited net USD back to the base order amount', () => {
  const fiat = 3000;
  const marketRate = 130;
  const savedRate = 129;
  const base = fiatToAssetAmount(fiat, marketRate);
  const multiplier = merchantBuyNetMultiplier(marketRate, savedRate, 2, 4);
  const net = merchantBuyNetFromBase(base, multiplier);

  assert.equal(display(base), '23.08');
  assert.equal(display(net), '22.61');
  assert.ok(Math.abs(merchantBuyBaseFromNet(net, multiplier) - base) < 1e-8);
});
