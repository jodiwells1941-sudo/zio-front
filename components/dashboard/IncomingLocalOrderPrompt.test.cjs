const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, 'IncomingLocalOrderPrompt.tsx'), 'utf8');
const display = value => `${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;

test('merchant buyer request header uses the same net receive as Order Summary', () => {
  const baseUsd = 3000 / 127;
  const bonusUsd = baseUsd * 0.01;
  const chargeUsd = baseUsd * 0.06;
  const netReceiveUsd = baseUsd + bonusUsd - chargeUsd;

  assert.equal(display(netReceiveUsd), '22.44 USD');
  assert.match(source, /label: "Total Receive USD", value: `\+ \$\{formatAmount\(merchantNetUsd, asset\)\}`/);
  assert.match(source, /<b>\{formatAmount\(isMerchantBuyAd \? merchantNetUsd :/);
});

test('merchant seller request header uses total sell value from Order Summary', () => {
  assert.match(source, /label: `Total Sell \(\$\{asset\}\)`, value: `- \$\{formatAmount\(merchantSell\.netTotal, asset\)\}`/);
  assert.match(source, /isMerchantSellAd \? merchantSell\.netTotal : baseAssetAmount/);
});
