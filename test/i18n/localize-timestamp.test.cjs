const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

// Load only the production timestamp formatter; common.js also contains UI code.
const source = fs.readFileSync(path.resolve(__dirname, '../../front/js/common.js'), 'utf8');
const start = source.indexOf('function localizeTimestamp(input, dtfOptions) {');
const end = source.indexOf('/**\n * Returns start and end date', start);
assert.ok(start >= 0 && end > start, 'Timestamp formatter not found');
const formatterSource = source.slice(start, end);
const defaultOptions = {
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
};

for (const locale of ['fa-IR-u-ca-persian', 'fa-IR-u-ca-gregory', 'en-GB', 'de-DE']) {
  for (const timezone of ['Asia/Tehran', 'Europe/Berlin', 'UTC']) {
    test(`timestamp formats honor ${locale} and ${timezone}`, () => {
      const settings = { UI_LOCALE: locale, TIMEZONE: timezone };
      const context = vm.createContext({ getSetting: key => settings[key], console });
      vm.runInContext(formatterSource, context);
      for (const iso of ['2026-03-21T00:00:00Z', '2026-03-20T20:31:00Z', '2026-12-15T10:00:00Z']) {
        const ms = Date.parse(iso);
        for (const options of [undefined, { month: 'short', day: 'numeric' }]) {
          const expected = new Intl.DateTimeFormat(locale, {
            timeZone: timezone, ...(options || defaultOptions)
          }).format(new Date(ms));
          for (const input of [iso, ms, ms / 1000]) {
            assert.equal(context.localizeTimestamp(input, options), expected,
              `${locale} ${timezone} ${input}`);
          }
        }
      }
    });
  }
}
