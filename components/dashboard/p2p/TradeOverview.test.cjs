const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');

function loadTs(file, imports = {}) {
  const source = fs.readFileSync(file, 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const exports = {};
  new Function('require', 'exports', compiled)(name => imports[name] ?? require(name), exports);
  return exports;
}

const amounts = loadTs(path.join(__dirname, '../../../utils/merchantSellAmounts.ts'));
const styles = new Proxy({}, { get: (_, key) => String(key) });
const { default: TradeOverview } = loadTs(path.join(__dirname, 'TradeOverview.tsx'), {
  './TradeOverview.module.css': { __esModule: true, default: styles },
  '@/utils/merchantSellAmounts': amounts,
});

test('merchant buy detail header and summary show the same net USD amount', () => {
  const principal = 3000 / 127;
  const markup = renderToStaticMarkup(React.createElement(TradeOverview, {
    side: 'buy', orderId: 'example', fiatAmount: 3000,
    assetAmount: principal, price: 127, fiat: 'BDT', paymentMethod: 'Bkash',
    merchantTier: { charge_percent: 6, charge_usd: principal * 0.06, bonus_percent: 1, bonus_usd: principal * 0.01 },
  }));

  assert.match(markup, /You Will Receive: \+22\.44 USD/);
  assert.match(markup, /Total Receive USD<\/span><strong>\+ 22\.44 USD/);
  assert.match(markup, /Amount USD<\/span><strong>\+ 23\.62 USD/);
});

test('merchant sell detail header matches Total Sell in the summary', () => {
  const markup = renderToStaticMarkup(React.createElement(TradeOverview, {
    side: 'sell', orderId: 'example', fiatAmount: 3000,
    assetAmount: 23.2, price: 128.19, fiat: 'BDT', paymentMethod: 'Bkash',
    merchantRateGapUsd: 0.2,
    merchantTier: { charge_percent: 7, charge_usd: 1.64, bonus_percent: 2, bonus_usd: 0.47, bonus_side: 'sell' },
  }));

  assert.match(markup, /Sell Amount: -24\.57 USD/);
  assert.match(markup, /Total Sell \(USD\)<\/span><strong>- 24\.57 USD/);
  assert.match(markup, /Sell Amount<\/span><strong>- 23\.40 USD/);
});

test('P2P buy summary shows the saved bonus percentage without changing the amount', () => {
  const markup = renderToStaticMarkup(React.createElement(TradeOverview, {
    side: 'buy', orderId: 'example', fiatAmount: 3000,
    assetAmount: 23.62, price: 127, fiat: 'BDT', paymentMethod: 'Bkash',
    bonus: 0.24, bonusPercent: 1,
  }));

  assert.match(markup, /Buy Commission \(1\.00%\)<\/span><strong>\+ 0\.24 USD/);
});

test('shared P2P summary omits a percentage when the order has no saved rate', () => {
  const { localOrderSummaryRows } = loadTs(path.join(__dirname, '../../../app/dashboard/local-buy-sell/localOrderSummary.ts'));
  const input = { side: 'buy', fiat: 'BDT', asset: 'USD', fiatAmount: 3000, assetAmount: 23.62, price: 127, bonusAmount: 0.24 };
  assert.equal(localOrderSummaryRows({ ...input, bonusPercent: 1.25 }).find(row => row.label.startsWith('Buy Bonus')).label, 'Buy Bonus (1.25%)');
  assert.equal(localOrderSummaryRows(input).find(row => row.label.startsWith('Buy Bonus')).label, 'Buy Bonus');
});
